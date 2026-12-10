import type { ReactNode } from 'react';
import { Icon } from '../Icons';
import type { AtlasState, AtlasView } from '../atlas-model';
export type Shared = {
  state: AtlasState;
  update: (fn: (s: AtlasState) => AtlasState) => void;
  navigate: (view: AtlasView, step?: number) => void;
};

export function downloadFile(name: string, text: string, type = 'text/plain') {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function Action({
  children,
  onClick,
  secondary = false,
  disabled = false,
  icon = 'play',
}: {
  children: ReactNode;
  onClick: () => void;
  secondary?: boolean;
  disabled?: boolean;
  icon?: string;
}) {
  return (
    <button
      type="button"
      className={`atlas-button ${secondary ? 'is-secondary' : ''}`}
      onClick={onClick}
      disabled={disabled}
    >
      {children}
      <Icon name={icon} size={18} />
    </button>
  );
}
export function Tag({ children, tone = '' }: { children: ReactNode; tone?: string }) {
  return <span className={`atlas-tag ${tone}`}>{children}</span>;
}
