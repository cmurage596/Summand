import type { Metadata } from "next";
import { Landing } from "@/components/Landing";
import { BRAND } from "@/lib/brand";

export const metadata: Metadata = {
  title: BRAND.tagline,
  description: "Invoices priced by the work: hours, level, tools and the commitment the client needs.",
};

export default function HomePage() {
  return <Landing />;
}
