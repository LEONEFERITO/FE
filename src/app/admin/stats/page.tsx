import type { Metadata } from "next";

import { AdminPage } from "@/components/admin/AdminPage";
import { AdminSalesStats } from "@/components/admin/AdminSalesStats";
import { StatsTabs } from "@/components/admin/StatsTabs";

/** 관리자 통계 — 주문 · 매출 (2026-12-07). 기간을 정해 날짜별 매출 · 주문, 합계를 본다 */

export const metadata: Metadata = {
  title: "주문 · 매출",
  robots: { index: false, follow: false },
};

export default function AdminSalesStatsPage() {
  return (
    <AdminPage section="stats" title="주문 · 매출" description="기간을 정해 날짜별 매출과 주문, 합계를 봅니다. 매출은 결제 − 환불, 시간은 한국 시간입니다.">
      <StatsTabs current="sales" />
      <AdminSalesStats />
    </AdminPage>
  );
}
