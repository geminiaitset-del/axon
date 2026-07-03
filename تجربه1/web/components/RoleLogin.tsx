"use client";

import { ClipboardCheck, HardHat, ShieldCheck } from "lucide-react";
import { useMemo, useState } from "react";
import BrandLogo from "@/components/BrandLogo";
import { BRAND_NAME } from "@/lib/brand";
import { type RoleSession, type UserRole } from "@/lib/auth";
import { LANGUAGE_DIR, LANGUAGE_OPTIONS, translations, type Language, type Translation } from "@/lib/i18n";

type Props = {
  onLogin: (session: RoleSession) => void;
  language: Language;
  onLanguageChange: (language: Language) => void;
};

const ROLE_ICONS: Record<UserRole, React.ReactNode> = {
  admin: <ShieldCheck className="h-5 w-5" />,
  worker: <HardHat className="h-5 w-5" />,
  qc: <ClipboardCheck className="h-5 w-5" />,
};

const ROLE_ORDER: UserRole[] = ["admin", "worker", "qc"];

function getRoleDescription(role: UserRole, copy: Translation["login"]) {
  if (role === "admin") return copy.adminDescription;
  if (role === "qc") return copy.qcDescription;
  return copy.workerDescription;
}

export default function RoleLogin({ onLogin, language, onLanguageChange }: Props) {
  const [role, setRole] = useState<UserRole>("admin");
  const [name, setName] = useState("");
  const t = translations[language];
  const dir = LANGUAGE_DIR[language];

  const roleOptions = useMemo<Array<{
  role: UserRole;
  title: string;
  description: string;
  icon: React.ReactNode;
}>>(
    () =>
      ROLE_ORDER.map((item) => ({
        role: item,
        title: t.roles[item],
        description: getRoleDescription(item, t.login),
        icon: ROLE_ICONS[item],
      })),
    [t]
  );

  const selected = useMemo(
    () => roleOptions.find((item) => item.role === role) || roleOptions[0],
    [role, roleOptions]
  );

  const submit = () => {
    onLogin({
      role,
      name: name.trim() || selected.title,
      signedInAt: Date.now(),
    });
  };

  return (
    <main className="min-h-screen bg-mix-bg text-mix-textPrimary" dir={dir}>
      <section className="mx-auto flex min-h-screen w-full max-w-6xl flex-col justify-center px-4 py-8 sm:px-6">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <BrandLogo size="md" />
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-mix-accent">
                {t.brandTagline}
              </p>
              <h1 className="text-2xl font-black tracking-tight md:text-3xl">{BRAND_NAME}</h1>
            </div>
          </div>
          <div className="inline-flex w-fit items-center gap-1 rounded-lg border border-mix-border bg-mix-surface p-1">
            {LANGUAGE_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => onLanguageChange(option.value)}
                className={`rounded-md px-3 py-1.5 text-xs font-extrabold transition ${
                  language === option.value
                    ? "bg-mix-accent text-white"
                    : "text-mix-textSecondary hover:text-mix-textPrimary"
                }`}
              >
                {option.value === "ar" ? t.language.arabic : t.language.english}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-[1fr_440px] lg:items-stretch">
          <div className="rounded-lg border border-mix-border bg-mix-surface p-6 shadow-sm md:p-8">
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-mix-accent">
              {t.login.demo}
            </p>
            <h2 className="max-w-2xl text-3xl font-black tracking-tight md:text-5xl">
              {t.login.title}
            </h2>
            <p className="mt-4 max-w-2xl text-sm leading-6 text-mix-textSecondary md:text-base">
              {t.brandDescription}
            </p>

            <div className="mt-8 grid gap-3 md:grid-cols-3">
              <InfoTile label={t.login.camera} value={t.login.cameraValue} />
              <InfoTile label={t.login.pharma} value={t.login.pharmaValue} />
              <InfoTile label={t.login.roles} value={t.login.rolesValue} />
            </div>
          </div>

          <div className="rounded-lg border border-mix-border bg-white p-5 shadow-sm dark:bg-[#101820]">
            <div className="mb-5">
              <p className="text-sm font-bold text-mix-textPrimary">{t.login.selectRole}</p>
              <p className="mt-1 text-xs text-mix-textSecondary">
                {t.login.roleHelp}
              </p>
            </div>

            <div className="space-y-3">
              {roleOptions.map((item) => (
                <button
                  key={item.role}
                  type="button"
                  onClick={() => setRole(item.role)}
                  className={`w-full rounded-lg border p-4 text-start transition ${
                    role === item.role
                      ? "border-mix-accent bg-mix-accent/10 text-mix-textPrimary"
                      : "border-mix-border bg-mix-surface text-mix-textSecondary hover:border-mix-accent/50"
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <span className="grid h-10 w-10 place-items-center rounded-lg bg-white text-mix-accent shadow-sm dark:bg-black/20">
                      {item.icon}
                    </span>
                    <span>
                      <span className="block text-sm font-extrabold">{item.title}</span>
                      <span className="mt-1 block text-xs leading-5 text-mix-textSecondary">
                        {item.description}
                      </span>
                    </span>
                  </span>
                </button>
              ))}
            </div>

            <label className="mt-5 block text-xs font-bold uppercase tracking-[0.18em] text-mix-textSecondary">
              {t.login.displayName}
            </label>
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") submit();
              }}
              placeholder={selected.title}
              className="mt-2 w-full rounded-lg border border-mix-border bg-mix-surface px-3 py-3 text-sm outline-none transition focus:border-mix-accent"
            />

            <button
              type="button"
              onClick={submit}
              className="mt-5 w-full rounded-lg bg-mix-accent px-4 py-3 text-sm font-extrabold text-white shadow-sm transition hover:bg-mix-accent2"
            >
              {t.login.enter}
            </button>
          </div>
        </div>
      </section>
    </main>
  );
}

function InfoTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-mix-border bg-white/70 p-4 dark:bg-black/15">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-mix-textSecondary">
        {label}
      </p>
      <p className="mt-2 text-sm font-extrabold text-mix-textPrimary">{value}</p>
    </div>
  );
}
