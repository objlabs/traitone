import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CODES, DEFAULT_PROFILE, accentColors, buildList, buildMetric, contrast, en, fromCode, ko, themeVars, toCode } from '../dist/core/index.js';

const now = new Date(2026, 11, 22, 12).getTime();
const at = (days) => new Date(2026, 11, 22 + days, 9);
const items = [
  { name: 'a', state: 'todo', due: at(-1) }, { name: 'b', state: 'doing', due: at(0) }, { name: 'c', state: 'todo', due: at(3) },
  { name: 'd', state: 'todo', due: at(20) }, { name: 'e', state: 'todo', due: null }, { name: 'f', state: 'done', due: at(-5) },
];
const fields = { title: 'name', status: 'state', date: 'due' };
const statuses = ['todo', 'doing', 'done'].map((id) => ({ id, label: id }));

test('16 codes round-trip and bad codes are refused', () => {
  assert.equal(new Set(CODES).size, 16);
  for (const code of CODES) assert.equal(toCode(fromCode(code)), code);
  for (const bad of ['', null, 'XXXX', 'INF', 'INFPP']) assert.equal(fromCode(bad), null);
});
for (const messages of [ko, en]) test(`every profile keeps every item (${messages.locale})`, () => {
  for (const code of CODES) for (const given of [fields, { title: 'name', status: 'state' }]) {
    const view = buildList({ items, fields: given, statuses, profile: fromCode(code), messages, now });
    const shown = [...(view.now ? [view.now] : []), ...view.groups.flatMap((group) => group.rows)].map((row) => row.title).sort();
    assert.deepEqual(shown, ['a', 'b', 'c', 'd', 'e', 'f'], code);
  }
});
test('empty, status-free and zero data do not break', () => {
  for (const code of CODES) {
    const profile = fromCode(code);
    assert.equal(buildList({ items: [], fields, statuses, profile, messages: ko }).count, 0);
    buildList({ items: [{ name: 'x' }], fields: { title: 'name' }, profile, messages: ko });
    const text = JSON.stringify([[], [{ label: 'x', value: 0, before: 0 }]].map((points) => buildMetric({ label: 'x', points, goal: 0, parts: [{ name: 'p', value: 0 }], format: String, profile, messages: ko })));
    assert.doesNotMatch(text, /NaN|undefined|Infinity/);
  }
});
test('late means before today and not finished', () => {
  const view = buildList({ items, fields, statuses, profile: DEFAULT_PROFILE, messages: ko, now });
  assert.deepEqual(view.groups.map((group) => [group.id, group.rows.map((row) => row.title).join('')]), [['late', 'a'], ['today', 'b'], ['week', 'c'], ['later', 'de'], ['done', 'f']]);
});
test('any main color stays readable in light and dark', () => {
  const steps = ['00', '33', '66', '99', 'cc', 'ff'];
  for (const r of steps) for (const g of steps) for (const b of steps) {
    const { light, dark } = accentColors(`#${r}${g}${b}`);
    for (const set of [light, dark]) assert.ok(contrast(set.fill, set.on) >= 4.5, `#${r}${g}${b} on`);
    assert.ok(contrast(light.text, '#ffffff') >= 4.5 && contrast(dark.text, '#191a1c') >= 4.5, `#${r}${g}${b} text`);
  }
});
test('a theme writes only what it sets', () => {
  assert.deepEqual(themeVars({}), {});
  assert.deepEqual(themeVars({ radius: 4 }), { '--tt-radius': '4px' });
  assert.deepEqual(themeVars({ accent: 'red; } body {' }), {});
});
