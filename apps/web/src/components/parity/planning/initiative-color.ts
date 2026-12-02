const palette = [
  "#7c3aed",
  "#2563eb",
  "#0891b2",
  "#059669",
  "#d97706",
  "#dc2626",
  "#db2777",
];
export function initiativeColor(initiative: {
  id: string;
  color: string | null;
}) {
  if (initiative.color && /^#[0-9a-f]{6}$/i.test(initiative.color))
    return initiative.color;
  let hash = 0;
  for (const char of initiative.id)
    hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return palette[hash % palette.length];
}
