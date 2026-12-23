import type { MetadataRoute } from "next";
import { SITE_URL, TOOLS } from "@/lib/site";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = [
    "/",
    ...TOOLS.map((t) => t.href),
    "/por-que-existe-esta-web",
    "/metodologia",
    "/aviso-legal",
  ];
  return pages.map((path) => ({
    url: `${SITE_URL}${path === "/" ? "" : path}`,
    changeFrequency: "monthly",
    priority: path === "/" ? 1 : TOOLS.some((t) => t.href === path) ? 0.9 : 0.3,
  }));
}
