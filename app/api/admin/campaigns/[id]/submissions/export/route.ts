import { NextRequest, NextResponse } from "next/server";
import ExcelJS from "exceljs";
import prisma from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { errorResponse } from "@/lib/api-response";
import { AppError } from "@/lib/errors";
import { PLATFORM_LABELS } from "@/lib/social-links";

export const runtime = "nodejs";

/**
 * GET /api/admin/campaigns/[id]/submissions/export
 * Download ALL submissions of a campaign (not just the current page) as .xlsx.
 * Optional ?username= filter, same as the list endpoint.
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin(request);
    const { id } = await params;
    const username = request.nextUrl.searchParams.get("username")?.trim() || undefined;

    const campaign = await prisma.campaign.findUnique({
      where: { id },
      select: { name: true, feePerCreator: true, maxEarningPerPostPerCreator: true },
    });
    if (!campaign) return errorResponse("Campaign not found", 404);

    const submissions = await prisma.campaignSubmission.findMany({
      where: {
        campaignId: id,
        // Matches the public username or the email (admins often search by email).
        ...(username
          ? {
              user: {
                OR: [
                  { username: { contains: username, mode: "insensitive" as const } },
                  { email: { contains: username, mode: "insensitive" as const } },
                ],
              },
            }
          : {}),
      },
      orderBy: { createdAt: "desc" },
      include: {
        user: { select: { username: true, email: true, phoneNumber: true, upiId: true } },
      },
    });

    const wb = new ExcelJS.Workbook();
    wb.creator = "Reelpey Admin";
    wb.created = new Date();
    const ws = wb.addWorksheet("Submissions", { views: [{ state: "frozen", ySplit: 1 }] });

    ws.columns = [
      { header: "#",             key: "n",         width: 6 },
      { header: "User",          key: "user",      width: 22 },
      { header: "Email",         key: "email",     width: 32 },
      { header: "Phone",         key: "phone",     width: 16 },
      { header: "UPI ID",        key: "upi",       width: 24 },
      { header: "Platform",      key: "platform",  width: 12 },
      { header: "Video",         key: "video",     width: 50 },
      { header: "Status",        key: "status",    width: 12 },
      { header: "Views",         key: "views",     width: 14 },
      { header: "Earnings (₹)",  key: "earnings",  width: 14 },
      { header: "Submitted",     key: "submitted", width: 20 },
      { header: "Last Updated",  key: "updated",   width: 20 },
    ];

    submissions.forEach((s, i) => {
      const row = ws.addRow({
        n: i + 1,
        user: s.user.username ?? "",
        email: s.user.email,
        phone: s.user.phoneNumber ?? "",
        upi: s.user.upiId ?? "",
        platform: PLATFORM_LABELS[s.platform as keyof typeof PLATFORM_LABELS] ?? s.platform,
        video: { text: s.videoLink, hyperlink: s.videoLink },
        status: s.status,
        views: s.views ?? 0,
        earnings: s.earnings ?? 0,
        submitted: s.createdAt,
        updated: s.updatedAt,
      });
      row.getCell("video").font = { color: { argb: "FF1D4ED8" }, underline: true };
    });

    ws.getColumn("views").numFmt = "#,##0";
    ws.getColumn("earnings").numFmt = "#,##0.00";
    ws.getColumn("submitted").numFmt = "dd-mmm-yyyy hh:mm";
    ws.getColumn("updated").numFmt = "dd-mmm-yyyy hh:mm";

    const header = ws.getRow(1);
    header.font = { bold: true, color: { argb: "FFFFFFFF" } };
    header.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF4C1D95" } };
    header.alignment = { vertical: "middle" };
    ws.autoFilter = { from: "A1", to: "L1" };

    // Totals (rejected submissions excluded, same rule as the dashboard)
    const counted = submissions.filter((s) => s.status !== "REJECTED");
    ws.addRow({});
    const totals = ws.addRow({
      user: "TOTAL (excl. rejected)",
      views: counted.reduce((a, s) => a + (s.views ?? 0), 0),
      earnings: Math.round(counted.reduce((a, s) => a + (s.earnings ?? 0), 0) * 100) / 100,
    });
    totals.font = { bold: true };
    ws.addRow({
      user: `Fee per 1M views: ₹${campaign.feePerCreator}` +
        (campaign.maxEarningPerPostPerCreator > 0 ? ` · Max per post: ₹${campaign.maxEarningPerPostPerCreator}` : ""),
    }).font = { italic: true, color: { argb: "FF6B7280" } };

    const buffer = await wb.xlsx.writeBuffer();
    const safeName = campaign.name.replace(/[^A-Za-z0-9_-]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 60) || "campaign";
    const date = new Date().toISOString().slice(0, 10);

    return new NextResponse(new Uint8Array(buffer as ArrayBuffer), {
      status: 200,
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${safeName}_submissions_${date}.xlsx"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    if (error instanceof AppError) return errorResponse(error.message, error.statusCode);
    console.error("Export submissions error:", error);
    return errorResponse("Internal server error", 500);
  }
}
