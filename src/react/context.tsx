'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import { DEFAULT_LOOKS, DEFAULT_PROFILE, fromCode, ko, themeVars, toCode, type ComponentLooks, type Messages, type Profile, type Theme } from '../core/index.ts';

interface Value { profile: Profile; setProfile: (change: Partial<Profile>) => void; messages: Messages; theme: Theme }
const Context = createContext<Value | null>(null);

export interface TraitoneProviderProps {
  children: ReactNode;
  /** Change one value or many: { accent: '#7c3aed' } */
  theme?: Theme;
  /** Words Traitone shows. ko and en are included. */
  messages?: Messages;
  /** Where to start when the reader has not chosen yet. */
  profile?: Profile;
  onProfileChange?: (profile: Profile) => void;
  /** Where the choice is kept in this browser; null keeps nothing. */
  storageKey?: string | null;
  className?: string;
  style?: CSSProperties;
}

export function TraitoneProvider({ children, theme = {}, messages = ko, profile: first = DEFAULT_PROFILE, onProfileChange, storageKey = 'traitone', className, style }: TraitoneProviderProps) {
  const [profile, setState] = useState(first);
  // Read after the first draw, so server-rendered pages match.
  useEffect(() => {
    if (!storageKey) return;
    try { const kept = fromCode(localStorage.getItem(storageKey)); if (kept) setState(kept); } catch { /* storage is off */ }
  }, [storageKey]);
  const setProfile = useCallback((change: Partial<Profile>) => {
    const next = { ...profile, ...change };
    setState(next);
    if (storageKey) try { localStorage.setItem(storageKey, toCode(next)); } catch { /* storage is off */ }
    onProfileChange?.(next);
  }, [profile, storageKey, onProfileChange]);
  const value = useMemo(() => ({ profile, setProfile, messages, theme }), [profile, setProfile, messages, theme]);
  // Light or dark is a class: build tools rewrite light-dark() and then miss an inline color-scheme.
  const { 'color-scheme': _, ...vars } = themeVars(theme);
  return (
    <Context.Provider value={value}>
      <div className={cx('tt', theme.mode && theme.mode !== 'system' && `tt--${theme.mode}`, className)} style={{ ...vars, ...style } as CSSProperties}>{children}</div>
    </Context.Provider>
  );
}

/** The reader's profile, and a way to change it. */
export function useTraitone(): Value {
  const value = useContext(Context);
  if (!value) throw new Error('Traitone components must be inside <TraitoneProvider>.');
  return value;
}

/** How a component looks: its own props first, then the theme, then the default. */
export function useLook<K extends keyof ComponentLooks>(name: K, own: { [P in keyof ComponentLooks[K]]?: ComponentLooks[K][P] | undefined }): ComponentLooks[K] {
  const { theme } = useTraitone();
  const set = Object.fromEntries(Object.entries(own).filter(([, value]) => value !== undefined));
  return { ...DEFAULT_LOOKS[name], ...theme.components?.[name], ...set } as ComponentLooks[K];
}

export const cx = (...names: (string | false | null | undefined)[]): string => names.filter(Boolean).join(' ');
