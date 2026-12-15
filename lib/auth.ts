import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import { cache } from "react";
import mongoose from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { readSession } from "@/lib/session";
import { User } from "@/models/User";

// 註冊驗證碼存在環境變數 REGISTER_CODE。
// 沒設定時一律回傳 false（關閉註冊），避免忘記設定時任何人都能註冊。
export function isValidRegisterCode(input: string): boolean {
  const expected = process.env.REGISTER_CODE?.trim();
  if (!expected) return false;
  // 先雜湊成相同長度再用 timingSafeEqual 比對，避免從回應時間猜出驗證碼
  const a = createHash("sha256").update(input).digest();
  const b = createHash("sha256").update(expected).digest();
  return timingSafeEqual(a, b);
}

export function isRegistrationOpen(): boolean {
  return Boolean(process.env.REGISTER_CODE?.trim());
}

export type CurrentUser = { id: string; email: string; name: string; role: string };

// 從 cookie 取得目前登入的使用者；未登入或帳號已不存在時回傳 null
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const session = await readSession();
  if (!session || !mongoose.isValidObjectId(session.userId)) return null;

  await connectDB();
  const user = await User.findById(session.userId).lean();
  if (!user) return null;
  return { id: user._id.toString(), email: user.email ?? "", name: user.name, role: user.role ?? "user" };
});

export function unauthorized() {
  return Response.json({ error: "請先登入" }, { status: 401 });
}
