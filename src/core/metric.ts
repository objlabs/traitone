import type { Messages } from './messages.ts';
import type { Profile } from './profile.ts';

export interface Point { label: string; short?: string; value: number; before?: number; note?: string }
export interface Part { name: string; value: number }
export interface MetricView {
  tableFirst: boolean; summaryFirst: boolean;
  /** Points and parts one under the other, or one at a time by choice. */
  split: 'stacked' | 'chosen';
  tiles: { label: string; value: string }[] | null;
  sentence: string | null;
  top: number; ticks: number[]; best: number;
  showBefore: boolean; hasBefore: boolean; hasNotes: boolean; showGoal: boolean;
  goalText: string | null;
  parts: { name: string; share: string; value: string; ratio: number }[];
  partSentence: string | null;
}

export const signed = (rate: number): string => `${rate > 0 ? '+' : rate < 0 ? '−' : ''}${Math.abs(rate)}%`;
/** Change in percent, or null when there is nothing to compare with. */
export const rate = (value: number, base: number): number | null => (base === 0 ? null : Math.round((value / base - 1) * 100));
const total = (values: number[]) => values.reduce((sum, value) => sum + value, 0);

export function ceiling(value: number): number {
  if (!(value > 0)) return 4;
  const unit = 10 ** Math.floor(Math.log10(value / 4));
  return [1, 2, 2.5, 5, 10].map((step) => step * unit).find((step) => step * 4 >= value)! * 4;
}

/** Decides how an amount looks. Has no React or DOM. */
export function buildMetric({ label, points, goal, parts = [], format, profile, messages: m }: {
  label: string; points: readonly Point[]; goal?: number; parts?: readonly Part[]; format: (value: number) => string; profile: Profile; messages: Messages;
}): MetricView {
  const sum = total(points.map((point) => point.value));
  const hasBefore = points.length > 0 && points.every((point) => point.before !== undefined);
  const vsBefore = hasBefore ? rate(sum, total(points.map((point) => point.before!))) : null;
  const vsGoal = goal === undefined || !points.length ? null : rate(sum, goal * points.length);
  const best = points.reduce((top, point, i) => (point.value > points[top]!.value ? i : top), 0);
  const top = ceiling(Math.max(0, goal ?? 0, ...points.flatMap((point) => [point.value, point.before ?? 0])));
  const compare = profile.explain === 'compare';
  const whole = total(parts.map((part) => part.value));
  const largest = Math.max(0, ...parts.map((part) => part.value));
  const share = (value: number) => (whole ? Math.round((value / whole) * 100) : 0);
  const main = parts.find((part) => part.value === largest);
  return {
    tableFirst: profile.start === 'detail', summaryFirst: profile.start === 'overview',
    split: profile.arrange === 'open' ? 'chosen' : 'stacked',
    tiles: compare && points.length ? [{ label: m.recent(points.length, label), value: format(sum) },
      ...(vsGoal === null ? [] : [{ label: m.vsGoal, value: signed(vsGoal) }]),
      ...(vsBefore === null ? [] : [{ label: m.vsBefore(points.length), value: signed(vsBefore) }])] : null,
    sentence: !compare && points.length ? m.metric({
      label, count: points.length, total: format(sum), before: vsBefore, goal: vsGoal, goalText: goal === undefined ? '' : format(goal),
      best: points[best]!.label, note: points[best]!.note ?? null,
    }) : null,
    top, ticks: [1, 2, 3, 4].map((n) => (top * n) / 4), best, showBefore: compare && hasBefore, hasBefore,
    hasNotes: points.some((point) => point.note), showGoal: compare && goal !== undefined, goalText: goal === undefined ? null : m.goal(format(goal)),
    parts: parts.map((part) => ({ name: part.name, share: `${share(part.value)}%`, value: format(part.value), ratio: largest ? part.value / largest : 0 })),
    partSentence: !compare && main ? m.part(main.name, share(main.value)) : null,
  };
}
