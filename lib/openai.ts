import OpenAI from "openai";
import { zodTextFormat } from "openai/helpers/zod";
import { z } from "zod";
import { CATEGORIES } from "@/lib/categories";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const MODEL = process.env.OPENAI_MODEL || "gpt-4.1-mini";

export const AnalysisSchema = z.object({
  items: z.array(
    z.object({
      type: z.enum(["expense", "income"]).describe("支出或收入"),
      title: z.string().describe("簡短標題，例如「午餐 牛肉麵」"),
      amount: z.number().describe("金額，正數"),
      currency: z.string().describe("ISO 4217 幣別代碼，未提及時預設 TWD"),
      category: z.enum(CATEGORIES),
      date: z.string().describe("消費日期，格式 YYYY-MM-DD"),
      merchant: z.string().nullable().describe("店家或地點，無法判斷則為 null"),
      note: z.string().nullable().describe("額外補充，例如「跟朋友一起用餐」，沒有則為 null"),
      confidence: z.number().describe("對這筆解析的信心，0 到 1"),
    })
  ),
  summary: z.string().describe("一句話總結，例如「這次解析出 3 筆支出：…」"),
});

export type Analysis = z.infer<typeof AnalysisSchema>;

export async function analyzeExpenseText(text: string): Promise<Analysis> {
  if (!process.env.OPENAI_API_KEY) {
    throw new Error("缺少環境變數 OPENAI_API_KEY，請在 .env.local 中設定");
  }

  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Taipei" }).format(new Date());

  const response = await openai.responses.parse({
    model: MODEL,
    instructions: [
      "你是記帳助理。從使用者輸入的文字中擷取所有收支項目。",
      `今天是 ${today}（Asia/Taipei），請依此換算「昨天」「上週五」等相對日期；未提及日期則用今天。`,
      "一段文字可能包含多筆項目，請逐筆列出。若文字與記帳無關，items 回傳空陣列。",
      "title、merchant、note、summary 使用繁體中文。",
    ].join("\n"),
    input: text,
    text: { format: zodTextFormat(AnalysisSchema, "expense_analysis") },
  });

  if (!response.output_parsed) {
    throw new Error("OpenAI 未回傳可解析的結果");
  }
  return response.output_parsed;
}
