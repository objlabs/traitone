/** The look of the basic components. Kept in the theme so an app writes it once. */
export interface ComponentLooks {
  Button: { size: 'sm' | 'md' | 'lg'; shape: 'rounded' | 'pill' };
  Field: { size: 'sm' | 'md' | 'lg'; look: 'line' | 'filled' };
  Checkbox: { look: 'check' | 'switch' };
  Tabs: { look: 'pill' | 'line' };
  Card: { padding: 'sm' | 'md' | 'lg' };
  Badge: { look: 'soft' | 'line'; shape: 'rounded' | 'pill' };
  Notice: { look: 'soft' | 'line' };
  Dialog: { align: 'start' | 'center' };
}
export const DEFAULT_LOOKS: ComponentLooks = {
  Button: { size: 'md', shape: 'rounded' }, Field: { size: 'md', look: 'line' }, Checkbox: { look: 'check' }, Tabs: { look: 'pill' },
  Card: { padding: 'md' }, Badge: { look: 'soft', shape: 'rounded' }, Notice: { look: 'soft' }, Dialog: { align: 'start' },
};

/** Everything is optional: change one value and the rest follows. */
export interface Theme {
  /** Main color, as #rrggbb. */
  accent?: string;
  /** How much of the main color is in the grays, 0 to 12 (percent). */
  tint?: number;
  /** Corner size in px, 0 to 24. */
  radius?: number;
  density?: 'compact' | 'regular' | 'roomy';
  /** A CSS font-family value. */
  font?: string;
  /** Text size in px, 13 to 18. */
  size?: number;
  surface?: 'flat' | 'line' | 'raised';
  mode?: 'system' | 'light' | 'dark';
  components?: { [K in keyof ComponentLooks]?: Partial<ComponentLooks[K]> };
}
export const DEFAULT_THEME = {
  accent: '#0f766e', tint: 3, radius: 10, density: 'regular', size: 15, surface: 'flat', mode: 'system',
  font: 'system-ui, -apple-system, "Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", sans-serif',
} as const satisfies Theme;

const SCALE = { compact: 0.85, regular: 1, roomy: 1.2 };
const SURFACE = {
  flat: ['transparent', 'none'],
  line: ['var(--tt-line)', 'none'],
  raised: ['transparent', '0 1px 2px rgb(0 0 0 / .08), 0 6px 20px rgb(0 0 0 / .08)'],
} as const;

type Rgb = [number, number, number];
const isHex = (color: string) => /^#[0-9a-f]{6}$/i.test(color);
const toRgb = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as Rgb;
const linear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const luminance = (rgb: Rgb) => { const [r, g, b] = rgb.map(linear) as Rgb; return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
/** WCAG contrast of two #rrggbb colors. */
export function contrast(a: string, b: string): number {
  const [x, y] = [luminance(toRgb(a)), luminance(toRgb(b))];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
const mix = (a: string, b: string, share: number): string => {
  const [x, y] = [toRgb(a), toRgb(b)];
  return `#${x.map((c, i) => Math.round((c * (1 - share) + y[i]! * share) * 255).toString(16).padStart(2, '0')).join('')}`;
};
/** Moves a color toward black or white only as far as needed to be readable on every given surface. */
export function readable(color: string, on: string[], toward: string, least: number): string {
  for (let share = 0; share < 1; share += 0.02) {
    const next = mix(color, toward, share);
    if (on.every((surface) => contrast(next, surface) >= least)) return next;
  }
  return toward;
}
// Pure black: with anything lighter, some mid tones are unreadable with both.
const ink = (fill: string) => (contrast(fill, '#ffffff') >= contrast(fill, '#000000') ? '#ffffff' : '#000000');

/** The colors that are worked out from the main color, for light and dark screens. */
export function accentColors(accent: string) {
  const light = { fill: readable(accent, ['#ffffff'], '#000000', 1.6), text: readable(accent, ['#ffffff', '#eceef0'], '#000000', 4.5) };
  const dark = { fill: readable(accent, ['#191a1c'], '#ffffff', 3), text: readable(accent, ['#191a1c', '#2a2b2e'], '#ffffff', 4.5) };
  return { light: { ...light, on: ink(light.fill) }, dark: { ...dark, on: ink(dark.fill) } };
}

/** CSS variables for a theme. Only what the theme sets is written. */
export function themeVars(theme: Theme): Record<string, string> {
  const vars: Record<string, string> = {};
  if (theme.accent && isHex(theme.accent)) {
    const { light, dark } = accentColors(theme.accent);
    vars['--tt-accent'] = theme.accent;
    vars['--tt-fill'] = `light-dark(${light.fill}, ${dark.fill})`;
    vars['--tt-on-fill'] = `light-dark(${light.on}, ${dark.on})`;
    vars['--tt-accent-text'] = `light-dark(${light.text}, ${dark.text})`;
  }
  if (theme.tint !== undefined) vars['--tt-tint'] = `${theme.tint}%`;
  if (theme.radius !== undefined) vars['--tt-radius'] = `${theme.radius}px`;
  if (theme.density) vars['--tt-scale'] = String(SCALE[theme.density]);
  if (theme.font) vars['--tt-font'] = theme.font;
  if (theme.size !== undefined) vars['--tt-size'] = `${theme.size}px`;
  if (theme.surface) [vars['--tt-card-line'], vars['--tt-card-shadow']] = SURFACE[theme.surface];
  if (theme.mode) vars['color-scheme'] = theme.mode === 'system' ? 'light dark' : theme.mode;
  return vars;
}

/** The same theme as a CSS file, for apps without React. */
export const themeCss = (theme: Theme): string =>
  `/* Traitone theme. Load it after styles.css. */\n.tt {\n${Object.entries(themeVars(theme)).map(([name, value]) => `  ${name}: ${value};`).join('\n')}\n}\n`;

/** Design tokens (DTCG format) for design tools and for native apps. */
export function themeTokens(theme: Theme): object {
  const full = { ...DEFAULT_THEME, ...theme };
  const { light, dark } = accentColors(full.accent);
  const colors = (set: { fill: string; on: string; text: string }) => ({
    fill: { $type: 'color', $value: set.fill }, onFill: { $type: 'color', $value: set.on }, accentText: { $type: 'color', $value: set.text },
  });
  return {
    color: { accent: { $type: 'color', $value: full.accent }, light: colors(light), dark: colors(dark) },
    radius: { $type: 'dimension', $value: { value: full.radius, unit: 'px' } },
    textSize: { $type: 'dimension', $value: { value: full.size, unit: 'px' } },
    spacingScale: { $type: 'number', $value: SCALE[full.density] },
    font: { $type: 'fontFamily', $value: full.font },
  };
}
