import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";
import { CATEGORIES } from "@/lib/categories";

// 一筆收支一個 document，userId 記錄是誰記的（之後做共用帳本再加 ledgerId）
const ExpenseSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    type: { type: String, enum: ["expense", "income"], required: true },
    title: { type: String, required: true },
    amount: { type: Number, required: true },
    currency: { type: String, default: "TWD" },
    category: { type: String, enum: CATEGORIES, required: true },
    date: { type: String, required: true }, // YYYY-MM-DD
    merchant: { type: String, default: null },
    note: { type: String, default: null },
    confidence: { type: Number, min: 0, max: 1 },
    rawText: { type: String, required: true },
  },
  { timestamps: true }
);

ExpenseSchema.index({ userId: 1, date: -1 });

export type ExpenseDoc = InferSchemaType<typeof ExpenseSchema>;

// 開發時熱重載會重新執行這個檔案：先移除舊的 model 再註冊，schema 修改才會立即生效
if (mongoose.models.Expense) mongoose.deleteModel("Expense");
export const Expense: Model<ExpenseDoc> = mongoose.model<ExpenseDoc>("Expense", ExpenseSchema);
