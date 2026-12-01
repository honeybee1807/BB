// Builds the public web address of a photo stored in Supabase Storage.

import { publicEnv } from "@/lib/env";

type PublicBucket = "property-photos" | "blog-images";

export function publicImageUrl(bucket: PublicBucket, path: string): string {
  // Each folder and file name is encoded so spaces and symbols survive in the address.
  const encoded = path.split("/").map(encodeURIComponent).join("/");
  return `${publicEnv.supabaseUrl}/storage/v1/object/public/${bucket}/${encoded}`;
}
