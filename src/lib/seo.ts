// Builds each page's search engine and social media details (title, description, share image, canonical address).

import type { Metadata } from "next";
import { getSeoPage } from "@/lib/data/public";
import { publicEnv } from "@/lib/env";
import { resolvePageSeo, type SeoPath } from "@/lib/seo-pages";

// Full web address of a page on this site, for search engines.
export function absoluteUrl(path: string): string {
  return `${publicEnv.siteUrl}${path}`;
}

type PageSeo = { title: string; description: string; image?: string | null };

// The logo on white, used when a page has no photo of its own.
export const SHARE_IMAGE = { url: "/images/share.jpg", width: 1200, height: 630, alt: "Bargain Breaks" };

// Titles are stored complete, so the layout's title template must not add to them.
export function buildMetadata(path: string, seo: PageSeo): Metadata {
  const images = seo.image ? [seo.image] : [SHARE_IMAGE];
  return {
    title: { absolute: seo.title },
    description: seo.description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      locale: "en_ZA",
      siteName: "Bargain Breaks",
      url: path,
      title: seo.title,
      description: seo.description,
      images,
    },
    twitter: { card: "summary_large_image", title: seo.title, description: seo.description, images },
  };
}

// For fixed pages (home, about, contact...): uses the owner's Settings entries, or the built-in defaults.
export async function staticPageMetadata(path: SeoPath): Promise<Metadata> {
  return buildMetadata(path, resolvePageSeo(path, await getSeoPage(path)));
}

// Shortens text for a search result description, cutting at a word and adding "...".
export function trimDescription(text: string, max = 155): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  return `${clean.slice(0, clean.lastIndexOf(" ", max - 1))}...`;
}
