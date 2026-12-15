import "server-only";
import { cache } from "react";
import mongoose from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { readSession } from "@/lib/session";
import { User } from "@/models/User";

// 註冊驗證碼（目前先寫死）
export const REGISTER_CODE = "love";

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
