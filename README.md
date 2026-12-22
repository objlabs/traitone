# Traitone

같은 데이터를 **사람마다 편한 방식으로** 보여 주는 React 디자인 시스템입니다. 앱은 데이터의 뜻만 알려 주고, 표로 볼지 보드로 볼지, 숫자로 볼지 문장으로 볼지는 보는 사람이 고릅니다.

- [체험하기](https://objlabs.github.io/traitone/)
- [테마 만들기](https://objlabs.github.io/traitone/theme.html): 컴포넌트를 한 페이지에서 바꿔 보고 ZIP으로 내려받기

## 시작하기

아직 npm에는 올리지 않았습니다. [테마 만들기](https://objlabs.github.io/traitone/theme.html)에서 ZIP을 받아 `traitone` 폴더를 프로젝트의 `src`에 복사하세요.

```tsx
import './traitone/styles.css';
import { theme } from './traitone/theme';
import { TraitoneProvider, TraitPicker, Button, List } from './traitone/react';

<TraitoneProvider theme={theme}>
  <TraitPicker />
  <List items={tasks} fields={{ title: 'name', date: 'due', person: 'owner' }} />
  <Button variant="primary">할 일 추가</Button>
</TraitoneProvider>
```

## 네 가지 성향

| 묻는 것 | 고를 수 있는 것 |
| --- | --- |
| 얼마나 함께 볼까요? | 주변까지 / 하나에 집중 |
| 무엇부터 볼까요? | 세부부터 / 전체부터 |
| 어떻게 설명할까요? | 숫자로 비교 / 말로 풀어서 |
| 어떻게 정리할까요? | 순서대로 / 자유롭게 |

무엇을 골라도 내용과 기능은 같고 순서와 형태만 달라집니다. 선택은 그 브라우저에만 저장됩니다. 심리 검사가 아니며 성격을 판단하지 않습니다.

## 바꾸기

```tsx
<TraitoneProvider theme={{ accent: '#7c3aed' }}>
```

색 하나만 바꿔도 글자색과 어두운 화면의 색이 읽기 쉽게 맞춰집니다.

| 값 | 뜻 |
| --- | --- |
| `accent` | 대표 색 (`#rrggbb`) |
| `tint` | 배경에 대표 색을 섞는 정도, 0–12 |
| `radius` | 모서리, 0–24px |
| `density` | 간격: `compact` `regular` `roomy` |
| `font`, `size` | 글꼴, 글자 크기 13–18px |
| `surface` | 카드: `flat` `line` `raised` |
| `mode` | `system` `light` `dark` |
| `components` | 컴포넌트별 기본 모양. 예: `{ Button: { shape: 'pill' } }` |

문구는 한국어가 기본이고 `messages={en}`으로 영어를 씁니다.

지원 범위와 구조는 [설계 문서](docs/DESIGN.md)에 있습니다.

## 개발

```bash
npm install
npm run dev
```

검사는 `npm run check`, `npm test`, 사이트 빌드는 `npm run site`입니다.

## 라이선스

[MIT](LICENSE)
