// Turns a name such as "Villa Sea Breeze" into a web address part such as "villa-sea-breeze".

export function slugify(text: string): string {
  return (
    text
      .toLowerCase()
      // Split accented letters (é becomes e plus an accent), then drop the accents.
      .normalize("NFKD")
      .replace(/\p{Diacritic}/gu, "")
      .replace(/&/g, " and ")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      // Keep addresses a sensible length, without a dash left dangling at the end.
      .slice(0, 120)
      .replace(/-+$/, "")
  );
}
