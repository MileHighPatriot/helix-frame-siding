import type { MetadataRoute } from "next";
import { blueprints, projects, services, trades } from "@/lib/content";
import { siteUrl } from "@/lib/meta";

export const dynamic = "force-static";

const pages = ["", "/services", "/studio", "/estimates", "/work", "/blueprints", "/trades", "/permits", "/team", "/story", "/reviews", "/contact"];

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [
    ...pages,
    ...services.map((s) => `/services/${s.slug}`),
    ...projects.map((p) => `/work/${p.slug}`),
    ...blueprints.map((b) => `/blueprints/${b.slug}`),
    ...trades.map((t) => `/trades/${t.slug}`),
  ];
  return paths.map((path) => ({
    url: `${siteUrl}${path}/`,
    changeFrequency: "monthly",
    priority: path === "" ? 1 : 0.7,
  }));
}
