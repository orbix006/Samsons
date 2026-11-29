"use client";

import {
  createContext,
  useCallback,
  useContext,
  useState,
  type ReactNode,
} from "react";

interface LoaderContextValue {
  isHeroReady: boolean;
  markHeroReady: () => void;
}

/**
 * Tracks whether the initial page-load curtain has completed in the current
 * browser document lifecycle. Resets on hard loads / browser refreshes, and
 * persists across Next.js client-side route transitions.
 */
let initialLoaderCompleted = false;

const LoaderContext = createContext<LoaderContextValue>({
  isHeroReady: true,
  markHeroReady: () => {},
});

export function LoaderProvider({ children }: { children: ReactNode }) {
  const [isHeroReady, setIsHeroReady] = useState(
    () => initialLoaderCompleted,
  );

  const markHeroReady = useCallback(() => {
    initialLoaderCompleted = true;
    setIsHeroReady(true);
  }, []);

  return (
    <LoaderContext.Provider value={{ isHeroReady, markHeroReady }}>
      {children}
    </LoaderContext.Provider>
  );
}

export function useLoaderState(): LoaderContextValue {
  return useContext(LoaderContext);
}
