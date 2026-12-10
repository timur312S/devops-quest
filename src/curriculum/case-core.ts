export type Scenario = {
  day: number;
  initial: Record<string, unknown>;
  patch: Record<string, unknown>;
  reason: string;
  evidence: string;
  term: string;
};
export type CaseCheck = { label: string; pass: boolean };
const blocked = new Set(['__proto__', 'constructor', 'prototype']);
export function getPath(value: unknown, path: string): unknown {
  let at = value;
  for (const key of path.split('.')) {
    if (blocked.has(key) || !at || typeof at !== 'object' || !Object.hasOwn(at, key))
      return undefined;
    at = (at as Record<string, unknown>)[key];
  }
  return at;
}
export function repaired(s: Scenario): Record<string, unknown> {
  const result = JSON.parse(JSON.stringify(s.initial));
  for (const [path, value] of Object.entries(s.patch)) {
    const keys = path.split('.');
    let at = result;
    for (const key of keys.slice(0, -1)) {
      if (blocked.has(key)) throw new Error('Invalid path');
      if (!at[key] || typeof at[key] !== 'object') at[key] = {};
      at = at[key];
    }
    const key = keys.at(-1)!;
    if (blocked.has(key)) throw new Error('Invalid path');
    at[key] = value;
  }
  return result;
}
function leaves(value: unknown, prefix = ''): string[] {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return prefix ? [prefix] : [];
  return Object.entries(value).flatMap(([key, v]) => leaves(v, prefix ? `${prefix}.${key}` : key));
}
export function checkScenario(s: Scenario, raw: string): CaseCheck[] {
  if (raw.length > 12000) throw new Error('JSON больше 12 000 символов.');
  const value = JSON.parse(raw);
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new Error('Нужен JSON-объект.');
  const eq = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
  const checks = Object.entries(s.patch).map(([path, v]) => ({
    label: `Условие: ${path}`,
    pass: eq(getPath(value, path), v),
  }));
  const updated = Object.keys(s.patch);
  const stable = leaves(s.initial).filter(
    (p) => !updated.some((k) => k === p || p.startsWith(k + '.') || k.startsWith(p + '.')),
  );
  checks.push({
    label: 'Остальные исходные наблюдения сохранены',
    pass: stable.every((p) => eq(getPath(value, p), getPath(s.initial, p))),
  });
  return checks;
}
