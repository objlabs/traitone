import type { ReactNode } from 'react';
import { useTraitone } from '../src/react/index.ts';

const TONES = ['#257de0', '#f47230', '#00b894', '#6a4ce2'];
/** Four tones; each sits up or down with the reader's profile. */
export function Mark() {
  const { profile } = useTraitone();
  const down = [profile.focus === 'single', profile.start === 'overview', profile.explain === 'context', profile.arrange === 'open'];
  return <span className="mark" aria-hidden="true">{TONES.map((tone, i) => <i key={tone} style={{ background: tone, translate: down[i] ? '0 12px' : '0 0' }} />)}</span>;
}
export function Header({ here, children }: { here: 'trial' | 'theme'; children?: ReactNode }) {
  return (
    <header className="top">
      <Mark /><strong className="top__name">Traitone</strong>
      <nav className="top__nav" aria-label="페이지">
        <a href="./index.html" aria-current={here === 'trial' ? 'page' : undefined}>체험</a>
        <a href="./theme.html" aria-current={here === 'theme' ? 'page' : undefined}>테마 만들기</a>
        <a href="https://github.com/objlabs/traitone">GitHub</a>
      </nav>{children}
    </header>
  );
}
