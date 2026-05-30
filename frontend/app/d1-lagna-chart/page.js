import D1LagnaChartClient from "./D1LagnaChartClient";

export const metadata = {
  title: "D1 (Lagna) Chart Meaning | Vedic Marriage Foundation",
  description:
    "Learn D1 (Lagna) chart basics in Vedic astrology and how it supports marriage timing, compatibility context, and life-direction analysis.",
  alternates: {
    canonical: "/d1-lagna-chart",
  },
};

export default function D1LagnaChartPage() {
  return (
    <main style={{ width: "100%", background: "linear-gradient(180deg, #f8fafc 0%, #eff6ff 100%)" }}>
      <D1LagnaChartClient />
    </main>
  );
}
