import type { Messages } from './messages.ts';
import type { Profile } from './profile.ts';

/** A property name, or a function that reads the value. */
export type Read<T, V> = (keyof T & string) | ((item: T) => V);
export interface ListFields<T> {
  title: Read<T, string>;
  id?: Read<T, string | number>;
  status?: Read<T, string>;
  date?: Read<T, Date | string | number | null | undefined>;
  person?: Read<T, string | null | undefined>;
  note?: Read<T, string | null | undefined>;
}
/** The last status means finished. */
export interface Status { id: string; label: string }

export interface Row<T> {
  item: T; id: string; title: string; status: string | null; done: boolean; late: boolean;
  due: string | null; note: string | null;
  /** Number form: name and value. */
  facts: { name: string; value: string; late: boolean }[];
  /** Word form of the same facts. */
  sentence: string;
}
export interface Group<T> { id: string; label: string; rows: Row<T>[] }
export interface ListView<T> {
  form: 'groups' | 'board' | 'cards';
  /** Shown large on its own when the reader wants one thing at a time. */
  now: Row<T> | null;
  groups: Group<T>[];
  /** How many rows the groups hold. */
  count: number;
  expanded: boolean;
  summaryFirst: boolean;
  tiles: { label: string; value: string }[] | null;
  sentence: string | null;
}

const DAY = 86_400_000;
const midnight = (time: number) => new Date(time).setHours(0, 0, 0, 0);

/** Decides how a list looks. Has no React or DOM, so any framework can draw the result. */
export function buildList<T>({ items, fields, statuses = [], profile, messages: m, now = Date.now() }: {
  items: readonly T[]; fields: ListFields<T>; statuses?: readonly Status[]; profile: Profile; messages: Messages; now?: number;
}): ListView<T> {
  const read = <V,>(item: T, how: Read<T, V> | undefined): V | undefined =>
    (how === undefined ? undefined : typeof how === 'function' ? how(item) : (item[how] as V));
  const last = statuses.at(-1)?.id;
  const rows = items.map((item, index) => {
    const date = read(item, fields.date);
    const time = date == null ? null : new Date(date).getTime();
    const status = read(item, fields.status) ?? null;
    const done = last !== undefined && status === last;
    const days = time === null ? null : Math.round((midnight(time) - midnight(now)) / DAY);
    const day = time === null ? null : new Date(time).toLocaleDateString(m.locale, { month: 'long', day: 'numeric' });
    const due = done ? m.finished : days === null ? null : m.left(days);
    const late = !done && days !== null && days < 0;
    const person = read(item, fields.person) ?? null;
    const facts: Row<T>['facts'] = [];
    if (day) facts.push({ name: m.due, value: day, late: false });
    if (day && due) facts.push({ name: m.remaining, value: due, late });
    if (person) facts.push({ name: m.person, value: person, late: false });
    const row: Row<T> = {
      item, id: String(read(item, fields.id) ?? index), title: read(item, fields.title) ?? '', status, done, late, due,
      note: read(item, fields.note) ?? null, facts, sentence: m.assigned(person, day),
    };
    return { row, days, time };
  });
  // Without dates the app's own order is the order.
  if (fields.date) rows.sort((a, b) => (a.time ?? Infinity) - (b.time ?? Infinity) || 0);
  const open = rows.filter(({ row }) => !row.done);
  const next = open[0]?.row ?? null;
  const single = profile.focus === 'single' ? next : null;
  const listed = rows.filter(({ row }) => row !== single);

  const pick = (id: string, label: string, test: (one: (typeof rows)[number]) => boolean): Group<T> =>
    ({ id, label, rows: listed.filter(test).map(({ row }) => row) });
  const form = profile.arrange === 'ordered' ? 'groups' : statuses.length ? 'board' : 'cards';
  const between = (from: number, to: number) => ({ row, days }: (typeof rows)[number]) => !row.done && (days ?? Infinity) >= from && (days ?? Infinity) < to;
  const groups = form === 'board'
    ? statuses.map(({ id, label }) => pick(id, label, ({ row }) => row.status === id))
    : form === 'cards' || !fields.date
      ? [pick('all', m.groups.all, ({ row }) => !row.done), pick('done', m.groups.done, ({ row }) => row.done)].filter((group) => group.rows.length)
      : [pick('late', m.groups.late, between(-Infinity, 0)), pick('today', m.groups.today, between(0, 1)), pick('week', m.groups.week, between(1, 7)),
        pick('later', m.groups.later, ({ row, days }) => !row.done && (days ?? Infinity) >= 7), pick('done', m.groups.done, ({ row }) => row.done)].filter((group) => group.rows.length);

  const finished = rows.length - open.length;
  const share = rows.length ? Math.round((finished / rows.length) * 100) : 0;
  const late = open.filter(({ row }) => row.late).length;
  const summary = statuses.length > 0 && rows.length > 0;
  return {
    form, now: single, groups, count: listed.length,
    expanded: profile.start === 'detail', summaryFirst: profile.start === 'overview',
    tiles: summary && profile.explain === 'compare'
      ? [{ label: m.tiles.open, value: m.count(open.length) }, ...(fields.date ? [{ label: m.tiles.late, value: m.count(late) }] : []), { label: m.tiles.share, value: `${share}%` }] : null,
    sentence: summary && profile.explain === 'context' ? m.summary(open.length, finished, share, late, next?.title ?? null) : null,
  };
}
