// Adds the client's homes and their photos from docs/property-photos, one folder per home.
// Usage: npm run homes:import                                  local stack
//        npm run homes:import -- --remote=https://<ref>.supabase.co   another project, asks for its service role key
// Missing regions, areas and homes are created. New homes are drafts and not featured, so nothing goes live
// until it is published in the admin. Homes that already have photos are skipped unless --replace-photos is given.
import { randomUUID } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import sharp from "sharp";
import { client, readLocalStack, type Db } from "../tests/api/local-stack.ts";

type Home = {
  folder: string;
  estate: string;
  slug: string;
  name: string;
  type: "holiday_home" | "resort";
  town: string | null;
  guests: number | null;
  bedrooms: number | null;
  halal: boolean;
};

const REGIONS: Record<string, { name: string; sort: number }> = {
  umhlanga: { name: "Umhlanga", sort: 1 },
  drakensberg: { name: "Drakensberg", sort: 2 },
};

const ESTATES: Record<string, { region: string; name: string; sort: number }> = {
  "breakers-resort": { region: "umhlanga", name: "Breakers Resort", sort: 1 },
  umhlanga: { region: "umhlanga", name: "Umhlanga", sort: 2 },
  "cathkin-estates": { region: "drakensberg", name: "Cathkin Estates", sort: 1 },
  drakensberg: { region: "drakensberg", name: "Drakensberg", sort: 2 },
};

// Halal is set only where the client's own listing says so; the client confirms before launch.
const HOMES: Home[] = [
  {
    folder: "Beach Retreat @ Breakers Resort",
    estate: "breakers-resort",
    slug: "beach-retreat",
    name: "Beach Retreat",
    type: "resort",
    town: "Umhlanga",
    guests: 6,
    bedrooms: 2,
    halal: false,
  },
  {
    folder: "Berg Retreat @ Cathkin Estates",
    estate: "cathkin-estates",
    slug: "berg-retreat",
    name: "Berg Retreat",
    type: "holiday_home",
    town: null,
    guests: null,
    bedrooms: 3,
    halal: true,
  },
  {
    folder: "Berg Sanctuary @ Cathkin Estates",
    estate: "cathkin-estates",
    slug: "berg-sanctuary",
    name: "Berg Sanctuary",
    type: "holiday_home",
    town: null,
    guests: 10,
    bedrooms: 4,
    halal: true,
  },
  {
    folder: "The Berg Tranquility",
    estate: "drakensberg",
    slug: "the-berg-tranquility",
    name: "The Berg Tranquility",
    type: "holiday_home",
    town: null,
    guests: null,
    bedrooms: null,
    halal: false,
  },
  {
    folder: "The Berghouse",
    estate: "drakensberg",
    slug: "the-berghouse",
    name: "The Berghouse",
    type: "holiday_home",
    town: null,
    guests: null,
    bedrooms: 4,
    halal: true,
  },
  {
    folder: "The Haven @ Breakers Resort",
    estate: "breakers-resort",
    slug: "the-haven",
    name: "The Haven",
    type: "resort",
    town: "Umhlanga",
    guests: null,
    bedrooms: null,
    halal: false,
  },
  {
    folder: "The Sanctuary @ Breakers Resort",
    estate: "breakers-resort",
    slug: "the-sanctuary",
    name: "The Sanctuary",
    type: "resort",
    town: "Umhlanga",
    guests: null,
    bedrooms: null,
    halal: false,
  },
  {
    folder: "The Villa Miyah",
    estate: "umhlanga",
    slug: "the-villa-miyah",
    name: "The Villa Miyah",
    type: "holiday_home",
    town: "Umhlanga",
    guests: null,
    bedrooms: null,
    halal: true,
  },
  {
    folder: "Villa Sea Breeze",
    estate: "umhlanga",
    slug: "villa-sea-breeze",
    name: "Villa Sea Breeze",
    type: "holiday_home",
    town: "Umhlanga",
    guests: 8,
    bedrooms: null,
    halal: true,
  },
];

const PHOTO_DIR = join(import.meta.dirname, "..", "docs", "property-photos");

// The same limits and encoding as an admin upload (src/lib/images.ts), so imported photos match.
const MAX_PHOTOS = 20;
const MAX_BYTES = 15 * 1024 * 1024;
const MAX_PIXELS = 50_000_000;
const FORMATS = new Set(["jpeg", "png", "webp"]);

function say(line: string) {
  process.stdout.write(`${line}\n`);
}

function check(error: { message: string } | null, what: string) {
  if (error) throw new Error(`${what}: ${error.message}`);
}

async function askHidden(question: string): Promise<string> {
  process.stdout.write(question);
  const silent = new Writable({ write: (_chunk, _enc, done) => done() });
  const rl = createInterface({ input: process.stdin, output: silent, terminal: true });
  const answer = await rl.question("");
  rl.close();
  process.stdout.write("\n");
  return answer.trim();
}

const args = process.argv.slice(2);
const remote = args.find((a) => a.startsWith("--remote="))?.slice("--remote=".length);
const replacePhotos = args.includes("--replace-photos");
const unknown = args.filter((a) => !a.startsWith("--remote=") && a !== "--replace-photos");
if (unknown.length) throw new Error(`Unknown option: ${unknown.join(" ")}`);

// Without --remote, readLocalStack refuses anything but localhost, so production needs the flag.
async function connect(): Promise<Db> {
  if (!remote) {
    const stack = readLocalStack();
    return client(stack.url, stack.serviceKey);
  }
  const url = new URL(remote);
  say(`Importing into ${url.hostname}. New homes are added as drafts.`);
  const key = await askHidden("Service role key for that project (not shown): ");
  if (!key) throw new Error("No key given.");
  return client(url.origin, key);
}

const db = await connect();

async function regionId(slug: string): Promise<string> {
  const { data } = await db.from("regions").select("id").eq("slug", slug).maybeSingle();
  if (data) return data.id;
  const region = REGIONS[slug]!;
  const { data: row, error } = await db
    .from("regions")
    .insert({ slug, name: region.name, sort_order: region.sort })
    .select("id")
    .single();
  check(error, `region ${region.name}`);
  say(`Added region ${region.name}`);
  return row!.id;
}

async function estateId(slug: string): Promise<string> {
  const { data } = await db.from("estates").select("id").eq("slug", slug).maybeSingle();
  if (data) return data.id;
  const estate = ESTATES[slug]!;
  const { data: row, error } = await db
    .from("estates")
    .insert({ slug, name: estate.name, sort_order: estate.sort, region_id: await regionId(estate.region) })
    .select("id")
    .single();
  check(error, `area ${estate.name}`);
  say(`Added area ${estate.name}`);
  return row!.id;
}

async function homeId(home: Home): Promise<{ id: string; added: boolean }> {
  const { data } = await db.from("properties").select("id").eq("slug", home.slug).is("deleted_at", null).maybeSingle();
  if (data) return { id: data.id, added: false };
  const { data: row, error } = await db
    .from("properties")
    .insert({
      estate_id: await estateId(home.estate),
      slug: home.slug,
      name: home.name,
      property_type: home.type,
      town: home.town,
      max_guests: home.guests,
      bedrooms: home.bedrooms,
      is_halal: home.halal,
      is_published: false,
      is_featured: false,
    })
    .select("id")
    .single();
  check(error, home.name);
  return { id: row!.id, added: true };
}

async function encode(input: Buffer) {
  const meta = await sharp(input, { limitInputPixels: false })
    .metadata()
    .catch(() => null);
  if (!meta?.format || !FORMATS.has(meta.format)) return null;
  if ((meta.width ?? 0) * (meta.height ?? 0) > MAX_PIXELS) return null;
  const base = sharp(input, { limitInputPixels: MAX_PIXELS }).rotate();
  const full = await base
    .clone()
    .resize({ width: 1920, withoutEnlargement: true })
    .webp({ quality: 80 })
    .toBuffer({ resolveWithObject: true });
  const thumb = await base.clone().resize({ width: 640, withoutEnlargement: true }).webp({ quality: 75 }).toBuffer();
  return { full, thumb };
}

async function importPhotos(home: Home, propertyId: string): Promise<string> {
  const dir = join(PHOTO_DIR, home.folder);
  if (!existsSync(dir)) return "no photo folder";
  const bucket = db.storage.from("property-photos");

  const { data: existing } = await db
    .from("property_photos")
    .select("storage_path, thumb_path")
    .eq("property_id", propertyId);
  if (existing?.length && !replacePhotos) return `already has ${existing.length} photos, left as they are`;
  if (existing?.length) {
    await bucket.remove(existing.flatMap((p) => [p.storage_path, p.thumb_path]));
    check((await db.from("property_photos").delete().eq("property_id", propertyId)).error, `${home.name} old photos`);
  }

  const files = readdirSync(dir)
    .filter((f) => !f.startsWith("."))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  const left: string[] = [];
  let added = 0;
  for (const file of files) {
    const path = join(dir, file);
    if (added >= MAX_PHOTOS || statSync(path).size > MAX_BYTES) {
      left.push(file);
      continue;
    }
    const image = await encode(readFileSync(path));
    if (!image) {
      left.push(file);
      continue;
    }
    const id = randomUUID();
    const storagePath = `${propertyId}/${id}.webp`;
    const thumbPath = `${propertyId}/${id}-640.webp`;
    check((await bucket.upload(storagePath, image.full.data, { contentType: "image/webp" })).error, file);
    check((await bucket.upload(thumbPath, image.thumb, { contentType: "image/webp" })).error, file);
    const { error } = await db.from("property_photos").insert({
      property_id: propertyId,
      storage_path: storagePath,
      thumb_path: thumbPath,
      width: image.full.info.width,
      height: image.full.info.height,
      sort_order: added,
      is_cover: added === 0,
    });
    if (error) {
      // a photo file without its row would be invisible in the admin and never cleaned up
      await bucket.remove([storagePath, thumbPath]);
      throw new Error(`${file}: ${error.message}`);
    }
    added++;
  }
  return `${added} photos${left.length ? `; left out (not a usable photo, over 15 MB or over 20): ${left.join(", ")}` : ""}`;
}

for (const home of HOMES) {
  const { id, added } = await homeId(home);
  const photos = await importPhotos(home, id);
  say(`${home.name}: ${added ? "added as a draft" : "already there"}, ${photos}`);
}
