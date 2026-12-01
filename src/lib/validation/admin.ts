// Rules for everything admins save: inquiries, dates, regions, estates, homes, photos, journal posts and testimonials.

import { z } from "zod";
import { daysBetween, todayInSast } from "@/lib/format";
import { STATUSES } from "@/lib/admin-format";

// Changing an inquiry's status, who it is assigned to, or its notes.
export const inquiryUpdateSchema = z
  .strictObject({
    status: z.enum(STATUSES).optional(),
    assignedTo: z.uuid().nullable().optional(),
    notes: z.string().max(5000, { error: "Please keep notes under 5,000 characters." }).optional(),
  })
  .refine((v) => v.status !== undefined || v.assignedTo !== undefined || v.notes !== undefined, {
    error: "Nothing to change.",
  });

export type InquiryUpdate = z.infer<typeof inquiryUpdateSchema>;

// Blocking or opening a date range for one home: up to a year, and never in the past.
export const availabilitySchema = z
  .strictObject({
    propertyId: z.uuid(),
    from: z.iso.date(),
    to: z.iso.date(),
    action: z.enum(["block", "open"]),
  })
  .superRefine((v, ctx) => {
    if (v.to < v.from) ctx.addIssue({ code: "custom", path: ["to"], message: "The end date is before the start." });
    else if (daysBetween(v.from, v.to) >= 366)
      ctx.addIssue({ code: "custom", path: ["to"], message: "Choose a range of up to a year." });
    if (v.from < todayInSast()) ctx.addIssue({ code: "custom", path: ["from"], message: "Past dates can't change." });
  });

// Web address part: lower-case words joined by single hyphens, such as "berg-retreat".
const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
// Text that must be filled in, with a length limit.
const required = (label: string, max: number) =>
  z
    .string()
    .trim()
    .min(1, { error: `Please add ${label}.` })
    .max(max, { error: `Please keep ${label} under ${max} characters.` });
// Blank optional text is stored as null so the public site can hide it.
const optional = (max: number) =>
  z
    .string()
    .trim()
    .max(max, { error: `Please keep this under ${max} characters.` })
    .transform((v) => v || null);
// Optional whole number between min and max, such as bedrooms.
const count = (min: number, max: number) => z.int().min(min).max(max).nullable();
const slug = z
  .string()
  .trim()
  .max(120)
  .regex(SLUG, { error: "Use lowercase letters, numbers and single hyphens for the web address." });
// Optional search title and description, shared by regions, estates, homes and posts.
const seo = { seo_title: optional(120), seo_description: optional(320) };

// A region, such as Drakensberg.
export const regionSchema = z.strictObject({
  name: required("a name", 120),
  slug,
  description: optional(10000),
  sort_order: z.int().min(-1000).max(1000),
  ...seo,
});

// An estate is a region's fields plus the region it belongs to.
export const estateSchema = regionSchema.extend({ region_id: z.uuid() });

// One extra detail on a home, such as "Parking: 2 bays".
const customField = z.strictObject({ label: required("a label", 60), value: z.string().trim().max(500) });

// A home and all its fields, as saved from the home editor.
export const propertySchema = z.strictObject({
  estate_id: z.uuid({ error: "Choose an estate." }),
  name: required("a name", 120),
  slug,
  summary: optional(300),
  description: optional(10000),
  property_type: z.enum(["holiday_home", "resort"]),
  town: optional(120),
  max_guests: count(1, 100),
  bedrooms: count(0, 50),
  bathrooms: count(0, 50),
  is_halal: z.boolean(),
  halal_details: optional(3000),
  price_from_zar: count(0, 10_000_000),
  is_featured: z.boolean(),
  featured_sort_order: z.int().min(-1000).max(1000),
  is_published: z.boolean(),
  instagram_video_url: optional(300).refine(
    (v) =>
      v === null ||
      /^https:\/\/(www\.)?instagram\.com\/(p|reel|reels|tv)\/[A-Za-z0-9_-]+\/?(\?[A-Za-z0-9_=&%.-]*)?$/.test(v),
    { error: "Paste a link to an Instagram post or reel." },
  ),
  custom_fields: z.array(customField).max(30),
  ...seo,
});

// Just switching a home or post on or off the public site.
export const publishSchema = z.strictObject({ is_published: z.boolean() });

export const UPLOAD_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const UPLOAD_MAX_BYTES = 15 * 1024 * 1024;

// Asking for an upload link: only JPEG, PNG or WebP, and 15 MB at most.
export const uploadSchema = z.strictObject({
  contentType: z.enum(UPLOAD_TYPES, { error: "Please choose a JPEG, PNG or WebP image." }),
  size: z.int().min(1).max(UPLOAD_MAX_BYTES, { error: "Please choose an image under 15 MB." }),
});

// Adding an uploaded photo to a home. The path must be exactly "user id/upload id".
export const photoAddSchema = z.strictObject({
  path: z.string().regex(/^[0-9a-f-]{36}\/[0-9a-f-]{36}$/),
  alt_text: z.string().trim().max(250),
});

// Changing a photo's description or making it the cover.
export const photoUpdateSchema = z
  .strictObject({ alt_text: z.string().trim().max(250).optional(), is_cover: z.literal(true).optional() })
  .refine((v) => v.alt_text !== undefined || v.is_cover !== undefined, { error: "Nothing to change." });

// The new order of a home's photos (20 at most).
export const photoOrderSchema = z.strictObject({ ids: z.array(z.uuid()).min(1).max(20) });

// A journal post. The body is Markdown text.
export const postSchema = z.strictObject({
  title: required("a title", 160),
  slug,
  excerpt: optional(300),
  body_md: z.string().max(50000, { error: "Please keep the post under 50,000 characters." }),
  is_published: z.boolean(),
  ...seo,
});

// A cover or share image, or null to remove it.
export const coverSchema = z.strictObject({ path: photoAddSchema.shape.path.nullable() });

// A guest testimonial for the homepage.
export const testimonialSchema = z.strictObject({
  guest_name: required("the guest's name", 80),
  place: optional(80),
  quote: required("the quote", 600),
  is_visible: z.boolean(),
  sort_order: z.int().min(-1000).max(1000),
});
