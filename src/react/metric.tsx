'use client';
import { useState, type ReactNode } from 'react';
import { buildMetric, rate, signed, type Part, type Point } from '../core/index.ts';
import { Card, Choice } from './basic.tsx';
import { useTraitone } from './context.tsx';
import { More, Tiles } from './reader.tsx';

export interface MetricProps {
  title?: ReactNode;
  /** What is measured, such as "Sales". */
  label: string;
  /** One value for each day, week or month, oldest first. */
  points: readonly Point[];
  /** The goal for one point. */
  goal?: number;
  parts?: readonly Part[];
  partsLabel?: string;
  /** Writes a value in full. */
  format?: (value: number) => string;
  /** Writes a value where there is little room. */
  short?: (value: number) => string;
  className?: string;
}

/** An amount over time. The reader's profile picks the table or the chart first, numbers or words. */
export function Metric({ title, label, points, goal, parts, partsLabel, format, short, className }: MetricProps) {
  const { profile, messages: m } = useTraitone();
  const [cut, setCut] = useState<'points' | 'parts'>('points');
  const full = format ?? ((value: number) => value.toLocaleString(m.locale));
  const brief = short ?? full;
  const view = buildMetric({ label, points, ...(goal === undefined ? {} : { goal }), ...(parts ? { parts } : {}), format: full, profile, messages: m });
  const at = (value: number) => `${(value / view.top) * 100}%`;
  const change = (value: number, base: number | undefined) => { const found = base === undefined ? null : rate(value, base); return found === null ? '–' : signed(found); };

  const chart = (
    <div className="tt-block">
      {view.showBefore || view.showGoal ? <p className="tt-legend">
        {view.showBefore ? <><span className="tt-legend__one tt-legend__one--before">{m.before(points.length)}</span><span className="tt-legend__one">{m.recent(points.length, label)}</span></> : null}
        {view.showGoal ? <span className="tt-legend__one tt-legend__one--goal">{view.goalText}</span> : null}</p> : null}
      <div className="tt-chart">
        <div className="tt-chart__scale" aria-hidden="true">{view.ticks.map((tick) => <span key={tick}>{brief(tick)}</span>)}{view.ticks.map((tick) => <b key={tick} style={{ bottom: at(tick) }}>{brief(tick)}</b>)}</div>
        <div className="tt-plot">
          {view.ticks.map((tick) => <div key={tick} className="tt-plot__grid" style={{ bottom: at(tick) }} />)}
          <div className="tt-plot__cols">{points.map((point, i) => (
            <div key={i} className="tt-col" tabIndex={0} role="img" aria-label={[point.label, full(point.value), point.before === undefined ? '' : `${m.table.before} ${full(point.before)}`, point.note].filter(Boolean).join(', ')}>
              {view.showBefore ? <span className="tt-col__bar tt-col__bar--before" style={{ height: at(point.before ?? 0) }} /> : null}
              <span className="tt-col__bar" style={{ height: at(point.value) }} />
              {i === view.best ? <span className="tt-col__value" style={{ bottom: `calc(${at(point.value)} + 2px)` }}>{brief(point.value)}</span> : null}
              <span className="tt-tip"><strong>{full(point.value)}</strong><span>{point.label}</span>{point.before === undefined ? null : <span>{m.table.before} {full(point.before)}</span>}{point.note ? <span>{point.note}</span> : null}</span>
            </div>))}</div>
          {view.showGoal ? <div className="tt-plot__goal" style={{ bottom: at(goal!) }} /> : null}
        </div>
        <div className="tt-chart__names" aria-hidden="true">{points.map((point, i) => <span key={i}>{point.short ?? point.label}</span>)}</div>
      </div>
      {view.hasNotes ? <div>{points.map((point, i) => (point.note ? <p key={i} className="tt-soft">{point.label}: {point.note}</p> : null))}</div> : null}
    </div>
  );
  const heads = [m.table.point, label, ...(view.hasBefore ? [m.table.before, m.table.change] : []), ...(goal === undefined ? [] : [m.table.vsGoal])];
  const table = (
    <table className="tt-table"><thead><tr>{heads.map((head) => <th key={head} scope="col" className="tt-table__cell tt-table__head">{head}</th>)}</tr></thead>
      <tbody>{points.map((point, i) => <tr key={i}><th scope="row" className="tt-table__cell">{point.label}</th><td className="tt-table__cell">{brief(point.value)}</td>
        {view.hasBefore ? <><td className="tt-table__cell">{brief(point.before!)}</td><td className="tt-table__cell">{change(point.value, point.before)}</td></> : null}
        {goal === undefined ? null : <td className="tt-table__cell">{change(point.value, goal)}</td>}</tr>)}</tbody></table>
  );
  const byPoint = view.tableFirst ? <>{table}{chart}</> : <>{chart}<More label={m.showTable}>{table}</More></>;
  const words = profile.explain === 'context';
  const byPart = view.parts.length ? <>{view.partSentence ? <p className="tt-text">{view.partSentence}</p> : null}
    <ul className="tt-bars">{view.parts.map((part) => <li key={part.name} className="tt-bars__row"><span className="tt-bars__name">{part.name}<span className="tt-soft">{words ? part.share : part.value}</span></span>
      <span className="tt-bars__track"><span className="tt-bars__bar" style={{ width: `${part.ratio * 70}%` }} /><span>{words ? part.value : part.share}</span></span></li>)}</ul></> : null;
  const name = partsLabel ?? m.cut;
  const body = !byPart ? byPoint : view.split === 'chosen'
    ? <><div><Choice label={m.cut} options={[{ id: 'points', label: m.byPoint }, { id: 'parts', label: name }]} value={cut} onChange={setCut} /></div>
      <div className="tt-block" hidden={cut !== 'points'}>{byPoint}</div><div className="tt-block" hidden={cut !== 'parts'}>{byPart}</div></>
    : <><section className="tt-block"><h3 className="tt-heading">{m.byPoint}</h3>{byPoint}</section><section className="tt-block"><h3 className="tt-heading">{name}</h3>{byPart}</section></>;
  const summary = view.tiles ? <Tiles tiles={view.tiles} /> : view.sentence ? <p className="tt-say">{view.sentence}</p> : null;
  return (
    <Card {...(title === undefined ? {} : { title })} {...(className ? { className } : {})}>
      {view.summaryFirst ? summary : null}{points.length ? body : null}{view.summaryFirst ? null : summary}
    </Card>
  );
}
