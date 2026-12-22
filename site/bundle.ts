import license from '../LICENSE?raw';
import { themeCss, themeTokens, type Theme } from '../src/core/index.ts';

const sources = import.meta.glob<string>('../src/**/*.{ts,tsx,css}', { query: '?raw', import: 'default', eager: true });

export const themeFile = (theme: Theme) => `import type { Theme } from './core/theme';\n\nexport const theme: Theme = ${JSON.stringify(theme, null, 2)};\n`;

const README = `# Traitone

이 폴더의 \`traitone\`을 프로젝트에 복사해 쓰세요. 코드가 모두 들어 있어 원하는 대로 고칠 수 있습니다.

## React (18 이상, TypeScript를 읽는 Vite·Next.js 등)

\`src/traitone\`에 복사한 다음:

\`\`\`tsx
import './traitone/styles.css';
import { theme } from './traitone/theme';
import { TraitoneProvider, TraitPicker, Button, List } from './traitone/react';

export default function App() {
  return (
    <TraitoneProvider theme={theme} style={{ display: 'grid', gap: 16, padding: 24 }}>
      <TraitPicker />
      <List items={[{ name: '원두 주문', due: '2026-12-24' }]} fields={{ title: 'name', date: 'due' }} />
      <div><Button variant="primary">추가</Button></div>
    </TraitoneProvider>
  );
}
\`\`\`

\`TraitoneProvider\`는 배경과 글꼴을 가진 상자입니다. 화면 전체에 쓰려면 앱 바깥을 감싸고 \`body\`의 여백을 0으로 두세요.

## 일반 HTML

\`traitone/styles.css\`와 \`traitone/theme.css\`를 차례로 불러오고, 바깥 요소에 \`class="tt"\`를 붙입니다.
\`example.html\`을 열면 기본 컴포넌트의 HTML을 볼 수 있습니다. 성향에 따라 바뀌는 컴포넌트는 React에서만 됩니다.

## 바꾸기

\`traitone/theme.ts\`(React)나 \`traitone/theme.css\`(HTML)의 값만 고치면 됩니다.
\`tokens.json\`은 같은 색과 크기를 디자인 도구나 네이티브 앱에서 읽을 수 있게 담은 파일입니다.
`;

/** Everything needed to use the theme, as files. */
export function bundle(theme: Theme, specimens: string): Record<string, string> {
  const files: Record<string, string> = {};
  for (const [path, content] of Object.entries(sources)) {
    // Without file endings the imports work in every bundler's default settings.
    files[path.replace('../src/', 'traitone/')] = path.endsWith('.css') ? content : content.replace(/(from '\.[^']*)\.tsx?'/g, "$1'");
  }
  return {
    'README.md': README,
    'example.html': `<!doctype html>\n<html lang="ko">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>Traitone</title>\n<link rel="stylesheet" href="traitone/styles.css">\n<link rel="stylesheet" href="traitone/theme.css">\n<style>body { margin: 0; } main { display: grid; gap: 24px; max-width: 560px; margin: 0 auto; padding: 32px 16px; }</style>\n</head>\n<body class="tt">\n<main>\n${specimens}\n</main>\n</body>\n</html>\n`,
    ...files,
    'traitone/theme.ts': themeFile(theme),
    'traitone/theme.css': themeCss(theme),
    'traitone/LICENSE': license,
    'tokens.json': `${JSON.stringify(themeTokens(theme), null, 2)}\n`,
  };
}

export function save(name: string, content: BlobPart, type: string) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([content], { type }));
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
}
