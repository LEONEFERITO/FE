/**
 * 사업자 정보 — 푸터와 약관이 같은 값을 쓴다.
 *
 * 전자상거래법 제10조: 상호 · 대표자 · 주소 · 전화 · 이메일 · 사업자등록번호 ·
 * 통신판매업 신고번호 · 이용약관 · 호스트서버 소재지를 **첫 화면에** 표시해야 한다.
 * 개인정보 보호법 제30조: 개인정보처리방침을 공개해야 한다 (링크는 푸터가 건다).
 *
 * 확인 전까지 null 로 둔다 — 추측으로 채우면 틀린 법적 표기가 공개된다.
 * 필요한 값은 docs/CLIENT_QUESTIONS.md F-1 에 정리되어 있다.
 *
 * PG 심사에서 **사업자등록증과 한 글자라도 다르면** 반려된다. 받은 그대로 옮긴다.
 */

export interface BusinessInfo {
  /** 상호 (사업자등록증 그대로) */
  companyName: string | null;
  representative: string | null;
  /** 000-00-00000 */
  registrationNumber: string | null;
  /** 예) 제2026-서울강남-0000호 */
  mailOrderNumber: string | null;
  /** 반품 받는 주소가 다르면 그 주소도 함께 적는다 (소비자 불만 처리 주소) */
  address: string | null;
  phone: string | null;
  email: string | null;
  privacyOfficer: string | null;
  /** 호스트서버 소재지. 서버를 정한 뒤 우리가 채운다 (예: "Amazon Web Services (서울)") */
  hosting: string | null;
}

// 2026-10-01 고객 전달값. 사업자등록번호만 표기 형식(000-00-00000)으로 끊었고 나머지는 받은 그대로다.
// 2026-11-19 나이스페이 심사: 사업자등록증 상호는 «스토익컴퍼니» — 레오네페리토는 브랜드(몰) 이름이다.
// 푸터는 관리자 › 사업자 정보(서버)를 쓰지만 약관 · 개인정보처리방침 · 쿠키 정책은 이 값을 쓴다 — 관리자에서 상호를 바꾸면 여기도 바꾼다.
// TODO(고객확인) 주소를 사업자등록증과 대조(시·도 표기 포함 여부)
export const BUSINESS: BusinessInfo = {
  companyName: "스토익컴퍼니",
  representative: "조강현",
  registrationNumber: "881-15-02245",
  mailOrderNumber: "2024-수원영통-0059",
  address: "수원시 영통구 매영로 425번길 1 1층 더맨리",
  phone: "010-2434-7794 · 010-9291-0518",
  email: "sport0308@naver.com",
  // 2026-10-14 — 따로 지정한 사람이 없어 대표자를 보호책임자로 둔다(개인정보 보호법 시행령 제32조 ②: 소상공인은 대표자가 책임자).
  // 다른 사람을 지정하면 "이름 (직함)" 으로 바꾼다. 연락처는 위 대표 전화 · 이메일을 같이 쓴다.
  privacyOfficer: "조강현 (대표)",
  // 2026-10-12 서버 확정 — AWS Lightsail 서울 리전 한 대에 사이트 · API · DB (PG 심사 때 하단 표기를 본다)
  hosting: "Amazon Web Services (서울)",
};

/**
 * 손님 문의 창구 — 카카오톡 채널 "더맨리 (THE MANLY)". 2026-10-02 고객 전달.
 * `chat` 은 채널 1:1 채팅을 바로 연다 — 앱이 있으면 카카오톡, 없으면 웹 화면.
 */
export const KAKAO_CHANNEL = {
  name: "더맨리 (THE MANLY)",
  home: "https://pf.kakao.com/_ZiAxiX",
  chat: "https://pf.kakao.com/_ZiAxiX/chat",
} as const;

/**
 * 퀵메뉴 "전화 연결" 번호. 대표 전화가 두 개라 그중 앞 번호를 쓴다.
 * TODO(고객확인) 손님 전화를 받을 번호가 어느 쪽인지.
 */
// 2026-10-28 고객 요청으로 뒤 번호로 바꿨다(대표 전화 둘 중 010-9291-0518)
export const CALL_NUMBER = "010-9291-0518";

/** 푸터에 표시하는 순서. */
export const BUSINESS_FIELDS: { key: keyof BusinessInfo; label: string }[] = [
  { key: "companyName", label: "상호" },
  { key: "representative", label: "대표자" },
  { key: "registrationNumber", label: "사업자등록번호" },
  { key: "mailOrderNumber", label: "통신판매업 신고번호" },
  { key: "address", label: "사업장 주소" },
  { key: "phone", label: "대표 전화" },
  { key: "email", label: "이메일" },
  { key: "privacyOfficer", label: "개인정보 보호책임자" },
  { key: "hosting", label: "호스팅 서비스 제공자" },
];

/**
 * 오프라인 매장 — 메인의 OFFLINE SHOP 구간이 쓴다.
 *
 * 2026-10-05 고객 디자인 가이드에 실린 기존 몰(leoneferito.kr)의 OFFLINE SHOP 구간 캡처에서
 * 문구를 **받은 그대로** 옮겼다 ("오후 21시" 같은 표기도 고객 원문이다).
 * TODO(고객확인) 지도 링크(네이버플레이스 등) — 기존 몰의 VIEW MORE 가 가리키던 곳. 오면 버튼이 생긴다.
 */
export const OFFLINE_SHOP = {
  name: "더맨리 (THE MANLY)",
  address: "경기도 수원시 영통구 매영로 425번길 1 1층 더맨리",
  // 2026-11-30 고객 변경(더맨리 사이트와 같은 매장): 휴무 목 · 금, 평일 10–19시 · 주말 12–21시, 브레이크 16–17시
  openDays: "월요일 / 화요일 / 수요일 / 토요일 / 일요일",
  closedDays: "목요일 / 금요일",
  weekdayHours: "평일 오전 10시 ~ 오후 7시",
  weekendHours: "주말 정오 12시 ~ 오후 9시",
  breakTime: "브레이크 타임 오후 4시 ~ 5시 (평일 · 주말 동일)",
  /** 네이버 지도 — 2026-10-20 고객 전달(naver.me 짧은 주소). 메인 "지도보기" 와 브랜드 페이지 VIEW MORE 가 연다 */
  mapUrl: "https://naver.me/xJGvF38R" as string | null,
  /**
   * 구글 지도에서 찾을 주소 — 도로명 주소만(층 · 상호는 검색을 흐린다).
   * 브랜드 페이지의 지도 이미지를 누르면 이 주소로 구글 지도가 열린다.
   */
  mapQuery: "경기도 수원시 영통구 매영로425번길 1",
} as const;

/**
 * SNS 주소. 인스타그램은 2026-10-06 고객 전달(추적 꼬리 ?__d=… 는 떼고 계정 주소만). 유튜브는 2026-10-06 고객 전달(더맨리 공식 채널).
 *
 * 기존 몰 푸터의 SNS 링크는 `https://instagram.com/` · `https://youtube.com/` 로, 호스팅사 기본값이지
 * 계정 주소가 아니다(2026-10-05 확인). 그래서 넘겨짚어 채우지 않는다 — null 인 동안 화면에는
 * 링크 대신 "확인 중" 이 보인다. 없는 주소를 걸어 두면 "곧 생긴다" 가 아니라 "고장났다" 로 읽힌다.
 */
export const SNS: { instagram: string | null; youtube: string | null } = {
  instagram: "https://www.instagram.com/leoneferito_/",
  youtube: "https://www.youtube.com/@THEMANLY_OFFICIAL",
};

/**
 * QnA 페이지의 "더맨리" 상자가 여는 곳 (2026-10-21 디자이너 "현재의 더맨리 웹사이트로 바로 연결").
 * TODO(고객확인) 더맨리 웹사이트 주소를 받으면 여기만 바꾼다. 그 전까지는 매장 네이버 지도.
 */
export const TAILOR_SHOP_URL: string = OFFLINE_SHOP.mapUrl ?? "https://naver.me/xJGvF38R";
