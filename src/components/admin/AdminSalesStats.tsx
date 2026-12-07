"use client";

import { useEffect, useState } from "react";

import { ErrorNotice } from "@/components/admin/AdminProductList";
import { Bars, Panel, RangePicker, Tile, defaultRange, num, weekdayOf, type DateRange } from "@/components/admin/StatsParts";
import { salesStats, type SalesStats } from "@/lib/console";
import { ORDER_STATUS_LABEL, SHOP_CONNECTED, ShopError, won, type OrderStatus } from "@/lib/shop";

/**
 * 주문 · 매출 (2026-12-07 고객 "날짜 · 기간을 정해 일별 매출액 · 총 매출액을 그래프와 값으로 한눈에, 접속 통계처럼
 * 최근 7 · 30 · 90일 버튼과 오른쪽 날짜 ~ 날짜").
 *
 * 위: 기간 → 숫자 넷(매출 · 주문 · 평균 주문 금액 · 환불) → 날짜별 매출 막대 → 날짜별 주문 막대 →
 * 많이 팔린 상품 · 주문 상태 · 결제 수단 → 날짜별 표(합계 줄 포함).
 *
 * 매출 = 결제 − 환불(대시보드와 같은 셈). 결제한 날(한국 시간) 기준이라, 나중에 환불해도 그 주문을 결제한 날에서 뺀다.
 */

type State = { kind: "loading" } | { kind: "error"; code: string; message: string } | { kind: "ready"; s: SalesStats };

export function AdminSalesStats() {
  const [range, setRange] = useState<DateRange>(defaultRange);
  const [state, setState] = useState<State>(
    SHOP_CONNECTED ? { kind: "loading" } : { kind: "error", code: "NOT_CONNECTED", message: "서버가 아직 연결되지 않았습니다." },
  );

  useEffect(() => {
    if (!SHOP_CONNECTED) return;
    let alive = true;
    salesStats(range.from, range.to)
      .then((s) => alive && setState({ kind: "ready", s }))
      .catch((e) => {
        if (!alive) return;
        const code = e instanceof ShopError ? (e.status === 401 ? "UNAUTHENTICATED" : e.status === 403 ? "FORBIDDEN" : e.code) : "UNKNOWN";
        setState({ kind: "error", code, message: e instanceof ShopError ? e.message : "불러오지 못했습니다." });
      });
    return () => {
      alive = false;
    };
  }, [range]);

  function change(next: DateRange) {
    setState({ kind: "loading" });
    setRange(next);
  }

  return (
    <div className="flex flex-col gap-8">
      <RangePicker range={range} onChange={change} />

      {state.kind === "loading" && <p aria-busy="true" className="text-muted text-sm">불러오는 중</p>}
      {state.kind === "error" && <ErrorNotice code={state.code} message={state.message} />}
      {state.kind === "ready" && <Report s={state.s} />}
    </div>
  );
}

/** 막대 위 최댓값 — 만 원 단위로 줄여 좁은 자리에 맞춘다(1,250,000원 → 125만원) */
const compactWon = (n: number) => (n >= 10_000 ? `${num(Math.round(n / 10_000))}만원` : won(n));
const short = (date: string) => date.slice(5).replace("-", "/");

function Report({ s }: { s: SalesStats }) {
  const t = s.totals;
  if (t.paidKrw === 0) {
    return (
      <div className="border-subtle bg-band/60 rounded-2xl border px-6 py-12 text-center">
        <p className="text-primary text-sm">이 기간에 결제된 주문이 없습니다.</p>
        <p className="text-muted text-2xs mt-2">결제를 마친 주문만 셉니다(주문서만 쓰고 떠난 주문은 빠집니다).</p>
      </div>
    );
  }
  const labelEvery = Math.ceil(s.daily.length / 10);
  const tipOf = (d: SalesStats["daily"][number]) =>
    `${short(d.date)} (${weekdayOf(d.date)}) · 매출 ${won(d.salesKrw)} · 주문 ${num(d.orders)}건${d.refundedKrw ? ` · 환불 ${won(d.refundedKrw)}` : ""}`;

  return (
    <div className="flex flex-col gap-8">
      {/* 숫자 넷 */}
      <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Tile label="매출" value={won(t.salesKrw)} hint={`결제 ${won(t.paidKrw)} − 환불 ${won(t.refundedKrw)}`} />
        <Tile label="주문" value={`${num(t.orders)}건`} hint={t.cancelled ? `결제 뒤 취소된 ${num(t.cancelled)}건은 뺐습니다` : "결제를 마친 주문"} />
        <Tile label="평균 주문 금액" value={t.orders ? won(Math.round(t.salesKrw / t.orders)) : "—"} hint="매출 ÷ 주문" />
        <Tile label="환불" value={won(t.refundedKrw)} hint="취소 · 반품으로 돌려준 금액" />
      </dl>

      <Panel title="날짜별 매출" note={`${s.from} ~ ${s.to} · 한국 시간`}>
        <Bars
          format={compactWon}
          items={s.daily.map((d, i) => ({ key: d.date, value: Math.max(0, d.salesKrw), label: i % labelEvery === 0 ? short(d.date) : "", tip: tipOf(d) }))}
        />
      </Panel>

      <Panel title="날짜별 주문" note="취소된 주문은 빼고 셉니다">
        <Bars items={s.daily.map((d, i) => ({ key: d.date, value: d.orders, label: i % labelEvery === 0 ? short(d.date) : "", tip: tipOf(d) }))} />
      </Panel>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)_minmax(0,2fr)]">
        <Panel title="많이 팔린 상품" note="판매 금액 많은 순 10개 · 배송비 제외">
          {s.products.length ? (
            <Ranks
              items={s.products.map((p) => ({ key: p.productId, label: p.productName, value: p.amountKrw, text: `${won(p.amountKrw)} · ${num(p.quantity)}개` }))}
            />
          ) : (
            <p className="text-muted text-xs">취소되지 않은 판매가 없습니다.</p>
          )}
        </Panel>
        <Panel title="주문 상태" note="이 기간 주문의 지금 상태">
          <Ranks
            items={s.statuses.map((g) => ({
              key: g.key,
              label: ORDER_STATUS_LABEL[g.key as OrderStatus] ?? g.key,
              value: g.orders,
              text: `${num(g.orders)}건`,
            }))}
          />
        </Panel>
        <Panel title="결제 수단" note="취소 제외">
          {s.methods.length ? (
            <Ranks items={s.methods.map((g) => ({ key: g.key, label: g.key, value: g.orders, text: `${num(g.orders)}건 · ${won(g.salesKrw)}` }))} />
          ) : (
            <p className="text-muted text-xs">취소되지 않은 결제가 없습니다.</p>
          )}
        </Panel>
      </div>

      <details className="border-subtle bg-surface rounded-2xl border p-6">
        <summary className="text-primary cursor-pointer text-sm font-medium">날짜별 숫자 표</summary>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[520px] text-sm">
            <thead>
              <tr className="border-subtle text-muted text-2xs border-b text-left">
                <th scope="col" className="py-2 pr-4 font-normal">날짜</th>
                <th scope="col" className="py-2 pr-4 text-right font-normal">주문</th>
                <th scope="col" className="py-2 pr-4 text-right font-normal">결제</th>
                <th scope="col" className="py-2 pr-4 text-right font-normal">환불</th>
                <th scope="col" className="py-2 text-right font-normal">매출</th>
              </tr>
            </thead>
            <tbody className="divide-subtle divide-y">
              {[...s.daily].reverse().map((d) => (
                <tr key={d.date} className={d.paidKrw === 0 ? "text-muted" : undefined}>
                  <th scope="row" className="text-primary py-2 pr-4 text-left font-normal tabular-nums">
                    {d.date} ({weekdayOf(d.date)})
                  </th>
                  <td className="py-2 pr-4 text-right tabular-nums">{num(d.orders)}</td>
                  <td className="py-2 pr-4 text-right tabular-nums">{won(d.paidKrw)}</td>
                  <td className="py-2 pr-4 text-right tabular-nums">{d.refundedKrw ? won(d.refundedKrw) : "—"}</td>
                  <td className="text-primary py-2 text-right tabular-nums">{won(d.salesKrw)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-subtle text-primary border-t font-medium">
                <th scope="row" className="py-2 pr-4 text-left">합계</th>
                <td className="py-2 pr-4 text-right tabular-nums">{num(t.orders)}</td>
                <td className="py-2 pr-4 text-right tabular-nums">{won(t.paidKrw)}</td>
                <td className="py-2 pr-4 text-right tabular-nums">{won(t.refundedKrw)}</td>
                <td className="py-2 text-right tabular-nums">{won(t.salesKrw)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </details>

      <p className="text-muted text-2xs leading-relaxed">
        매출 = 결제 − 환불입니다(대시보드와 같은 셈). 결제한 날(한국 시간) 기준이라, 나중에 취소 · 반품으로 환불해도 그 주문을 결제한 날에서 뺍니다. 결제 뒤 취소된
        주문은 결제와 환불 양쪽에 들어가 매출은 0이고, 주문 수에서는 빠집니다. 많이 팔린 상품은 교환 · 반품 전 판매 금액입니다.
      </p>
    </div>
  );
}

/** 가로 막대 목록 — 이름 · 막대 · 숫자. 막대 길이는 맨 위 항목 기준 */
function Ranks({ items }: { items: { key: string; label: string; value: number; text: string }[] }) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <ul className="flex flex-col gap-2.5">
      {items.map((i) => (
        <li key={i.key} className="grid grid-cols-[minmax(0,8rem)_minmax(0,1fr)_auto] items-center gap-3 text-sm">
          <span className="text-primary truncate" title={i.label}>{i.label}</span>
          <span aria-hidden="true" className="bg-band h-2 overflow-hidden rounded-full">
            <span className="bg-accent block h-full rounded-full" style={{ width: `${(i.value / max) * 100}%` }} />
          </span>
          <span className="text-secondary text-xs tabular-nums">{i.text}</span>
        </li>
      ))}
    </ul>
  );
}
