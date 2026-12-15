"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { APP_NAME } from "@/lib/brand";

type Mode = "login" | "register";

export function AuthScreen() {
  const [mode, setMode] = useState<Mode>("register");
  const authRef = useRef<HTMLElement>(null);

  function openAuth(m: Mode) {
    setMode(m);
    authRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <div className="min-h-dvh bg-canvas text-ink">
      {/* ---------- Nav ---------- */}
      <header className="sticky top-0 z-30 border-b border-line/70 bg-canvas/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 pt-[env(safe-area-inset-top)] lg:px-8">
          <Logo />
          <div className="flex items-center gap-2">
            <button onClick={() => openAuth("login")} className="rounded-full px-4 py-2 text-sm font-medium text-ink-2 transition hover:text-ink">
              登入
            </button>
            <button
              onClick={() => openAuth("register")}
              className="rounded-full bg-ink px-4 py-2 text-sm font-semibold text-white shadow-card transition hover:opacity-90 active:scale-[0.98]"
            >
              免費註冊
            </button>
          </div>
        </div>
      </header>

      {/* ---------- Hero ---------- */}
      <section className="relative overflow-hidden">
        <div aria-hidden className="pointer-events-none absolute -top-40 right-[-10%] h-[520px] w-[520px] rounded-full bg-accent/10 blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute -left-32 top-64 h-[360px] w-[360px] rounded-full bg-[#f2a600]/10 blur-3xl" />

        <div className="relative mx-auto grid max-w-6xl items-center gap-14 px-5 pb-20 pt-12 lg:grid-cols-[1.05fr_1fr] lg:gap-10 lg:px-8 lg:pb-28 lg:pt-20">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-surface px-3 py-1.5 text-xs font-medium text-ink-2 shadow-card">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" />
              AI 自動記帳 · 全家一起用
            </span>
            <h1 className="mt-6 text-[2.6rem] font-bold leading-[1.15] tracking-tight sm:text-6xl">
              一句話記帳，
              <br />
              <span className="text-accent">全家開銷</span>一目了然
            </h1>
            <p className="mt-6 max-w-md text-base leading-relaxed text-ink-2 sm:text-lg">
              「午餐牛肉麵 200、晚上看電影 320」——像傳訊息一樣說出來，AI 自動拆成多筆、分好類別。家人記的帳也都在同一本，誰花了什麼清清楚楚。
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <button
                onClick={() => openAuth("register")}
                className="h-12 rounded-full bg-ink px-7 font-semibold text-white shadow-card transition hover:opacity-90 active:scale-[0.98]"
              >
                開始使用
              </button>
              <button
                onClick={() => openAuth("login")}
                className="h-12 rounded-full bg-surface px-7 font-semibold text-ink shadow-card ring-1 ring-line transition hover:bg-fill active:scale-[0.98]"
              >
                我已經有帳號
              </button>
            </div>
            <dl className="mt-12 grid max-w-md grid-cols-3 gap-4 border-t border-line pt-6">
              {[
                ["3 秒", "完成一筆記帳"],
                ["10 種", "自動分類"],
                ["全家", "共用同一本"],
              ].map(([v, k]) => (
                <div key={k}>
                  <dt className="text-xl font-bold tracking-tight">{v}</dt>
                  <dd className="mt-0.5 text-xs text-ink-2">{k}</dd>
                </div>
              ))}
            </dl>
          </div>

          <PhonePreview />
        </div>
      </section>

      {/* ---------- Features ---------- */}
      <section className="border-y border-line bg-surface">
        <div className="mx-auto max-w-6xl px-5 py-20 lg:px-8 lg:py-24">
          <p className="text-sm font-semibold text-accent">功能</p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">記帳這件事，交給 AI 就好</h2>
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map((f) => (
              <div key={f.title} className="rounded-3xl bg-canvas p-6">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-surface text-accent shadow-card">
                  <Icon name={f.icon} />
                </span>
                <h3 className="mt-5 text-lg font-semibold">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-2">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- How it works ---------- */}
      <section className="mx-auto max-w-6xl px-5 py-20 lg:px-8 lg:py-24">
        <p className="text-sm font-semibold text-accent">怎麼用</p>
        <h2 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">三個步驟，開始一起記帳</h2>
        <ol className="mt-12 grid gap-8 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <li key={s.title} className="relative">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-ink text-sm font-bold text-white">{i + 1}</span>
              <h3 className="mt-5 text-lg font-semibold">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-2">{s.desc}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* ---------- Auth ---------- */}
      <section ref={authRef} id="auth" className="scroll-mt-20 px-5 pb-24 lg:px-8">
        <div className="mx-auto grid max-w-5xl overflow-hidden rounded-[2rem] bg-surface shadow-float lg:grid-cols-2">
          <div className="relative hidden flex-col justify-between overflow-hidden bg-ink p-10 text-white lg:flex">
            <div aria-hidden className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-accent/40 blur-3xl" />
            <Logo inverted />
            <div className="relative">
              <p className="text-3xl font-bold leading-snug tracking-tight">
                今天花了什麼，
                <br />
                說一句就記好。
              </p>
              <p className="mt-4 text-sm leading-relaxed text-white/60">註冊後就能和家人一起使用同一本記帳本，每一筆都會標示是誰記的。</p>
            </div>
          </div>
          <div className="p-7 sm:p-10">
            <AuthForm mode={mode} onModeChange={setMode} />
          </div>
        </div>
      </section>

      <footer className="border-t border-line px-5 py-8 text-center text-xs text-ink-3">© 2026 {APP_NAME}</footer>
    </div>
  );
}

/* ================= Auth form ================= */

function AuthForm({ mode, onModeChange }: { mode: Mode; onModeChange: (m: Mode) => void }) {
  const router = useRouter();
  const [form, setForm] = useState({ email: "", password: "", name: "", code: "" });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const isRegister = mode === "register";

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    setError(null);
    try {
      const body = isRegister
        ? { email: form.email, password: form.password, name: form.name, code: form.code }
        : { email: form.email, password: form.password };
      const res = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "發生錯誤");
      router.refresh(); // cookie 已設定，重新渲染頁面就會進到記帳本
    } catch (err) {
      setError(err instanceof Error ? err.message : "發生錯誤");
      setLoading(false);
    }
  }

  return (
    <div>
      <h2 className="text-2xl font-bold tracking-tight">{isRegister ? "建立帳號" : "歡迎回來"}</h2>
      <p className="mt-1.5 text-sm text-ink-2">{isRegister ? "需要驗證碼才能註冊，請向家人索取。" : "登入後繼續記帳。"}</p>

      <div className="mt-6 grid grid-cols-2 rounded-xl bg-fill p-1 text-sm">
        {(["register", "login"] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => {
              onModeChange(m);
              setError(null);
            }}
            className={`rounded-lg py-2 font-medium transition ${mode === m ? "bg-surface text-ink shadow-card" : "text-ink-2"}`}
          >
            {m === "login" ? "登入" : "註冊"}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-4">
        {isRegister && (
          <Field label="名稱" value={form.name} onChange={set("name")} autoComplete="nickname" placeholder="家人會看到的名字" maxLength={30} />
        )}
        <Field label="Email" type="email" value={form.email} onChange={set("email")} autoComplete="email" placeholder="you@example.com" />
        <Field
          label="密碼"
          type="password"
          value={form.password}
          onChange={set("password")}
          autoComplete={isRegister ? "new-password" : "current-password"}
          placeholder={isRegister ? "至少 6 個字元" : "輸入密碼"}
          minLength={isRegister ? 6 : undefined}
        />
        {isRegister && (
          <Field label="驗證碼" value={form.code} onChange={set("code")} autoComplete="off" placeholder="請輸入註冊驗證碼" />
        )}

        {error && <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className="mt-2 h-12 rounded-full bg-ink font-semibold text-white shadow-card transition hover:opacity-90 active:scale-[0.98] disabled:opacity-40"
        >
          {loading ? "處理中…" : isRegister ? "註冊並開始使用" : "登入"}
        </button>
      </form>
    </div>
  );
}

function Field({ label, ...props }: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-semibold text-ink-2">{label}</span>
      <input
        required
        {...props}
        className="h-12 w-full rounded-xl bg-canvas px-4 text-[15px] text-ink outline-none ring-1 ring-line transition placeholder:text-ink-3 focus:bg-surface focus:ring-2 focus:ring-accent/40"
      />
    </label>
  );
}

/* ================= Visual pieces ================= */

function Logo({ inverted = false }: { inverted?: boolean }) {
  return (
    <span className="relative flex items-center gap-2.5">
      <span
        className={`flex h-9 w-9 items-center justify-center rounded-xl text-sm font-bold tracking-tight ${
          inverted ? "bg-white text-ink" : "bg-ink text-white"
        }`}
      >
        Pb
      </span>
      <span className={`text-[15px] font-semibold tracking-tight ${inverted ? "text-white" : "text-ink"}`}>{APP_NAME}</span>
    </span>
  );
}

// 首頁右側的 App 預覽（純畫面示意，非真實資料）
function PhonePreview() {
  const rows = [
    { icon: "🍜", title: "午餐 牛肉麵", sub: "飲食", amount: 200, who: "我", me: true },
    { icon: "🎬", title: "電影票", sub: "娛樂 · 和朋友", amount: 320, who: "媽媽", me: false },
    { icon: "🚕", title: "計程車", sub: "交通", amount: 180, who: "爸爸", me: false },
  ];
  return (
    <div className="relative mx-auto w-full max-w-[340px]">
      {/* 浮動對話泡泡 */}
      <div className="absolute -left-44 bottom-20 z-10 hidden w-48 rounded-2xl rounded-br-md bg-surface p-3.5 text-sm shadow-float xl:block">
        <p className="text-ink">午餐牛肉麵200，晚上看電影320</p>
        <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-accent">
          <Icon name="spark" small /> AI 已拆成 2 筆並分類
        </p>
      </div>
      <div className="absolute -right-32 bottom-12 z-10 hidden rounded-2xl bg-ink px-4 py-3 text-white shadow-float xl:block">
        <p className="text-[11px] text-white/60">本月支出</p>
        <p className="text-lg font-bold tabular-nums">NT$ 12,480</p>
      </div>

      <div className="rounded-[2.75rem] bg-ink p-2.5 shadow-float">
        <div className="overflow-hidden rounded-[2.25rem] bg-canvas">
          <div className="flex items-center justify-between px-5 pb-2 pt-5">
            <div>
              <p className="text-[10px] text-ink-2">嗨，小明</p>
              <p className="text-base font-bold tracking-tight">{APP_NAME}</p>
            </div>
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-ink text-[11px] font-semibold text-white">小</span>
          </div>
          <div className="flex gap-1.5 overflow-hidden px-5 py-2">
            {[
              ["一", 14],
              ["今天", 15],
              ["三", 16],
              ["四", 17],
              ["五", 18],
            ].map(([d, n]) => (
              <span
                key={n}
                className={`flex w-11 shrink-0 flex-col items-center rounded-xl py-1.5 shadow-card ${
                  n === 15 ? "bg-ink text-white" : "bg-surface text-ink"
                }`}
              >
                <span className={`text-[9px] ${n === 15 ? "text-white/60" : "text-ink-2"}`}>{d}</span>
                <span className="text-sm font-semibold">{n}</span>
              </span>
            ))}
          </div>
          <div className="mx-5 mt-2 rounded-2xl bg-surface p-4 shadow-card">
            <p className="text-[11px] text-ink-2">今天 · 週二</p>
            <p className="mt-0.5 text-2xl font-bold tabular-nums tracking-tight">
              <span className="mr-1 text-xs font-medium text-ink-2">NT$</span>700
            </p>
          </div>
          <div className="space-y-2 px-5 pb-6 pt-3">
            {rows.map((r) => (
              <div key={r.title} className="flex items-center gap-2.5 rounded-xl bg-surface p-2.5 shadow-card">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-fill text-base">{r.icon}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold">{r.title}</p>
                  <p className="truncate text-[10px] text-ink-2">{r.sub}</p>
                </div>
                <div className="flex flex-col items-end gap-0.5">
                  <span className="text-xs font-semibold tabular-nums">-{r.amount}</span>
                  <span
                    className={`rounded-full px-1.5 py-px text-[9px] ${r.me ? "bg-accent-soft text-accent-strong" : "bg-fill text-ink-2"}`}
                  >
                    {r.who}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

const FEATURES = [
  { icon: "chat", title: "一句話記帳", desc: "不用一格一格填表單，像聊天一樣輸入，一句話裡有好幾筆也沒問題。" },
  { icon: "spark", title: "AI 自動分類", desc: "自動判斷金額、日期、店家與類別，連「昨天」「上週五」都看得懂。" },
  { icon: "family", title: "全家共用", desc: "家人記的帳都在同一本，每一筆都標示記帳人，不怕對不上帳。" },
  { icon: "chart", title: "月／年統計", desc: "每月、每年的支出與各類別佔比一眼看完，掌握錢花到哪裡去。" },
] as const;

const STEPS = [
  { title: "註冊帳號", desc: "輸入名稱、Email、密碼和家人給你的驗證碼，就能加入家庭記帳本。" },
  { title: "說一句話", desc: "在下方輸入框打出今天的花費，送出後 AI 會自動整理成一筆筆紀錄。" },
  { title: "一起查看", desc: "依日期瀏覽全家的紀錄，或切到統計頁看本月、本年的花費分佈。" },
];

function Icon({ name, small = false }: { name: "chat" | "spark" | "family" | "chart"; small?: boolean }) {
  const s = small ? 14 : 20;
  const paths: Record<typeof name, React.ReactNode> = {
    chat: <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12Z" />,
    spark: <path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3ZM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z" />,
    family: (
      <>
        <circle cx="8" cy="7" r="3" />
        <circle cx="17" cy="9" r="2.5" />
        <path d="M2.5 20a5.5 5.5 0 0 1 11 0M14 20a4 4 0 0 1 7.5-1.9" />
      </>
    ),
    chart: <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />,
  };
  return (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {paths[name]}
    </svg>
  );
}
