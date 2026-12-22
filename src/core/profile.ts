/** Four independent ways of reading. Each one changes exactly one thing about a screen. */
export interface Profile {
  focus: 'around' | 'single';
  start: 'detail' | 'overview';
  explain: 'compare' | 'context';
  arrange: 'ordered' | 'open';
}
export type Axis = keyof Profile;

/** Axis, its two values and the letter each has in a four-letter type. */
export const AXES = [
  { key: 'focus', values: ['around', 'single'], letters: 'EI' },
  { key: 'start', values: ['detail', 'overview'], letters: 'SN' },
  { key: 'explain', values: ['compare', 'context'], letters: 'TF' },
  { key: 'arrange', values: ['ordered', 'open'], letters: 'JP' },
] as const;

export const DEFAULT_PROFILE: Profile = { focus: 'around', start: 'overview', explain: 'compare', arrange: 'ordered' };

export const toCode = (profile: Profile): string =>
  AXES.map(({ key, values, letters }) => letters[(values as readonly string[]).indexOf(profile[key])]).join('');

export function fromCode(code: string | null | undefined): Profile | null {
  const letters = (code ?? '').toUpperCase();
  if (letters.length !== AXES.length) return null;
  const entries = AXES.map((axis, i) => [axis.key, axis.values[axis.letters.indexOf(letters[i]!)]] as const);
  return entries.every(([, value]) => value) ? (Object.fromEntries(entries) as unknown as Profile) : null;
}

export const CODES: string[] = AXES.reduce<string[]>(
  (codes, { letters }) => codes.flatMap((code) => [...letters].map((letter) => code + letter)), ['']);
