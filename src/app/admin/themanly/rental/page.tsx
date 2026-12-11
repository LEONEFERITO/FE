import type { Metadata } from "next";

import { AdminPage } from "@/components/admin/AdminPage";
import { AdminThemanlyRental, ThemanlyTabs } from "@/components/admin/AdminThemanly";

export const metadata: Metadata = {
  title: "더맨리 렌탈 수트",
  robots: { index: false, follow: false },
};

export default function AdminThemanlyRentalPage() {
  return (
    <AdminPage
      title="더맨리 렌탈 수트"
      description="더맨리 렌탈 페이지 «수트 선택 옵션» 에 이 순서대로 나옵니다. 사진 · 제품명 · 사이즈별로 빌릴 수 없는 기간을 고친 뒤 아래 «저장» 을 누르세요."
    >
      <ThemanlyTabs current="rental" />
      <AdminThemanlyRental />
    </AdminPage>
  );
}
