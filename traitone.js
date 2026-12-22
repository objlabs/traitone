'use strict';
// Traitone: the app says what its data means, the reader's profile decides how it is laid out.
// Rule for every part: a profile changes order and form, never which facts or actions exist.
(function () {
  const AXES = [
    { key: 'focus', ask: '얼마나 함께 볼까요?', options: [['around', '주변까지', 'E'], ['single', '하나에 집중', 'I']] },
    { key: 'start', ask: '무엇부터 볼까요?', options: [['detail', '세부부터', 'S'], ['overview', '전체부터', 'N']] },
    { key: 'explain', ask: '어떻게 설명할까요?', options: [['compare', '숫자로 비교', 'T'], ['context', '말로 풀어서', 'F']] },
    { key: 'arrange', ask: '어떻게 정리할까요?', options: [['ordered', '순서대로', 'J'], ['open', '자유롭게', 'P']] },
  ];
  const STORE = 'traitone';
  const listeners = new Set();

  const toCode = (profile) => AXES.map(({ key, options }) => options.find(([id]) => id === profile[key])[2]).join('');
  function fromCode(code) {
    const letters = String(code || '').toUpperCase();
    if (letters.length !== AXES.length) return null;
    const found = AXES.map(({ options }, i) => options.find(([, , letter]) => letter === letters[i]));
    return found.every(Boolean) ? Object.fromEntries(AXES.map(({ key }, i) => [key, found[i][0]])) : null;
  }
  const CODES = AXES.reduce((codes, { options }) => codes.flatMap((code) => options.map(([, , letter]) => code + letter)), ['']);

  // The choice stays in this browser. A link can carry a view so two people see the same screen.
  function first() {
    const linked = fromCode(new URLSearchParams(location.hash.slice(1)).get('view'));
    if (linked) return linked;
    try { return fromCode(localStorage.getItem(STORE)) || fromCode('ENTJ'); } catch { return fromCode('ENTJ'); }
  }
  let profile = first();
  function setProfile(change) {
    profile = { ...profile, ...change };
    try { localStorage.setItem(STORE, toCode(profile)); } catch { /* private window */ }
    for (const listener of listeners) listener(profile);
  }

  function el(tag, props = {}, ...children) {
    const node = document.createElement(tag);
    for (const [key, value] of Object.entries(props)) {
      if (value == null) continue;
      if (key === 'class') node.className = value;
      else if (key === 'style') for (const [name, v] of Object.entries(value)) node.style.setProperty(name, v);
      else if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
      else if (key in node) node[key] = value;
      else node.setAttribute(key, value);
    }
    node.append(...children.flat().filter((child) => child != null && child !== false));
    return node;
  }

  /** Draws now and after every profile change; keeps which <details> are open and where focus was. */
  function mount(host, draw) {
    const opened = new Map();
    const redraw = () => {
      const focused = host.contains(document.activeElement) ? document.activeElement.dataset.id : null;
      host.replaceChildren(draw(profile, redraw));
      for (const node of host.querySelectorAll('details')) {
        node.open = opened.get(node.dataset.id) || false;
        node.addEventListener('toggle', () => opened.set(node.dataset.id, node.open));
      }
      if (focused) host.querySelector(`[data-id="${CSS.escape(focused)}"]`)?.focus();
    };
    listeners.add(redraw);
    redraw();
    return () => listeners.delete(redraw);
  }

  const more = (id, label, ...children) =>
    el('details', { 'data-id': id }, el('summary', {}, label), ...children);
  const choice = (label, options, value, pick, id) => el('div', { class: 'tt-choice', role: 'group', 'aria-label': label },
    options.map(([key, name]) => el('button', {
      type: 'button', 'aria-pressed': String(key === value), 'data-id': `${id}-${key}`, onclick: () => pick(key),
    }, name)));

  function picker(host) {
    return mount(host, (now) => el('div', { class: 'tt-picker' }, AXES.map(({ key, ask, options }) =>
      el('fieldset', { class: 'tt-axis' }, el('legend', {}, ask),
        choice(ask, options, now[key], (value) => setProfile({ [key]: value }), key)))));
  }

  // -------------------------------------------------------------- collection

  const DAY = 86400000;
  const midnight = (date) => new Date(new Date(date).setHours(0, 0, 0, 0));
  const daysTo = (date) => Math.round((midnight(date) - midnight(Date.now())) / DAY);
  const day = (date) => new Date(date).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' });
  const left = (days) => (days < 0 ? `${-days}일 지남` : days === 0 ? '오늘까지' : `${days}일 남음`);
  const GROUPS = [['지난 일', (d) => d < 0], ['오늘', (d) => d === 0], ['이번 주', (d) => d > 0 && d < 7], ['그 뒤', (d) => d >= 7]];

  /** Things with a state and a due date. The last status means finished. */
  function collection(host, { title, items, fields, statuses, onchange }) {
    const last = statuses.at(-1).id;
    const of = (item, name) => item[fields[name]];
    let dragged = null;
    return mount(host, (now, redraw) => {
      const sorted = [...items].sort((a, b) => new Date(of(a, 'date')) - new Date(of(b, 'date')));
      const todo = sorted.filter((item) => of(item, 'status') !== last);
      const done = sorted.filter((item) => of(item, 'status') === last);
      const move = (item, status) => { item[fields.status] = status; onchange?.(item); redraw(); };

      const due = (item) => {
        const days = daysTo(of(item, 'date'));
        const text = of(item, 'status') === last ? '끝남' : left(days);
        return el('span', { class: text !== '끝남' && days < 0 ? 'tt-late' : null }, text);
      };
      const facts = (item) => (now.explain === 'compare'
        ? el('dl', { class: 'tt-facts' }, [['기한', day(of(item, 'date'))], ['남은 날', due(item)], ['담당', of(item, 'person')]]
          .map(([name, value]) => el('div', {}, el('dt', {}, name), el('dd', {}, value))))
        : el('p', { class: 'tt-soft' }, `${of(item, 'person')} 님이 ${day(of(item, 'date'))}까지 맡았어요. `, due(item)));
      const row = (item, full = now.start === 'detail') => el('div', {
        class: `tt-item${of(item, 'status') === last ? ' done' : ''}`,
      }, el('div', { class: 'tt-body' }, el('b', {}, of(item, 'title')),
        full ? [facts(item), el('p', { class: 'tt-soft' }, of(item, 'note'))]
          : [el('p', { class: 'tt-soft' }, due(item)),
            more(`item-${item.id}`, '자세히', facts(item), el('p', { class: 'tt-soft' }, of(item, 'note')))]),
      el('select', {
        'aria-label': `${of(item, 'title')} 상태`, 'data-id': `status-${item.id}`, onchange: (event) => move(item, event.target.value),
      }, statuses.map(({ id, name }) => el('option', { value: id, selected: id === of(item, 'status') }, name))));

      const list = (some) => (now.arrange === 'open'
        ? el('div', { class: 'tt-columns' }, statuses.map(({ id, name }) => {
          const inside = some.filter((item) => of(item, 'status') === id);
          const column = el('section', {
            class: 'tt-column',
            ondragover: (event) => { event.preventDefault(); column.classList.add('over'); },
            ondragleave: () => column.classList.remove('over'),
            ondrop: (event) => { event.preventDefault(); if (dragged) move(dragged, id); },
          }, el('h3', {}, `${name} ${inside.length}`), el('ul', { class: 'tt-items' }, inside.map((item) =>
            el('li', { draggable: true, ondragstart: () => { dragged = item; }, ondragend: () => { dragged = null; } }, row(item)))));
          return column;
        }))
        : el('div', { class: 'tt-block' }, [...GROUPS.map(([name, test]) => [name, some.filter((item) =>
          of(item, 'status') !== last && test(daysTo(of(item, 'date'))))]), ['끝난 일', some.filter((item) => of(item, 'status') === last)]]
          .filter(([, group]) => group.length).map(([name, group]) => el('section', {},
            el('h3', {}, `${name} ${group.length}`), el('ol', { class: 'tt-items' }, group.map((item) => el('li', {}, row(item))))))));

      const late = todo.filter((item) => daysTo(of(item, 'date')) < 0).length;
      const share = Math.round((done.length / items.length) * 100);
      const summary = now.explain === 'compare'
        ? el('dl', { class: 'tt-tiles' }, [['남은 일', `${todo.length}개`], ['기한 지남', `${late}개`], ['끝낸 비율', `${share}%`]]
          .map(([name, value]) => el('div', {}, el('dt', {}, name), el('dd', {}, value))))
        : el('p', { class: 'tt-say' }, todo.length
          ? `${items.length}개 중 ${done.length}개를 끝냈고(${share}%) ${todo.length}개가 남았어요. ${late ? `기한이 지난 일이 ${late}개 있으니 “${of(todo[0], 'title')}”부터 보면 좋아요.` : `다음은 “${of(todo[0], 'title')}”이에요.`}`
          : '모두 끝냈어요.');

      const body = now.focus === 'single' && todo.length
        ? [el('div', { class: 'tt-now tt-block' }, el('h3', {}, '지금 할 일'), row(todo[0], true)),
          more('rest', `나머지 ${items.length - 1}개`, list(sorted.filter((item) => item !== todo[0])))]
        : [list(sorted)];
      return el('section', { class: 'tt-panel' }, el('h2', {}, title),
        ...(now.start === 'overview' ? [summary, ...body] : [...body, summary]));
    });
  }

  // ----------------------------------------------------------------- measure

  const signed = (rate) => `${rate > 0 ? '+' : rate < 0 ? '−' : ''}${Math.abs(rate)}%`;
  const rate = (value, base) => Math.round((value / base - 1) * 100);
  const sum = (rows, key) => rows.reduce((total, one) => total + one[key], 0);
  function ceiling(value) {
    const unit = 10 ** Math.floor(Math.log10(value / 4));
    return [1, 2, 2.5, 5, 10].map((step) => step * unit).find((step) => step * 4 >= value) * 4;
  }

  /** An amount over days, with a goal, the days before and its parts. */
  function measure(host, { title, name, unit, days, goal, parts, partsName, format, short }) {
    let shown = 'days';
    return mount(host, (now, redraw) => {
      const total = sum(days, 'value');
      const before = sum(days, 'before');
      const best = days.reduce((a, b) => (b.value > a.value ? b : a));
      const goalAll = goal * days.length;
      const compare = now.explain === 'compare';

      const headline = compare
        ? el('dl', { class: 'tt-tiles' }, [[`최근 ${days.length}일 ${name}`, format(total)], ['목표 대비', signed(rate(total, goalAll))], [`그 전 ${days.length}일 대비`, signed(rate(total, before))]]
          .map(([label, value]) => el('div', {}, el('dt', {}, label), el('dd', {}, value))))
        : el('p', { class: 'tt-say' }, `최근 ${days.length}일 ${name}은 ${format(total)}이에요. 그 전 ${days.length}일보다 ${Math.abs(rate(total, before))}% ${total >= before ? '늘었고' : '줄었고'}, 하루 목표 ${short(goal)}보다 ${Math.abs(rate(total, goalAll))}% ${total >= goalAll ? '많아요' : '적어요'}. ${best.label}에 가장 많았어요${best.event ? `. 이날 ${best.event}` : ''}.`);

      const top = ceiling(Math.max(goal, ...days.flatMap((one) => [one.value, one.before])));
      const at = (value) => `${(value / top) * 100}%`;
      const chart = el('div', { class: 'tt-block' },
        compare ? el('p', { class: 'tt-legend' },
          el('span', { style: { '--key': 'var(--tt-before)' } }, `그 전 ${days.length}일`), el('span', { style: { '--key': 'var(--tt-series)' } }, `최근 ${days.length}일`), el('span', { class: 'tt-goal' }, `하루 목표 ${short(goal)}`)) : null,
        el('div', { class: 'tt-chart' }, el('div', { class: 'tt-plot' },
          [1, 2, 3, 4].map((n) => el('div', { class: 'tt-grid', style: { bottom: `${n * 25}%` } }, el('span', {}, short(top * n / 4)))),
          el('div', { class: 'tt-cols' }, days.map((one) => el('div', {
            class: 'tt-col', tabIndex: 0, role: 'img',
            'aria-label': `${one.label} ${format(one.value)}, 그 전 주 ${format(one.before)}${one.event ? `, ${one.event}` : ''}`,
          },
          compare ? el('i', { style: { height: at(one.before), '--key': 'var(--tt-before)' } }) : null,
          el('i', { style: { height: at(one.value), '--key': 'var(--tt-series)' } }),
          one === best ? el('em', { style: { bottom: `calc(${at(one.value)} + 2px)` } }, short(one.value)) : null,
          el('div', { class: 'tt-tip' }, el('b', {}, format(one.value)), el('br'), `${one.label}`, el('br'), `그 전 주 ${format(one.before)}`, one.event ? [el('br'), one.event] : null)))),
          compare ? el('div', { class: 'tt-target', style: { bottom: at(goal) } }) : null),
        el('div', { class: 'tt-xs', 'aria-hidden': 'true' }, days.map((one) => el('span', {}, one.short)))));

      const table = el('table', { class: 'tt-table' },
        el('thead', {}, el('tr', {}, ['날짜', `${name}(${unit})`, '그 전 주', '차이', '목표 대비'].map((text) => el('th', { scope: 'col' }, text)))),
        el('tbody', {}, days.map((one) => el('tr', {}, el('th', { scope: 'row' }, one.label),
          [short(one.value), short(one.before), signed(rate(one.value, one.before)), signed(rate(one.value, goal))].map((text) => el('td', {}, text))))));
      const events = days.filter((one) => one.event);
      const why = el('ul', { class: 'tt-soft' }, events.map((one) => el('li', {}, `${one.label}: ${one.event}`)));

      const most = Math.max(...parts.map((part) => part.value));
      const percent = (part) => `${Math.round((part.value / sum(parts, 'value')) * 100)}%`;
      const split = el('div', { class: 'tt-block' },
        compare ? null : el('p', {}, `${parts[0].name}의 비중이 ${percent(parts[0])}로 가장 커요.`),
        el('ul', { class: 'tt-bars' }, parts.map((part) => el('li', {}, el('span', {}, part.name, el('br'),
          el('span', { class: 'tt-soft' }, compare ? format(part.value) : percent(part))),
        el('div', {}, el('i', { style: { width: `${(part.value / most) * 70}%` } }), el('span', {}, compare ? percent(part) : format(part.value)))))));

      const daysBlock = now.start === 'detail' ? [table, chart, why] : [chart, why, more('table', '날짜별 숫자 보기', table)];
      const views = [['days', '날짜별', daysBlock], ['parts', partsName, [split]]];
      const body = now.arrange === 'open'
        ? [el('div', {}, choice('나눠 보기', views, shown, (value) => { shown = value; redraw(); }, 'cut')),
          ...views.map(([id, , inside]) => el('div', { class: 'tt-block', hidden: id !== shown }, inside))]
        : views.map(([, label, inside], i) => el('section', { class: 'tt-block' }, el('h3', { class: 'tt-step', 'data-step': i + 1 }, label), inside));
      return el('section', { class: 'tt-panel' }, el('h2', {}, title),
        ...(now.start === 'overview' ? [headline, ...body] : [...body, headline]));
    });
  }

  function feed(host, { title, items }) {
    return mount(host, () => el('section', { class: 'tt-panel' }, el('h2', {}, title),
      el('ul', { class: 'tt-feed' }, items.map((item) => el('li', {}, el('b', {}, item.person), ` ${item.text}`, el('div', { class: 'tt-soft' }, item.when))))));
  }

  /** Main parts and what happens around them: side by side, or one at a time. */
  function page(host, { main, around }) {
    const parts = [...main, ...around].map((part) => ({ ...part, host: el('div') }));
    for (const part of parts) part.draw(part.host);
    let shown = parts[0].name;
    return mount(host, (now, redraw) => {
      const single = now.focus === 'single';
      for (const part of parts) part.host.hidden = single && part.name !== shown;
      const hosts = (some) => parts.filter((part) => some.some((one) => one.name === part.name)).map((part) => part.host);
      return el('div', { class: 'tt-page', 'data-focus': now.focus },
        single ? el('nav', { class: 'tt-tabs', 'aria-label': '볼 내용' }, choice('볼 내용', parts.map(({ name }) => [name, name]), shown, (name) => { shown = name; redraw(); }, 'tab')) : null,
        el('div', { class: 'tt-main' }, hosts(main)), el('div', { class: 'tt-around' }, hosts(around)));
    });
  }

  window.Traitone = {
    AXES, CODES, picker, page, collection, measure, feed, mount, el, setProfile, fromCode, toCode,
    get profile() { return { ...profile }; },
  };
}());
