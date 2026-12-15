import { Suspense } from "react";
import { getCurrentUser } from "@/lib/auth";
import { todayInTaipei } from "@/lib/dates";
import { AuthScreen } from "./auth-screen";
import { ExpenseApp } from "./expense-app";

// 讀 cookie 判斷登入狀態（每次請求才執行），「今天」也因此不會在 build 時寫死
async function App() {
  const user = await getCurrentUser();
  if (!user) return <AuthScreen />;
  return <ExpenseApp today={todayInTaipei()} user={user} />;
}

export default function Page() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-canvas" />}>
      <App />
    </Suspense>
  );
}
