import { relojOperativo } from "./fechaOperativa.js";

export function distributionSegments(items) {
  const rows = items.map((item) => ({ ...item, value: Number.isFinite(Number(item.value)) ? Math.max(0, Number(item.value)) : 0 }));
  const total = rows.reduce((sum, item) => sum + item.value, 0);
  let offset = 0;
  return { total, items: rows.map((item) => {
    const share = total ? item.value / total : 0;
    const segment = { ...item, share, offset };
    offset += share;
    return segment;
  }) };
}

export function activityDate(value) {
  if (!value) return 'Sin fecha';
  const text = relojOperativo(value) || String(value);
  const match = text.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}:\d{2}))?/);
  return match ? `${match[3]}/${match[2]}/${match[1]}${match[4] ? ` · ${match[4]}` : ''}` : text;
}
