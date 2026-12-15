"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { APP_NAME } from "@/lib/brand";
import { CATEGORY_ICON } from "@/lib/categories";
import { addDays, dateRange, endOfMonth, startOfMonth, weekday } from "@/lib/dates";

type Item = {
  id: string;
  type: "expense" | "income";
  title: string;
  amount: number;
  currency: string;
  category: string;
  date: string;
  merchant: string | null;
  note: string | null;
  confidence: number;
  recordedBy: { id: string; name: string } | null; // 記帳人
};

type AppUser = { id: string; name: string; email: string; role: string };

type Stats = {
  period: string; // "YYYY-MM" 或 "YYYY"
  totalExpense: number;
  totalIncome: number;
  categories: { category: string; total: number; count: number }[];
  months?: { month: string; totalExpense: number; totalIncome: number }[];
};

type Tab = "daily" | "stats";
type StatsMode = "month" | "year";

const money = (n: number) => n.toLocaleString("zh-TW");

function monthLabel(date: string) {
  return `${date.slice(0, 4)}年${Number(date.slice(5, 7))}月`;
}

export function ExpenseApp({ today, user }: { today: string; user: AppUser }) {
  const router = useRouter();
  const [selected, setSelected] = useState(today);
  const [tab, setTab] = useState<Tab>("daily");
  const [version, setVersion] = useState(0); // 記帳成功後 +1，觸發重新抓資料

  // 日期列範圍：前兩個月的 1 號 ~ 本月月底（選到範圍外的日期時自動延伸）
  const defaultFrom = startOfMonth(today, -2);
  const rangeFrom = startOfMonth(selected) < defaultFrom ? startOfMonth(selected) : defaultFrom;
  const rangeTo = endOfMonth(selected > today ? selected : today);
  const days = useMemo(() => dateRange(rangeFrom, rangeTo), [rangeFrom, rangeTo]);

  // ---- 抓明細 ----
  const listKey = `${rangeFrom}|${rangeTo}|${version}`;
  const [list, setList] = useState<{ key: string; items: Item[] } | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/expenses?from=${rangeFrom}&to=${rangeTo}`)
      .then(async (res) => {
        if (res.status === 401) return router.refresh(); // 登入已失效 → 回到登入畫面
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "讀取失敗");
        if (!cancelled) {
          setList({ key: listKey, items: data.items });
          setLoadError(null);
        }
      })
      .catch((err) => !cancelled && setLoadError(err.message));
    return () => {
      cancelled = true;
    };
  }, [listKey, rangeFrom, rangeTo, router]);

  const items = useMemo(() => list?.items ?? [], [list]);
  const datesWithItems = useMemo(() => new Set(items.map((i) => i.date)), [items]);
  const dayItems = items.filter((i) => i.date === selected);
  const dayExpense = dayItems.filter((i) => i.type === "expense").reduce((s, i) => s + i.amount, 0);
  const dayIncome = dayItems.filter((i) => i.type === "income").reduce((s, i) => s + i.amount, 0);

  // ---- 抓統計（月 / 年）----
  const [statsMode, setStatsMode] = useState<StatsMode>("month");
  const month = selected.slice(0, 7);
  const year = selected.slice(0, 4);
  const period = statsMode === "month" ? month : year;
  const statsKey = `${period}|${version}`;
  const [stats, setStats] = useState<{ key: string; data: Stats } | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/stats?${period.length === 4 ? "year" : "month"}=${period}`)
      .then(async (res) => {
        if (res.status === 401) return router.refresh(); // 登入已失效 → 回到登入畫面
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "讀取失敗");
        if (!cancelled) setStats({ key: statsKey, data });
      })
      .catch((err) => !cancelled && setLoadError(err.message));
    return () => {
      cancelled = true;
    };
  }, [statsKey, period, router]);

  // ---- 日期列：選到的日期自動捲到中間 ----
  const stripRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = stripRef.current?.querySelector<HTMLElement>(`[data-date="${selected}"]`);
    el?.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
  }, [selected, tab, days.length]);

  // ---- 輸入記帳 ----
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [toast, setToast] = useState<{ kind: "ok" | "error"; msg: string } | null>(null);

  function showToast(kind: "ok" | "error", msg: string) {
    setToast({ kind, msg });
    setTimeout(() => setToast(null), kind === "ok" ? 2500 : 5000);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim() || sending) return;
    setSending(true);
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      if (res.status === 401) return router.refresh(); // 登入已失效 → 回到登入畫面
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "分析失敗");
      setText("");
      setVersion((v) => v + 1);
      if (data.items.length > 0) {
        setSelected(data.items[0].date);
        setTab("daily");
        showToast("ok", `已記錄 ${data.savedCount} 筆`);
      } else {
        showToast("error", "沒有辨識到收支項目，換個說法試試");
      }
    } catch (err) {
      showToast("error", err instanceof Error ? err.message : "分析失敗");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="flex min-h-dvh justify-center bg-canvas">
      <div className="relative flex min-h-dvh w-full max-w-md flex-col bg-canvas sm:border-x sm:border-line">
        {/* ---------- Header ---------- */}
        <header className="sticky top-0 z-20 bg-canvas/80 pt-[max(env(safe-area-inset-top),1rem)] backdrop-blur-xl">
          <div className="flex items-end justify-between gap-2 px-5 pb-3">
            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-ink-2">嗨，{user.name}</p>
              <h1 className="truncate text-xl font-bold tracking-tight">{APP_NAME}</h1>
            </div>
            <div className="flex items-center gap-2">
              {tab === "daily" ? (
                <p className="text-sm font-medium text-ink-2">{monthLabel(selected)}</p>
              ) : (
                <PeriodSwitcher
                  label={statsMode === "month" ? monthLabel(selected) : `${year}年`}
                  step={statsMode === "month" ? 1 : 12}
                  onStep={(n) => setSelected(startOfMonth(selected, n))}
                />
              )}
              <UserMenu user={user} />
            </div>
          </div>

          {tab === "stats" && (
            <div className="px-5 pb-4">
              <div className="grid grid-cols-2 rounded-xl bg-fill p-1 text-sm">
                {(["month", "year"] as const).map((m) => (
                  <button
                    key={m}
                    onClick={() => setStatsMode(m)}
                    className={`rounded-lg py-1.5 font-medium transition ${
                      statsMode === m ? "bg-surface text-ink shadow-card" : "text-ink-2"
                    }`}
                  >
                    {m === "month" ? "月" : "年"}
                  </button>
                ))}
              </div>
            </div>
          )}

          {tab === "daily" && (
            <div ref={stripRef} className="no-scrollbar flex snap-x gap-2 overflow-x-auto px-5 pb-4">
              {days.map((d) => {
                const active = d === selected;
                const isToday = d === today;
                const firstOfMonth = d.endsWith("-01");
                return (
                  <button
                    key={d}
                    data-date={d}
                    onClick={() => setSelected(d)}
                    className={`relative flex w-12 shrink-0 snap-center flex-col items-center rounded-2xl py-2 transition ${
                      active ? "bg-ink text-white shadow-card" : "bg-surface text-ink shadow-card active:bg-fill"
                    }`}
                  >
                    {firstOfMonth && !active && (
                      <span className="absolute -top-0.5 text-[9px] font-medium text-ink-2">{Number(d.slice(5, 7))}月</span>
                    )}
                    <span className="text-[11px] text-ink-2">
                      {isToday ? "今天" : weekday(d)}
                    </span>
                    <span className="text-lg font-semibold tabular-nums leading-tight">{Number(d.slice(8))}</span>
                    <span
                      className={`mt-0.5 h-1 w-1 rounded-full ${
                        datesWithItems.has(d) ? (active ? "bg-white" : "bg-accent") : "bg-transparent"
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          )}
        </header>

        {/* ---------- Content ---------- */}
        <main className="flex-1 px-5 pb-48">
          {loadError && (
            <p className="mb-4 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{loadError}</p>
          )}

          {tab === "daily" ? (
            <DailyView
              date={selected}
              today={today}
              items={dayItems}
              expense={dayExpense}
              income={dayIncome}
              loading={!list}
              currentUserId={user.id}
            />
          ) : (
            <StatsView
              stats={stats?.data.period === period ? stats.data : null}
              currentMonth={today.slice(0, 7)}
              onPickMonth={(m) => {
                setSelected(`${m}-01`);
                setStatsMode("month");
              }}
            />
          )}
        </main>

        {/* ---------- Bottom: toast + composer + tab bar ---------- */}
        <div className="fixed inset-x-0 bottom-0 z-30 mx-auto w-full max-w-md">
          {toast && (
            <div className="px-5 pb-2">
              <p
                className={`rounded-2xl px-4 py-3 text-sm shadow-lg ${
                  toast.kind === "ok" ? "bg-ink text-white" : "bg-red-50 text-red-700 ring-1 ring-red-200"
                }`}
              >
                {toast.msg}
              </p>
            </div>
          )}

          <div className="border-t border-line bg-canvas/85 backdrop-blur-xl">
            <form onSubmit={handleSubmit} className="flex items-center gap-2 px-4 pt-3">
              <input
                value={text}
                onChange={(e) => setText(e.target.value)}
                maxLength={2000}
                enterKeyHint="send"
                placeholder="說說今天花了什麼…"
                className="h-11 min-w-0 flex-1 rounded-full bg-surface px-5 shadow-card text-[15px] text-ink outline-none placeholder:text-ink-3 focus:ring-2 focus:ring-accent/40"
              />
              <button
                type="submit"
                disabled={sending || !text.trim()}
                aria-label="分析並記帳"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-ink text-white shadow-card transition active:scale-95 disabled:opacity-30"
              >
                {sending ? (
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                ) : (
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 19V5M5 12l7-7 7 7" />
                  </svg>
                )}
              </button>
            </form>

            <nav className="grid grid-cols-2 px-4 pb-[max(env(safe-area-inset-bottom),0.5rem)] pt-1">
              <TabButton active={tab === "daily"} onClick={() => setTab("daily")} label="明細" icon="list" />
              <TabButton active={tab === "stats"} onClick={() => setTab("stats")} label="統計" icon="chart" />
            </nav>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ================= Daily ================= */

function DailyView({
  date,
  today,
  items,
  expense,
  income,
  loading,
  currentUserId,
}: {
  date: string;
  today: string;
  items: Item[];
  expense: number;
  income: number;
  loading: boolean;
  currentUserId: string;
}) {
  const title =
    date === today ? "今天" : date === addDays(today, -1) ? "昨天" : `${Number(date.slice(5, 7))}月${Number(date.slice(8))}日`;

  return (
    <section>
      <div className="mt-1 rounded-3xl bg-surface p-5 shadow-card">
        <p className="text-sm text-ink-2">
          {title} · 週{weekday(date)}
        </p>
        <p className="mt-1 text-3xl font-bold tabular-nums tracking-tight">
          <span className="mr-1 text-lg font-medium text-ink-2">NT$</span>
          {money(expense)}
        </p>
        <div className="mt-2 flex gap-4 text-xs text-ink-2">
          <span>支出 {items.filter((i) => i.type === "expense").length} 筆</span>
          {income > 0 && <span className="text-pos">收入 +{money(income)}</span>}
        </div>
      </div>

      {loading ? (
        <div className="mt-4 space-y-3">
          {[0, 1].map((i) => (
            <div key={i} className="h-[72px] animate-pulse rounded-2xl bg-surface shadow-card" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="mt-16 flex flex-col items-center text-center text-ink-2">
          <span className="text-4xl">🧾</span>
          <p className="mt-3 text-sm">這天還沒有記帳</p>
          <p className="mt-1 text-xs text-ink-3">在下方輸入「午餐牛肉麵 200」試試看</p>
        </div>
      ) : (
        <ul className="mt-4 space-y-2">
          {items.map((item) => (
            <li key={item.id} className="flex items-center gap-3 rounded-2xl bg-surface shadow-card p-3.5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-fill text-xl">
                {CATEGORY_ICON[item.category] ?? "📦"}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[15px] font-medium">{item.title}</p>
                <p className="mt-0.5 truncate text-xs text-ink-2">
                  {[item.category, item.merchant, item.note].filter(Boolean).join(" · ")}
                </p>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1">
                <p
                  className={`font-semibold tabular-nums ${item.type === "income" ? "text-pos" : "text-ink"}`}
                >
                  {item.amount === 0 ? (
                    <span className="text-xs font-normal text-ink-2">未填金額</span>
                  ) : (
                    <>
                      {item.type === "income" ? "+" : "-"}
                      {money(item.amount)}
                    </>
                  )}
                </p>
                <RecorderTag recorder={item.recordedBy} isMe={item.recordedBy?.id === currentUserId} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/* ================= Stats ================= */

function StatsView({
  stats,
  currentMonth,
  onPickMonth,
}: {
  stats: Stats | null;
  currentMonth: string;
  onPickMonth: (month: string) => void;
}) {
  if (!stats) {
    return (
      <div className="mt-1 space-y-3">
        <div className="h-36 animate-pulse rounded-3xl bg-fill" />
        <div className="h-64 animate-pulse rounded-3xl bg-surface shadow-card" />
      </div>
    );
  }

  const isYear = stats.period.length === 4;
  const balance = stats.totalIncome - stats.totalExpense;
  const heading = isYear ? `${stats.period}年支出` : `${Number(stats.period.slice(5))}月支出`;

  // 年平均：只算到目前為止已經過的月份
  const elapsedMonths = isYear
    ? stats.period < currentMonth.slice(0, 4)
      ? 12
      : stats.period === currentMonth.slice(0, 4)
        ? Number(currentMonth.slice(5))
        : 0
    : 0;

  return (
    <section>
      <div className="mt-1 rounded-3xl bg-surface p-5 shadow-card">
        <p className="text-sm text-ink-2">{heading}</p>
        <p className="mt-1 text-4xl font-bold tabular-nums tracking-tight">
          <span className="mr-1 text-xl font-medium text-ink-2">NT$</span>
          {money(stats.totalExpense)}
        </p>
        <div className={`mt-4 grid gap-3 border-t border-line pt-4 text-sm ${isYear ? "grid-cols-3" : "grid-cols-2"}`}>
          <div>
            <p className="text-xs text-ink-2">收入</p>
            <p className="mt-0.5 font-semibold tabular-nums text-pos">+{money(stats.totalIncome)}</p>
          </div>
          <div>
            <p className="text-xs text-ink-2">結餘</p>
            <p className="mt-0.5 font-semibold tabular-nums">
              {balance < 0 ? "-" : ""}
              {money(Math.abs(balance))}
            </p>
          </div>
          {isYear && (
            <div>
              <p className="text-xs text-ink-2">月平均支出</p>
              <p className="mt-0.5 font-semibold tabular-nums">
                {elapsedMonths > 0 ? money(Math.round(stats.totalExpense / elapsedMonths)) : "—"}
              </p>
            </div>
          )}
        </div>
      </div>

      {isYear && stats.months && (
        <>
          <h2 className="mb-3 mt-7 px-1 text-sm font-semibold text-ink-2">每月支出</h2>
          <MonthlyChart months={stats.months} currentMonth={currentMonth} onPick={onPickMonth} />
        </>
      )}

      <h2 className="mb-3 mt-7 px-1 text-sm font-semibold text-ink-2">各項目花費</h2>
      <CategoryBars stats={stats} emptyText={isYear ? "這一年還沒有支出" : "這個月還沒有支出"} />
    </section>
  );
}

function MonthlyChart({
  months,
  currentMonth,
  onPick,
}: {
  months: NonNullable<Stats["months"]>;
  currentMonth: string;
  onPick: (month: string) => void;
}) {
  const max = Math.max(...months.map((m) => m.totalExpense), 1);
  const peak = months.reduce((a, b) => (b.totalExpense > a.totalExpense ? b : a));
  const [active, setActive] = useState<string | null>(null);
  const shown = months.find((m) => m.month === active) ?? (peak.totalExpense > 0 ? peak : null);

  return (
    <div className="rounded-2xl bg-surface shadow-card p-4">
      <p className="h-5 text-xs text-ink-2">
        {shown ? (
          <>
            {Number(shown.month.slice(5))}月 ·{" "}
            <span className="font-semibold tabular-nums text-ink">NT$ {money(shown.totalExpense)}</span>
            {!active && <span className="ml-1 text-ink-2">（最高）</span>}
          </>
        ) : (
          "還沒有資料"
        )}
      </p>
      <div className="mt-3 flex h-32 items-end gap-[2px]" onMouseLeave={() => setActive(null)}>
        {months.map((m) => {
          const h = m.totalExpense > 0 ? Math.max((m.totalExpense / max) * 100, 3) : 0;
          const future = m.month > currentMonth;
          return (
            <button
              key={m.month}
              onClick={() => onPick(m.month)}
              onMouseEnter={() => setActive(m.month)}
              onFocus={() => setActive(m.month)}
              aria-label={`${Number(m.month.slice(5))}月支出 ${money(m.totalExpense)} 元，點擊查看該月`}
              className="flex h-full flex-1 flex-col items-center justify-end"
            >
              <span
                className={`w-full max-w-5 rounded-t ${active === m.month ? "bg-accent-strong" : "bg-accent"}`}
                style={{ height: `${h}%` }}
              />
              {h === 0 && <span className={`h-px w-full max-w-5 ${future ? "bg-line/60" : "bg-fill-2"}`} />}
            </button>
          );
        })}
      </div>
      <div className="mt-1.5 flex gap-[2px] border-t border-line pt-1.5">
        {months.map((m) => (
          <span
            key={m.month}
            className={`flex-1 text-center text-[10px] tabular-nums ${
              m.month === currentMonth ? "font-semibold text-ink" : "text-ink-3"
            }`}
          >
            {Number(m.month.slice(5))}
          </span>
        ))}
      </div>
      <p className="mt-2 text-[11px] text-ink-3">點長條可查看該月明細統計</p>
    </div>
  );
}

function CategoryBars({ stats, emptyText }: { stats: Stats; emptyText: string }) {
  if (stats.categories.length === 0) {
    return (
      <div className="mt-10 flex flex-col items-center text-center text-ink-2">
        <span className="text-4xl">📊</span>
        <p className="mt-3 text-sm">{emptyText}</p>
      </div>
    );
  }

  const max = Math.max(...stats.categories.map((c) => c.total), 1);
  return (
    <ul className="space-y-2">
      {stats.categories.map((c) => {
        const pct = stats.totalExpense > 0 ? Math.round((c.total / stats.totalExpense) * 100) : 0;
        return (
          <li
            key={c.category}
            className="rounded-2xl bg-surface shadow-card p-4"
            title={`${c.category}：NT$ ${money(c.total)}，${c.count} 筆，佔 ${pct}%`}
          >
            <div className="flex items-center gap-3">
              <span className="text-xl">{CATEGORY_ICON[c.category] ?? "📦"}</span>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="font-medium">
                    {c.category}
                    <span className="ml-2 text-xs font-normal text-ink-2">{c.count} 筆</span>
                  </p>
                  <p className="font-semibold tabular-nums">
                    {money(c.total)}
                    <span className="ml-1.5 text-xs font-normal text-ink-2">{pct}%</span>
                  </p>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded bg-fill">
                  <div className="h-full rounded bg-accent" style={{ width: `${Math.max((c.total / max) * 100, 2)}%` }} />
                </div>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/* ================= Small parts ================= */

function PeriodSwitcher({ label, step, onStep }: { label: string; step: number; onStep: (n: number) => void }) {
  const unit = step === 12 ? "年" : "個月";
  return (
    <div className="flex items-center gap-1 pb-0.5">
      <button onClick={() => onStep(-step)} aria-label={`上${unit}`} className="flex h-8 w-8 items-center justify-center rounded-full text-lg text-ink-2 active:bg-fill">
        ‹
      </button>
      <p className="min-w-[5.5rem] text-center text-sm font-medium text-ink">{label}</p>
      <button onClick={() => onStep(step)} aria-label={`下${unit}`} className="flex h-8 w-8 items-center justify-center rounded-full text-lg text-ink-2 active:bg-fill">
        ›
      </button>
    </div>
  );
}

function RecorderTag({ recorder, isMe }: { recorder: Item["recordedBy"]; isMe: boolean }) {
  const name = recorder?.name ?? "未知";
  return (
    <span
      className={`flex max-w-[7rem] items-center gap-1 rounded-full px-1.5 py-0.5 text-[11px] ${
        isMe ? "bg-accent-soft text-accent-strong" : "bg-fill text-ink-2"
      }`}
      title={`由 ${name} 記帳`}
    >
      <span
        className={`flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full text-[8px] font-bold ${
          isMe ? "bg-accent text-white" : "bg-ink-3 text-white"
        }`}
      >
        {name.slice(0, 1).toUpperCase()}
      </span>
      <span className="truncate">{isMe ? "我" : name}</span>
    </span>
  );
}

function UserMenu({ user }: { user: AppUser }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  async function logout() {
    setLoggingOut(true);
    await fetch("/api/auth/logout", { method: "POST" });
    router.refresh();
  }

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-label="帳號選單"
        className="flex h-9 w-9 items-center justify-center rounded-full bg-ink text-sm font-semibold text-white shadow-card active:opacity-80"
      >
        {user.name.slice(0, 1).toUpperCase()}
      </button>
      {open && (
        <>
          <button aria-label="關閉選單" className="fixed inset-0 z-40 cursor-default" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-11 z-50 w-56 rounded-2xl bg-surface p-2 shadow-float ring-1 ring-line">
            <div className="px-3 py-2">
              <p className="truncate font-medium">{user.name}</p>
              <p className="truncate text-xs text-ink-2">{user.email}</p>
              <p className="mt-1.5 inline-block rounded-full bg-fill px-2 py-0.5 text-[11px] text-ink-2">
                {user.role === "admin" ? "管理員" : "成員"}
              </p>
            </div>
            <button
              onClick={logout}
              disabled={loggingOut}
              className="mt-1 w-full rounded-xl px-3 py-2.5 text-left text-sm text-red-600 active:bg-fill disabled:opacity-50"
            >
              {loggingOut ? "登出中…" : "登出"}
            </button>
          </div>
        </>
      )}
    </div>
  );
}

function TabButton({ active, onClick, label, icon }: { active: boolean; onClick: () => void; label: string; icon: "list" | "chart" }) {
  return (
    <button onClick={onClick} className={`flex flex-col items-center gap-0.5 py-2 text-[11px] transition ${active ? "text-ink" : "text-ink-3"}`}>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        {icon === "list" ? (
          <path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01" />
        ) : (
          <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
        )}
      </svg>
      {label}
    </button>
  );
}
