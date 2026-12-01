// Rules for the Settings page, where the owner edits each page's search title, description and share image.

import { z } from "zod";
import { SEO_PATHS } from "@/lib/seo-pages";
import { coverSchema } from "./admin";

// Control characters and runs of whitespace go before the length check. Blank means "use the default".
const seoText = (max: number) =>
  z
    .string()
    .transform((v) =>
      v
        .replace(/[\u0000-\u001f\u007f]/g, " ")
        .replace(/\s+/g, " ")
        .trim(),
    )
    .pipe(z.string().max(max, { error: `Please keep this under ${max} characters.` }))
    .transform((v) => v || null);

// Only the pages listed in seo-pages.ts can be edited.
const page = z.enum(SEO_PATHS, { error: "That page can't be changed here." });

// Saving a page's title and description.
export const seoPageSchema = z.strictObject({
  page,
  title: seoText(120),
  description: seoText(320),
});

// Saving a page's share image (the picture shown when the page is shared on social media).
export const seoImageSchema = z.strictObject({
  page,
  path: coverSchema.shape.path,
});
