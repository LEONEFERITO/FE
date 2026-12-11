"use client";

import { ArrowDown, ArrowSquareOut, ArrowUp, CheckCircle, Plus, Trash, Warning, X } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import { useEffect, useState } from "react";

import { Badge } from "@/components/admin/AdminMemberList";
import { ErrorNotice } from "@/components/admin/AdminProductList";
import { ImageField } from "@/components/admin/ImageField";
import { seoulToday } from "@/components/admin/StatsParts";
import {
  THEMANLY_LIMITS,
  THEMANLY_PIECE_LABEL,
  THEMANLY_SITE,
  THEMANLY_SIZES,
  day,
  saveThemanlyFaq,
  saveThemanlyRental,
  themanlyFaq,
  themanlyRental,
  type ThemanlyBlock,
  type ThemanlyFaqGroup,
  type ThemanlyPiece,
  type ThemanlyRentalItem,
  type ThemanlySize,
} from "@/lib/console";
import { SHOP_CONNECTED, ShopError } from "@/lib/shop";

/**
 * 관리자 › 더맨리 — 더맨리(같은 회사의 맞춤정장 사이트) 렌탈 수트 · 자주 묻는 질문 (2026-12-11 고객 요청 «간략하게»).
 *
 * 더맨리 서버는 아직 없어서 이 서버(레오네)가 두 문서를 맡는다(서버 V55). 더맨리 화면은 들어올 때마다 여기서 읽는다.
 * 화면에서 마음껏 고친 뒤 «저장» 한 번 — 목록 전체가 한꺼번에 저장된다. 저장 전에는 «되돌리기» 로 처음으로 돌아간다.
 * 그 사이 다른 관리자가 먼저 저장했으면 서버가 거절한다(옛 화면으로 덮지 않게) — 새로 불러와서 다시 고친다.
 */

type Load<T> =
  | { kind: "loading" }
  | { kind: "error"; code: string; message: string }
  | { kind: "ready"; saved: T; version: number; updatedAt: string };

/** stale — 다른 관리자가 먼저 저장했다. «새로 불러오기» 를 띄운다 */
type Result = { tone: "ok" | "error"; text: string; stale?: boolean } | null;

type Doc = { version: number; updatedAt: string };

function failure(e: unknown): { code: string; message: string } {
  if (e instanceof ShopError) {
    const code = e.status === 401 ? "UNAUTHENTICATED" : e.status === 403 ? "FORBIDDEN" : e.code;
    return { code, message: e.message };
  }
  return { code: "UNKNOWN", message: "불러오지 못했습니다." };
}

/** 문서 하나 — 불러오기 · 고친 사본 · 저장. 렌탈과 FAQ 가 같이 쓴다 */
function useThemanlyDoc<D extends Doc, T>(load: () => Promise<D>, pick: (doc: D) => T, save: (version: number, value: T) => Promise<D>) {
  const [state, setState] = useState<Load<T>>(
    SHOP_CONNECTED ? { kind: "loading" } : { kind: "error", code: "NOT_CONNECTED", message: "서버가 아직 연결되지 않았습니다." },
  );
  const [draft, setDraft] = useState<T | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result>(null);

  async function reload() {
    try {
      const doc = await load();
      const value = pick(doc);
      setState({ kind: "ready", saved: value, version: doc.version, updatedAt: doc.updatedAt });
      setDraft(value);
      setResult(null);
    } catch (e) {
      setState({ kind: "error", ...failure(e) });
    }
  }

  useEffect(() => {
    if (!SHOP_CONNECTED) return;
    let alive = true;
    load()
      .then((doc) => {
        if (!alive) return;
        const value = pick(doc);
        setState({ kind: "ready", saved: value, version: doc.version, updatedAt: doc.updatedAt });
        setDraft(value);
      })
      .catch((e) => alive && setState({ kind: "error", ...failure(e) }));
    return () => {
      alive = false;
    };
    // 처음 한 번만 — load · pick 은 화면마다 고정된 함수다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const dirty = state.kind === "ready" && draft !== null && JSON.stringify(draft) !== JSON.stringify(state.saved);

  // 저장하지 않고 떠나려 하면 브라우저가 한 번 묻는다
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  async function commit(problem: string | null) {
    if (state.kind !== "ready" || draft === null) return;
    setResult(null);
    if (problem) {
      setResult({ tone: "error", text: problem });
      return;
    }
    setBusy(true);
    try {
      const doc = await save(state.version, draft);
      const value = pick(doc);
      setState({ kind: "ready", saved: value, version: doc.version, updatedAt: doc.updatedAt });
      setDraft(value);
      setResult({ tone: "ok", text: "저장했습니다. 더맨리 화면을 새로고침하면 바로 보입니다." });
    } catch (e) {
      const stale = e instanceof ShopError && e.code === "STALE_VERSION";
      setResult({ tone: "error", text: e instanceof ShopError ? e.message : "저장하지 못했습니다.", stale });
    } finally {
      setBusy(false);
    }
  }

  function reset() {
    if (state.kind === "ready") setDraft(state.saved);
    setResult(null);
  }

  return { state, draft, setDraft, dirty, busy, result, commit, reset, reload };
}

// ── 공통 조각 ───────────────────────────────────────────────

export function ThemanlyTabs({ current }: { current: "rental" | "faq" }) {
  const tabs = [
    { key: "rental", href: "/admin/themanly/rental/", label: "렌탈 수트", site: "/rental/" },
    { key: "faq", href: "/admin/themanly/faq/", label: "자주 묻는 질문", site: "/contact/" },
  ] as const;
  const site = tabs.find((t) => t.key === current)!.site;
  return (
    <div className="border-subtle mb-8 flex flex-wrap items-end justify-between gap-x-6 gap-y-2 border-b">
      <nav aria-label="더맨리 관리 항목" className="flex gap-6">
        {tabs.map((t) => {
          const on = t.key === current;
          return (
            <Link
              key={t.key}
              href={t.href}
              aria-current={on ? "page" : undefined}
              className={`ease-fluid -mb-px inline-flex min-h-11 items-center border-b-2 text-sm transition-colors duration-300 ${
                on ? "border-accent text-primary font-medium" : "text-secondary hover:text-primary border-transparent"
              }`}
            >
              {t.label}
            </Link>
          );
        })}
      </nav>
      <a
        href={`${THEMANLY_SITE}${site}`}
        target="_blank"
        rel="noopener noreferrer"
        className="text-secondary hover:text-accent text-2xs mb-2 inline-flex min-h-11 items-center gap-1.5"
      >
        더맨리 화면 보기
        <ArrowSquareOut size={13} weight="light" aria-hidden="true" />
        <span className="sr-only">(새 창)</span>
      </a>
    </div>
  );
}

/** 아래에 붙어 따라오는 저장 띠 — 바뀐 것이 있을 때만 버튼이 살아난다 */
function SaveBar({ dirty, busy, result, updatedAt, onSave, onReset, onReload }: {
  dirty: boolean;
  busy: boolean;
  result: Result;
  updatedAt: string;
  onSave: () => void;
  onReset: () => void;
  onReload: () => void;
}) {
  return (
    <div className="border-subtle bg-page/95 sticky bottom-0 z-10 -mx-5 mt-10 flex flex-wrap items-center gap-3 border-t px-5 py-3 backdrop-blur">
      <button
        type="button"
        onClick={onSave}
        disabled={!dirty || busy}
        className="bg-accent text-on-accent hover:bg-accent-hover ease-fluid inline-flex min-h-12 items-center rounded-full px-7 text-sm transition-colors duration-300 disabled:opacity-50"
      >
        {busy ? "저장하는 중" : "저장"}
      </button>
      {dirty && !busy && (
        <button type="button" onClick={onReset} className="text-muted hover:text-primary min-h-11 text-xs underline underline-offset-4">
          되돌리기
        </button>
      )}
      <div aria-live="polite" className="min-w-0 flex-1">
        {result ? (
          <p className={`text-2xs flex gap-1.5 leading-relaxed ${result.tone === "ok" ? "text-success" : "text-error"}`}>
            {result.tone === "ok"
              ? <CheckCircle size={14} weight="light" aria-hidden="true" className="mt-px shrink-0" />
              : <Warning size={14} weight="light" aria-hidden="true" className="mt-px shrink-0" />}
            <span>{result.text}</span>
            {result.stale && (
              <button type="button" onClick={onReload} className="text-accent ml-1 underline underline-offset-4">
                새로 불러오기 (지금 고친 것은 사라집니다)
              </button>
            )}
          </p>
        ) : (
          <p className="text-muted text-2xs">{dirty ? "저장하지 않은 변경이 있습니다." : `마지막 저장 ${day(updatedAt)}`}</p>
        )}
      </div>
    </div>
  );
}

function MoveButtons({ label, index, count, onMove }: { label: string; index: number; count: number; onMove: (to: number) => void }) {
  const btn = "text-secondary hover:text-accent inline-flex h-11 w-11 items-center justify-center disabled:opacity-30";
  return (
    <span className="inline-flex">
      <button type="button" aria-label={`${label} 앞으로`} disabled={index === 0} onClick={() => onMove(index - 1)} className={btn}>
        <ArrowUp size={15} weight="light" aria-hidden="true" />
      </button>
      <button type="button" aria-label={`${label} 뒤로`} disabled={index === count - 1} onClick={() => onMove(index + 1)} className={btn}>
        <ArrowDown size={15} weight="light" aria-hidden="true" />
      </button>
    </span>
  );
}

function moveItem<T>(list: T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length) return list;
  const next = [...list];
  const [it] = next.splice(from, 1);
  next.splice(to, 0, it);
  return next;
}

const field = "border-interactive focus-visible:border-accent text-primary rounded-xl border bg-transparent px-3 text-sm";

// ── 렌탈 수트 ───────────────────────────────────────────────

export function AdminThemanlyRental() {
  const doc = useThemanlyDoc(themanlyRental, (d) => d.items, saveThemanlyRental);
  const today = seoulToday();

  if (doc.state.kind === "loading") return <p aria-busy="true" className="text-muted text-sm">불러오는 중</p>;
  if (doc.state.kind === "error") return <ErrorNotice code={doc.state.code} message={doc.state.message} />;
  const items = doc.draft ?? [];
  const set = (next: ThemanlyRentalItem[]) => doc.setDraft(next);
  const patch = (i: number, p: Partial<ThemanlyRentalItem>) => set(items.map((it, j) => (j === i ? { ...it, ...p } : it)));

  function problem(): string | null {
    for (const [i, it] of items.entries()) {
      for (const b of it.blocks) {
        if (!b.from || !b.to) return `${it.name || `${i + 1}번 수트`}: 대여 불가 기간의 날짜를 모두 골라 주세요.`;
        if (b.to < b.from) return `${it.name || `${i + 1}번 수트`}: 끝나는 날이 시작하는 날보다 앞입니다.`;
      }
    }
    return null;
  }

  return (
    <div>
      <ul className="flex flex-col gap-5">
        {items.map((item, i) => (
          <SuitEditor
            key={i}
            index={i}
            count={items.length}
            item={item}
            today={today}
            onChange={(p) => patch(i, p)}
            onMove={(to) => set(moveItem(items, i, to))}
            onRemove={() => set(items.filter((_, j) => j !== i))}
          />
        ))}
      </ul>

      <button
        type="button"
        disabled={items.length >= THEMANLY_LIMITS.suits}
        onClick={() => set([...items, { name: null, image: null, blocks: [] }])}
        className="border-interactive text-primary hover:border-accent hover:text-accent ease-fluid mt-6 inline-flex min-h-12 items-center gap-2 rounded-full border px-6 text-sm transition-colors duration-300 disabled:opacity-50"
      >
        <Plus size={15} weight="light" aria-hidden="true" />
        수트 칸 추가
      </button>

      <SaveBar
        dirty={doc.dirty}
        busy={doc.busy}
        result={doc.result}
        updatedAt={doc.state.updatedAt}
        onSave={() => doc.commit(problem())}
        onReset={doc.reset}
        onReload={doc.reload}
      />
    </div>
  );
}

function SuitEditor({ index, count, item, today, onChange, onMove, onRemove }: {
  index: number;
  count: number;
  item: ThemanlyRentalItem;
  today: string;
  onChange: (p: Partial<ThemanlyRentalItem>) => void;
  onMove: (to: number) => void;
  onRemove: () => void;
}) {
  const label = item.name || `${index + 1}번 수트`;
  const past = item.blocks.filter((b) => b.to && b.to < today).length;
  const setBlocks = (blocks: ThemanlyBlock[]) => onChange({ blocks });
  const patchBlock = (j: number, p: Partial<ThemanlyBlock>) => setBlocks(item.blocks.map((b, k) => (k === j ? { ...b, ...p } : b)));
  const add = (pieces: ThemanlyPiece[]) =>
    setBlocks([...item.blocks, ...pieces.map((piece) => ({ piece, size: "M" as ThemanlySize, from: today, to: today }))]);
  const full = item.blocks.length >= THEMANLY_LIMITS.blocks;

  return (
    <li className="border-subtle bg-surface min-w-0 rounded-2xl border p-5">
      <div className="flex items-center gap-2">
        <span className="font-display text-accent text-lg">{index + 1}</span>
        <span className="text-primary min-w-0 flex-1 truncate text-sm">{label}</span>
        <MoveButtons label={label} index={index} count={count} onMove={onMove} />
        <button
          type="button"
          aria-label={`${label} 칸 지우기`}
          onClick={onRemove}
          className="text-muted hover:text-error inline-flex h-11 w-11 items-center justify-center"
        >
          <Trash size={15} weight="light" aria-hidden="true" />
        </button>
      </div>

      <div className="mt-3 grid gap-6 md:grid-cols-[minmax(0,220px)_minmax(0,1fr)]">
        <ImageField
          label="사진"
          hint="더맨리 렌탈 페이지의 수트 칸(세로 3:4). 없으면 «사진 준비 중»"
          aspect="portrait"
          value={item.image ? { mediaId: "", url: item.image, filename: item.image.split("/").pop() ?? "" } : null}
          onChange={(next) => onChange({ image: next?.url ?? null })}
        />

        <div className="flex min-w-0 flex-col gap-5">
          <div className="flex flex-col gap-2">
            <label htmlFor={`suit-${index}-name`} className="text-secondary text-2xs">제품명 (비우면 «{index + 1}번 수트»)</label>
            <input
              id={`suit-${index}-name`}
              value={item.name ?? ""}
              maxLength={THEMANLY_LIMITS.name}
              placeholder={`${index + 1}번 수트`}
              onChange={(e) => onChange({ name: e.target.value || null })}
              className={`${field} min-h-11`}
            />
          </div>

          <fieldset className="flex flex-col gap-2">
            <legend className="text-secondary text-2xs mb-2">대여 불가 기간 (시작 · 끝 날짜 포함)</legend>
            {item.blocks.length === 0 && <p className="text-muted text-2xs">없음 — 모든 사이즈를 언제든 빌릴 수 있습니다.</p>}
            {item.blocks.map((b, j) => {
              const gone = b.to && b.to < today;
              const name = `${label} 기간 ${j + 1}`;
              return (
                <div key={j} className={`flex flex-wrap items-center gap-1.5 ${gone ? "opacity-60" : ""}`}>
                  <select aria-label={`${name} 상의 · 하의`} value={b.piece} onChange={(e) => patchBlock(j, { piece: e.target.value as ThemanlyPiece })} className={`${field} min-h-10 px-2`}>
                    {(Object.keys(THEMANLY_PIECE_LABEL) as ThemanlyPiece[]).map((p) => <option key={p} value={p}>{THEMANLY_PIECE_LABEL[p]}</option>)}
                  </select>
                  <select aria-label={`${name} 사이즈`} value={b.size} onChange={(e) => patchBlock(j, { size: e.target.value as ThemanlySize })} className={`${field} min-h-10 px-2`}>
                    {THEMANLY_SIZES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                  <input type="date" aria-label={`${name} 시작`} value={b.from} onChange={(e) => patchBlock(j, { from: e.target.value })} className={`${field} min-h-10 px-2`} />
                  <span aria-hidden="true" className="text-muted text-xs">~</span>
                  <input type="date" aria-label={`${name} 끝`} value={b.to} min={b.from || undefined} onChange={(e) => patchBlock(j, { to: e.target.value })} className={`${field} min-h-10 px-2`} />
                  {gone && <Badge tone="muted">지남</Badge>}
                  <button
                    type="button"
                    aria-label={`${name} 지우기`}
                    onClick={() => setBlocks(item.blocks.filter((_, k) => k !== j))}
                    className="text-muted hover:text-error inline-flex h-10 w-10 items-center justify-center"
                  >
                    <X size={14} weight="light" aria-hidden="true" />
                  </button>
                </div>
              );
            })}
            <div className="flex flex-wrap gap-x-4 gap-y-1">
              <button type="button" disabled={full} onClick={() => add(["TOP"])} className="text-accent min-h-11 text-xs underline-offset-4 hover:underline disabled:opacity-50">
                + 기간 추가
              </button>
              <button type="button" disabled={full} onClick={() => add(["TOP", "BOTTOM"])} className="text-accent min-h-11 text-xs underline-offset-4 hover:underline disabled:opacity-50">
                + 상 · 하의 함께 추가
              </button>
              {past > 0 && (
                <button
                  type="button"
                  onClick={() => setBlocks(item.blocks.filter((b) => !(b.to && b.to < today)))}
                  className="text-muted hover:text-primary min-h-11 text-xs underline underline-offset-4"
                >
                  지난 기간 {past}개 지우기
                </button>
              )}
            </div>
          </fieldset>
        </div>
      </div>
    </li>
  );
}

// ── 자주 묻는 질문 ───────────────────────────────────────────

export function AdminThemanlyFaq() {
  const doc = useThemanlyDoc(themanlyFaq, (d) => d.groups, saveThemanlyFaq);

  if (doc.state.kind === "loading") return <p aria-busy="true" className="text-muted text-sm">불러오는 중</p>;
  if (doc.state.kind === "error") return <ErrorNotice code={doc.state.code} message={doc.state.message} />;
  const groups = doc.draft ?? [];
  const set = (next: ThemanlyFaqGroup[]) => doc.setDraft(next);
  const patchGroup = (g: number, p: Partial<ThemanlyFaqGroup>) => set(groups.map((x, i) => (i === g ? { ...x, ...p } : x)));

  function problem(): string | null {
    for (const [g, group] of groups.entries()) {
      if (!group.title.trim()) return `${g + 1}번 묶음의 제목을 넣어 주세요.`;
      for (const [i, it] of group.items.entries()) {
        if (!it.q.trim() || !it.a.trim()) return `${g + 1}. ${group.title} — ${i + 1}번 질문의 질문과 답을 모두 넣어 주세요.`;
      }
    }
    return null;
  }

  return (
    <div className="flex flex-col gap-8">
      {groups.map((group, g) => (
        <section key={g} aria-label={`${g + 1}번 묶음`} className="border-subtle bg-surface min-w-0 rounded-2xl border p-5 md:p-6">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-display text-accent text-lg">{g + 1}.</span>
            <label htmlFor={`faq-g-${g}`} className="sr-only">{g + 1}번 묶음 제목</label>
            <input
              id={`faq-g-${g}`}
              value={group.title}
              maxLength={THEMANLY_LIMITS.title}
              placeholder="묶음 제목 (예: 예약 및 방문 안내)"
              onChange={(e) => patchGroup(g, { title: e.target.value })}
              className={`${field} min-h-11 min-w-0 flex-1 font-medium`}
            />
            <MoveButtons label={`${g + 1}번 묶음`} index={g} count={groups.length} onMove={(to) => set(moveItem(groups, g, to))} />
            <button
              type="button"
              aria-label={`${g + 1}번 묶음 지우기`}
              onClick={() => set(groups.filter((_, i) => i !== g))}
              className="text-muted hover:text-error inline-flex h-11 w-11 items-center justify-center"
            >
              <Trash size={15} weight="light" aria-hidden="true" />
            </button>
          </div>

          <ol className="divide-subtle mt-4 flex flex-col divide-y">
            {group.items.map((it, i) => {
              const setItems = (items: ThemanlyFaqGroup["items"]) => patchGroup(g, { items });
              const patchItem = (p: Partial<{ q: string; a: string }>) => setItems(group.items.map((x, k) => (k === i ? { ...x, ...p } : x)));
              const name = `${g + 1}-${i + 1}번 질문`;
              return (
                <li key={i} className="flex gap-2 py-4">
                  <span aria-hidden="true" className="font-display text-primary w-5 shrink-0 pt-2.5 text-base">Q</span>
                  <div className="flex min-w-0 flex-1 flex-col gap-2">
                    <input
                      aria-label={`${name} 질문`}
                      value={it.q}
                      maxLength={THEMANLY_LIMITS.q}
                      placeholder="질문"
                      onChange={(e) => patchItem({ q: e.target.value })}
                      className={`${field} min-h-11`}
                    />
                    <textarea
                      aria-label={`${name} 답`}
                      value={it.a}
                      maxLength={THEMANLY_LIMITS.a}
                      rows={3}
                      placeholder="답"
                      onChange={(e) => patchItem({ a: e.target.value })}
                      className={`${field} py-2.5 leading-relaxed`}
                    />
                  </div>
                  <div className="flex shrink-0 flex-col items-center">
                    <MoveButtons label={name} index={i} count={group.items.length} onMove={(to) => setItems(moveItem(group.items, i, to))} />
                    <button
                      type="button"
                      aria-label={`${name} 지우기`}
                      onClick={() => setItems(group.items.filter((_, k) => k !== i))}
                      className="text-muted hover:text-error inline-flex h-11 w-11 items-center justify-center"
                    >
                      <Trash size={15} weight="light" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ol>
          <button
            type="button"
            disabled={group.items.length >= THEMANLY_LIMITS.groupItems}
            onClick={() => patchGroup(g, { items: [...group.items, { q: "", a: "" }] })}
            className="text-accent mt-1 min-h-11 text-xs underline-offset-4 hover:underline disabled:opacity-50"
          >
            + 질문 추가
          </button>
        </section>
      ))}

      <button
        type="button"
        disabled={groups.length >= THEMANLY_LIMITS.groups}
        onClick={() => set([...groups, { title: "", items: [{ q: "", a: "" }] }])}
        className="border-interactive text-primary hover:border-accent hover:text-accent ease-fluid inline-flex min-h-12 items-center gap-2 self-start rounded-full border px-6 text-sm transition-colors duration-300 disabled:opacity-50"
      >
        <Plus size={15} weight="light" aria-hidden="true" />
        묶음 추가
      </button>

      <SaveBar
        dirty={doc.dirty}
        busy={doc.busy}
        result={doc.result}
        updatedAt={doc.state.updatedAt}
        onSave={() => doc.commit(problem())}
        onReset={doc.reset}
        onReload={doc.reload}
      />
    </div>
  );
}
