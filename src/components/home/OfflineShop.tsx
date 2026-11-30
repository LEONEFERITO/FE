import { ArrowRight } from "@phosphor-icons/react/dist/ssr";

import { Logo } from "@/components/brand/Logo";
import { KAKAO_CHANNEL, OFFLINE_SHOP } from "@/data/business";

/**
 * 메인 여섯째 화면 — OFFLINE SHOP (2026-10-05 고객 디자인 가이드).
 *
 * 시안은 기존 몰(leoneferito.kr)의 OFFLINE SHOP 구간 캡처다: 왼쪽 사진 위에 제목, 오른쪽에 주소와 운영시간,
 * 그 아래 버튼. 구성을 그대로 따른다. 문구는 data/business.ts 의 OFFLINE_SHOP — 받은 그대로다.
 *
 * ── 각진 직사각형이다 ───────────────────────────────────
 * 이 사이트의 카드는 대부분 모서리가 둥글지만 이 구간은 **모서리를 굴리지 않는다** — 고객이 시안처럼
 * "직사각형으로 각지게" 를 따로 요청했다(2026-10-05). 판도 버튼도 직각이다. 여기에 rounded 를 다시 붙이지 않는다.
 *
 * ── 사진 ───────────────────────────────────────────────
 * 관리자가 올린다(/admin/display/offline — 서버의 site_image OFFLINE_SHOP 칸). 올리기 전에는 `image` 로
 * 기본 사진(테일러링 컷)이 온다. 둘 다 없으면 버건디 면만 남는다 — 깨진 이미지는 나가지 않는다.
 * TODO(고객확인) 매장 사진 · 지도 링크.
 *
 * ── 버튼 ───────────────────────────────────────────────
 * 시안의 VIEW MORE 는 기존 몰에서 매장 안내로 갔다. 지도 링크를 아직 받지 못해(mapUrl = null) 지금은
 * "방문 문의" 가 카카오톡 채널로 간다 — 눌러서 갈 곳이 실제로 있는 유일한 길이다. 지도 링크가 오면
 * VIEW MORE 가 그 앞에 생긴다.
 *
 * ── 지도 (map) ─────────────────────────────────────────
 * 브랜드 페이지(ABOUT) 맨 끝은 사진 대신 지도 이미지를 둔다 (2026-10-06 요청).
 * 고객이 고른 구글 지도 캡처(public/brand/offline-map.webp) — 영통역과 매장이 한 장에 보이는 범위다.
 * 움직이는 지도(임베드)는 핀을 늘 가운데 둬서 좁은 화면에서 역이 잘렸다. 그래서 고정 이미지로 둔다.
 * 이미지 전체가 "구글 지도에서 보기" 링크다 — 길찾기는 거기서 한다 (OFFLINE_SHOP.mapQuery).
 *
 * 왼쪽 끝 역과 오른쪽 핀이 둘 다 남아야 해서, 가로가 넉넉하지 않은 폭(lg 미만)에서는 잘라 맞추지 않고
 * 원본 비율 그대로 위에 쌓는다. 1200px 이상은 지도 칸을 넓혀(3:2) 거의 원본 비율로 둔다(1024 에서 나란히 두면 둘 다 잘렸다).
 * 제목 뒤 가림막은 왼쪽 아래 모서리에만 깐다 — 오른쪽 아래의 핀을 덮지 않는다.
 * TODO 캡처가 897px 이라 큰 화면에서 조금 흐리다 — 고해상도로 다시 캡처하면 같은 파일명으로 바꾼다.
 *
 * ── 메인의 안내 상자 (2026-10-07 고객 요청 — 기존 몰 캡처 "그냥 이렇게") ──
 * 구간 바탕은 흰색(page.tsx), 오른쪽 상자는 베이지(#F7F1EA — 사이트의 크림, 같은 날 회색에서 바꿈), 제목은 진한 글자 · 본문은 회색.
 * 버튼은 캡처의 갈색 VIEW MORE 하나 — 구글 지도에서 매장 위치를 연다(브랜드 페이지 지도와 같은 주소).
 * 흰 글자 대비 7.4:1. 같은 날 검정 상자 · 금색 글자를 잠깐 썼다가 이 모양으로 되돌렸다.
 * 브랜드 페이지의 지도판은 요청 범위가 아니라 그대로 둔다(지도 자체가 링크라 버튼은 방문 문의).
 *
 * ── 2026-10-17 디자이너 요청 — 메인의 이 구간은 검정 ──
 * page.tsx 가 on-black 으로 감싼다: 바탕 검정, 글자는 크림 · 보조 토큰. 오른쪽 상자의 베이지 면은 없앴고,
 * 버튼은 시안대로 골드 테두리 알약 "지도보기 →"(구글 지도). 브랜드 페이지의 지도판(map)은 그대로다.
 */
export function OfflineShop({
  image = null,
  alt,
  map = false,
}: {
  image?: string | null;
  alt?: string | null;
  /** 사진 대신 고정 지도 이미지 (누르면 구글 지도) */
  map?: boolean;
}) {
  const q = encodeURIComponent(OFFLINE_SHOP.mapQuery);
  // 지도 주소 — 네이버 지도를 받았으면 그것(2026-10-20), 없으면 구글 지도 검색
  const mapHref = OFFLINE_SHOP.mapUrl ?? `https://www.google.com/maps/search/?api=1&query=${q}`;
  const mapNote = OFFLINE_SHOP.mapUrl ? "네이버 지도" : "구글 지도";
  return (
    <section
      id="offline-shop"
      aria-labelledby="offline-heading"
      // 지도판은 화면 끝까지 채운다 — 가운데 떠 있는 블록이 아니라 페이지의 마지막 면이다 (2026-10-06 요청)
      className={map ? "w-full" : "mx-auto max-w-[1320px] px-5 py-24 md:px-15 md:py-32"}
    >
      <div
        className={`grid ${map ? "bg-surface" : ""} ${
          map ? "min-[1200px]:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]" : "md:grid-cols-[minmax(0,11fr)_minmax(0,14fr)]"
        }`}
      >
        {/* 사진 면은 버건디 — 토큰을 뒤집지 않는 면이다(globals.css .on-cream 주석). 글자는 고정 크림 */}
        {/*
          메인 사진 칸(map 아님): 폰에서는 사진 **원래 비율** 그대로 — 4:3 로 잘랐더니 단체 사진의 양 끝 사람이 잘렸다
          (2026-11-10 디자이너 "PC 는 잘 보이는데 모바일에서는 잘려 보입니다"). 사진이 없을 때만 4:3 자리를 잡는다.
          PC(md 이상)는 전처럼 오른쪽 글 높이에 맞춰 채운다(cover).
        */}
        <div
          className={`bg-velvet relative overflow-hidden ${
            map
              ? "aspect-[897/594] min-[1200px]:aspect-auto min-[1200px]:min-h-[600px]"
              : `${image ? "" : "aspect-[4/3]"} md:aspect-auto md:min-h-[520px]`
          }`}
        >
          {map && (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/brand/offline-map.webp"
                alt={`${OFFLINE_SHOP.name} 위치 지도 — 영통역에서 매영로 방향, 매영로425번길 1`}
                width={897}
                height={594}
                loading="lazy"
                className="absolute inset-0 h-full w-full object-cover object-[45%_50%]"
              />
              <span className="pointer-events-none absolute right-2 top-2 z-20 bg-white/80 px-1.5 text-[10px] text-[#444]">
                지도 © Google
              </span>
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${q}`}
                target="_blank"
                rel="noopener noreferrer"
                className="absolute inset-0 z-10"
              >
                <span className="sr-only">구글 지도에서 {OFFLINE_SHOP.name} 위치 보기 (새 창)</span>
              </a>
            </>
          )}
          {!map && image && (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={image}
              // 사진의 뜻은 옆의 글자(주소 · 운영시간)가 전한다. 관리자가 설명을 적었을 때만 읽힌다.
              alt={alt ?? ""}
              loading="lazy"
              // 폰: 흐름 안에서 원래 비율(칸 높이가 사진을 따라간다) · PC: 칸을 꽉 채운다
              className="block h-auto w-full md:absolute md:inset-0 md:h-full md:object-cover"
            />
          )}
          {/* 제목 자리를 눌러 준다 — 사진이 밝아도 왼쪽 아래 글자가 읽힌다 */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20"
            style={{
              background: map
                ? "radial-gradient(ellipse 70% 55% at 0% 100%, rgba(40,6,12,0.9) 0%, rgba(40,6,12,0.55) 45%, rgba(40,6,12,0) 100%)"
                : "linear-gradient(to top, rgba(40,6,12,0.86) 0%, rgba(40,6,12,0.18) 52%, rgba(40,6,12,0) 100%)",
            }}
          />
          <h2
            id="offline-heading"
            className="font-display tracking-display pointer-events-none absolute bottom-7 left-7 z-20 text-3xl text-[#F7F1EA] md:bottom-12 md:left-12 md:text-4xl"
          >
            OFFLINE SHOP
          </h2>
        </div>

        {/*
          메인(map 아님): 2026-10-20 디자이너 목업 — 위에 로고, 주소 · 운영시간은 **사진 아래선에 맞춰** 아래로 붙인다(justify-between).
          지도판(map)은 전처럼 세로 가운데.
        */}
        <div
          className={`flex flex-col gap-10 ${
            map ? "justify-center p-7 md:p-16 min-[1200px]:px-20" : "justify-between pt-8 md:pt-2 md:pl-14 md:pb-0"
          }`}
        >
          {!map && (
            <div className="text-accent-deep">
              <Logo width={240} label="LEONE FERITO" />
            </div>
          )}
          {/* 주소 · 운영시간 + 지도보기는 한 묶음 — 버튼이 글자에서 떨어져 혼자 아래에 뜨지 않게(2026-10-20 "버튼 정렬") */}
          <div className="flex flex-col gap-8">
          <dl className="flex flex-col gap-9">
            <div>
              <dt className="text-primary text-sm font-semibold">주소</dt>
              <dd className="text-secondary mt-2 text-sm leading-relaxed">{OFFLINE_SHOP.address}</dd>
            </div>
            <div>
              <dt className="text-primary text-sm font-semibold">운영시간</dt>
              <dd className="text-secondary mt-2 flex flex-col gap-1 text-sm leading-relaxed">
                <span>운영일 : {OFFLINE_SHOP.openDays}</span>
                <span>휴무일 : {OFFLINE_SHOP.closedDays}</span>
                <span>{OFFLINE_SHOP.weekdayHours}</span>
                <span>{OFFLINE_SHOP.weekendHours}</span>
                <span>{OFFLINE_SHOP.breakTime}</span>
              </dd>
            </div>
          </dl>

          {/* 메인: 시안(2026-10-17)의 골드 테두리 알약 "지도보기 →". 지도판(map) 쪽 버튼은 직각이다(머리말 "각진 직사각형이다") */}
          {!map ? (
            <div>
              <a
                href={mapHref}
                target="_blank"
                rel="noopener noreferrer"
                // 글자를 상자 정가운데에 — 높이 고정 + leading-none. 한글은 Gelasio 에 없어 고딕으로 떨어지는데, 행간이 남으면 글자가 위로 떠 보였다
                className="group border-accent text-accent hover:bg-accent-tint ease-fluid inline-flex h-11 items-center justify-center gap-2 rounded-full border px-8 font-sans text-xs leading-none transition-colors duration-500"
              >
                지도보기
                <ArrowRight
                  size={13}
                  weight="light"
                  aria-hidden="true"
                  className="ease-fluid transition-transform duration-500 group-hover:translate-x-0.5"
                />
                <span className="sr-only">({mapNote}에서 매장 위치, 새 창)</span>
              </a>
            </div>
          ) : (
            <div className="flex flex-wrap gap-3">
              {OFFLINE_SHOP.mapUrl && (
                <a
                  href={OFFLINE_SHOP.mapUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bg-accent text-on-accent hover:bg-accent-hover ease-fluid tracking-button inline-flex min-h-11 items-center px-9 text-xs transition-colors duration-500"
                >
                  VIEW MORE<span className="sr-only">(지도, 새 창)</span>
                </a>
              )}
              <a
                href={KAKAO_CHANNEL.chat}
                target="_blank"
                rel="noopener noreferrer"
                className={`ease-fluid tracking-button inline-flex min-h-11 items-center px-9 text-xs transition-colors duration-500 ${
                  OFFLINE_SHOP.mapUrl
                    ? "border-interactive text-accent hover:border-accent hover:bg-accent-tint border"
                    : "bg-accent text-on-accent hover:bg-accent-hover"
                }`}
              >
                방문 문의<span className="sr-only">(카카오톡 채널, 새 창)</span>
              </a>
            </div>
          )}
          </div>
        </div>
      </div>
    </section>
  );
}
