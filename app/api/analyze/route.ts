import { getCurrentUser, unauthorized } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { analyzeExpenseText } from "@/lib/openai";
import { Expense } from "@/models/Expense";

const MAX_LENGTH = 2000;

export async function POST(request: Request) {
  // 先確認登入，未登入就不呼叫 OpenAI（避免浪費額度）
  const user = await getCurrentUser();
  if (!user) return unauthorized();

  let text: unknown;
  try {
    ({ text } = await request.json());
  } catch {
    return Response.json({ error: "請求內容必須是 JSON" }, { status: 400 });
  }

  if (typeof text !== "string" || !text.trim()) {
    return Response.json({ error: "請提供 text 欄位" }, { status: 400 });
  }
  if (text.length > MAX_LENGTH) {
    return Response.json({ error: `文字長度不可超過 ${MAX_LENGTH} 字` }, { status: 400 });
  }

  try {
    const rawText = text.trim();
    const analysis = await analyzeExpenseText(rawText);

    // 一筆收支存成一個 document，並記下是誰記的
    let saved: { _id: { toString(): string } }[] = [];
    if (analysis.items.length > 0) {
      await connectDB();
      saved = await Expense.insertMany(analysis.items.map((item) => ({ ...item, rawText, userId: user.id })));
    }

    const recordedBy = { id: user.id, name: user.name };
    return Response.json(
      {
        summary: analysis.summary,
        items: analysis.items.map((item, i) => ({ ...item, id: saved[i]?._id.toString(), recordedBy })),
        savedCount: saved.length,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("[POST /api/analyze]", err);
    const message = err instanceof Error ? err.message : "未知錯誤";
    return Response.json({ error: message }, { status: 500 });
  }
}
