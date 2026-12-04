import "server-only";
import { Prisma } from "@prisma/client";
import prisma from "@/lib/prisma";
import { AppError, ConflictError } from "@/lib/errors";
import {
  MAX_USERNAME_CHANGES,
  generateUsername,
  isUnsafePublicName,
  normalizeUsername,
  validateUsername,
} from "@/lib/username";

const isUniqueViolation = (e: unknown) =>
  e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002";

/**
 * Give a user their random default handle if they don't have one yet (or still
 * have a leftover email in the column). Called on successful login, which
 * already requires a verified email. One write, once per user; later logins
 * skip this entirely because the caller already has the user row.
 */
export async function ensureUsername(
  userId: string,
  current: string | null,
): Promise<string> {
  if (!isUnsafePublicName(current)) return current!;

  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      // Conditional update: if two logins race, only one writes a handle.
      const { count } = await prisma.user.updateMany({
        where: { id: userId, username: current },
        data: { username: generateUsername() },
      });
      if (count === 0) break; // someone else already assigned one
      return (await prisma.user.findUniqueOrThrow({
        where: { id: userId },
        select: { username: true },
      })).username!;
    } catch (e) {
      if (!isUniqueViolation(e)) throw e; // random clash: retry with a new handle
    }
  }

  const row = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: { username: true },
  });
  if (isUnsafePublicName(row.username)) {
    throw new AppError("Couldn't set up your profile. Please try again.", 500);
  }
  return row.username!;
}

export async function getUsernameStatus(userId: string) {
  const u = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: { username: true, usernameChangeCount: true },
  });
  const username = await ensureUsername(userId, u.username);
  return {
    username,
    changesLeft: Math.max(0, MAX_USERNAME_CHANGES - u.usernameChangeCount),
  };
}

/** Availability check for the live "available / taken" hint. */
export async function checkUsername(userId: string, raw: string) {
  const name = normalizeUsername(raw);
  const error = validateUsername(name);
  if (error) return { username: name, available: false, error };

  const owner = await prisma.user.findUnique({
    where: { username: name },
    select: { id: true },
  });
  if (owner?.id === userId) {
    return { username: name, available: false, error: "That's already your username." };
  }
  return { username: name, available: !owner, error: owner ? "That username is taken." : null };
}

/** Rename. The change counter and the new name are written in one atomic update. */
export async function changeUsername(userId: string, raw: string) {
  const name = normalizeUsername(raw);
  const error = validateUsername(name);
  if (error) throw new AppError(error, 422);

  const current = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: { username: true },
  });
  if (current.username === name) throw new AppError("That's already your username.", 422);

  try {
    const { count } = await prisma.user.updateMany({
      where: { id: userId, usernameChangeCount: { lt: MAX_USERNAME_CHANGES } },
      data: { username: name, usernameChangeCount: { increment: 1 } },
    });
    if (count === 0) {
      throw new AppError("You've already used all your username changes.", 403);
    }
  } catch (e) {
    if (isUniqueViolation(e)) throw new ConflictError("That username is taken.");
    throw e;
  }

  return getUsernameStatus(userId);
}
