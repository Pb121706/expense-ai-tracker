import type { NextRequest } from "next/server";
import { getCurrentUser, unauthorized } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { MONTH_RE } from "@/lib/dates";
import { Expense } from "@/models/Expense";

const YEAR_RE = /^\d{4}$/;

// GET /api/stats?month=YYYY-MM  → 該月統計
// GET /api/stats?year=YYYY      → 該年統計（另附每月支出 months）
// 統計的是整本共同帳本（所有成員）
export async function GET(request: NextRequest) {
  if (!(await getCurrentUser())) return unauthorized();

  const month = request.nextUrl.searchParams.get("month");
  const year = request.nextUrl.searchParams.get("year");

  let from: string, to: string, period: string;
  if (month && MONTH_RE.test(month)) {
    [from, to, period] = [`${month}-01`, `${month}-31`, month];
  } else if (year && YEAR_RE.test(year)) {
    [from, to, period] = [`${year}-01-01`, `${year}-12-31`, year];
  } else {
    return Response.json({ error: "請提供 month（YYYY-MM）或 year（YYYY）參數" }, { status: 400 });
  }

  try {
    await connectDB();
    const match = { $match: { date: { $gte: from, $lte: to } } };

    const rows = await Expense.aggregate<{ _id: { type: string; category: string }; total: number; count: number }>([
      match,
      { $group: { _id: { type: "$type", category: "$category" }, total: { $sum: "$amount" }, count: { $sum: 1 } } },
    ]);

    const categories = rows
      .filter((r) => r._id.type === "expense")
      .map((r) => ({ category: r._id.category, total: r.total, count: r.count }))
      .sort((a, b) => b.total - a.total);

    const totalExpense = categories.reduce((s, c) => s + c.total, 0);
    const totalIncome = rows.filter((r) => r._id.type === "income").reduce((s, r) => s + r.total, 0);

    let months: { month: string; totalExpense: number; totalIncome: number }[] | undefined;
    if (!month) {
      const byMonth = await Expense.aggregate<{ _id: { m: string; type: string }; total: number }>([
        match,
        { $group: { _id: { m: { $substrBytes: ["$date", 0, 7] }, type: "$type" }, total: { $sum: "$amount" } } },
      ]);
      months = Array.from({ length: 12 }, (_, i) => {
        const m = `${year}-${String(i + 1).padStart(2, "0")}`;
        const sum = (type: string) => byMonth.find((r) => r._id.m === m && r._id.type === type)?.total ?? 0;
        return { month: m, totalExpense: sum("expense"), totalIncome: sum("income") };
      });
    }

    return Response.json({ period, totalExpense, totalIncome, categories, months });
  } catch (err) {
    console.error("[GET /api/stats]", err);
    return Response.json({ error: err instanceof Error ? err.message : "未知錯誤" }, { status: 500 });
  }
}
