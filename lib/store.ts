"use client";

import type { SupabaseClient } from "@supabase/supabase-js";
import {
  clientFromRow,
  clientToRow,
  documentFromRow,
  documentToRow,
  mergePricing,
  normalizeDocument,
  profileFromRow,
  profileToRow,
  type ClientRow,
  type DocumentRow,
  type ProfileRow,
} from "./db";
import type { Invoice, PricingSettings, SavedClient } from "./pricing/types";
import { bumpNumber, DEFAULT_PROFILE, documentNumber, newUuid, type Profile } from "./storage";

/** Everything one user has saved. */
export interface Workspace {
  profile: Profile;
  pricing: PricingSettings;
  /** Newest first. */
  documents: Invoice[];
  clients: SavedClient[];
}

/** Where a workspace is kept: this browser, or the signed-in user's Supabase rows. */
export interface Store {
  mode: "local" | "cloud";
  load(): Promise<Workspace>;
  saveSettings(profile: Profile, pricing: PricingSettings): Promise<void>;
  saveDocument(doc: Invoice): Promise<void>;
  deleteDocument(id: string): Promise<void>;
  saveClient(client: SavedClient): Promise<void>;
  deleteClient(id: string): Promise<void>;
}

// Per-browser conveniences that are kept out of the database in both modes.
// The "quotient:" prefix predates the rename to Summand; it stays so saved data isn't lost.
const TOKEN_KEY = "quotient:githubToken";
const CURRENT_KEY = "quotient:currentDocument";
const LOCAL_KEY = "quotient:v2";
const V1_KEY = "quotient:v1";

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string | null): void {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    // Storage can be unavailable (private mode); the app still works for the session.
  }
}

export const githubToken = {
  get: () => read(TOKEN_KEY) ?? "",
  set: (token: string) => write(TOKEN_KEY, token || null),
};

export const currentDocument = {
  get: () => read(CURRENT_KEY),
  set: (id: string) => write(CURRENT_KEY, id),
};

const sortNewestFirst = (docs: Invoice[]) => [...docs].sort((a, b) => (a.issueDate < b.issueDate ? 1 : a.issueDate > b.issueDate ? -1 : 0));

/** The workspace kept in this browser, upgrading what Summand v1 saved. */
export function readLocalWorkspace(): Workspace {
  const empty: Workspace = { profile: { ...DEFAULT_PROFILE }, pricing: mergePricing(undefined), documents: [], clients: [] };
  try {
    const raw = read(LOCAL_KEY);
    if (raw) {
      const saved = JSON.parse(raw) as Partial<Workspace>;
      return {
        profile: { ...empty.profile, ...saved.profile, githubToken: "" },
        pricing: mergePricing(saved.pricing),
        documents: (saved.documents ?? []).map((d) => normalizeDocument(d, newUuid)),
        clients: saved.clients ?? [],
      };
    }
    const v1 = read(V1_KEY);
    if (!v1) return empty;
    const old = JSON.parse(v1) as { profile?: Partial<Profile>; pricing?: Partial<PricingSettings>; invoice?: Invoice };
    // v1 kept the GitHub token inside the profile.
    if (old.profile?.githubToken && !githubToken.get()) githubToken.set(old.profile.githubToken);
    const doc = old.invoice ? normalizeDocument(old.invoice, newUuid) : null;
    let profile: Profile = { ...empty.profile, ...old.profile, githubToken: "" };
    if (doc) {
      currentDocument.set(doc.id);
      // v1 only used up a number when the next invoice was started; this one is now saved, so move past it.
      if (doc.number === documentNumber(profile, "invoice")) profile = bumpNumber(profile, "invoice");
    }
    return {
      profile,
      pricing: mergePricing(old.pricing),
      documents: doc ? [doc] : [],
      clients: [],
    };
  } catch {
    return empty;
  }
}

/** True when this browser holds anything worth copying to an account. */
export function hasLocalData(): boolean {
  const ws = readLocalWorkspace();
  return ws.documents.length > 0 || ws.clients.length > 0 || ws.profile.name !== "";
}

export function createLocalStore(): Store {
  let ws: Workspace | null = null;
  const get = () => (ws ??= readLocalWorkspace());
  const persist = () => write(LOCAL_KEY, JSON.stringify(get()));

  return {
    mode: "local",
    async load() {
      const loaded = get();
      persist();
      return { ...loaded, profile: { ...loaded.profile, githubToken: githubToken.get() } };
    },
    async saveSettings(profile, pricing) {
      githubToken.set(profile.githubToken);
      ws = { ...get(), profile: { ...profile, githubToken: "" }, pricing };
      persist();
    },
    async saveDocument(doc) {
      const others = get().documents.filter((d) => d.id !== doc.id);
      ws = { ...get(), documents: sortNewestFirst([doc, ...others]) };
      persist();
    },
    async deleteDocument(id) {
      ws = { ...get(), documents: get().documents.filter((d) => d.id !== id) };
      persist();
    },
    async saveClient(client) {
      ws = { ...get(), clients: [...get().clients.filter((c) => c.id !== client.id), client].sort((a, b) => a.name.localeCompare(b.name)) };
      persist();
    },
    async deleteClient(id) {
      ws = {
        ...get(),
        clients: get().clients.filter((c) => c.id !== id),
        documents: get().documents.map((d) => (d.clientId === id ? { ...d, clientId: undefined } : d)),
      };
      persist();
    },
  };
}

function check<T>({ data, error }: { data: T; error: { message: string } | null }): T {
  if (error) throw new Error(error.message);
  return data;
}

export function createCloudStore(sb: SupabaseClient, userId: string, email: string): Store {
  return {
    mode: "cloud",
    async load() {
      const [profileRes, clientRes, docRes] = await Promise.all([
        sb.from("profiles").select("*").eq("user_id", userId).maybeSingle<ProfileRow>(),
        sb.from("clients").select("id,name,email,address,type").order("name").returns<ClientRow[]>(),
        sb.from("documents").select("*").order("issue_date", { ascending: false }).order("created_at", { ascending: false }).returns<DocumentRow[]>(),
      ]);
      let row: ProfileRow | null = check(profileRes);
      if (!row) {
        // The sign-up trigger normally creates this row; this covers accounts made before the migration ran.
        const fresh = profileToRow(userId, { ...DEFAULT_PROFILE, email }, mergePricing(undefined));
        row = check(await sb.from("profiles").upsert(fresh).select().single<ProfileRow>());
        if (!row) throw new Error("Couldn't create your profile.");
      }
      return {
        ...profileFromRow(row, githubToken.get()),
        clients: (check(clientRes) ?? []).map(clientFromRow),
        documents: (check(docRes) ?? []).map(documentFromRow),
      };
    },
    async saveSettings(profile, pricing) {
      githubToken.set(profile.githubToken);
      check(await sb.from("profiles").upsert(profileToRow(userId, profile, pricing)));
    },
    async saveDocument(doc) {
      check(await sb.from("documents").upsert({ ...documentToRow(doc), user_id: userId }));
    },
    async deleteDocument(id) {
      check(await sb.from("documents").delete().eq("id", id));
    },
    async saveClient(client) {
      check(await sb.from("clients").upsert({ ...clientToRow(client), user_id: userId }));
    },
    async deleteClient(id) {
      check(await sb.from("clients").delete().eq("id", id));
    },
  };
}

/** Copies a browser workspace into an account. Settings are only taken if the account has none yet. */
export async function copyWorkspace(from: Workspace, to: Store, target: Workspace): Promise<void> {
  if (!target.profile.name) await to.saveSettings({ ...from.profile, email: from.profile.email || target.profile.email, githubToken: target.profile.githubToken }, from.pricing);
  for (const c of from.clients) await to.saveClient(c);
  const known = new Set(from.clients.map((c) => c.id));
  // Quotes first, so invoices made from them can point at them.
  const docs = [...from.documents].sort((a, b) => (a.kind === b.kind ? 0 : a.kind === "quote" ? -1 : 1));
  const ids = new Set(docs.map((d) => d.id));
  for (const d of docs)
    await to.saveDocument({
      ...d,
      clientId: d.clientId && known.has(d.clientId) ? d.clientId : undefined,
      quoteId: d.quoteId && ids.has(d.quoteId) ? d.quoteId : undefined,
    });
}
