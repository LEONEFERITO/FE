/**
 * 관리자 콘솔(대시보드 · 통계 · 공지 · FAQ · 진열 순서) + 손님용 공지 · FAQ 읽기.
 * 요청 규칙은 lib/shop.ts 와 같다 — 쿠키 세션, CSRF, 서버 문구.
 */
import { apiRequest as request } from "@/lib/shop";
import type { Category } from "@/types/product";

// ── 대시보드 ────────────────────────────────────────────────

export interface Day {
  date: string;
  orders: number;
  salesKrw: number;
}

export interface Dashboard {
  /** PAID · IN_PRODUCTION · SHIPPED · RETURN_REQUESTED · RETURN_APPROVED · RETURN_COLLECTED */
  todo: Record<string, number>;
  today: Day;
  /** 최근 14일, 오래된 날부터 */
  days: Day[];
  recent: { orderNumber: string; orderName: string; status: string; totalAmountKrw: number; recipientName: string; paidAt: string }[];
  publishedProducts: number;
  draftProducts: number;
}

export const dashboard = () => request<Dashboard>("GET", "/api/admin/dashboard");

// ── 사이즈별 판매 ───────────────────────────────────────────

export interface SizeRow {
  size: string;
  sold: number;
  returned: number;
  exchangedOut: number;
  exchangedIn: number;
  /** 손님에게 남은 수 = 판매 − 반품 − 교환 나감 + 교환 들어옴 */
  kept: number;
}

export interface SizeStats {
  days: number;
  products: { productId: string; productName: string; sold: number; kept: number; sizes: SizeRow[] }[];
}

export const sizeStats = (days: number) => request<SizeStats>("GET", `/api/admin/stats/sizes?days=${days}`);

// ── 주문 · 매출 (2026-12-07) ────────────────────────────────

/**
 * 서버 AdminInsightService.SalesStats. 날짜는 한국 날짜(yyyy-MM-dd), 결제 시각 기준. 빈 날도 0 으로 채워 온다.
 * orders = 결제된 주문 수(취소 제외) · paidKrw = 결제 금액(취소된 주문 포함) · refundedKrw = 환불(취소 · 반품) ·
 * salesKrw = 결제 − 환불. 환불은 그 주문을 결제한 날에서 뺀다.
 */
export interface SalesDay {
  date: string;
  orders: number;
  paidKrw: number;
  refundedKrw: number;
  salesKrw: number;
}

export interface SalesGroup {
  key: string;
  orders: number;
  salesKrw: number;
}

export interface SalesStats {
  from: string;
  to: string;
  /** cancelled — 결제 뒤 취소된 주문 수(orders 에는 없다) */
  totals: { orders: number; cancelled: number; paidKrw: number; refundedKrw: number; salesKrw: number };
  daily: SalesDay[];
  /** 판매 금액 많은 순 10개 — 취소 제외, 교환 · 반품 전, 배송비 제외 */
  products: { productId: string; productName: string; quantity: number; amountKrw: number }[];
  /** 지금 상태 — PAID · IN_PRODUCTION · SHIPPED · DELIVERED · CANCELLED (없는 상태는 빠진다) */
  statuses: SalesGroup[];
  /** 결제 수단 — 카드 · 네이버페이 … (취소 제외) */
  methods: SalesGroup[];
}

export const salesStats = (from: string, to: string) =>
  request<SalesStats>("GET", `/api/admin/stats/sales?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`);

// ── 접속 통계 (서버 V51) ─────────────────────────────────────

export interface VisitCount {
  key: string;
  sessions: number;
}

/** 서버 VisitService.Stats. 날짜는 한국 날짜(yyyy-MM-dd). 빈 날 · 요일 · 시간도 0 으로 채워 온다 */
export interface VisitStats {
  from: string;
  to: string;
  /** visitors — 날마다 센 방문자의 합(하루짜리 익명 값이라 날을 넘어 같은 사람인지 모른다) · sessions — 방문 수 · pageViews — 본 페이지 수 */
  totals: { visitors: number; sessions: number; pageViews: number };
  daily: { date: string; visitors: number; sessions: number; pageViews: number }[];
  /** dow 1 월요일 … 7 일요일 */
  weekdays: { dow: number; sessions: number }[];
  hours: { hour: number; sessions: number }[];
  /** key — DIRECT · NAVER · GOOGLE · DAUM · KAKAO · INSTAGRAM · FACEBOOK · YOUTUBE · OTHER */
  sources: VisitCount[];
  /** key — 들어온 사이트 주소(예: search.naver.com) */
  referrers: VisitCount[];
  /** key — 첫 페이지 주소 */
  landings: VisitCount[];
  /** key — MOBILE · TABLET · DESKTOP */
  devices: VisitCount[];
}

export const visitStats = (from: string, to: string) =>
  request<VisitStats>("GET", `/api/admin/visit-stats?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`);

// ── 공지 ────────────────────────────────────────────────────

export interface Notice {
  id: string;
  title: string;
  body: string;
  pinned: boolean;
  published: boolean;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface NoticeInput {
  title: string;
  body: string;
  pinned: boolean;
  published: boolean;
}

export const NOTICE_LIMITS = { title: 100, body: 5000 } as const;

export const adminNotices = () => request<Notice[]>("GET", "/api/admin/notices");
export const adminNotice = (id: string) => request<Notice>("GET", `/api/admin/notices/${encodeURIComponent(id)}`);
export const createNotice = (input: NoticeInput) => request<Notice>("POST", "/api/admin/notices", input);
export const updateNotice = (id: string, input: NoticeInput) =>
  request<Notice>("PUT", `/api/admin/notices/${encodeURIComponent(id)}`, input);
export const deleteNotice = (id: string) => request<void>("DELETE", `/api/admin/notices/${encodeURIComponent(id)}`);

export interface PublicNoticePage {
  items: { id: string; title: string; pinned: boolean; publishedAt: string }[];
  page: number;
  totalPages: number;
  totalElements: number;
}

export const publicNotices = (page: number) => request<PublicNoticePage>("GET", `/api/notices?page=${page}`);
export const publicNotice = (id: string) => request<Notice>("GET", `/api/notices/${encodeURIComponent(id)}`);

// ── FAQ ────────────────────────────────────────────────────

export type FaqCategory = "ORDER" | "SIZE" | "SHIPPING";

/** QnA 화면의 칩과 같은 이름 */
export const FAQ_CATEGORY_LABEL: Record<FaqCategory, string> = {
  ORDER: "주문 · 제작",
  SIZE: "사이즈",
  SHIPPING: "배송 · 교환",
};

export interface Faq {
  id: string;
  category: FaqCategory;
  question: string;
  answer: string;
  published: boolean;
  sortOrder: number;
}

export interface FaqInput {
  category: FaqCategory;
  question: string;
  answer: string;
  published: boolean;
}

export const FAQ_LIMITS = { question: 200, answer: 3000 } as const;

export const adminFaqs = () => request<Faq[]>("GET", "/api/admin/faqs");
export const createFaq = (input: FaqInput) => request<Faq>("POST", "/api/admin/faqs", input);
export const updateFaq = (id: string, input: FaqInput) =>
  request<Faq>("PUT", `/api/admin/faqs/${encodeURIComponent(id)}`, input);
export const deleteFaq = (id: string) => request<void>("DELETE", `/api/admin/faqs/${encodeURIComponent(id)}`);
export const reorderFaqs = (ids: string[]) => request<Faq[]>("PUT", "/api/admin/faqs/order", { ids });

export const publicFaqs = () => request<Faq[]>("GET", "/api/faqs");

// ── 더맨리 렌탈 · FAQ (서버 V55, 2026-12-11) ─────────────────
// 같은 회사의 맞춤정장 사이트(더맨리) 손님 화면이 이 서버에서 읽는다. 목록 전체를 판(version)과 함께 통째로 저장한다.

/** 더맨리 손님 사이트 — 관리자 화면의 «더맨리 화면 보기» */
export const THEMANLY_SITE = "https://fe-themanly.vercel.app";

export const THEMANLY_SIZES = ["S", "M", "L", "XL", "2XL", "3XL"] as const;
export type ThemanlySize = (typeof THEMANLY_SIZES)[number];
export type ThemanlyPiece = "TOP" | "BOTTOM";
export const THEMANLY_PIECE_LABEL: Record<ThemanlyPiece, string> = { TOP: "상의", BOTTOM: "하의" };

/** 대여 불가 기간 — 그 수트의 그 조각 · 사이즈가 나가 있는 날(시작 · 끝 포함, "2026-12-23") */
export interface ThemanlyBlock {
  piece: ThemanlyPiece;
  size: ThemanlySize;
  from: string;
  to: string;
}

export interface ThemanlyRentalItem {
  name: string | null;
  image: string | null;
  blocks: ThemanlyBlock[];
}

export interface ThemanlyRental {
  items: ThemanlyRentalItem[];
  version: number;
  updatedAt: string;
}

export interface ThemanlyFaqGroup {
  title: string;
  items: { q: string; a: string }[];
}

export interface ThemanlyFaq {
  groups: ThemanlyFaqGroup[];
  version: number;
  updatedAt: string;
}

export const THEMANLY_LIMITS = { suits: 40, blocks: 300, name: 80, groups: 10, groupItems: 40, title: 60, q: 200, a: 3000 } as const;

export const themanlyRental = () => request<ThemanlyRental>("GET", "/api/admin/themanly/rental");
export const saveThemanlyRental = (version: number, items: ThemanlyRentalItem[]) =>
  request<ThemanlyRental>("PUT", "/api/admin/themanly/rental", { version, items });
export const themanlyFaq = () => request<ThemanlyFaq>("GET", "/api/admin/themanly/faq");
export const saveThemanlyFaq = (version: number, groups: ThemanlyFaqGroup[]) =>
  request<ThemanlyFaq>("PUT", "/api/admin/themanly/faq", { version, groups });

// ── 메인 WHY 구간 ───────────────────────────────────────────

export interface WhyAdminItem {
  id: string | null;
  title: string;
  body: string;
  mediaId: string | null;
  imageUrl: string | null;
}

export interface WhyAdminView {
  eyebrow: string;
  title: string;
  intro: string;
  items: WhyAdminItem[];
}

/** 서버 why_section · why_item 의 CHECK 와 같다 */
export const WHY_LIMITS = { eyebrow: 40, title: 60, intro: 400, itemTitle: 40, itemBody: 300, minItems: 2, maxItems: 5 } as const;

export const adminWhy = () => request<WhyAdminView>("GET", "/api/admin/why");
export const saveWhy = (input: { eyebrow: string; title: string; intro: string; items: { title: string; body: string; mediaId: string | null }[] }) =>
  request<WhyAdminView>("PUT", "/api/admin/why", input);

// ── 푸터 사업자 정보 ─────────────────────────────────────────

/** 서버 site_business(V31). 전자상거래법 제10조 표기 항목 — 손님 화면 푸터에 그대로 나간다. */
export interface SiteBusiness {
  companyName: string;
  representative: string;
  registrationNumber: string;
  mailOrderNumber: string;
  address: string;
  phone: string;
  email: string;
  privacyOfficer: string;
  hosting: string;
}

export const adminSiteBusiness = () => request<SiteBusiness>("GET", "/api/admin/site-business");
export const saveSiteBusiness = (input: SiteBusiness) => request<SiteBusiness>("PUT", "/api/admin/site-business", input);

/** 서버 V42 — 가이드 페이지 "제품별 제작 소요기간" 표. 1~12줄, 품목 60자 · 기간 30자 */
export interface SiteGuide {
  leadTimes: { items: string; time: string }[];
}

export const adminSiteGuide = () => request<SiteGuide>("GET", "/api/admin/site-guide");
export const saveSiteGuide = (input: SiteGuide) => request<SiteGuide>("PUT", "/api/admin/site-guide", input);

// ── 사이트 사진 칸 (매장 사진 등) ────────────────────────────

/** 서버의 SiteImageSlot 과 같은 값 (lib/siteImages.ts 의 손님용 타입과도 같다). */
export type SiteImageSlot =
  | "OFFLINE_SHOP"
  | "LINE_LEONE_1" | "LINE_LEONE_2" | "LINE_LEONE_3" | "LINE_LEONE_4" | "LINE_LEONE_5"
  | "LINE_FERITO_1" | "LINE_FERITO_2" | "LINE_FERITO_3" | "LINE_FERITO_4" | "LINE_FERITO_5"
  | "MAIN_LINE_LEONE" | "MAIN_LINE_FERITO"
  | "LOOKBOOK_LEONE_1" | "LOOKBOOK_LEONE_2" | "LOOKBOOK_FERITO_1" | "LOOKBOOK_FERITO_2"
  | "BRAND_HERO" | "BRAND_PHOTO_1" | "BRAND_PHOTO_2" | "BRAND_PHOTO_3" | "BRAND_IMPRESSION"
  | "AUTH_PANEL";

export interface SiteImageAdminView {
  slot: SiteImageSlot;
  mediaId: string | null;
  imageUrl: string | null;
  alt: string;
}

/** 서버 site_image.alt 의 CHECK 와 같다 */
export const SITE_IMAGE_LIMITS = { alt: 200 } as const;

export const adminSiteImages = () => request<SiteImageAdminView[]>("GET", "/api/admin/site-images");
/** mediaId 가 null 이면 사진을 비운다 — 손님 화면은 기본 사진으로 돌아간다. */
export const saveSiteImage = (slot: SiteImageSlot, input: { mediaId: string | null; alt: string }) =>
  request<SiteImageAdminView>("PUT", `/api/admin/site-images/${slot}`, input);

// ── 메인 배너 목록 (서버 hero_banner, V25) ────────────────────

/** PRODUCT 누끼 · 상품 정보 가져오기 · CUSTOM 누끼 · 직접 등록 · IMAGE 이미지 한 장(화면 전체) · VIDEO 영상(화면 전체, V29) */
export type HeroBannerKind = "PRODUCT" | "CUSTOM" | "IMAGE" | "VIDEO";

export interface HeroBannerPhoto {
  mediaId: string;
  url: string;
  alt: string;
}

export interface HeroBannerAdmin {
  id: string;
  kind: HeroBannerKind;
  productId: string | null;
  productSlug: string | null;
  eyebrow: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  ctaUrl: string;
  /** 버튼을 내보내는가 (서버 V35). 끄면 글자 · 주소는 보관만 */
  ctaEnabled: boolean;
  /** PC 글자 크기 px (서버 V37). null 이면 기본 크기 */
  eyebrowPx: number | null;
  titlePx: number | null;
  subtitlePx: number | null;
  figure: HeroBannerPhoto | null;
  frameLeft: HeroBannerPhoto | null;
  frameRight: HeroBannerPhoto | null;
  /** 이미지 한 장의 휴대폰용 세로 사진 · 영상의 휴대폰 영상 */
  mobile: HeroBannerPhoto | null;
  /** 영상 배너의 첫 장면 사진 (PC · 휴대폰) */
  poster: HeroBannerPhoto | null;
  mobilePoster: HeroBannerPhoto | null;
  /** 관리자가 켜 두었는가 */
  visible: boolean;
  /** 손님 화면에 실제로 나가는가 — 켜 두었고 상품이 공개 중이거나 인물 사진이 있다 */
  shown: boolean;
  updatedAt: string;
}

export interface HeroBannerInput {
  kind: HeroBannerKind;
  productId: string | null;
  eyebrow: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  ctaUrl: string;
  /** 버튼을 내보내는가 (서버 V35). 끄면 글자 · 주소는 보관만 */
  ctaEnabled: boolean;
  /** PC 글자 크기 px (서버 V37). null 이면 기본 크기 */
  eyebrowPx: number | null;
  titlePx: number | null;
  subtitlePx: number | null;
  figure: { mediaId: string; alt: string } | null;
  frameLeft: { mediaId: string; alt: string } | null;
  frameRight: { mediaId: string; alt: string } | null;
  mobile: { mediaId: string; alt: string } | null;
  poster: { mediaId: string; alt: string } | null;
  mobilePoster: { mediaId: string; alt: string } | null;
  visible: boolean;
}

/** 서버 hero_banner 의 CHECK 와 같다 */
export const HERO_LIMITS = { eyebrow: 40, title: 60, subtitle: 150, ctaLabel: 20, ctaUrl: 300, alt: 200 } as const;
/** PC 글자 크기 px 범위 — 서버 V37 CHECK · BannerInput @Min/@Max 와 같다 */
export const HERO_SIZE = {
  eyebrow: { min: 10, max: 40 },
  title: { min: 24, max: 120 },
  subtitle: { min: 12, max: 40 },
} as const;
/** 서버 SiteImageService.MAX_BANNERS 와 같다 */
export const MAX_HERO_BANNERS = 10;
/** 서버와 같은 규칙: 비우거나, 사이트 안 주소(/…, // 는 안 됨) 또는 https 주소 */
export const HERO_CTA_URL = /^$|^\/(?!\/)\S*$|^https:\/\/\S+$/;

export const adminHeroBanners = () => request<HeroBannerAdmin[]>("GET", "/api/admin/hero-banners");
export const createHeroBanner = (input: HeroBannerInput) =>
  request<HeroBannerAdmin>("POST", "/api/admin/hero-banners", input);
export const updateHeroBanner = (id: string, input: HeroBannerInput) =>
  request<HeroBannerAdmin>("PUT", `/api/admin/hero-banners/${encodeURIComponent(id)}`, input);
export const deleteHeroBanner = (id: string) =>
  request<void>("DELETE", `/api/admin/hero-banners/${encodeURIComponent(id)}`);
/** 지금 있는 배너 전부의 id 를 보여 줄 순서대로. 그 사이 목록이 바뀌었으면 409 — 다시 불러온다. */
export const reorderHeroBanners = (ids: string[]) =>
  request<HeroBannerAdmin[]>("PUT", "/api/admin/hero-banners/order", { ids });

// ── 분류 메뉴 순서 (서버 category_order, V27) ─────────────────

/** 분류 전부를 앞에서부터. 헤더 · 모바일 메뉴 · 제품 목록 필터가 이 순서다 */
export const adminCategoryOrder = () =>
  request<{ categories: Category[] }>("GET", "/api/admin/products/category-order");
/** 분류 전부를 한 번씩 담아야 한다(빠지거나 겹치면 409). 저장하면 손님 화면을 다시 만든다 */
export const saveCategoryOrder = (categories: Category[]) =>
  request<void>("PUT", "/api/admin/products/category-order", { categories });

// ── 진열 순서 (메인 구성) ────────────────────────────────────

/** 공개 상품 id 를 보여 줄 순서대로. 지금 공개 상품 전부여야 한다(아니면 409 — 다시 불러온다). */
export const reorderProducts = (ids: string[]) => request<void>("PUT", "/api/admin/products/order", { ids });

// ── 표시 ────────────────────────────────────────────────────

const DAY = new Intl.DateTimeFormat("ko-KR", { year: "numeric", month: "2-digit", day: "2-digit" });
export const day = (iso: string | null) => (iso ? DAY.format(new Date(iso)) : "—");
