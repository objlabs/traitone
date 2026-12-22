'use client';
import { useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type KeyboardEvent, type ReactNode, type SelectHTMLAttributes } from 'react';
import type { ComponentLooks } from '../core/index.ts';
import { cx, useLook } from './context.tsx';

export type Tone = 'neutral' | 'success' | 'warning' | 'danger';
type Looks<K extends keyof ComponentLooks> = Partial<ComponentLooks[K]>;

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>, Looks<'Button'> {
  variant?: 'primary' | 'secondary' | 'quiet' | 'danger';
}
export function Button({ variant = 'secondary', size, shape, className, type = 'button', ...rest }: ButtonProps) {
  const look = useLook('Button', { size, shape });
  return <button type={type} className={cx('tt-button', variant !== 'secondary' && `tt-button--${variant}`, look.size !== 'md' && `tt-button--${look.size}`, look.shape === 'pill' && 'tt-button--pill', className)} {...rest} />;
}

interface FieldBase extends Looks<'Field'> { label: ReactNode; hint?: ReactNode; error?: ReactNode }
function useField({ size, look, hint, error, id }: { size?: ComponentLooks['Field']['size'] | undefined; look?: ComponentLooks['Field']['look'] | undefined; hint?: ReactNode; error?: ReactNode; id?: string | undefined }) {
  const made = useId();
  const own = id ?? made;
  const { size: s, look: l } = useLook('Field', { size, look });
  const described = error ? `${own}-error` : hint ? `${own}-hint` : undefined;
  return {
    control: { id: own, 'aria-describedby': described, 'aria-invalid': error ? true : undefined, className: cx('tt-input', s !== 'md' && `tt-input--${s}`, l === 'filled' && 'tt-input--filled') },
    below: error ? <p className="tt-error" id={described}>{error}</p> : hint ? <p className="tt-hint" id={described}>{hint}</p> : null,
  };
}
export interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'>, FieldBase {}
export function Input({ label, hint, error, size, look, className, id, ...rest }: InputProps) {
  const { control, below } = useField({ size, look, hint, error, id });
  return <div className="tt-field"><label className="tt-label" htmlFor={control.id}>{label}</label><input {...rest} {...control} className={cx(control.className, className)} />{below}</div>;
}
export interface SelectProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'size'>, FieldBase { options: readonly { id: string; label: string }[] }
export function Select({ label, hint, error, size, look, className, id, options, ...rest }: SelectProps) {
  const { control, below } = useField({ size, look, hint, error, id });
  return (
    <div className="tt-field"><label className="tt-label" htmlFor={control.id}>{label}</label>
      <select {...rest} {...control} className={cx(control.className, className)}>{options.map((one) => <option key={one.id} value={one.id}>{one.label}</option>)}</select>{below}</div>
  );
}

export interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'>, Looks<'Checkbox'> { label: ReactNode }
export function Checkbox({ label, look, className, ...rest }: CheckboxProps) {
  const isSwitch = useLook('Checkbox', { look }).look === 'switch';
  return <label className={cx('tt-check', className)}><input type="checkbox" role={isSwitch ? 'switch' : undefined} className={cx('tt-check__box', isSwitch && 'tt-check__box--switch')} {...rest} />{label}</label>;
}

/** Buttons where exactly one is on. */
export function Choice<V extends string>({ label, options, value, onChange, className }: { label: string; options: readonly { id: V; label: ReactNode }[]; value: V; onChange: (value: V) => void; className?: string }) {
  return (
    <div className={cx('tt-choice', className)} role="group" aria-label={label}>
      {options.map((one) => <button key={one.id} type="button" className={cx('tt-choice__one', one.id === value && 'tt-choice__one--on')} aria-pressed={one.id === value} onClick={() => onChange(one.id)}>{one.label}</button>)}
    </div>
  );
}

export interface TabsProps extends Looks<'Tabs'> {
  label: string;
  tabs: readonly { id: string; label: ReactNode; content: ReactNode }[];
  value?: string; onChange?: (id: string) => void; className?: string;
}
export function Tabs({ label, tabs, value, onChange, look, className }: TabsProps) {
  const id = useId();
  const [own, setOwn] = useState(tabs[0]?.id);
  const { look: form } = useLook('Tabs', { look });
  const shown = tabs.some((tab) => tab.id === (value ?? own)) ? (value ?? own) : tabs[0]?.id;
  const list = useRef<HTMLDivElement>(null);
  const pick = (next: string) => { setOwn(next); onChange?.(next); };
  const move = (event: KeyboardEvent) => {
    const at = tabs.findIndex((tab) => tab.id === shown);
    const to = { ArrowRight: (at + 1) % tabs.length, ArrowLeft: (at - 1 + tabs.length) % tabs.length, Home: 0, End: tabs.length - 1 }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    pick(tabs[to]!.id);
    (list.current?.children[to] as HTMLElement | undefined)?.focus();
  };
  return (
    <div className={cx('tt-tabs', className)}>
      <div ref={list} className={cx('tt-choice', form === 'line' && 'tt-choice--line')} role="tablist" aria-label={label} onKeyDown={move}>
        {tabs.map((tab) => {
          const on = tab.id === shown;
          return <button key={tab.id} type="button" role="tab" id={`${id}-${tab.id}`} aria-selected={on} aria-controls={`${id}-${tab.id}-panel`} tabIndex={on ? 0 : -1} className={cx('tt-choice__one', on && 'tt-choice__one--on')} onClick={() => pick(tab.id)}>{tab.label}</button>;
        })}
      </div>
      {tabs.map((tab) => <div key={tab.id} className="tt-tabs__panel" role="tabpanel" id={`${id}-${tab.id}-panel`} aria-labelledby={`${id}-${tab.id}`} hidden={tab.id !== shown}>{tab.content}</div>)}
    </div>
  );
}

export interface CardProps extends Looks<'Card'> { title?: ReactNode; children?: ReactNode; className?: string }
export function Card({ title, padding, children, className }: CardProps) {
  const look = useLook('Card', { padding });
  return <section className={cx('tt-card', look.padding !== 'md' && `tt-card--${look.padding}`, className)}>{title ? <h2 className="tt-title">{title}</h2> : null}{children}</section>;
}

export interface BadgeProps extends Looks<'Badge'> { tone?: Tone; children: ReactNode; className?: string }
export function Badge({ tone = 'neutral', look, shape, children, className }: BadgeProps) {
  const form = useLook('Badge', { look, shape });
  return <span className={cx('tt-badge', form.shape === 'pill' && 'tt-badge--pill', tone !== 'neutral' && `tt-tone--${tone}`, form.look === 'line' && 'tt-tone--line', className)}>{children}</span>;
}

export interface NoticeProps extends Looks<'Notice'> { tone?: Tone; title?: ReactNode; children?: ReactNode; className?: string }
export function Notice({ tone = 'neutral', title, look, children, className }: NoticeProps) {
  const form = useLook('Notice', { look });
  return <div role={tone === 'danger' ? 'alert' : 'status'} className={cx('tt-notice', tone !== 'neutral' && `tt-tone--${tone}`, form.look === 'line' && 'tt-tone--line', className)}>{title ? <strong>{title}</strong> : null}{children ? <div>{children}</div> : null}</div>;
}

export interface DialogProps extends Looks<'Dialog'> { open: boolean; onClose: () => void; title: ReactNode; actions?: ReactNode; children?: ReactNode; className?: string }
export function Dialog({ open, onClose, title, actions, align, children, className }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  const look = useLook('Dialog', { align });
  useEffect(() => {
    const node = ref.current;
    if (open && !node?.open) node?.showModal();
    if (!open && node?.open) node.close();
  }, [open]);
  return (
    <dialog ref={ref} className={cx('tt-dialog', look.align === 'center' && 'tt-dialog--center', className)} aria-labelledby={id} onClose={onClose}>
      <div className="tt-dialog__body"><h2 className="tt-title" id={id}>{title}</h2>{children}{actions ? <div className="tt-actions">{actions}</div> : null}</div>
    </dialog>
  );
}
