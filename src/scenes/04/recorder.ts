import { t } from '../../i18n';
import { degrees, heatFlow, trace, watch, type Water } from '../../sim/heat';
import type { Pour } from './rules';

export const word = (key: string, vars?: Record<string, string | number>) => t('bath.' + key, vars);
export const portion = (n: number) => word(n === 1 ? 'one' : 'doses', { n });

/** The handheld recorder and notebook use exactly the same samples.
 * Restrict imported data to bounded numbers before building the SVG. */
export function graph(data: unknown) {
  let points: number[][];
  try { points = JSON.parse(String(data)); } catch { return ''; }
  if (!Array.isArray(points) || !points.length || points.length > 19 ||
    points.some(p => !Array.isArray(p) || p.length !== 2 || !p.every(n => Number.isFinite(n) && n >= 0 && n < 110))) return '';
  const last = points[points.length - 1], width = Math.max(1, last[0]);
  const low = Math.min(...points.map(p => p[1])) - 1, high = Math.max(...points.map(p => p[1])) + 1;
  const x = (v: number) => 42 + Math.round(169 * v / width);
  const y = (v: number) => 57 - Math.round(48 * (v - low) / (high - low));
  const line = points.map(([a, b]) => [x(a), y(b)].join(',')).join(' ');
  const labels = [...new Set([Math.round(points[0][1]), Math.round(last[1])])].map(n =>
    `<text x="2" y="${y(n) + 5}">${n}°</text>`).join('');
  return `<svg class="bath-plot" viewBox="0 0 220 84" role="img" aria-label="${word('sensor')}">
    <rect width="220" height="84" rx="7" fill="#163436"/>
    <path d="M42 9V61H211M42 35H211M42 9H211M84 9V61M126 9V61M168 9V61M211 9V61" stroke="#467071" fill="none"/>
    <polyline points="${line}" fill="none" stroke="#ffda76" stroke-width="3.5" stroke-linejoin="round"/>
    <circle cx="${x(last[0])}" cy="${y(last[1])}" r="3.5" fill="#ffdf7d"/>
    <g fill="#e8f7ec" font-size="16" font-weight="650">${labels}<text x="37" y="78">0 s</text>
    <text x="214" y="78" text-anchor="end">${width.toFixed(1)} s</text></g></svg>`;
}
export function strip(before: Water, p: Pour, label: number | undefined) {
  const n = p.starts.length, direction = heatFlow(before, p.supply, n);
  const a = degrees(before), b = degrees(watch(before, p));
  const tag = label == null ? '' : `<span>${word('read')} ${label}°C</span>`;
  const path = direction === 'in' ? ['added', 'bath'] : ['bath', 'added'];
  const arrow = direction === 'none' ? '' : `<span class="warmth">${word(path[0])} → ${word(path[1])}</span>`;
  const sentence = direction === 'none' ? '' : `<span class="transfer">${word(direction, { s: p.supply, b: a })}</span>`;
  return `<div><b>${word(p.vessel)} · ${portion(n)}</b>${tag}${arrow}</div>
    <div><span>${word('bath')}</span><strong>${a}°C → ${b}°C</strong></div>${graph(JSON.stringify(trace(before, p)))}${sentence}`;
}
