/**
 * One-time migration: public usernames instead of emails.
 *
 * Touches ONLY the "users" table: the "username" and "usernameChangeCount"
 * columns. Nothing else is read or written.
 *
 * Phase 1 (default) — safe to run while the OLD app code is still live:
 *   1. ALTER users.username DROP NOT NULL
 *   2. ADD COLUMN users."usernameChangeCount" INT NOT NULL DEFAULT 0
 *   3. Verified users whose username is missing or an email → random handle
 *
 * Phase 2 (--clear-unverified) — run only AFTER the new code is deployed
 * (old code crashes on NULL usernames):
 *   4. Unverified users whose username is an email → NULL
 *
 * Dry run unless --apply is given. --apply also requires --backup=<file>,
 * which receives the old {id, username} of every row that will change, so
 * the change can be reverted. All writes run in one transaction.
 *
 * Usage:
 *   NODE_ENV=development npx tsx scripts/assign-usernames.ts
 *   NODE_ENV=development npx tsx scripts/assign-usernames.ts --apply --backup=C:/path/backup.json
 *   NODE_ENV=development npx tsx scripts/assign-usernames.ts --clear-unverified [--apply --backup=...]
 */
import { writeFileSync } from "fs";
import prisma from "../lib/prisma";
import { generateUsername, isUnsafePublicName } from "../lib/username";

const args = process.argv.slice(2);
const APPLY = args.includes("--apply");
const CLEAR_UNVERIFIED = args.includes("--clear-unverified");
const BACKUP = args.find((a) => a.startsWith("--backup="))?.slice("--backup=".length);

async function columnState() {
  const rows = await prisma.$queryRaw<{ column_name: string; is_nullable: string }[]>`
    SELECT column_name, is_nullable FROM information_schema.columns
    WHERE table_schema = current_schema() AND table_name = 'users'
      AND column_name IN ('username', 'usernameChangeCount')`;
  return {
    usernameNullable: rows.find((r) => r.column_name === "username")?.is_nullable === "YES",
    hasChangeCount: rows.some((r) => r.column_name === "usernameChangeCount"),
  };
}

async function main() {
  if (APPLY && !BACKUP) throw new Error("--apply requires --backup=<file>");

  const cols = await columnState();
  // Raw SELECT so this works both before and after the schema change.
  const users = await prisma.$queryRaw<
    { id: string; username: string | null; isEmailVerified: boolean }[]
  >`SELECT id, username, "isEmailVerified" FROM users`;

  const taken = new Set(
    users.filter((u) => u.username).map((u) => u.username!.toLowerCase()),
  );
  const pick = () => {
    for (;;) {
      const h = generateUsername();
      if (!taken.has(h)) {
        taken.add(h);
        return h;
      }
    }
  };

  const toAssign = CLEAR_UNVERIFIED
    ? []
    : users.filter((u) => u.isEmailVerified && isUnsafePublicName(u.username));
  const toClear = CLEAR_UNVERIFIED
    ? users.filter((u) => !u.isEmailVerified && u.username?.includes("@"))
    : [];

  console.log(`Mode:                      ${CLEAR_UNVERIFIED ? "phase 2 (clear unverified)" : "phase 1 (assign verified)"}`);
  console.log(`Users in table:            ${users.length}`);
  console.log(`  verified:                ${users.filter((u) => u.isEmailVerified).length}`);
  console.log(`  unverified:              ${users.filter((u) => !u.isEmailVerified).length}`);
  console.log(`username nullable already: ${cols.usernameNullable}`);
  console.log(`usernameChangeCount exists:${cols.hasChangeCount}`);
  console.log(`Will assign handles to:    ${toAssign.length} verified users`);
  console.log(`Will clear username for:   ${toClear.length} unverified users`);

  if (!APPLY) {
    console.log("\nDry run: nothing was changed. Re-run with --apply --backup=<file>.");
    return;
  }
  if (CLEAR_UNVERIFIED && !cols.usernameNullable) {
    throw new Error("Run phase 1 first (username column is still NOT NULL).");
  }

  const changed = [...toAssign, ...toClear].map((u) => ({ id: u.id, username: u.username }));
  writeFileSync(BACKUP!, JSON.stringify(changed, null, 2));
  console.log(`\nBackup of ${changed.length} rows written to ${BACKUP}`);

  await prisma.$transaction(
    async (tx) => {
      if (!cols.usernameNullable) {
        await tx.$executeRawUnsafe(`ALTER TABLE "users" ALTER COLUMN "username" DROP NOT NULL`);
      }
      if (!cols.hasChangeCount) {
        await tx.$executeRawUnsafe(
          `ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "usernameChangeCount" INTEGER NOT NULL DEFAULT 0`,
        );
      }
      for (const u of toAssign) {
        await tx.$executeRaw`UPDATE "users" SET "username" = ${pick()} WHERE "id" = ${u.id}`;
      }
      for (const u of toClear) {
        await tx.$executeRaw`UPDATE "users" SET "username" = NULL WHERE "id" = ${u.id}`;
      }
    },
    { timeout: 120_000 },
  );

  const after = await columnState();
  const left = await prisma.$queryRaw<{ n: bigint }[]>`
    SELECT COUNT(*) AS n FROM users WHERE "isEmailVerified" AND ("username" IS NULL OR "username" LIKE '%@%')`;
  console.log("Done.");
  console.log(`username nullable: ${after.usernameNullable}, usernameChangeCount exists: ${after.hasChangeCount}`);
  console.log(`Verified users still without a safe handle: ${Number(left[0].n)}`);
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
