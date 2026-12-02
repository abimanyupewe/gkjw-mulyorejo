const NAME_TITLES = new Set([
  "pdt",
  "pendeta",
  "ir",
  "dr",
  "drs",
  "hj",
  "h",
]);

export function normalizePersonName(input: string): string {
  const normalized = input
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();

  const withoutTitles = normalized
    .split(" ")
    .filter((token) => token.length > 0 && !NAME_TITLES.has(token))
    .join(" ");

  return (withoutTitles || normalized).slice(0, 100);
}

export function normalizePhone(input: string | null | undefined): string | null {
  if (!input) {
    return null;
  }

  const digits = input.replace(/\D/g, "");
  let normalized: string;

  if (digits.startsWith("62")) {
    normalized = digits;
  } else if (digits.startsWith("0")) {
    normalized = `62${digits.slice(1)}`;
  } else if (digits.startsWith("8")) {
    normalized = `62${digits}`;
  } else {
    return null;
  }

  const national = normalized.slice(2);

  if (national.length < 9 || national.length > 15) {
    return null;
  }

  return `+${normalized}`;
}

export function maskNik(nik: string | null | undefined): string | null {
  return nik ? `${"•".repeat(12)}${nik.slice(-4)}` : null;
}

export function calculateAge(
  birthDate: Date | null | undefined,
  now: Date = new Date(),
): number | null {
  if (!birthDate) {
    return null;
  }

  let age = now.getUTCFullYear() - birthDate.getUTCFullYear();
  const monthDiff = now.getUTCMonth() - birthDate.getUTCMonth();

  if (
    monthDiff < 0 ||
    (monthDiff === 0 && now.getUTCDate() < birthDate.getUTCDate())
  ) {
    age -= 1;
  }

  return age >= 0 ? age : null;
}

export function dateOnlyToUtc(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

export function formatDateOnly(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function todayWibDate(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export function isFutureDate(value: string, now: Date = new Date()): boolean {
  return value > todayWibDate(now);
}
