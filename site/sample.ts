import type { Point } from '../src/core/index.ts';

const day = (offset: number) => { const d = new Date(); d.setHours(9, 0, 0, 0); d.setDate(d.getDate() + offset); return d; };
export interface Task { id: number; name: string; owner: string; state: string; why: string; due: Date }
export const tasks: Task[] = ([
  [-1, '원두 20kg 주문', '지훈', 'todo', '남은 원두로는 이틀 정도 팔 수 있어요.'],
  [0, '우유 거래처에 가격 묻기', '서연', 'doing', '다음 달부터 가격이 오른다고 들었어요.'],
  [0, '주말 근무표 확정', '하늘', 'todo', '토요일 오후에 한 명이 더 필요해요.'],
  [2, '겨울 메뉴 사진 찍기', '서연', 'todo', '자연광이 드는 오전에 찍기로 했어요.'],
  [4, '에스프레소 기계 점검', '지훈', 'doing', '추출 시간이 조금씩 길어지고 있어요.'],
  [9, '단골 쿠폰 문구 정하기', '하늘', 'todo', '열 번째 방문에 음료 한 잔을 드려요.'],
  [-2, '입간판 고치기', '하늘', 'done', '바람에 넘어져 다리를 새로 달았어요.'],
  [-3, '디저트 진열장 청소', '서연', 'done', '매주 같은 요일에 하기로 했어요.'],
] as const).map(([offset, name, owner, state, why], id) => ({ id, name, owner, state, why, due: day(offset) }));
export const taskFields = { id: 'id', title: 'name', status: 'state', date: 'due', person: 'owner', note: 'why' } as const;
export const statuses = [{ id: 'todo', label: '할 일' }, { id: 'doing', label: '하는 중' }, { id: 'done', label: '끝남' }];

export const sales: Point[] = ([
  [412000, 398000], [438000, 421000], [395000, 430000, '비가 내렸어요'], [471000, 442000],
  [563000, 497000], [702000, 588000, '근처에서 플리마켓이 열렸어요'], [534000, 541000],
] as [number, number, string?][]).map(([value, before, note], i) => {
  const at = day(i - 7);
  return { value, before, label: at.toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'short' }), short: at.toLocaleDateString('ko-KR', { weekday: 'short' }), ...(note ? { note } : {}) };
});
export const parts = [{ name: '커피', value: 1758000 }, { name: '디저트', value: 947000 }, { name: '차·음료', value: 562000 }, { name: '원두 판매', value: 248000 }];
export const short = (value: number) => `${(value / 10000).toLocaleString('ko-KR', { maximumFractionDigits: 1 })}만`;
export const won = (value: number) => `${short(value)} 원`;
