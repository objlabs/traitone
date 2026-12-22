'use client';
import { useState, type ReactNode } from 'react';
import { buildList, type ListFields, type Row, type Status } from '../core/index.ts';
import { Card } from './basic.tsx';
import { cx, useLook, useTraitone } from './context.tsx';
import { More, Tiles } from './reader.tsx';

export interface ListProps<T> {
  title?: ReactNode;
  items: readonly T[];
  /** What each value means. Only title is needed. */
  fields: ListFields<T>;
  /** In order; the last one means finished. */
  statuses?: readonly Status[];
  /** Without it the status is shown but cannot be changed. */
  onStatusChange?: (item: T, status: string) => void;
  /** Extra content for each row, such as a button. */
  renderExtra?: (item: T) => ReactNode;
  empty?: ReactNode;
  now?: number;
  className?: string;
}

/** Things to read or do. The reader's profile picks groups or a board, numbers or words. */
export function List<T>({ title, items, fields, statuses, onStatusChange, renderExtra, empty, now, className }: ListProps<T>) {
  const { profile, messages: m } = useTraitone();
  const { size, look } = useLook('Field', {});
  const [dragged, setDragged] = useState<T | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const view = buildList({ items, fields, ...(statuses ? { statuses } : {}), profile, messages: m, ...(now === undefined ? {} : { now }) });

  const due = (row: Row<T>) => (row.due ? <span className={row.late ? 'tt-late' : undefined}>{row.due}</span> : null);
  const facts = (row: Row<T>) => (profile.explain === 'compare'
    ? row.facts.length ? <dl className="tt-facts">{row.facts.map((fact) => <div key={fact.name} className="tt-fact"><dt className="tt-fact__name">{fact.name}</dt><dd className={cx('tt-fact__value', fact.late && 'tt-late')}>{fact.value}</dd></div>)}</dl> : null
    : row.sentence || row.due ? <p className="tt-soft">{row.sentence} {due(row)}</p> : null);
  const draw = (row: Row<T>, full = view.expanded) => {
    const detail = <>{facts(row)}{row.note ? <p className="tt-soft">{row.note}</p> : null}</>;
    const label = statuses?.find((status) => status.id === row.status)?.label;
    return (
      <div className={cx('tt-row', row.done && 'tt-row--done')}>
        <div className="tt-row__body"><span className="tt-row__title">{row.title}</span>
          {full ? detail : <>{row.due ? <p className="tt-soft">{due(row)}</p> : null}{row.facts.length || row.note ? <More label={m.more}>{detail}</More> : null}</>}
          {renderExtra?.(row.item)}
        </div>
        {statuses && row.status !== null ? (onStatusChange
          ? <select className={cx('tt-input tt-input--auto', size !== 'md' && `tt-input--${size}`, look === 'filled' && 'tt-input--filled')} aria-label={m.status(row.title)} value={row.status} onChange={(event) => onStatusChange(row.item, event.target.value)}>
            {statuses.map((status) => <option key={status.id} value={status.id}>{status.label}</option>)}</select>
          : <span className="tt-badge">{label}</span>) : null}
      </div>
    );
  };

  const movable = view.form === 'board' && !!onStatusChange;
  const groups = view.form === 'board'
    ? <div className="tt-board">{view.groups.map((group) => (
      <section key={group.id} className={cx('tt-column', over === group.id && 'tt-column--over')}
        onDragOver={movable ? (event) => { event.preventDefault(); setOver(group.id); } : undefined} onDragLeave={() => setOver(null)}
        onDrop={movable ? (event) => { event.preventDefault(); setOver(null); if (dragged) onStatusChange(dragged, group.id); setDragged(null); } : undefined}>
        <h3 className="tt-heading">{group.label} {group.rows.length}</h3>
        <ul className="tt-cards">{group.rows.map((row) => <li key={row.id} draggable={movable} onDragStart={() => setDragged(row.item)} onDragEnd={() => { setDragged(null); setOver(null); }}>{draw(row)}</li>)}</ul>
      </section>))}</div>
    : view.groups.map((group) => (
      <section key={group.id} className="tt-block">
        {view.groups.length > 1 || fields.date ? <h3 className="tt-heading">{group.label} {group.rows.length}</h3> : null}
        {view.form === 'cards' ? <ul className="tt-cards tt-cards--wide">{group.rows.map((row) => <li key={row.id}>{draw(row)}</li>)}</ul>
          : <ol className="tt-rows">{group.rows.map((row) => <li key={row.id}>{draw(row)}</li>)}</ol>}
      </section>));

  const summary = view.tiles ? <Tiles tiles={view.tiles} /> : view.sentence ? <p className="tt-say">{view.sentence}</p> : null;
  return (
    <Card {...(title === undefined ? {} : { title })} {...(className ? { className } : {})}>
      {view.summaryFirst ? summary : null}
      {items.length === 0 ? empty : view.now
        ? <><div className="tt-now"><h3 className="tt-heading">{m.now}</h3>{draw(view.now, true)}</div>{view.count ? <More label={m.rest(view.count)}>{groups}</More> : null}</>
        : groups}
      {view.summaryFirst ? null : summary}
    </Card>
  );
}
