export function generateSlug(title) {
  if (!title) return "undefined";
  return title
    .toString()
    .toLowerCase()
    .replace(/ñ/g, '\u0000') // Placeholder for ñ
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // Remove other accents
    .replace(/\u0000/g, 'ñ') // Restore ñ
    .replace(/[^a-z0-9ñ-]/g, "-") // Replace non-alphanumeric (except ñ and hyphen) with hyphen
    .replace(/-+/g, "-") // Collapse multiple hyphens
    .replace(/^-+|-+$/g, ""); // Trim hyphens
}
