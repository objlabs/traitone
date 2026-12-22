'use client';
import { useState, type ReactNode } from 'react';
import { AXES, type Profile } from '../core/index.ts';
import { Choice, Tabs } from './basic.tsx';
import { cx, useTraitone } from './context.tsx';

/** Lets the reader choose how to read. Put it in the header or in settings. */
export function TraitPicker({ className }: { className?: string }) {
  const { profile, setProfile, messages } = useTraitone();
  return (
    <div className={cx('tt-picker', className)}>
      {AXES.map(({ key, values }) => {
        const { ask, options } = messages.axes[key];
        return (
          <fieldset key={key} className="tt-axis"><legend className="tt-axis__ask">{ask}</legend>
            <Choice label={ask} value={profile[key] as string} options={values.map((id, i) => ({ id: id as string, label: options[i] }))} onChange={(value) => setProfile({ [key]: value } as Partial<Profile>)} />
          </fieldset>
        );
      })}
    </div>
  );
}

export interface WorkspaceProps {
  sections: readonly { id: string; label: ReactNode; content: ReactNode; /** Beside the main content, such as activity. */ aside?: boolean }[];
  className?: string;
}
/** A page of several sections: all together, or one at a time. */
export function Workspace({ sections, className }: WorkspaceProps) {
  const { profile, messages } = useTraitone();
  const [shown, setShown] = useState(sections[0]?.id);
  if (profile.focus === 'single') {
    return <div className={cx('tt-workspace', 'tt-workspace--single', className)}><Tabs label={messages.sections} tabs={sections} {...(shown ? { value: shown } : {})} onChange={setShown} /></div>;
  }
  const aside = sections.filter((section) => section.aside);
  const part = (some: typeof sections) => <div className="tt-workspace__part">{some.map((section) => <div key={section.id}>{section.content}</div>)}</div>;
  return <div className={cx('tt-workspace', aside.length > 0 && 'tt-workspace--around', className)}>{part(sections.filter((section) => !section.aside))}{aside.length ? part(aside) : null}</div>;
}

export function More({ label, children }: { label: ReactNode; children: ReactNode }) {
  return <details><summary className="tt-more__label">{label}</summary><div className="tt-block">{children}</div></details>;
}
export function Tiles({ tiles }: { tiles: readonly { label: string; value: string }[] }) {
  return <dl className="tt-tiles">{tiles.map((one) => <div key={one.label} className="tt-tile"><dt className="tt-tile__name">{one.label}</dt><dd className="tt-tile__value">{one.value}</dd></div>)}</dl>;
}
