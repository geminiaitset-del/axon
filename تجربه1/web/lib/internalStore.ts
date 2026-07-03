"use client";

import type { Language } from "@/lib/i18n";
import {
  MANAGEMENT_PAGE_IDS,
  createInitialTables,
  type ManagementTables,
  type TableRow,
} from "@/lib/management";

const TABLES_KEY = "axon369:internal-tables:v2";
const PROFILE_KEY = "axon369:factory-profile:v1";

export type TablesByLanguage = Record<Language, ManagementTables>;

export type FactoryProfile = {
  factoryName: string;
  profileName: string;
  logoPath: string;
  notifyLowStock: boolean;
  notifyExpiry: boolean;
  notifyQc: boolean;
  notifyMaintenance: boolean;
  notifyProduction: boolean;
  notifyCamera: boolean;
};

export const DEFAULT_FACTORY_PROFILE: FactoryProfile = {
  factoryName: "AXON 369 Pharmaceutical Factory",
  profileName: "Factory Operations",
  logoPath: "/axon1.png",
  notifyLowStock: true,
  notifyExpiry: true,
  notifyQc: true,
  notifyMaintenance: true,
  notifyProduction: true,
  notifyCamera: true,
};

export function createDefaultTables(): TablesByLanguage {
  return {
    en: createInitialTables("en"),
    ar: createInitialTables("ar"),
  };
}

export function ensureCompleteTables(tables: Partial<TablesByLanguage> | null | undefined): TablesByLanguage {
  const defaults = createDefaultTables();
  const next: TablesByLanguage = {
    en: { ...defaults.en, ...(tables?.en || {}) },
    ar: { ...defaults.ar, ...(tables?.ar || {}) },
  };

  for (const language of ["en", "ar"] as const) {
    for (const page of MANAGEMENT_PAGE_IDS) {
      if (!Array.isArray(next[language][page])) {
        next[language][page] = defaults[language][page] || [];
      }
    }
  }

  return next;
}

export function loadTables(): TablesByLanguage {
  if (typeof window === "undefined") return createDefaultTables();

  try {
    const raw = localStorage.getItem(TABLES_KEY);
    if (!raw) {
      const defaults = createDefaultTables();
      saveTables(defaults);
      return defaults;
    }

    const parsed = JSON.parse(raw);
    const tables = ensureCompleteTables(parsed);
    saveTables(tables);
    return tables;
  } catch {
    return createDefaultTables();
  }
}

export function saveTables(tables: TablesByLanguage): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(TABLES_KEY, JSON.stringify(ensureCompleteTables(tables)));
}

export function loadFactoryProfile(): FactoryProfile {
  if (typeof window === "undefined") return DEFAULT_FACTORY_PROFILE;
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (!raw) return DEFAULT_FACTORY_PROFILE;
    return { ...DEFAULT_FACTORY_PROFILE, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_FACTORY_PROFILE;
  }
}

export function saveFactoryProfile(profile: FactoryProfile): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
}

export function makeRowId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.round(Math.random() * 10000)}`;
}

export function createAuditRow(params: {
  language: Language;
  user: string;
  action: string;
  module: string;
  details: string;
  outcome?: string;
}): TableRow {
  const locale = params.language === "ar" ? "ar-IQ" : "en-US";
  const success = params.language === "ar" ? "نجاح" : "Success";
  return {
    id: makeRowId("audit"),
    event: params.action,
    user: params.user,
    module: params.module,
    details: params.details,
    time: new Date().toLocaleString(locale),
    outcome: params.outcome || success,
  };
}
