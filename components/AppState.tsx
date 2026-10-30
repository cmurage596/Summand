"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { isWorthSaving } from "@/lib/db";
import { DEFAULT_SETTINGS } from "@/lib/pricing/defaults";
import type { Client, DocumentKind, Invoice, PricingSettings, SavedClient } from "@/lib/pricing/types";
import {
  copyWorkspace,
  createCloudStore,
  createLocalStore,
  currentDocument,
  hasLocalData,
  readLocalWorkspace,
  type Store,
  type Workspace,
} from "@/lib/store";
import { bumpNumber, DEFAULT_PROFILE, documentNumber, newInvoice, newUuid, type Profile } from "@/lib/storage";
import { getSupabase } from "@/lib/supabase";
import { SignIn } from "./SignIn";

export interface AppState {
  profile: Profile;
  pricing: PricingSettings;
  /** The quote or invoice open in the editor. */
  invoice: Invoice;
  documents: Invoice[];
  clients: SavedClient[];
}

export type SaveStatus = "idle" | "saving" | "saved" | "error";

interface Ctx extends AppState {
  ready: boolean;
  mode: "local" | "cloud";
  userEmail: string | null;
  saveStatus: SaveStatus;
  saveError: string;
  update: (fn: (s: AppState) => AppState) => void;
  openDocument: (id: string) => void;
  newDocument: (kind: DocumentKind) => void;
  deleteDocument: (id: string) => void;
  convertToInvoice: (quote: Invoice) => void;
  saveClient: (client: Client & { id?: string }) => Promise<SavedClient>;
  deleteClient: (id: string) => void;
  /** Signed in with an empty account while this browser still holds v1 or browser-only data. */
  canCopyLocal: boolean;
  copyLocal: () => Promise<void>;
  signOut: () => Promise<void>;
}

const StateContext = createContext<Ctx | null>(null);

type GatePhase = "loading" | "signedOut" | "error" | "ready";

const GateContext = createContext<{ phase: GatePhase; loadError: string; retry: () => void } | null>(null);

/** Sign-in gate for the editor, documents and settings. The landing page stays outside it. */
export function AccountGate({ children }: { children: ReactNode }) {
  const gate = useContext(GateContext);
  if (!gate || gate.phase === "ready") return children;
  if (gate.phase === "loading") return <p className="p-6 text-sm text-muted">Loading…</p>;
  if (gate.phase === "signedOut") return <SignIn />;
  return (
    <div className="mx-auto max-w-md space-y-3 p-6 text-sm">
      <p className="text-warn">Couldn&apos;t load your data: {gate.loadError}</p>
      <p className="text-muted">If this is a new Supabase project, check that the SQL in supabase/migrations has been run.</p>
      <button className="btn" onClick={gate.retry}>
        Try again
      </button>
    </div>
  );
}

const SAVE_DELAY_MS = 700;

const blankState = (): AppState => ({
  profile: DEFAULT_PROFILE,
  pricing: DEFAULT_SETTINGS,
  invoice: newInvoice(DEFAULT_PROFILE, DEFAULT_SETTINGS),
  documents: [],
  clients: [],
});

function withDocument(docs: Invoice[], doc: Invoice): Invoice[] {
  return docs.some((d) => d.id === doc.id) ? docs.map((d) => (d.id === doc.id ? doc : d)) : [doc, ...docs];
}

/** Reopen the document this browser last had open, or start a fresh invoice. */
function fromWorkspace(ws: Workspace): AppState {
  const lastId = currentDocument.get();
  const invoice = ws.documents.find((d) => d.id === lastId) ?? newInvoice(ws.profile, ws.pricing);
  return { ...ws, invoice };
}

export function AppStateProvider({ children }: { children: ReactNode }) {
  const sb = getSupabase();
  // undefined while the saved session is being read.
  const [user, setUser] = useState<{ id: string; email: string } | null | undefined>(sb ? undefined : null);

  useEffect(() => {
    if (!sb) return;
    const apply = (u: { id: string; email?: string } | null | undefined) =>
      setUser((prev) => (u ? (prev?.id === u.id ? prev : { id: u.id, email: u.email ?? "" }) : null));
    sb.auth.getSession().then(({ data }) => apply(data.session?.user));
    const { data } = sb.auth.onAuthStateChange((_event, session) => apply(session?.user));
    return () => data.subscription.unsubscribe();
  }, [sb]);

  const store: Store | null = useMemo(() => {
    if (!sb) return createLocalStore();
    return user ? createCloudStore(sb, user.id, user.email) : null;
  }, [sb, user]);

  const [state, setState] = useState<AppState>(blankState);
  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");
  const [saveError, setSaveError] = useState("");
  const [canCopyLocal, setCanCopyLocal] = useState(false);
  const [attempt, setAttempt] = useState(0);

  // What was last handed to the store, so loading or reopening a document doesn't write it straight back.
  const lastSettings = useRef("");
  const lastDoc = useRef("");
  // Saves run one at a time in order, so an older write can never land after a newer one.
  const queue = useRef<Promise<void>>(Promise.resolve());
  const pending = useRef(new Map<string, () => Promise<void>>());
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const run = useCallback((job: () => Promise<void>) => {
    const next = queue.current.then(async () => {
      setSaveStatus("saving");
      try {
        await job();
        setSaveStatus("saved");
        setSaveError("");
      } catch (e) {
        setSaveStatus("error");
        setSaveError(e instanceof Error ? e.message : String(e));
        throw e;
      }
    });
    queue.current = next.catch(() => {});
    return next;
  }, []);

  const flush = useCallback(() => {
    clearTimeout(timer.current);
    const jobs = [...pending.current.values()];
    pending.current.clear();
    if (jobs.length) run(async () => {
      for (const job of jobs) await job();
    }).catch(() => {});
  }, [run]);

  const schedule = useCallback(
    (key: string, job: () => Promise<void>) => {
      pending.current.set(key, job);
      clearTimeout(timer.current);
      timer.current = setTimeout(flush, SAVE_DELAY_MS);
    },
    [flush],
  );

  useEffect(() => {
    window.addEventListener("pagehide", flush);
    return () => window.removeEventListener("pagehide", flush);
  }, [flush]);

  useEffect(() => {
    if (!store) {
      setReady(false);
      return;
    }
    let cancelled = false;
    setReady(false);
    setLoadError("");
    store
      .load()
      .then((ws) => {
        if (cancelled) return;
        const next = fromWorkspace(ws);
        lastSettings.current = JSON.stringify([next.profile, next.pricing]);
        lastDoc.current = JSON.stringify(next.invoice);
        setState(next);
        setCanCopyLocal(store.mode === "cloud" && ws.documents.length === 0 && ws.clients.length === 0 && hasLocalData());
        setReady(true);
      })
      .catch((e) => !cancelled && setLoadError(e instanceof Error ? e.message : String(e)));
    return () => {
      cancelled = true;
    };
  }, [store, attempt]);

  useEffect(() => {
    if (!ready || !store) return;
    const json = JSON.stringify([state.profile, state.pricing]);
    if (json === lastSettings.current) return;
    lastSettings.current = json;
    const { profile, pricing } = state;
    schedule("settings", () => store.saveSettings(profile, pricing));
  }, [state.profile, state.pricing, ready, store, schedule]);

  useEffect(() => {
    if (!ready || !store) return;
    const doc = state.invoice;
    currentDocument.set(doc.id);
    const json = JSON.stringify(doc);
    if (json === lastDoc.current) return;
    const isNew = !state.documents.some((d) => d.id === doc.id);
    if (isNew && !isWorthSaving(doc)) return;
    lastDoc.current = json;
    // A number is only used up once its document is saved, so blank drafts don't leave gaps.
    setState((s) => ({
      ...s,
      documents: withDocument(s.documents, doc),
      profile: isNew && doc.number === documentNumber(s.profile, doc.kind) ? bumpNumber(s.profile, doc.kind) : s.profile,
    }));
    schedule(`doc:${doc.id}`, () => store.saveDocument(doc));
  }, [state.invoice, ready, store, schedule]);

  const open = (s: AppState, invoice: Invoice): AppState => {
    lastDoc.current = JSON.stringify(invoice);
    return { ...s, invoice };
  };

  const ctx: Ctx = {
    ...state,
    ready,
    mode: store?.mode ?? "cloud",
    userEmail: user?.email ?? null,
    saveStatus,
    saveError,
    update: setState,
    openDocument(id) {
      flush();
      setState((s) => {
        const doc = s.documents.find((d) => d.id === id);
        return doc ? open(s, doc) : s;
      });
    },
    newDocument(kind) {
      flush();
      setState((s) => ({ ...s, invoice: newInvoice(s.profile, s.pricing, kind) }));
    },
    deleteDocument(id) {
      if (!store) return;
      pending.current.delete(`doc:${id}`);
      setState((s) => ({
        ...s,
        documents: s.documents.filter((d) => d.id !== id),
        invoice: s.invoice.id === id ? newInvoice(s.profile, s.pricing) : s.invoice,
      }));
      run(() => store.deleteDocument(id)).catch(() => {});
    },
    convertToInvoice(quote) {
      if (!store) return;
      flush();
      const accepted: Invoice = { ...quote, status: "accepted" };
      run(() => store.saveDocument(accepted)).catch(() => {});
      setState((s) => {
        const fresh = newInvoice(s.profile, s.pricing, "invoice");
        const invoice: Invoice = { ...quote, id: fresh.id, kind: "invoice", status: "draft", number: fresh.number, issueDate: fresh.issueDate, dueDate: fresh.dueDate, quoteId: quote.id };
        return { ...s, documents: withDocument(s.documents, accepted), invoice };
      });
    },
    async saveClient(client) {
      const saved: SavedClient = { name: client.name, email: client.email, address: client.address, type: client.type, id: client.id ?? newUuid() };
      setState((s) => ({ ...s, clients: [...s.clients.filter((c) => c.id !== saved.id), saved].sort((a, b) => a.name.localeCompare(b.name)) }));
      if (store) await run(() => store.saveClient(saved));
      return saved;
    },
    deleteClient(id) {
      if (!store) return;
      setState((s) => ({
        ...s,
        clients: s.clients.filter((c) => c.id !== id),
        documents: s.documents.map((d) => (d.clientId === id ? { ...d, clientId: undefined } : d)),
        invoice: s.invoice.clientId === id ? { ...s.invoice, clientId: undefined } : s.invoice,
      }));
      run(() => store.deleteClient(id)).catch(() => {});
    },
    canCopyLocal,
    async copyLocal() {
      if (!store) return;
      flush();
      await run(() => copyWorkspace(readLocalWorkspace(), store, state));
      setCanCopyLocal(false);
      setAttempt((n) => n + 1);
    },
    async signOut() {
      flush();
      await queue.current;
      await sb?.auth.signOut();
      setState(blankState());
    },
  };

  const phase: GatePhase = sb && user === undefined ? "loading" : sb && !user ? "signedOut" : loadError ? "error" : "ready";

  return (
    <GateContext.Provider value={{ phase, loadError, retry: () => setAttempt((n) => n + 1) }}>
      <StateContext.Provider value={ctx}>{children}</StateContext.Provider>
    </GateContext.Provider>
  );
}

export function useAppState(): Ctx {
  const ctx = useContext(StateContext);
  if (!ctx) throw new Error("useAppState must be used inside AppStateProvider");
  return ctx;
}
