import type { Metadata, Viewport } from "next";
import SiteShell from "@/components/SiteShell";
import { rootMetadata } from "@/lib/seo";
import { themeColorMeta } from "@/lib/theme";

export const metadata: Metadata = rootMetadata("cs");

export const viewport: Viewport = {
  themeColor: themeColorMeta,
};

export default function CzechLayout({ children }: { children: React.ReactNode }) {
  return <SiteShell locale="cs">{children}</SiteShell>;
}
