import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import '../src/styles.css';
import './site.css';
import { DEFAULT_LOOKS, DEFAULT_THEME, themeCss, type ComponentLooks, type Theme } from '../src/core/index.ts';
import { Badge, Button, Card, Checkbox, Choice, Dialog, Input, List, Metric, Notice, Select, Tabs, TraitPicker, TraitoneProvider } from '../src/react/index.ts';
import { bundle, save } from './bundle.ts';
import { parts, sales, short, statuses, taskFields, tasks, won } from './sample.ts';
import { Header } from './shell.tsx';
import { zip } from './zip.ts';

type Full = Required<Omit<Theme, 'components'>> & Pick<Theme, 'components'>;
const FONTS = [
  { id: DEFAULT_THEME.font as string, label: '기기 기본 글꼴' },
  { id: '"Iowan Old Style", "Palatino Linotype", "AppleMyungjo", "Batang", "Noto Serif KR", serif', label: '명조' },
  { id: 'ui-rounded, "SF Pro Rounded", "Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", sans-serif', label: '둥근 글꼴' },
  { id: 'ui-monospace, Menlo, Consolas, "Apple SD Gothic Neo", "Malgun Gothic", monospace', label: '고정폭' },
];
const PRESETS: { name: string; theme: Partial<Full> }[] = [
  { name: '기본', theme: {} },
  { name: '또렷', theme: { accent: '#1d4ed8', tint: 0, radius: 4, surface: 'line', density: 'compact', size: 14 } },
  { name: '포근', theme: { accent: '#c2410c', tint: 6, radius: 18, surface: 'raised', density: 'roomy' } },
  { name: '먹', theme: { accent: '#27272a', tint: 0, radius: 0, surface: 'line' } },
  { name: '숲', theme: { accent: '#3f6212', tint: 8, radius: 12, surface: 'flat' } },
  { name: '팝', theme: { accent: '#db2777', tint: 4, radius: 24, surface: 'raised', components: { Button: { shape: 'pill' }, Badge: { shape: 'pill' }, Checkbox: { look: 'switch' } } } },
];
const LOOKS: { [K in keyof ComponentLooks]: Record<keyof ComponentLooks[K], { label: string; options: Record<string, string> }> } = {
  Button: { size: { label: '크기', options: { sm: '작게', md: '보통', lg: '크게' } }, shape: { label: '모양', options: { rounded: '모서리 값 따름', pill: '완전히 둥글게' } } },
  Field: { size: { label: '크기', options: { sm: '작게', md: '보통', lg: '크게' } }, look: { label: '모양', options: { line: '테두리', filled: '채움' } } },
  Checkbox: { look: { label: '모양', options: { check: '체크', switch: '스위치' } } },
  Tabs: { look: { label: '모양', options: { pill: '버튼', line: '밑줄' } } },
  Card: { padding: { label: '안쪽 여백', options: { sm: '좁게', md: '보통', lg: '넓게' } } },
  Badge: { look: { label: '색', options: { soft: '배경', line: '테두리' } }, shape: { label: '모양', options: { rounded: '모서리 값 따름', pill: '완전히 둥글게' } } },
  Notice: { look: { label: '색', options: { soft: '배경', line: '테두리' } } },
  Dialog: { align: { label: '정렬', options: { start: '왼쪽', center: '가운데' } } },
};
const base: Full = { ...DEFAULT_THEME };

/** Leaves out what is the same as the default, so the saved theme stays short. */
function trim(theme: Full): Theme {
  const components = Object.fromEntries(Object.entries(theme.components ?? {}).map(([name, looks]) =>
    [name, Object.fromEntries(Object.entries(looks).filter(([key, value]) => value !== (DEFAULT_LOOKS as unknown as Record<string, Record<string, string>>)[name]?.[key]))])
    .filter(([, looks]) => Object.keys(looks as object).length));
  const values = Object.fromEntries(Object.entries(theme).filter(([key, value]) => key !== 'components' && value !== base[key as keyof Full]));
  return { ...values, ...(Object.keys(components).length ? { components } : {}) };
}
/** A theme in a link was written by someone else: keep only values this page could have made. */
function fromLink(): Full {
  try {
    const given = JSON.parse(new URLSearchParams(location.hash.slice(1)).get('theme') ?? '{}') as Record<string, unknown>;
    const next: Full = { ...base };
    const number = (key: 'tint' | 'radius' | 'size', low: number, high: number) => { const value = given[key]; if (typeof value === 'number' && value >= low && value <= high) next[key] = value; };
    if (/^#[0-9a-f]{6}$/i.test(String(given.accent))) next.accent = String(given.accent);
    number('tint', 0, 12); number('radius', 0, 24); number('size', 13, 18);
    if (FONTS.some((font) => font.id === given.font)) next.font = given.font as string;
    if (['compact', 'regular', 'roomy'].includes(given.density as string)) next.density = given.density as Full['density'];
    if (['flat', 'line', 'raised'].includes(given.surface as string)) next.surface = given.surface as Full['surface'];
    if (['system', 'light', 'dark'].includes(given.mode as string)) next.mode = given.mode as Full['mode'];
    const components: Record<string, Record<string, string>> = {};
    for (const [name, looks] of Object.entries(LOOKS)) for (const [key, { options }] of Object.entries(looks as Record<string, { options: Record<string, string> }>)) {
      const value = (given.components as typeof components | undefined)?.[name]?.[key];
      if (typeof value === 'string' && Object.hasOwn(options, value)) (components[name] ??= {})[key] = value;
    }
    return { ...next, components: components as NonNullable<Theme['components']> };
  } catch { return base; }
}

function Range({ label, value, min, max, unit, onChange }: { label: string; value: number; min: number; max: number; unit: string; onChange: (value: number) => void }) {
  return <label className="control"><span className="control__name">{label}<output>{value}{unit}</output></span><input type="range" min={min} max={max} value={value} onChange={(event) => onChange(Number(event.target.value))} /></label>;
}
function Pick<V extends string>({ label, value, options, onChange }: { label: string; value: V; options: Record<V, string>; onChange: (value: V) => void }) {
  return <div className="control"><span className="control__name">{label}</span><Choice label={label} value={value} onChange={onChange} options={(Object.entries(options) as [V, string][]).map(([id, name]) => ({ id, label: name }))} /></div>;
}

function Maker() {
  const [theme, setTheme] = useState<Full>(fromLink);
  const [accent, setAccent] = useState(theme.accent);
  const [said, setSaid] = useState('');
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState(tasks);
  const stage = useRef<HTMLDivElement>(null);
  const kept = useMemo(() => trim(theme), [theme]);
  const change = (next: Partial<Full>) => { setTheme((now) => ({ ...now, ...next })); setSaid(''); };
  useEffect(() => setAccent(theme.accent), [theme.accent]);
  useEffect(() => { history.replaceState(null, '', Object.keys(kept).length ? `#theme=${encodeURIComponent(JSON.stringify(kept))}` : location.pathname + location.search); }, [kept]);
  const copy = async (text: string, done: string) => { try { await navigator.clipboard.writeText(text); setSaid(done); } catch { setSaid('복사하지 못했습니다. 브라우저의 클립보드 권한을 확인해 주세요.'); } };
  const all = () => {
    const html = [...stage.current!.querySelectorAll('.specimen__stage')].map((node) => node.innerHTML).join('\n');
    save('traitone.zip', zip(bundle({ ...base, ...kept }, html)), 'application/zip');
    setSaid('내려받았습니다. 압축을 풀고 README.md부터 보세요.');
  };

  const specimen = (name: keyof ComponentLooks, title: string, content: ReactNode, code: string) => (
    <Card title={title} padding="md" className="specimen">
      <div className="specimen__stage">{content}</div>
      <div className="looks">{Object.entries(LOOKS[name] as Record<string, { label: string; options: Record<string, string> }>).map(([key, { label, options }]) => (
        <label key={key} className="look">{label}<select value={({ ...DEFAULT_LOOKS[name], ...theme.components?.[name] } as Record<string, string>)[key]}
          onChange={(event) => change({ components: { ...theme.components, [name]: { ...theme.components?.[name], [key]: event.target.value } } })}>
          {Object.entries(options).map(([id, text]) => <option key={id} value={id}>{text}</option>)}</select></label>))}</div>
      <details><summary className="tt-more__label">코드</summary><pre className="code">{code}</pre><Button size="sm" variant="quiet" onClick={() => copy(code, `${title} 코드를 복사했습니다.`)}>코드 복사</Button></details>
    </Card>
  );

  return (
    <div className="maker">
      <aside className="maker__panel" aria-label="테마 설정">
        <div className="control"><span className="control__name">바로 고르기</span><div className="presets">{PRESETS.map((preset) => {
          const next: Full = { ...base, ...preset.theme };
          return <button key={preset.name} type="button" className="preset" aria-pressed={JSON.stringify(trim(next)) === JSON.stringify(kept)} onClick={() => change({ ...next, mode: theme.mode, components: preset.theme.components })}>
            <i style={{ background: next.accent, borderRadius: Math.min(next.radius, 11) }} />{preset.name}</button>;
        })}</div></div>
        <div className="control"><label className="control__name" htmlFor="accent">대표 색</label><div className="color"><input type="color" aria-label="대표 색 고르기" value={theme.accent} onChange={(event) => change({ accent: event.target.value })} />
          <input id="accent" className="tt-input" value={accent} maxLength={7} spellCheck={false} onChange={(event) => { setAccent(event.target.value); if (/^#[0-9a-f]{6}$/i.test(event.target.value)) change({ accent: event.target.value.toLowerCase() }); }} onBlur={() => setAccent(theme.accent)} /></div>
          <span className="tt-soft">글자색과 어두운 화면의 색은 읽기 쉽게 자동으로 맞춥니다.</span></div>
        <Range label="배경에 섞는 색" value={theme.tint} min={0} max={12} unit="%" onChange={(tint) => change({ tint })} />
        <Range label="모서리" value={theme.radius} min={0} max={24} unit="px" onChange={(radius) => change({ radius })} />
        <Range label="글자 크기" value={theme.size} min={13} max={18} unit="px" onChange={(size) => change({ size })} />
        <Pick label="간격" value={theme.density} options={{ compact: '촘촘', regular: '보통', roomy: '넉넉' }} onChange={(density) => change({ density })} />
        <Pick label="카드" value={theme.surface} options={{ flat: '평평', line: '테두리', raised: '그림자' }} onChange={(surface) => change({ surface })} />
        <Pick label="화면 밝기" value={theme.mode} options={{ system: '기기 설정', light: '밝게', dark: '어둡게' }} onChange={(mode) => change({ mode })} />
        <div className="control"><label className="control__name" htmlFor="font">글꼴</label><select id="font" className="tt-input" value={theme.font} onChange={(event) => change({ font: event.target.value })}>{FONTS.map((font) => <option key={font.label} value={font.id}>{font.label}</option>)}</select></div>
        <div className="downloads">
          <Button variant="primary" onClick={all}>전체 내려받기 (ZIP)</Button>
          <Button onClick={() => { save('traitone-theme.css', themeCss({ ...base, ...kept }), 'text/css'); setSaid('테마 CSS를 내려받았습니다.'); }}>CSS만</Button>
          <Button onClick={() => copy(location.href, '이 테마의 링크를 복사했습니다.')}>링크 복사</Button>
          <p className="tt-soft" role="status">{said}</p>
        </div>
      </aside>

      <TraitoneProvider theme={theme} className="maker__preview" storageKey="traitone">
        <h1 className="tt-title">기본 컴포넌트</h1>
        <div className="specimens" ref={stage}>
          {specimen('Button', 'Button', <><div className="row tt-actions" style={{ justifyContent: 'flex-start' }}><Button variant="primary">저장</Button><Button>취소</Button><Button variant="quiet">건너뛰기</Button></div><div className="row tt-actions" style={{ justifyContent: 'flex-start' }}><Button variant="danger">삭제</Button><Button disabled>쓸 수 없음</Button></div></>,
            '<Button variant="primary" onClick={save}>저장</Button>\n<Button>취소</Button>\n<Button variant="danger">삭제</Button>')}
          {specimen('Field', 'Input, Select', <><Input label="가게 이름" placeholder="예: 모퉁이 카페" hint="영수증에 그대로 나옵니다." /><Input label="이메일" defaultValue="hello@" error="이메일 주소를 끝까지 적어 주세요." /><Select label="업종" options={[{ id: 'cafe', label: '카페' }, { id: 'bakery', label: '빵집' }]} /></>,
            '<Input label="가게 이름" hint="영수증에 그대로 나옵니다." />\n<Input label="이메일" error="이메일 주소를 끝까지 적어 주세요." />\n<Select label="업종" options={[{ id: \'cafe\', label: \'카페\' }]} />')}
          {specimen('Checkbox', 'Checkbox', <><Checkbox label="마감 하루 전에 알림 받기" defaultChecked /><Checkbox label="매주 매출 요약 받기" /></>, '<Checkbox label="알림 받기" checked={on} onChange={(e) => setOn(e.target.checked)} />')}
          {specimen('Tabs', 'Tabs', <Tabs label="기간" tabs={[{ id: 'week', label: '이번 주', content: <p className="tt-text">손님 412명이 다녀갔습니다.</p> }, { id: 'month', label: '이번 달', content: <p className="tt-text">손님 1,730명이 다녀갔습니다.</p> }]} />,
            "<Tabs label=\"기간\" tabs={[\n  { id: 'week', label: '이번 주', content: <Week /> },\n  { id: 'month', label: '이번 달', content: <Month /> },\n]} />")}
          {specimen('Card', 'Card', <div className="tt-now" style={{ padding: 12 }}><Card title="오늘의 예약"><p className="tt-text">오후 3시에 네 명이 옵니다.</p></Card></div>, '<Card title="오늘의 예약">\n  <p>오후 3시에 네 명이 옵니다.</p>\n</Card>')}
          {specimen('Badge', 'Badge', <div className="row"><Badge>대기</Badge><Badge tone="success">완료</Badge><Badge tone="warning">확인 필요</Badge><Badge tone="danger">지연</Badge></div>, '<Badge tone="success">완료</Badge>')}
          {specimen('Notice', 'Notice', <><Notice tone="success" title="저장했습니다" /><Notice tone="danger" title="저장하지 못했습니다">인터넷 연결을 확인하고 다시 눌러 주세요.</Notice></>, '<Notice tone="danger" title="저장하지 못했습니다">\n  인터넷 연결을 확인하고 다시 눌러 주세요.\n</Notice>')}
          {specimen('Dialog', 'Dialog', <><div><Button onClick={() => setOpen(true)}>대화 상자 열기</Button></div><Dialog open={open} onClose={() => setOpen(false)} title="이 메뉴를 지울까요?" actions={<><Button onClick={() => setOpen(false)}>취소</Button><Button variant="danger" onClick={() => setOpen(false)}>지우기</Button></>}><p className="tt-text">지우면 지난 판매 기록에서만 볼 수 있습니다.</p></Dialog></>,
            '<Dialog\n  open={open}\n  onClose={() => setOpen(false)}\n  title="이 메뉴를 지울까요?"\n  actions={<Button variant="danger" onClick={remove}>지우기</Button>}\n>\n  지우면 지난 판매 기록에서만 볼 수 있습니다.\n</Dialog>')}
        </div>
        <h2 className="tt-title">보는 사람에 따라 바뀌는 컴포넌트</h2>
        <Card><TraitPicker /></Card>
        <List title="List" items={items} fields={taskFields} statuses={statuses} onStatusChange={(task, state) => setItems(items.map((one) => (one.id === task.id ? { ...one, state } : one)))} />
        <Metric title="Metric" label="매출" points={sales} goal={480000} parts={parts} partsLabel="메뉴별" format={won} short={short} />
      </TraitoneProvider>
    </div>
  );
}

createRoot(document.getElementById('root')!).render(<TraitoneProvider className="site"><Header here="theme" /><Maker /></TraitoneProvider>);
