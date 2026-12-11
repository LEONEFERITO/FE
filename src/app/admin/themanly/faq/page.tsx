import type { Metadata } from "next";

import { AdminPage } from "@/components/admin/AdminPage";
import { AdminThemanlyFaq, ThemanlyTabs } from "@/components/admin/AdminThemanly";

export const metadata: Metadata = {
  title: "더맨리 자주 묻는 질문",
  robots: { index: false, follow: false },
};

export default function AdminThemanlyFaqPage() {
  return (
    <AdminPage
      title="더맨리 자주 묻는 질문"
      description="더맨리 «상담 & 문의» 페이지 아래에 묶음별로 이 순서대로 나옵니다. 고친 뒤 아래 «저장» 을 누르세요."
    >
      <ThemanlyTabs current="faq" />
      <AdminThemanlyFaq />
    </AdminPage>
  );
}
