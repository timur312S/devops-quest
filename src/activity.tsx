import { createContext, useContext } from 'react';
import type { ReactNode } from 'react';

const LearningActivityContext = createContext(true);

/** Hidden learning screens retain their work but must pause media and timers. */
export function LearningActivityProvider({
  active,
  children,
}: {
  active: boolean;
  children: ReactNode;
}) {
  return (
    <LearningActivityContext.Provider value={active}>{children}</LearningActivityContext.Provider>
  );
}

export function useLearningActive(): boolean {
  return useContext(LearningActivityContext);
}
