import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteBanner } from "@/components/announcements/SiteBanner";

export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SiteHeader />
      <SiteBanner />
      <main id="main">{children}</main>
      <SiteFooter />
    </>
  );
}
