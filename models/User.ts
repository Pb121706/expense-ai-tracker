import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

// 與 db-practice 專案共用同一個 users collection，欄位格式需保持一致

export const ROLES = ["admin", "user"] as const;
export type Role = (typeof ROLES)[number];

const UserSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 50 },
    // 轉小寫、去空白；空字串視為沒填
    email: {
      type: String,
      set: (value: unknown) => {
        if (typeof value !== "string") return value;
        const email = value.trim().toLowerCase();
        return email === "" ? undefined : email;
      },
      match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    },
    // bcrypt 雜湊後的密碼（不存明碼）；一般查詢不帶出，登入時要 .select("+passwordHash")
    passwordHash: { type: String, select: false },
    avatarUrl: { type: String, trim: true },
    // 註冊時一律是 user，admin 只能另外指定
    role: { type: String, enum: ROLES, required: true, default: "user" },
  },
  { timestamps: true }
);

// 有填 Email 時不能重複（與 db-practice 相同的 partial unique index）
UserSchema.index({ email: 1 }, { unique: true, partialFilterExpression: { email: { $type: "string" } } });

export type UserDoc = InferSchemaType<typeof UserSchema>;

// 開發時熱重載會重新執行這個檔案：先移除舊的 model 再註冊，schema 修改才會立即生效
if (mongoose.models.User) mongoose.deleteModel("User");
export const User: Model<UserDoc> = mongoose.model<UserDoc>("User", UserSchema);
