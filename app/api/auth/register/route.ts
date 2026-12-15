import bcrypt from "bcryptjs";
import { isRegistrationOpen, isValidRegisterCode } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { createSession } from "@/lib/session";
import { User } from "@/models/User";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "請求內容必須是 JSON" }, { status: 400 });
  }

  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const code = typeof body.code === "string" ? body.code.trim() : "";

  if (!isRegistrationOpen()) {
    console.error("[POST /api/auth/register] 未設定環境變數 REGISTER_CODE，註冊已關閉");
    return Response.json({ error: "目前暫停註冊，請聯絡管理員" }, { status: 403 });
  }
  if (!isValidRegisterCode(code)) return Response.json({ error: "驗證碼錯誤" }, { status: 400 });
  if (!EMAIL_RE.test(email)) return Response.json({ error: "Email 格式不正確" }, { status: 400 });
  if (password.length < 6) return Response.json({ error: "密碼至少 6 個字元" }, { status: 400 });
  if (!name || name.length > 30) return Response.json({ error: "請輸入 1～30 字的名稱" }, { status: 400 });

  try {
    await connectDB();
    if (await User.exists({ email })) {
      return Response.json({ error: "這個 Email 已經註冊過了" }, { status: 409 });
    }

    const user = await User.create({ email, name, passwordHash: await bcrypt.hash(password, 10) });
    await createSession({ userId: user._id.toString(), role: user.role ?? "user" });

    return Response.json({ id: user._id.toString(), email: user.email, name: user.name, role: user.role }, { status: 201 });
  } catch (err) {
    // 兩個人同時用同一個 email 註冊時，unique index 會擋下
    if (err && typeof err === "object" && "code" in err && err.code === 11000) {
      return Response.json({ error: "這個 Email 已經註冊過了" }, { status: 409 });
    }
    console.error("[POST /api/auth/register]", err);
    return Response.json({ error: "註冊失敗，請稍後再試" }, { status: 500 });
  }
}
