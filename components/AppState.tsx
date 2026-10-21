"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { DEFAULT_SETTINGS } from "@/lib/pricing/defaults";
import { DEFAULT_PROFILE, loadState, newInvoice, saveState, type AppState } from "@/lib/storage";

interface Ctx extends AppState {
  ready: boolean;
  update: (fn: (s: AppState) => AppState) => void;
}

const StateContext = createContext<Ctx | null>(null);

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(() => ({
    profile: DEFAULT_PROFILE,
    pricing: DEFAULT_SETTINGS,
    invoice: newInvoice(DEFAULT_PROFILE, DEFAULT_SETTINGS),
  }));
  const [ready, setReady] = useState(false);

  // Saved state lives in localStorage, which only exists in the browser.
  useEffect(() => {
    setState(loadState());
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) saveState(state);
  }, [state, ready]);

  return <StateContext.Provider value={{ ...state, ready, update: setState }}>{children}</StateContext.Provider>;
}

export function useAppState(): Ctx {
  const ctx = useContext(StateContext);
  if (!ctx) throw new Error("useAppState must be used inside AppStateProvider");
  return ctx;
}
