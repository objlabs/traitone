import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import '../src/styles.css';
import './site.css';
import { CODES, fromCode, toCode } from '../src/core/index.ts';
import { Button, Card, List, Metric, TraitPicker, TraitoneProvider, Workspace, useTraitone } from '../src/react/index.ts';
import { parts, sales, short, statuses, taskFields, tasks, won } from './sample.ts';
import { Header } from './shell.tsx';

const CODE = `<TraitoneProvider>
  <TraitPicker />
  <List
    title="할 일"
    items={tasks}
    fields={{ title: 'name', status: 'state', date: 'due', person: 'owner', note: 'why' }}
    statuses={[{ id: 'todo', label: '할 일' }, { id: 'done', label: '끝남' }]}
  />
</TraitoneProvider>

// 표, 보드, 문장 중 무엇으로 보여 줄지는 적지 않습니다. 보는 사람이 정합니다.`;

function Trial() {
  const { profile, setProfile } = useTraitone();
  const [items, setItems] = useState(tasks);
  const [copied, setCopied] = useState('');
  const code = toCode(profile);
  const link = `${location.href.split('#')[0]}#view=${code}`;
  const copy = async () => {
    try { await navigator.clipboard.writeText(link); setCopied('복사했습니다.'); } catch { location.hash = `view=${code}`; setCopied('주소창의 주소를 복사해 주세요.'); }
  };
  return (
    <>
      <Header here="trial"><label className="start">아는 네 글자 유형으로 시작
        <select className="tt-input tt-input--sm tt-input--auto" value={code} onChange={(event) => { setProfile(fromCode(event.target.value)!); setCopied(''); }}>{CODES.map((one) => <option key={one}>{one}</option>)}</select></label></Header>
      <div className="trial__picker"><TraitPicker /></div>
      <main className="trial__main">
        <div className="trial__line"><p className="tt-soft">동네 카페의 예시 데이터입니다. 어떤 방식을 골라도 내용과 할 수 있는 일은 같습니다.</p>
          <Button size="sm" onClick={copy}>이 보기 링크 복사</Button><span className="tt-soft" role="status">{copied}</span></div>
        <Workspace sections={[
          { id: 'tasks', label: '할 일', content: <List title="할 일" items={items} fields={taskFields} statuses={statuses} onStatusChange={(task, state) => setItems(items.map((one) => (one.id === task.id ? { ...one, state } : one)))} /> },
          { id: 'sales', label: '매출', content: <Metric title="매출" label="매출" points={sales} goal={480000} parts={parts} partsLabel="메뉴별" format={won} short={short} /> },
          { id: 'activity', label: '활동', aside: true, content: <Card title="활동">
            {[['서연', '님이 우유 거래처에 전화했어요.', '20분 전'], ['하늘', '님이 입간판을 고쳤어요.', '2시간 전'], ['지훈', '님이 기계 점검을 예약했어요.', '어제']].map(([who, what, when]) =>
              <div key={when}><p className="tt-text"><strong>{who}</strong> {what}</p><p className="tt-soft">{when}</p></div>)}</Card> },
        ]} />
        <details><summary className="tt-more__label">이 화면을 만든 코드 보기</summary><pre className="code">{CODE}</pre></details>
      </main>
    </>
  );
}

const linked = fromCode(new URLSearchParams(location.hash.slice(1)).get('view'));
if (linked) try { localStorage.setItem('traitone', toCode(linked)); } catch { /* storage is off */ }
createRoot(document.getElementById('root')!).render(<TraitoneProvider className="site" {...(linked ? { profile: linked } : {})}><Trial /></TraitoneProvider>);
