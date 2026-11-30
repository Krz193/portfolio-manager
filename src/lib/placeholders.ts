export const PLACEHOLDER_PREFIX = "placeholder:";

export const PLACEHOLDER_PRESETS = [
  { id: "web-app", label: "Website / Web App" },
  { id: "ui-ux", label: "UI/UX & Design" },
  { id: "cms-dashboard", label: "CMS / Dashboard" },
  { id: "mobile-app", label: "Mobile App" },
  { id: "backend-api", label: "Backend / API" },
  { id: "ecommerce", label: "E-Commerce" },
  { id: "data-ai", label: "Data / AI" },
] as const;

export type PlaceholderId = (typeof PLACEHOLDER_PRESETS)[number]["id"];

const VALID_PLACEHOLDER_IDS = new Set<string>(
  PLACEHOLDER_PRESETS.map((preset) => preset.id)
);

export function toPlaceholderValue(id: PlaceholderId): string {
  return `${PLACEHOLDER_PREFIX}${id}`;
}

export function parsePlaceholderId(
  value: string | null | undefined
): PlaceholderId | null {
  if (typeof value !== "string" || !value.startsWith(PLACEHOLDER_PREFIX)) {
    return null;
  }
  const suffix = value.slice(PLACEHOLDER_PREFIX.length);
  return VALID_PLACEHOLDER_IDS.has(suffix) ? (suffix as PlaceholderId) : null;
}

export function isPlaceholderThumbnail(
  value: string | null | undefined
): boolean {
  return parsePlaceholderId(value) !== null;
}
