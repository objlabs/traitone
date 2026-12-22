import type { Axis } from './profile.ts';

/** Every word Traitone shows by itself. Add a language by writing one more of these. */
export interface Messages {
  locale: string;
  axes: Record<Axis, { ask: string; options: [string, string] }>;
  left: (days: number) => string;
  finished: string;
  groups: { late: string; today: string; week: string; later: string; done: string; all: string };
  due: string; remaining: string; person: string; status: (title: string) => string;
  assigned: (person: string | null, date: string | null) => string;
  more: string; now: string; rest: (count: number) => string;
  tiles: { open: string; late: string; share: string };
  count: (count: number) => string;
  summary: (open: number, done: number, share: number, late: number, next: string | null) => string;
  sections: string;
  recent: (count: number, label: string) => string; before: (count: number) => string; vsBefore: (count: number) => string; vsGoal: string; goal: (value: string) => string;
  metric: (given: { label: string; count: number; total: string; before: number | null; goal: number | null; goalText: string; best: string; note: string | null }) => string;
  table: { point: string; before: string; change: string; vsGoal: string; note: string };
  byPoint: string; showTable: string; cut: string;
  part: (name: string, share: number) => string;
}

export const ko: Messages = {
  locale: 'ko-KR',
  axes: {
    focus: { ask: '얼마나 함께 볼까요?', options: ['주변까지', '하나에 집중'] },
    start: { ask: '무엇부터 볼까요?', options: ['세부부터', '전체부터'] },
    explain: { ask: '어떻게 설명할까요?', options: ['숫자로 비교', '말로 풀어서'] },
    arrange: { ask: '어떻게 정리할까요?', options: ['순서대로', '자유롭게'] },
  },
  left: (days) => (days < 0 ? `${-days}일 지남` : days === 0 ? '오늘까지' : `${days}일 남음`),
  finished: '끝남',
  groups: { late: '지난 일', today: '오늘', week: '이번 주', later: '그 뒤', done: '끝난 일', all: '전체' },
  due: '기한', remaining: '남은 날', person: '담당', status: (title) => `${title} 상태`,
  assigned: (person, date) => (person && date ? `${person} 님이 ${date}까지 맡았어요.` : person ? `${person} 님이 맡았어요.` : date ? `${date}까지예요.` : ''),
  more: '자세히', now: '지금 할 일', rest: (count) => `나머지 ${count}개`,
  tiles: { open: '남은 일', late: '기한 지남', share: '끝낸 비율' },
  count: (count) => `${count}개`,
  summary: (open, done, share, late, next) => (open === 0 ? '모두 끝냈어요.'
    : `${open + done}개 중 ${done}개를 끝냈고(${share}%) ${open}개가 남았어요. ${late ? `기한이 지난 일이 ${late}개 있으니 “${next}”부터 보면 좋아요.` : `다음은 “${next}”입니다.`}`),
  sections: '볼 내용',
  recent: (count, label) => `최근 ${count}개 ${label}`, before: () => '이전 기간', vsBefore: () => '이전 기간 대비', vsGoal: '목표 대비', goal: (value) => `목표 ${value}`,
  metric: ({ label, total, before, goal, goalText, best, note }) => [
    `${label} 합계는 ${total}입니다.`,
    before == null ? '' : `이전 기간보다 ${Math.abs(before)}% ${before >= 0 ? '늘었어요.' : '줄었어요.'}`,
    goal == null ? '' : `목표 ${goalText}보다 ${Math.abs(goal)}% ${goal >= 0 ? '많아요.' : '적어요.'}`,
    `${best}에 가장 많았어요${note ? `(${note})` : ''}.`].filter(Boolean).join(' '),
  table: { point: '구분', before: '이전 기간', change: '차이', vsGoal: '목표 대비', note: '메모' },
  byPoint: '기간별', showTable: '숫자로 보기', cut: '나눠 보기',
  part: (name, share) => `가장 큰 비중은 ${name}, ${share}%입니다.`,
};

export const en: Messages = {
  locale: 'en-US',
  axes: {
    focus: { ask: 'How much at once?', options: ['Everything around', 'One thing'] },
    start: { ask: 'What comes first?', options: ['Details', 'Big picture'] },
    explain: { ask: 'Explained how?', options: ['In numbers', 'In words'] },
    arrange: { ask: 'Arranged how?', options: ['In order', 'Freely'] },
  },
  left: (days) => (days < 0 ? `${-days}d late` : days === 0 ? 'Due today' : `${days}d left`),
  finished: 'Done',
  groups: { late: 'Late', today: 'Today', week: 'This week', later: 'Later', done: 'Done', all: 'All' },
  due: 'Due', remaining: 'Time left', person: 'Owner', status: (title) => `Status of ${title}`,
  assigned: (person, date) => (person && date ? `${person} has this until ${date}.` : person ? `${person} has this.` : date ? `Due ${date}.` : ''),
  more: 'Details', now: 'Do this now', rest: (count) => `${count} more`,
  tiles: { open: 'Open', late: 'Late', share: 'Finished' },
  count: (count) => String(count),
  summary: (open, done, share, late, next) => (open === 0 ? 'Everything is done.'
    : `${done} of ${open + done} are done (${share}%) and ${open} are left. ${late ? `${late} past due, so “${next}” is a good place to start.` : `Next is “${next}”.`}`),
  sections: 'Sections',
  recent: (count, label) => `${label}, last ${count}`, before: () => 'Before', vsBefore: () => 'vs before', vsGoal: 'vs goal', goal: (value) => `Goal ${value}`,
  metric: ({ label, total, before, goal, goalText, best, note }) => [
    `${label} came to ${total}.`,
    before == null ? '' : `That is ${Math.abs(before)}% ${before >= 0 ? 'more' : 'less'} than before.`,
    goal == null ? '' : `It is ${Math.abs(goal)}% ${goal >= 0 ? 'above' : 'below'} the goal of ${goalText}.`,
    `${best} was the highest${note ? ` (${note})` : ''}.`].filter(Boolean).join(' '),
  table: { point: 'When', before: 'Before', change: 'Change', vsGoal: 'vs goal', note: 'Note' },
  byPoint: 'Over time', showTable: 'Show the numbers', cut: 'Split by',
  part: (name, share) => `${name} is the largest part at ${share}%.`,
};
