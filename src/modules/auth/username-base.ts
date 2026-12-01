const FORBIDDEN_USERNAMES = new Set([
  "admin",
  "superadmin",
  "root",
  "system",
  "gkjw",
  "operator",
]);

function normalizeNamePart(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export function usernameBase(fullName: string): string {
  const parts = fullName
    .trim()
    .split(/\s+/)
    .map(normalizeNamePart)
    .filter(Boolean)
    .slice(0, 2);

  let base = parts.join("-").slice(0, 20);

  if (base.length < 3) {
    base = "user";
  }

  if (FORBIDDEN_USERNAMES.has(base)) {
    base = `${base}-2`.slice(0, 20);
  }

  return base;
}
