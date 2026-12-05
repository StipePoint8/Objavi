import type { StudioData } from './types';
export async function readStudio() {
  const r = await fetch('/api/studio', { cache: 'no-store' });
  const j = (await r.json()) as { error?: string } & StudioData & {
      data: StudioData;
      result?: Record<string, unknown>;
    };
  if (!r.ok) throw new Error(j.error || 'Salon nije dostupan.');
  return j as StudioData;
}
export async function updateStudio(
  action: string,
  payload: Record<string, unknown>,
) {
  const r = await fetch('/api/studio', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, payload }),
  });
  const j = (await r.json()) as { error?: string } & StudioData & {
      data: StudioData;
      result?: Record<string, unknown>;
    };
  if (!r.ok) throw new Error(j.error || 'Promjena nije spremljena.');
  return j as { data: StudioData; result?: Record<string, unknown> };
}
export function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
export function csvCell(v: string | number | boolean | null | undefined) {
  let s = String(v ?? '');
  if (/^[=+@-]/.test(s)) s = "'" + s;
  return '"' + s.replace(/"/g, '""') + '"';
}
export type Act = (
  action: string,
  payload: Record<string, unknown>,
) => Promise<{ data: StudioData; result?: Record<string, unknown> }>;
