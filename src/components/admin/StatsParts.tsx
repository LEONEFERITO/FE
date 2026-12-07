import type { ReactNode } from "react";

/**
 * 통계 화면들(접속 통계 · 주문 · 매출)이 같이 쓰는 조각 — 기간 고르기, 숫자 칸, 묶음 상자, 세로 막대.
 * 2026-12-07 주문 · 매출 탭을 만들며 접속 통계에서 꺼냈다. 두 화면이 같은 모양 · 같은 기간 버튼이어야 한다(고객 "접속 통계와 같이").
 */

export interface DateRange {
  from: string;
  to: string;
}

/** 한국 날짜(yyyy-MM-dd) */
export const seoulToday = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date());
export const addDays = (date: string, n: number) => {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
export const daysBetween = (a: string, b: string) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);

/** 처음 열 때 — 최근 30일 */
export const defaultRange = (): DateRange => {
  const today = seoulToday();
  return { from: addDays(today, -29), to: today };
};

export const WEEKDAY = ["월", "화", "수", "목", "금", "토", "일"];
/** "2026-12-03" → "수" */
export const weekdayOf = (date: string) => WEEKDAY[(new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7];

export const num = (n: number) => new Intl.NumberFormat("ko-KR").format(n);

const PRESETS = [
  { days: 1, label: "오늘" },
  { days: 7, label: "최근 7일" },
  { days: 30, label: "최근 30일" },
  { days: 90, label: "최근 90일" },
];

/** 기간 — 오늘 · 7일 · 30일 · 90일 버튼과 오른쪽 날짜 ~ 날짜. 거꾸로 고르면 맞춰 주고, 366일을 넘으면 시작일을 당긴다(서버 한도) */
export function RangePicker({ range, onChange }: { range: DateRange; onChange: (next: DateRange) => void }) {
  const today = seoulToday();
  const span = daysBetween(range.from, range.to) + 1;
  const preset = range.to === today ? PRESETS.find((p) => p.days === span)?.days : undefined;

  function custom(next: DateRange) {
    let { from, to } = next;
    if (!from || !to) return;
    if (from > to) [from, to] = [to, from];
    if (daysBetween(from, to) > 365) from = addDays(to, -365);
    onChange({ from, to });
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div role="group" aria-label="기간" className="flex flex-wrap gap-2">
        {PRESETS.map((p) => {
          const on = preset === p.days;
          return (
            <button
              key={p.days}
              type="button"
              aria-pressed={on}
              onClick={() => onChange({ from: addDays(today, -(p.days - 1)), to: today })}
              className={`ease-fluid inline-flex min-h-11 items-center rounded-full border px-5 text-sm transition-colors duration-300 ${
                on ? "border-accent bg-accent text-on-accent" : "border-interactive text-secondary hover:border-accent hover:text-primary"
              }`}
            >
              {p.label}
            </button>
          );
        })}
      </div>
      <span className="text-secondary flex flex-wrap items-center gap-2 text-xs sm:ml-2">
        <label className="flex items-center gap-1.5">
          <span className="sr-only">시작일</span>
          <input
            type="date"
            value={range.from}
            max={today}
            onChange={(e) => custom({ from: e.target.value, to: range.to })}
            className="text-primary border-interactive focus-visible:border-accent min-h-11 rounded-lg border bg-transparent px-2.5 text-sm tabular-nums"
          />
        </label>
        ~
        <label className="flex items-center gap-1.5">
          <span className="sr-only">종료일</span>
          <input
            type="date"
            value={range.to}
            max={today}
            onChange={(e) => custom({ from: range.from, to: e.target.value })}
            className="text-primary border-interactive focus-visible:border-accent min-h-11 rounded-lg border bg-transparent px-2.5 text-sm tabular-nums"
          />
        </label>
      </span>
    </div>
  );
}

/** 숫자 칸 — dl 안에 둔다. value 는 이미 꾸민 글(1,234 · 1,250,000원) */
export function Tile({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="border-subtle bg-surface rounded-2xl border px-5 py-4">
      <dt className="text-secondary text-xs">{label}</dt>
      <dd className="font-display text-primary mt-1 text-3xl tabular-nums">{value}</dd>
      {hint && <dd className="text-muted text-2xs mt-1">{hint}</dd>}
    </div>
  );
}

export function Panel({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section aria-label={title} className="border-subtle bg-surface flex min-w-0 flex-col gap-4 rounded-2xl border p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-primary text-sm font-medium">{title}</h2>
        {note && <p className="text-muted text-2xs">{note}</p>}
      </div>
      {children}
    </section>
  );
}

/**
 * 세로 막대 — 계열 하나. 막대 끝만 둥글게(4px), 사이 2px. 마우스 · 초점이면 위에 숫자 풍선.
 * 칸은 막대보다 넓게(칸 전체가 닿는 자리) — 가는 막대도 쉽게 짚는다. format 은 오른쪽 위 최댓값 글자(기본 1,234).
 */
export function Bars({
  items,
  format = num,
}: {
  items: { key: string; value: number; label: string; tip: string }[];
  format?: (n: number) => string;
}) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <div>
      <div className="relative flex h-40 items-end gap-[2px] border-b border-[var(--border-subtle,#E5E5E5)]">
        {/* 가로 눈금 — 최대. 옅게 */}
        <span aria-hidden="true" className="text-muted pointer-events-none absolute inset-x-0 top-0 border-t border-dashed border-current opacity-20" />
        <span aria-hidden="true" className="text-muted pointer-events-none absolute -top-4 right-0 text-[10px] tabular-nums">{format(max)}</span>
        {items.map((i) => (
          <div key={i.key} tabIndex={0} aria-label={i.tip} className="group relative flex h-full min-w-0 flex-1 items-end outline-none">
            <span
              className="bg-accent group-hover:bg-accent-hover group-focus-visible:bg-accent-hover block w-full rounded-t-[4px] transition-colors duration-200"
              style={{ height: i.value === 0 ? 0 : `max(2px, ${(i.value / max) * 100}%)` }}
            />
            <span
              role="tooltip"
              className="bg-primary text-page pointer-events-none absolute bottom-full left-1/2 z-10 mb-1.5 hidden -translate-x-1/2 rounded-md px-2 py-1 text-[11px] whitespace-nowrap group-hover:block group-focus-visible:block"
            >
              {i.tip}
            </span>
          </div>
        ))}
      </div>
      <div aria-hidden="true" className="mt-1.5 flex gap-[2px]">
        {items.map((i) => (
          <span key={i.key} className="text-muted min-w-0 flex-1 text-center text-[10px] tabular-nums whitespace-nowrap">
            {i.label}
          </span>
        ))}
      </div>
    </div>
  );
}
