'use strict';
const T = window.Traitone;
const $ = (id) => document.getElementById(id);
const date = (offset) => { const d = new Date(); d.setHours(9, 0, 0, 0); d.setDate(d.getDate() + offset); return d; };

const tasks = [
  [-1, '원두 20kg 주문', '지훈', 'todo', '남은 원두로는 이틀 정도 팔 수 있어요.'],
  [0, '우유 거래처에 가격 묻기', '서연', 'doing', '다음 달부터 가격이 오른다고 들었어요.'],
  [0, '주말 근무표 확정', '하늘', 'todo', '토요일 오후에 한 명이 더 필요해요.'],
  [2, '겨울 메뉴 사진 찍기', '서연', 'todo', '자연광이 드는 오전에 찍기로 했어요.'],
  [4, '에스프레소 기계 점검', '지훈', 'doing', '추출 시간이 조금씩 길어지고 있어요.'],
  [9, '단골 쿠폰 문구 정하기', '하늘', 'todo', '열 번째 방문에 음료 한 잔을 드려요.'],
  [-2, '입간판 고치기', '하늘', 'done', '바람에 넘어져 다리를 새로 달았어요.'],
  [-3, '디저트 진열장 청소', '서연', 'done', '매주 같은 요일에 하기로 했어요.'],
].map(([offset, name, owner, state, why], id) => ({ id, name, owner, state, why, due: date(offset) }));

const sales = [
  [412000, 398000], [438000, 421000], [395000, 430000, '비가 내렸어요'], [471000, 442000],
  [563000, 497000], [702000, 588000, '근처에서 플리마켓이 열렸어요'], [534000, 541000],
].map(([value, before, event], i) => {
  const at = date(i - 7);
  return { value, before, event, label: at.toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'short' }), short: at.toLocaleDateString('ko-KR', { weekday: 'short' }) };
});
const man = (value) => `${(value / 10000).toLocaleString('ko-KR', { maximumFractionDigits: 1 })}만`;

const taskOptions = {
  title: '할 일', items: tasks,
  fields: { title: 'name', status: 'state', date: 'due', person: 'owner', note: 'why' },
  statuses: [{ id: 'todo', name: '할 일' }, { id: 'doing', name: '하는 중' }, { id: 'done', name: '끝남' }],
};
const salesOptions = {
  title: '매출', name: '매출', unit: '원', days: sales, goal: 480000, partsName: '메뉴별',
  parts: [['커피', 1758000], ['디저트', 947000], ['차·음료', 562000], ['원두 판매', 248000]].map(([name, value]) => ({ name, value })),
  format: (value) => `${man(value)} 원`, short: man,
};

T.page($('page'), {
  main: [
    { name: '할 일', draw: (host) => T.collection(host, taskOptions) },
    { name: '매출', draw: (host) => T.measure(host, salesOptions) },
  ],
  around: [{ name: '활동', draw: (host) => T.feed(host, { title: '활동', items: [
    { person: '서연', text: '님이 우유 거래처에 전화했어요.', when: '20분 전' },
    { person: '하늘', text: '님이 입간판을 고쳤어요.', when: '2시간 전' },
    { person: '지훈', text: '님이 기계 점검을 예약했어요.', when: '어제' },
  ] }) }],
});
T.picker($('picker'));

const TONES = ['#257de0', '#f47230', '#00b894', '#6a4ce2'];
T.mount($('mark'), (now) => T.el('div', { class: 'mark', 'aria-hidden': 'true' }, T.AXES.map(({ key, options }, i) =>
  T.el('i', { class: now[key] === options[1][0] ? 'down' : '', style: { '--tone': TONES[i] } }))));

$('code').append(...T.CODES.map((code) => T.el('option', { value: code }, code)));
$('code').onchange = (event) => T.setProfile(T.fromCode(event.target.value));
T.mount(document.createElement('div'), (now) => { $('code').value = T.toCode(now); $('copied').textContent = ''; return ''; });

$('link').onclick = async () => {
  const url = `${location.href.split('#')[0]}#view=${T.toCode(T.profile)}`;
  try { await navigator.clipboard.writeText(url); $('copied').textContent = '복사했습니다.'; } catch { location.hash = `view=${T.toCode(T.profile)}`; $('copied').textContent = '주소창의 주소를 복사해 주세요.'; }
};
$('source').textContent = `Traitone.picker(pickerElement);

Traitone.collection(element, {
  title: '할 일',
  items: tasks,
  fields: { title: 'name', status: 'state', date: 'due', person: 'owner', note: 'why' },
  statuses: [{ id: 'todo', name: '할 일' }, { id: 'doing', name: '하는 중' }, { id: 'done', name: '끝남' }],
});

// 표, 보드, 문장, 숫자 중 무엇으로 보여 줄지는 적지 않습니다.
// 보는 사람이 고른 네 가지 방식에 따라 Traitone이 정합니다.`;
