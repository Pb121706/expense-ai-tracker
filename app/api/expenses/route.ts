import type { NextRequest } from "next/server";
import { getCurrentUser, unauthorized } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { DATE_RE } from "@/lib/dates";
import { Expense } from "@/models/Expense";

// GET /api/expenses?from=YYYY-MM-DD&to=YYYY-MM-DD → 共同帳本的明細（附上記帳人）
export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();

  const from = request.nextUrl.searchParams.get("from") ?? "";
  const to = request.nextUrl.searchParams.get("to") ?? "";
  if (!DATE_RE.test(from) || !DATE_RE.test(to) || from > to) {
    return Response.json({ error: "請提供 from、to 參數（YYYY-MM-DD）" }, { status: 400 });
  }

  try {
    await connectDB();
    const docs = await Expense.find({ date: { $gte: from, $lte: to } })
      .select("-rawText -__v")
      .populate<{ userId: { _id: unknown; name: string } | null }>("userId", "name")
      .sort({ date: -1, createdAt: 1 })
      .lean();

    const items = docs.map(({ _id, userId, ...rest }) => ({
      ...rest,
      id: _id.toString(),
      recordedBy: userId ? { id: String(userId._id), name: userId.name } : null,
    }));
    return Response.json({ items });
  } catch (err) {
    console.error("[GET /api/expenses]", err);
    return Response.json({ error: err instanceof Error ? err.message : "未知錯誤" }, { status: 500 });
  }
}
