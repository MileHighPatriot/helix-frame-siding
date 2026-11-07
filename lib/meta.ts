import type { Metadata } from "next";
import { company as site } from "@/lib/content";

export const siteUrl = "https://helix.5280webs.com";
export const homeTitle = `${site.name} | Denver Framing, Siding and Decks`;
export const siteDescription =
  "Denver and Front Range framing, siding, decks, outdoor structures, remodels, and additions. Helix self-performs the structure and the envelope, and schedules a bench of trades for the rest.";

/** og.jpg is 1200x630 and carries a visible "Concept project" label. */
export const ogImage = {
  url: "/og.jpg",
  width: 1200,
  height: 630,
  alt: `${site.name} concept project card with a Concept project label`,
};

/**
 * Canonical, og:url and share tags for one page. `path` has a trailing slash and resolves
 * against metadataBase. Next replaces a parent's whole openGraph/twitter object, so every
 * field is set here. Inner titles follow the layout template ("Page · Helix Frame & Siding").
 */
export function pageMeta({ title, description, path }: { title?: string; description?: string; path: string }): Metadata {
  const shareTitle = `${title ? `${title} · ${site.name}` : homeTitle} (concept)`;
  const shareDescription = description ?? siteDescription;
  return {
    ...(title && { title }),
    ...(description && { description }),
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      locale: "en_US",
      siteName: `${site.name} (concept)`,
      title: shareTitle,
      description: shareDescription,
      url: path,
      images: [ogImage],
    },
    twitter: { card: "summary_large_image", title: shareTitle, description: shareDescription, images: [ogImage.url] },
  };
}
