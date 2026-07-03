"use client";

import {
  Activity,
  AlertTriangle,
  BarChart3,
  Bot,
  Boxes,
  Building2,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  Database,
  Factory,
  FileCheck2,
  FileDown,
  FileText,
  Gauge,
  HardHat,
  Languages,
  Layers3,
  LogOut,
  Menu,
  MessageSquare,
  PackageCheck,
  PlayCircle,
  RefreshCcw,
  ScrollText,
  SendHorizontal,
  Settings as SettingsIcon,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserCog,
  Users,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode, RefObject } from "react";
import BrandLogo from "@/components/BrandLogo";
import CameraStream from "@/components/CameraStream";
import ManagementTable, { type TableAction } from "@/components/ManagementTable";
import RoleLogin from "@/components/RoleLogin";
import SettingsModal from "@/components/SettingsModal";
import { ThemeToggle } from "@/components/ThemeToggle";
import {
  audioUrl,
  checkHealth,
  getUsage,
  identifyFromBlob,
  identifyFromServer,
  isTransientApiError,
  sendChat,
  type ChatTurn,
  type IdentifyResult,
  type UsageTotals,
} from "@/lib/api";
import {
  clearRoleSession,
  loadRoleSession,
  saveRoleSession,
  type RoleSession,
  type UserRole,
} from "@/lib/auth";
import { BRAND_NAME } from "@/lib/brand";
import { activityId, formatCost, formatNumber, timeLabel, type ActivityTone, type HealthSnapshot } from "@/lib/dashboard";
import {
  LANGUAGE_DIR,
  LANGUAGE_OPTIONS,
  loadLanguage,
  saveLanguage,
  translations,
  type Language,
  type Translation,
} from "@/lib/i18n";
import {
  MANAGEMENT_PAGE_IDS,
  createManagementConfigs,
  type ManagementPageId,
  type ManagementTables,
  type TableRow,
} from "@/lib/management";
import {
  DEFAULT_FACTORY_PROFILE,
  createAuditRow,
  createDefaultTables,
  loadFactoryProfile,
  loadTables,
  saveFactoryProfile,
  saveTables,
  type FactoryProfile,
} from "@/lib/internalStore";
import { DEFAULT_SETTINGS, loadSettings, saveSettings, type Settings } from "@/lib/settings";

type PageId = ManagementPageId | "dashboard" | "camera" | "assistant" | "settings";
type StatusTone = "idle" | "busy" | "ok" | "bad";
type LocalizedText = Record<Language, string>;

type LocalChatTurn = {
  role: "user" | "assistant";
  content: string;
  isIdentify?: boolean;
};

type LocalActivity = {
  id: string;
  title: LocalizedText;
  detail: LocalizedText;
  tone: ActivityTone;
  at: number;
};

type ToastState = {
  id: string;
  message: string;
  tone: "success" | "error";
} | null;

type NavItem = {
  id: PageId;
  label: string;
  icon: ReactNode;
};

function L(en: string, ar: string): LocalizedText {
  return { en, ar };
}

async function captureFrameBlob(video: HTMLVideoElement): Promise<Blob> {
  const width = video.videoWidth || 1280;
  const height = video.videoHeight || 720;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas is not supported in this browser.");

  context.drawImage(video, 0, 0, width, height);
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Failed to capture camera frame."))),
      "image/jpeg",
      0.85
    );
  });
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function makeSessionId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `session-${Date.now()}`;
}

function extractErrorMessage(error: unknown): string {
  const raw = String((error as Error | undefined)?.message || error || "Unknown error");
  try {
    const parsed = JSON.parse(raw);
    if (parsed?.detail) return String(parsed.detail);
  } catch {
    // Plain text errors are expected for camera permissions and network failures.
  }
  return raw;
}

function confidenceText(result: IdentifyResult | null, t: Translation): string {
  if (!result) return t.camera.noInspection;
  return `${Math.round(result.confidence * 100)}% ${t.camera.confidence}`;
}

function isManagementPage(page: PageId): page is ManagementPageId {
  return MANAGEMENT_PAGE_IDS.includes(page as ManagementPageId);
}

export default function Home() {
  const [language, setLanguage] = useState<Language>("en");
  const t = translations[language];
  const dir = LANGUAGE_DIR[language];

  const [session, setSession] = useState<RoleSession | null>(null);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [online, setOnline] = useState(false);
  const [health, setHealth] = useState<HealthSnapshot | null>(null);
  const [usage, setUsage] = useState<UsageTotals | null>(null);
  const [result, setResult] = useState<IdentifyResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [chatLoading, setChatLoading] = useState(false);
  const [autoMode, setAutoMode] = useState(false);
  const [localCameraReady, setLocalCameraReady] = useState(false);
  const [chatDraft, setChatDraft] = useState("");
  const [statusText, setStatusText] = useState<LocalizedText>(L("Ready for pharmaceutical inspection", "جاهز لفحص المنتجات الدوائية"));
  const [statusTone, setStatusTone] = useState<StatusTone>("idle");
  const [chatHistory, setChatHistory] = useState<LocalChatTurn[]>([]);
  const [activePage, setActivePage] = useState<PageId>("dashboard");
  const [toast, setToast] = useState<ToastState>(null);
  const [factoryProfile, setFactoryProfile] = useState<FactoryProfile>(DEFAULT_FACTORY_PROFILE);
  const [tablesByLanguage, setTablesByLanguage] = useState<Record<Language, ManagementTables>>(() => createDefaultTables());
  const [activities, setActivities] = useState<LocalActivity[]>([
    {
      id: "boot",
      title: L("AXON 369 initialized", "تم تشغيل AXON 369"),
      detail: L(
        "Camera monitoring and API connections are preserved.",
        "تم الحفاظ على مراقبة الكاميرا واتصالات الواجهة البرمجية."
      ),
      tone: "info",
      at: Date.now(),
    },
  ]);

  const videoRef = useRef<HTMLVideoElement>(null);
  const replayAudio = useRef<HTMLAudioElement | null>(null);
  const loadingRef = useRef(false);
  const chatLoadingRef = useRef(false);
  const pendingChatRef = useRef<string | null>(null);
  const chatHistoryRef = useRef<LocalChatTurn[]>([]);
  const sessionIdRef = useRef<string>(makeSessionId());
  const lastSpokenRef = useRef<{ name: string; at: number } | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const currentTables = tablesByLanguage[language];
  const managementConfigs = useMemo(() => createManagementConfigs(language), [language]);
  const cameraReady = settings.cameraSource === "local" ? localCameraReady : !!health?.camera;
  const notificationRows = useMemo(
    () => mergeRowsById([
      ...currentTables.notifications,
      ...buildSystemNotifications(currentTables, language, cameraReady),
    ]),
    [cameraReady, currentTables, language]
  );

  const navItems = useMemo(
    () => getNavItems(session?.role || "worker", t),
    [session?.role, t]
  );

  useEffect(() => {
    setSettings(loadSettings());
    setSession(loadRoleSession());
    setLanguage(loadLanguage());
    setTablesByLanguage(loadTables());
    setFactoryProfile(loadFactoryProfile());
  }, []);

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = dir;
  }, [dir, language]);

  useEffect(() => {
    if (!navItems.some((item) => item.id === activePage)) {
      setActivePage("dashboard");
    }
  }, [activePage, navItems]);

  useEffect(() => {
    if (activePage !== "camera" && autoMode) {
      setAutoMode(false);
    }
  }, [activePage, autoMode]);

  useEffect(() => {
    loadingRef.current = loading;
  }, [loading]);

  useEffect(() => {
    chatLoadingRef.current = chatLoading;
  }, [chatLoading]);

  useEffect(() => {
    chatHistoryRef.current = chatHistory;
  }, [chatHistory]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [chatHistory, chatLoading]);

  useEffect(() => {
    let cancelled = false;

    const tick = async () => {
      try {
        const [nextHealth, nextUsage] = await Promise.all([
          checkHealth(settings.apiUrl),
          getUsage(settings.apiUrl),
        ]);
        if (cancelled) return;
        setOnline(true);
        setHealth(nextHealth);
        setUsage(nextUsage);
      } catch {
        if (cancelled) return;
        setOnline(false);
        setHealth(null);
      }
    };

    void tick();
    const timer = window.setInterval(tick, 5000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [settings.apiUrl]);

  const notify = useCallback((message: string, tone: "success" | "error" = "success") => {
    const id = activityId("toast");
    setToast({ id, message, tone });
    window.setTimeout(() => {
      setToast((current) => (current?.id === id ? null : current));
    }, 3200);
  }, []);

  const pushActivity = useCallback((activity: Omit<LocalActivity, "id" | "at">) => {
    setActivities((prev) => [
      { ...activity, id: activityId("activity"), at: Date.now() },
      ...prev,
    ].slice(0, 16));
  }, []);

  const mergeUsage = useCallback((next?: IdentifyResult["usage"]) => {
    if (!next) return;

    setUsage((prev) => {
      if (!prev) {
        return {
          requests: 1,
          prompt_tokens: next.prompt_tokens || 0,
          completion_tokens: next.completion_tokens || 0,
          total_tokens: next.total_tokens || 0,
          estimated_cost_usd: next.estimated_cost_usd || 0,
          updated_at: Date.now() / 1000,
        };
      }

      return {
        requests: prev.requests + 1,
        prompt_tokens: prev.prompt_tokens + (next.prompt_tokens || 0),
        completion_tokens: prev.completion_tokens + (next.completion_tokens || 0),
        total_tokens: prev.total_tokens + (next.total_tokens || 0),
        estimated_cost_usd: prev.estimated_cost_usd + (next.estimated_cost_usd || 0),
        updated_at: Date.now() / 1000,
      };
    });
  }, []);

  const updateRows = useCallback((page: ManagementPageId, rows: TableRow[], action?: TableAction) => {
    setTablesByLanguage((prev) => {
      const nextLanguageTables: ManagementTables = {
        ...prev[language],
        [page]: rows,
      };

      if (action && page !== "audit") {
        const moduleTitle = managementConfigs[page]?.title || page;
        const actionLabel =
          action.type === "add"
            ? language === "ar" ? "إضافة" : "Add"
            : action.type === "edit"
              ? language === "ar" ? "تعديل" : "Edit"
              : action.type === "delete"
                ? language === "ar" ? "حذف" : "Delete"
                : language === "ar" ? "تغيير حالة" : "Status update";
        const firstValue = Object.entries(action.row).find(([key, value]) => key !== "id" && value)?.[1] || action.row.id;
        nextLanguageTables.audit = [
          createAuditRow({
            language,
            user: session?.name || (language === "ar" ? "مستخدم النظام" : "System User"),
            action: actionLabel,
            module: moduleTitle,
            details: `${firstValue}${action.field ? ` - ${action.field}: ${action.value}` : ""}`,
          }),
          ...(nextLanguageTables.audit || []),
        ].slice(0, 300);
      }

      const next = {
        ...prev,
        [language]: nextLanguageTables,
      };
      saveTables(next);
      return next;
    });
  }, [language, managementConfigs, session?.name]);

  const changeLanguage = useCallback((next: Language) => {
    setLanguage(next);
    saveLanguage(next);
    notify(translations[next].language.changed, "success");
  }, [notify]);

  const runIdentify = useCallback(async () => {
    if (loadingRef.current) return;

    setLoading(true);
    setError(null);
    setStatusText(L("Inspecting medicine package frame...", "جار فحص صورة العبوة الدوائية..."));
    setStatusTone("busy");

    try {
      const attempts = 3;
      let identified: IdentifyResult | null = null;
      let lastError: unknown = null;

      // Existing camera paths are preserved:
      // local browser camera -> /identify-image, server camera -> /identify.
      for (let attempt = 0; attempt < attempts; attempt += 1) {
        try {
          if (settings.cameraSource === "local") {
            if (!localCameraReady) {
              throw new Error(translations[language].camera.localNotReady);
            }
            const video = videoRef.current;
            if (!video || video.readyState < 2) {
              throw new Error(translations[language].camera.localNotReady);
            }

            const blob = await captureFrameBlob(video);
            identified = await identifyFromBlob(settings.apiUrl, blob);
          } else {
            if (!online) {
              throw new Error(translations[language].camera.backendOffline);
            }
            identified = await identifyFromServer(settings.apiUrl);
          }
          break;
        } catch (caught) {
          lastError = caught;
          if (!isTransientApiError(caught) || attempt >= attempts - 1) throw caught;
          setStatusText(L(
            `Provider busy. Retrying ${attempt + 2}/${attempts}...`,
            `مزود الخدمة مشغول. إعادة المحاولة ${attempt + 2}/${attempts}...`
          ));
          await delay(600 * (attempt + 1));
        }
      }

      if (!identified) throw lastError || new Error(translations[language].camera.noResultReturned);

      setResult(identified);
      mergeUsage(identified.usage);
      setStatusText(L(`Detected: ${identified.name}`, `تم التعرف على: ${identified.name}`));
      setStatusTone("ok");
      setChatHistory((prev) => [
        ...prev,
        {
          role: "assistant" as const,
          content:
            language === "ar"
              ? `فحص كاميرا دوائي: ${identified.name}`
              : `Pharma camera scan: ${identified.name}`,
          isIdentify: true,
        },
      ].slice(-30));
      pushActivity({
        title: L("Camera inspection completed", "اكتمل فحص الكاميرا"),
        detail: L(
          `${identified.name} - ${confidenceText(identified, translations.en)}`,
          `${identified.name} - ${confidenceText(identified, translations.ar)}`
        ),
        tone: "success",
      });
      notify(translations[language].camera.completed, "success");

      const now = Date.now();
      const last = lastSpokenRef.current;
      const shouldSpeak = !last || last.name !== identified.name || now - last.at > 8000;
      if (shouldSpeak && settings.enableVoiceOutput) {
        lastSpokenRef.current = { name: identified.name, at: now };
        replayAudio.current?.pause();
        const url = audioUrl(settings.apiUrl, identified.audio_url);
        if (url) {
          const audio = new Audio(url);
          replayAudio.current = audio;
          audio.play().catch(() => {});
        }
      }
    } catch (caught) {
      const message = extractErrorMessage(caught);
      setError(message);
      setStatusText(L("Inspection failed", "فشل الفحص"));
      setStatusTone("bad");
      pushActivity({
        title: L("Inspection failed", "فشل الفحص"),
        detail: L(message, message),
        tone: "danger",
      });
      notify(message, "error");
    } finally {
      setLoading(false);
    }
  }, [language, localCameraReady, mergeUsage, notify, online, pushActivity, settings]);

  const runChat = useCallback(async (text: string) => {
    const message = text.trim();
    if (!message) {
      notify(translations[language].common.validationMessage, "error");
      return;
    }

    if (chatLoadingRef.current) {
      pendingChatRef.current = message;
      return;
    }

    const previousHistory: ChatTurn[] = chatHistoryRef.current
      .filter((item) => !item.isIdentify)
      .map((item) => ({ role: item.role, content: item.content }))
      .slice(-8);

    setChatHistory((prev) => [...prev, { role: "user" as const, content: message }].slice(-30));
    setChatLoading(true);
    setError(null);
    setStatusText(L("AXON assistant is responding...", "مساعد AXON يجهز الرد..."));
    setStatusTone("busy");

    try {
      const systemSummary = buildReportSummary(currentTables, language).join("; ");
      const enrichedMessage =
        language === "ar"
          ? `${message}\n\nملخص بيانات النظام الحالية: ${systemSummary}`
          : `${message}\n\nCurrent stored system data summary: ${systemSummary}`;
      const response = await sendChat(
        settings.apiUrl,
        enrichedMessage,
        previousHistory,
        sessionIdRef.current
      );

      const reply = response.reply || "";
      setChatHistory((prev) => [...prev, { role: "assistant" as const, content: reply }].slice(-30));
      mergeUsage(response.usage);
      setStatusText(L("Assistant response ready", "رد المساعد جاهز"));
      setStatusTone("ok");
      pushActivity({
        title: L("Assistant response", "رد المساعد"),
        detail: L(message, message),
        tone: "info",
      });

      if (settings.enableVoiceOutput) {
        replayAudio.current?.pause();
        const url = audioUrl(settings.apiUrl, response.audio_url);
        if (url) {
          const audio = new Audio(url);
          replayAudio.current = audio;
          audio.play().catch(() => {});
        }
      }
    } catch (caught) {
      const messageText = extractErrorMessage(caught);
      setError(messageText);
      setStatusText(L("Assistant request failed", "فشل طلب المساعد"));
      setStatusTone("bad");
      pushActivity({
        title: L("Assistant request failed", "فشل طلب المساعد"),
        detail: L(messageText, messageText),
        tone: "danger",
      });
      notify(messageText, "error");
    } finally {
      setChatLoading(false);
      const queued = (pendingChatRef.current || "").trim();
      pendingChatRef.current = null;
      if (queued && queued !== message) void runChat(queued);
    }
  }, [currentTables, language, mergeUsage, notify, pushActivity, settings]);

  useEffect(() => {
    if (!autoMode) return;
    const timer = window.setInterval(() => {
      void runIdentify();
    }, 3000);
    return () => window.clearInterval(timer);
  }, [autoMode, runIdentify]);

  const updateSettings = (next: Settings) => {
    setSettings(next);
    saveSettings(next);
    if (next.cameraSource !== "local") {
      setLocalCameraReady(false);
    }
    pushActivity({
      title: L("Settings updated", "تم تحديث الإعدادات"),
      detail: L(
        `${next.cameraSource === "local" ? "Local camera" : "Server camera"} selected`,
        `تم اختيار ${next.cameraSource === "local" ? "الكاميرا المحلية" : "كاميرا الخادم"}`
      ),
      tone: "info",
    });
    notify(translations[language].settings.saved, "success");
  };

  const submitChat = () => {
    const message = chatDraft.trim();
    if (!message) {
      notify(t.common.validationMessage, "error");
      return;
    }
    setChatDraft("");
    void runChat(message);
  };

  const handleLogin = (nextSession: RoleSession) => {
    setSession(nextSession);
    saveRoleSession(nextSession);
    setActivePage("dashboard");
    setTablesByLanguage((prev) => {
      const audit = createAuditRow({
        language,
        user: nextSession.name,
        action: language === "ar" ? "تسجيل دخول" : "Login",
        module: language === "ar" ? "المصادقة" : "Authentication",
        details: translations[language].roles[nextSession.role],
      });
      const next = {
        ...prev,
        [language]: {
          ...prev[language],
          audit: [audit, ...(prev[language].audit || [])].slice(0, 300),
        },
      };
      saveTables(next);
      return next;
    });
    pushActivity({
      title: L("Role session started", "تم بدء جلسة الدور"),
      detail: L(
        `${nextSession.name} signed in as ${translations.en.roles[nextSession.role]}`,
        `${nextSession.name} سجل الدخول بصفة ${translations.ar.roles[nextSession.role]}`
      ),
      tone: "success",
    });
  };

  const handleLogout = () => {
    if (session) {
      setTablesByLanguage((prev) => {
        const audit = createAuditRow({
          language,
          user: session.name,
          action: language === "ar" ? "تسجيل خروج" : "Logout",
          module: language === "ar" ? "المصادقة" : "Authentication",
          details: translations[language].roles[session.role],
        });
        const next = {
          ...prev,
          [language]: {
            ...prev[language],
            audit: [audit, ...(prev[language].audit || [])].slice(0, 300),
          },
        };
        saveTables(next);
        return next;
      });
    }
    clearRoleSession();
    setSession(null);
    setAutoMode(false);
    setChatHistory([]);
    setResult(null);
    setActivePage("dashboard");
    sessionIdRef.current = makeSessionId();
  };

  const generateReport = () => {
    const config = managementConfigs.reports;
    const summary = buildReportSummary(currentTables, language);
    const row: TableRow = {
      id: activityId("report"),
      [config.fields[0].key]: language === "ar" ? "تقرير إنتاج وجودة جديد" : "New Production & QC Report",
      [config.fields[1].key]: language === "ar" ? "اليوم" : "Today",
      [config.fields[2].key]: session ? session.name : t.roles.admin,
      [config.fields[3].key]: config.fields[3].options?.[0] || t.common.generated,
      summary: summary.join(" | "),
    };
    updateRows("reports", [row, ...currentTables.reports], { type: "add", row });
    pushActivity({
      title: L("Report generated", "تم إنشاء التقرير"),
      detail: L(
        "A pharmaceutical report record was added.",
        "تمت إضافة سجل تقرير دوائي."
      ),
      tone: "success",
    });
    notify(t.reports.generatedTitle, "success");
  };

  const downloadReport = () => {
    try {
      const report = {
        system: BRAND_NAME,
        language,
        generatedAt: new Date().toISOString(),
        role: session ? translations[language].roles[session.role] : "Guest",
        tables: currentTables,
        latestCameraResult: result,
        apiUsage: usage,
      };
      const blob = new Blob([JSON.stringify(report, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "axon-369-pharma-report.json";
      anchor.click();
      URL.revokeObjectURL(url);
      pushActivity({
        title: L("Report exported", "تم تصدير التقرير"),
        detail: L(
          "Pharmaceutical dashboard report downloaded as JSON.",
          "تم تنزيل تقرير لوحة المصنع الدوائي بصيغة JSON."
        ),
        tone: "success",
      });
      notify(t.reports.exportedTitle, "success");
    } catch {
      notify(t.reports.exportFailed, "error");
    }
  };

  if (!session) {
    return (
      <RoleLogin
        onLogin={handleLogin}
        language={language}
        onLanguageChange={changeLanguage}
      />
    );
  }

  const activeLabel = navItems.find((item) => item.id === activePage)?.label || t.nav.dashboard;
  const sidebarEdgeClass = dir === "rtl" ? "right-0" : "left-0";
  const sidebarClosedClass = dir === "rtl" ? "translate-x-full" : "-translate-x-full";

  return (
    <main className="min-h-screen overflow-x-hidden bg-mix-bg text-mix-textPrimary" dir={dir}>
      {mobileSidebarOpen && (
        <button
          type="button"
          data-testid="mobile-sidebar-backdrop"
          className="fixed inset-0 z-40 bg-black/45 backdrop-blur-[1px] md:hidden"
          onClick={() => setMobileSidebarOpen(false)}
          aria-label={t.common.closeMenu}
        />
      )}

      <div
        className={`grid min-h-screen w-full max-w-full transition-[grid-template-columns] duration-300 ${
          sidebarCollapsed
            ? "md:grid-cols-[88px_minmax(0,1fr)]"
            : "md:grid-cols-[88px_minmax(0,1fr)] xl:grid-cols-[286px_minmax(0,1fr)]"
        }`}
      >
        <aside
          className={`${sidebarEdgeClass} fixed inset-y-0 z-50 flex w-[min(286px,calc(100vw-24px))] transform flex-col border-e border-mix-border bg-mix-sidebar px-4 py-4 shadow-2xl transition-transform duration-300 md:sticky md:top-0 md:z-30 md:h-screen md:w-auto md:translate-x-0 md:overflow-y-auto md:px-3 md:shadow-none xl:px-4 ${
            mobileSidebarOpen ? "translate-x-0" : sidebarClosedClass
          } ${sidebarCollapsed ? "xl:px-3" : ""}`}
        >
          <div
            className={`flex items-center ${
              sidebarCollapsed
                ? "gap-3 md:justify-center md:gap-0"
                : "gap-3 md:justify-center md:gap-0 xl:justify-start xl:gap-3"
            }`}
          >
            <BrandLogo size="md" />
            <div className={sidebarCollapsed ? "md:hidden" : "md:hidden xl:block"}>
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-mix-textSecondary">
                {t.brandTagline}
              </p>
              <p className="font-black">{BRAND_NAME}</p>
            </div>
            <button
              type="button"
              data-testid="mobile-sidebar-close"
              onClick={() => setMobileSidebarOpen(false)}
              className="ms-auto grid h-9 w-9 place-items-center rounded-lg border border-mix-border text-mix-textSecondary transition hover:text-mix-textPrimary md:hidden"
              aria-label={t.common.closeMenu}
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className={sidebarCollapsed ? "md:hidden" : "md:hidden xl:block"}>
            <LanguageSwitch language={language} onChange={changeLanguage} t={t} compact />
          </div>

          <nav className="mt-5 grid gap-2 text-sm" aria-label="Dashboard pages">
            {navItems.map((item) => (
              <NavButton
                key={item.id}
                active={activePage === item.id}
                icon={item.icon}
                label={item.label}
                collapsed={sidebarCollapsed}
                onClick={() => {
                  setActivePage(item.id);
                  setMobileSidebarOpen(false);
                }}
              />
            ))}
          </nav>

          <button
            type="button"
            onClick={() => {
              setMobileSidebarOpen(false);
              handleLogout();
            }}
            className={`mt-3 flex w-full items-center gap-2 rounded-lg border border-mix-border bg-mix-surface px-3 py-2 text-start text-sm font-bold text-mix-textSecondary transition hover:text-mix-textPrimary ${
              sidebarCollapsed ? "md:justify-center md:px-2" : "md:justify-center md:px-2 xl:justify-start xl:px-3"
            }`}
            title={t.nav.logout}
          >
            <LogOut className="h-4 w-4" />
            <span className={sidebarCollapsed ? "md:hidden" : "md:hidden xl:inline"}>{t.nav.logout}</span>
          </button>

          <div className={`mt-5 rounded-lg border border-mix-border bg-mix-surface p-3 ${sidebarCollapsed ? "xl:px-2" : ""}`}>
            <div
              className={`flex items-center gap-2 ${
                sidebarCollapsed ? "md:justify-center" : "md:justify-center xl:justify-start"
              }`}
            >
              {session.role === "admin" && <ShieldCheck className="h-4 w-4 text-mix-accent" />}
              {session.role === "worker" && <HardHat className="h-4 w-4 text-mix-warn" />}
              {session.role === "qc" && <ClipboardCheck className="h-4 w-4 text-mix-good" />}
              <div className={sidebarCollapsed ? "md:hidden" : "md:hidden xl:block"}>
                <p className="text-sm font-extrabold">{session.name}</p>
                <p className="text-xs text-mix-textSecondary">{t.roles[session.role]}</p>
              </div>
            </div>
          </div>
        </aside>

        <section className="min-w-0 max-w-full px-3 py-3 sm:px-4 md:px-5 lg:px-6">
          <header className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                data-testid="mobile-sidebar-open"
                onClick={() => setMobileSidebarOpen(true)}
                className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-mix-border bg-mix-surface text-mix-textSecondary transition hover:border-mix-accent/60 hover:text-mix-textPrimary md:hidden"
                aria-label={t.common.openMenu}
              >
                <Menu className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setSidebarCollapsed((value) => !value)}
                className="hidden h-10 w-10 shrink-0 place-items-center rounded-lg border border-mix-border bg-mix-surface text-mix-textSecondary transition hover:border-mix-accent/60 hover:text-mix-textPrimary xl:grid"
                aria-label={sidebarCollapsed ? t.common.expandSidebar : t.common.collapseSidebar}
                title={sidebarCollapsed ? t.common.expandSidebar : t.common.collapseSidebar}
              >
                {sidebarCollapsed ? <Menu className="h-4 w-4" /> : <X className="h-4 w-4" />}
              </button>
              <BrandLogo size="sm" />
              <div className="min-w-0">
                <p className="text-xs font-bold uppercase tracking-[0.22em] text-mix-textSecondary">
                  {t.roles[session.role]} {t.header.workspace}
                </p>
                <h1 className="mt-1 break-words text-2xl font-black tracking-tight md:text-3xl">
                  {activeLabel}
                </h1>
              </div>
            </div>

            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <HealthBadge online={online} health={health} settings={settings} localCameraReady={localCameraReady} t={t} />
              <LanguageSwitch language={language} onChange={changeLanguage} t={t} />
              <ThemeToggle
                dir={dir}
                labels={{ light: t.settings.lightTheme, dark: t.settings.darkTheme }}
              />
              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                className="inline-flex min-h-10 max-w-full items-center gap-2 rounded-lg border border-mix-border bg-mix-surface px-3 py-2 text-sm font-bold transition hover:border-mix-accent/60"
              >
                <SettingsIcon className="h-4 w-4" />
                <span className="min-w-0 break-words">{session.role === "worker" ? t.header.deviceSettings : t.header.systemSettings}</span>
              </button>
            </div>
          </header>

          <div className="grid min-w-0 max-w-full gap-4">
            {activePage === "dashboard" && (
              <DashboardPage
                t={t}
                language={language}
                tables={currentTables}
                online={online}
                health={health}
                settings={settings}
                localCameraReady={localCameraReady}
                usage={usage}
                result={result}
                activities={activities}
                onOpenCamera={() => setActivePage("camera")}
                onOpenReports={() => setActivePage("reports")}
              />
            )}

            {isManagementPage(activePage) && (
              <>
                {activePage === "reports" && (
                  <ReportsToolbar
                    t={t}
                    language={language}
                    tables={currentTables}
                    onGenerate={generateReport}
                    onDownload={downloadReport}
                  />
                )}
                <ManagementTable
                  title={managementConfigs[activePage].title}
                  description={managementConfigs[activePage].description}
                  addLabel={managementConfigs[activePage].addLabel}
                  fields={managementConfigs[activePage].fields}
                  rows={activePage === "notifications" ? notificationRows : currentTables[activePage]}
                  dir={dir}
                  copy={{
                    add: t.common.add,
                    edit: t.common.edit,
                    delete: t.common.delete,
                    view: t.common.view,
                    details: t.common.details,
                    save: t.common.save,
                    cancel: t.common.cancel,
                    actions: t.common.actions,
                    required: t.common.required,
                    noRows: t.common.noRows,
                    deleteTitle: t.common.deleteTitle,
                    deleteMessage: t.common.deleteMessage,
                    confirm: t.common.confirm,
                    validationMessage: t.common.validationMessage,
                    invalidEmail: t.common.invalidEmail,
                    invalidDate: t.common.invalidDate,
                    invalidNumber: t.common.invalidNumber,
                    selectRequired: t.common.selectRequired,
                    formHelp: t.common.formHelp,
                    searchPlaceholder: t.common.searchPlaceholder,
                    filterAll: t.common.filterAll,
                    previous: t.common.previous,
                    next: t.common.next,
                    page: t.common.page,
                  }}
                  successMessages={{
                    added: t.common.recordAdded,
                    updated: t.common.recordUpdated,
                    deleted: t.common.recordDeleted,
                    statusUpdated: t.common.statusUpdated,
                  }}
                  onRowsChange={(rows, action) => updateRows(activePage, rows, action)}
                  onNotify={notify}
                />
              </>
            )}

            {activePage === "camera" && (
              <CameraMonitoringPanel
                t={t}
                online={online}
                settings={settings}
                localCameraReady={localCameraReady}
                onLocalStatus={setLocalCameraReady}
                videoRef={videoRef}
                result={result}
                error={error}
                statusText={statusText[language]}
                statusTone={statusTone}
                loading={loading}
                chatLoading={chatLoading}
                autoMode={autoMode}
                enableTextOutput={settings.enableTextOutput}
                onIdentify={runIdentify}
                onToggleAuto={() => setAutoMode((value) => !value)}
              />
            )}

            {activePage === "assistant" && (
              <ChatPanel
                t={t}
                chatDraft={chatDraft}
                chatHistory={chatHistory}
                chatLoading={chatLoading}
                onChatDraft={setChatDraft}
                onSubmitChat={submitChat}
                onClearChat={() => {
                  setChatHistory([]);
                  sessionIdRef.current = makeSessionId();
                  pushActivity({
                    title: L("Assistant chat cleared", "تم مسح محادثة المساعد"),
                    detail: L("A new assistant session is ready.", "جلسة مساعد جديدة جاهزة."),
                    tone: "info",
                  });
                  notify(t.assistant.cleared, "success");
                }}
                chatEndRef={chatEndRef}
              />
            )}

            {activePage === "settings" && (
              <SettingsPage
                t={t}
                language={language}
                onLanguageChange={changeLanguage}
                online={online}
                health={health}
                usage={usage}
                settings={settings}
                factoryProfile={factoryProfile}
                localCameraReady={localCameraReady}
                onOpenSettings={() => setSettingsOpen(true)}
                onFactoryProfileChange={(nextProfile) => {
                  setFactoryProfile(nextProfile);
                  saveFactoryProfile(nextProfile);
                  window.dispatchEvent(new Event("axon369:profile-updated"));
                  notify(t.common.recordUpdated, "success");
                }}
              />
            )}
          </div>
        </section>
      </div>

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        settings={settings}
        onChange={updateSettings}
        allowApiSettings={session.role !== "worker"}
        language={language}
      />

      {toast && (
        <div className="fixed bottom-4 left-4 right-4 z-[60] mx-auto max-w-md md:left-auto md:right-6" dir={dir}>
          <div
            className={`rounded-lg border px-4 py-3 text-sm font-bold shadow-xl ${
              toast.tone === "success"
                ? "border-mix-good/30 bg-mix-good/10 text-mix-good"
                : "border-mix-bad/30 bg-mix-bad/10 text-mix-bad"
            }`}
          >
            {toast.message}
          </div>
        </div>
      )}
    </main>
  );
}

function getNavItems(role: UserRole, t: Translation): NavItem[] {
  const all: NavItem[] = [
    { id: "dashboard", label: t.nav.dashboard, icon: <Gauge className="h-4 w-4" /> },
    { id: "users", label: t.nav.users, icon: <Users className="h-4 w-4" /> },
    { id: "employees", label: t.nav.employees, icon: <UserCog className="h-4 w-4" /> },
    { id: "departments", label: t.nav.departments, icon: <Building2 className="h-4 w-4" /> },
    { id: "roles", label: t.nav.roles, icon: <ShieldCheck className="h-4 w-4" /> },
    { id: "batches", label: t.nav.batches, icon: <PackageCheck className="h-4 w-4" /> },
    { id: "manufacturing", label: t.nav.manufacturing, icon: <Factory className="h-4 w-4" /> },
    { id: "productionLines", label: t.nav.productionLines, icon: <Layers3 className="h-4 w-4" /> },
    { id: "quality", label: t.nav.quality, icon: <ClipboardCheck className="h-4 w-4" /> },
    { id: "inventory", label: t.nav.inventory, icon: <Boxes className="h-4 w-4" /> },
    { id: "warehouse", label: t.nav.warehouse, icon: <Database className="h-4 w-4" /> },
    { id: "orders", label: t.nav.orders, icon: <ClipboardList className="h-4 w-4" /> },
    { id: "rawMaterials", label: t.nav.rawMaterials, icon: <PackageCheck className="h-4 w-4" /> },
    { id: "suppliers", label: t.nav.suppliers, icon: <Building2 className="h-4 w-4" /> },
    { id: "maintenance", label: t.nav.maintenance, icon: <RefreshCcw className="h-4 w-4" /> },
    { id: "documents", label: t.nav.documents, icon: <FileText className="h-4 w-4" /> },
    { id: "audit", label: t.nav.audit, icon: <ScrollText className="h-4 w-4" /> },
    { id: "compliance", label: t.nav.compliance, icon: <FileCheck2 className="h-4 w-4" /> },
    { id: "reports", label: t.nav.reports, icon: <BarChart3 className="h-4 w-4" /> },
    { id: "notifications", label: t.nav.notifications, icon: <AlertTriangle className="h-4 w-4" /> },
    { id: "camera", label: t.nav.camera, icon: <Camera className="h-4 w-4" /> },
    { id: "assistant", label: t.nav.assistant, icon: <Bot className="h-4 w-4" /> },
    { id: "settings", label: t.nav.settings, icon: <SettingsIcon className="h-4 w-4" /> },
  ];

  if (role === "admin") return all;
  if (role === "qc") {
    return all.filter((item) =>
      ["dashboard", "batches", "quality", "inventory", "rawMaterials", "documents", "audit", "compliance", "reports", "notifications", "camera", "assistant", "settings"].includes(item.id)
    );
  }
  return all.filter((item) =>
    ["dashboard", "employees", "manufacturing", "productionLines", "inventory", "warehouse", "orders", "documents", "reports", "notifications", "camera", "assistant", "settings"].includes(item.id)
  );
}

function DashboardPage({
  t,
  language,
  tables,
  online,
  health,
  settings,
  localCameraReady,
  usage,
  result,
  activities,
  onOpenCamera,
  onOpenReports,
}: {
  t: Translation;
  language: Language;
  tables: ManagementTables;
  online: boolean;
  health: HealthSnapshot | null;
  settings: Settings;
  localCameraReady: boolean;
  usage: UsageTotals | null;
  result: IdentifyResult | null;
  activities: LocalActivity[];
  onOpenCamera: () => void;
  onOpenReports: () => void;
}) {
  const expiryAlerts = tables.inventory.filter((row) =>
    /near|expiry|expired|قريب|منتهي/i.test(`${row.status} ${row.expiry}`)
  );
  const qcReviews = tables.quality.filter((row) => /review|fail|مراجعة|راسب/i.test(row.result || ""));
  const presentWorkers = tables.employees.filter((row) => /present|حاضر/i.test(row.attendance || "")).length;
  const cameraOk = settings.cameraSource === "local" ? localCameraReady : !!health?.camera;
  const compliantItems = tables.compliance.filter((row) => /compliant|ممتثل/i.test(row.status || "")).length;
  const complianceScore = tables.compliance.length
    ? `${Math.round((compliantItems / tables.compliance.length) * 100)}%`
    : "0%";
  const realExpiryAlerts = [...tables.inventory, ...tables.rawMaterials].filter((row) =>
    /near|expiry|expired|قريب|منتهي|منتهية/i.test(`${row.status} ${row.expiry}`)
  );
  const lowStockRows = [...tables.inventory, ...tables.rawMaterials].filter((row) =>
    /low|منخفض/i.test(`${row.status} ${row.stock} ${row.quantity}`)
  );
  const qcPass = tables.quality.filter((row) => /pass|ناجح/i.test(row.result || "")).length;
  const qcScore = tables.quality.length ? `${Math.round((qcPass / tables.quality.length) * 100)}%` : "0%";
  const activeBatches = tables.batches.filter((row) => !/approved|rejected|معتمدة|مرفوضة/i.test(row.release || ""));
  const pendingMaintenance = tables.maintenance.filter((row) => /pending|progress|overdue|معلقة|قيد|متأخرة/i.test(row.status || ""));
  const delayedProduction = tables.manufacturing.filter((row) => /delayed|hold|متأخر|إيقاف/i.test(row.status || ""));
  const realSafetyRows = [
    ...tables.warehouse.slice(0, 2).map((row) => ({ area: row.zone, status: row.status, detail: row.condition })),
    ...pendingMaintenance.slice(0, 1).map((row) => ({ area: row.equipment, status: row.status, detail: row.due })),
  ];
  const safetyRows = language === "ar"
    ? [
        { area: "الغرفة النظيفة A", status: "طبيعي", detail: "الرطوبة 45% والحرارة 21C" },
        { area: "مخزن المواد الخام", status: "متابعة", detail: "تنبيه التزام معدات الوقاية" },
        { area: "منطقة التغليف", status: "طبيعي", detail: "لا توجد حوادث مفتوحة" },
      ]
    : [
        { area: "Cleanroom A", status: "Normal", detail: "Humidity 45%, temperature 21C" },
        { area: "Raw Material Room", status: "Watch", detail: "PPE reminder issued" },
        { area: "Packaging Zone", status: "Normal", detail: "No open incidents" },
      ];

  const cards = [
    { label: language === "ar" ? "إجمالي الموظفين" : "Total Employees", value: String(tables.employees.length), detail: t.dashboard.attendanceDetail, tone: "info" as ActivityTone },
    { label: t.dashboard.activeBatches, value: String(activeBatches.length), detail: t.dashboard.lines, tone: activeBatches.length ? "info" as ActivityTone : "success" as ActivityTone },
    { label: language === "ar" ? "المخزون المنخفض" : "Low Stock", value: String(lowStockRows.length), detail: t.dashboard.expiryDetail, tone: lowStockRows.length ? "warning" as ActivityTone : "success" as ActivityTone },
    { label: language === "ar" ? "نسبة نجاح الجودة" : "QC Pass Rate", value: qcScore, detail: `${qcReviews.length} ${t.common.review}`, tone: qcReviews.length ? "warning" as ActivityTone : "success" as ActivityTone },
    { label: language === "ar" ? "الصيانة المعلقة" : "Pending Maintenance", value: String(pendingMaintenance.length), detail: language === "ar" ? "أوامر عمل مفتوحة" : "Open work orders", tone: pendingMaintenance.length ? "warning" as ActivityTone : "success" as ActivityTone },
    { label: language === "ar" ? "الإنتاج المتأخر" : "Delayed Production", value: String(delayedProduction.length), detail: language === "ar" ? "أوامر تحتاج متابعة" : "Jobs needing follow-up", tone: delayedProduction.length ? "danger" as ActivityTone : "success" as ActivityTone },
  ];

  return (
    <div className="grid gap-4">
      <section className="rounded-lg border border-mix-border bg-mix-surface p-4 shadow-sm">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <h2 className="text-xl font-black">{t.dashboard.title}</h2>
            <p className="mt-1 max-w-3xl text-sm leading-6 text-mix-textSecondary">{t.dashboard.description}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onOpenCamera}
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-mix-border bg-white/70 px-3 text-sm font-bold transition hover:border-mix-accent/60 dark:bg-black/10"
            >
              <Camera className="h-4 w-4" />
              {t.nav.camera}
            </button>
            <button
              type="button"
              onClick={onOpenReports}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-mix-accent px-3 text-sm font-extrabold text-white transition hover:bg-mix-accent2"
            >
              <FileDown className="h-4 w-4" />
              {t.nav.reports}
            </button>
          </div>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
          {cards.map((card) => (
            <MetricCard key={card.label} {...card} />
          ))}
        </div>
      </section>

      <section className="grid gap-4 xl:grid-cols-4">
        <DashboardMiniPanel
          icon={<PackageCheck className="h-4 w-4" />}
          title={t.dashboard.batchesTitle}
          detail={tables.batches[0]?.batch || t.dashboard.noScan}
          rows={tables.batches.slice(0, 3).map((row) => ({
            title: row.medicine,
            detail: `${row.batch} - ${row.release}`,
            tone: /hold|review|إيقاف|مراجعة/i.test(row.release || "") ? "warning" : "success",
          }))}
        />
        <DashboardMiniPanel
          icon={<ClipboardCheck className="h-4 w-4" />}
          title={t.dashboard.qcPanelTitle}
          detail={qcReviews[0]?.test || t.dashboard.qcDetail}
          rows={tables.quality.slice(0, 3).map((row) => ({
            title: row.test,
            detail: `${row.batch} - ${row.result}`,
            tone: /review|fail|مراجعة|راسب/i.test(row.result || "") ? "warning" : "success",
          }))}
        />
        <DashboardMiniPanel
          icon={<HardHat className="h-4 w-4" />}
          title={t.dashboard.attendanceTitle}
          detail={`${presentWorkers}/${tables.employees.length}`}
          rows={tables.employees.slice(0, 3).map((row) => ({
            title: row.name,
            detail: `${row.department} - ${row.attendance}`,
            tone: /absent|late|غائب|متأخر/i.test(row.attendance || "") ? "warning" : "success",
          }))}
        />
        <DashboardMiniPanel
          icon={<ShieldCheck className="h-4 w-4" />}
          title={t.dashboard.safetyTitle}
          detail={cameraOk ? t.camera.localLive : t.camera.localWaiting}
          rows={(realSafetyRows.length ? realSafetyRows : safetyRows).map((row) => ({
            title: row.area,
            detail: `${row.status} - ${row.detail}`,
            tone: /watch|متابعة/i.test(row.status) ? "warning" : "success",
          }))}
        />
      </section>

      <div className="grid gap-4 xl:grid-cols-[1.4fr_0.9fr]">
        <section className="rounded-lg border border-mix-border bg-mix-surface p-4 shadow-sm">
          <PanelHeader icon={<Layers3 className="h-4 w-4" />} title={t.dashboard.overview} detail={t.dashboard.overviewDetail} />
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            {tables.manufacturing.slice(0, 4).map((line) => (
              <div key={line.id} className="rounded-lg border border-mix-border bg-white/70 p-4 dark:bg-black/10">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-black">{line.line}</p>
                    <p className="mt-1 text-sm text-mix-textSecondary">{line.stage}</p>
                    <p className="mt-2 text-sm font-bold">{line.product}</p>
                  </div>
                  <StatusBadge label={line.status} tone={/hold|إيقاف/i.test(line.status) ? "warning" : "success"} />
                </div>
                <div className="mt-4 h-2 rounded-full bg-mix-border">
                  <div className="h-2 rounded-full bg-mix-accent" style={{ width: line.id.endsWith("1") ? "82%" : line.id.endsWith("2") ? "64%" : "91%" }} />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-lg border border-mix-border bg-mix-surface p-4 shadow-sm">
          <PanelHeader icon={<AlertTriangle className="h-4 w-4" />} title={t.dashboard.alerts} detail={t.brandTagline} />
          <div className="mt-4 grid gap-3">
            <AlertCard
              title={t.dashboard.expiringMaterials}
              detail={realExpiryAlerts[0]?.material || realExpiryAlerts[0]?.item || t.dashboard.expiryDetail}
              tone={realExpiryAlerts.length ? "warning" : "success"}
            />
            <AlertCard
              title={t.dashboard.qcChecks}
              detail={qcReviews[0]?.test || t.dashboard.qcDetail}
              tone={qcReviews.length ? "warning" : "success"}
            />
            <AlertCard
              title={t.common.camera}
              detail={cameraOk ? t.camera.localLive : t.camera.backendOfflineShort}
              tone={cameraOk ? "success" : "warning"}
            />
          </div>
        </section>
      </div>

      <section className="rounded-lg border border-mix-border bg-mix-surface p-4 shadow-sm">
        <PanelHeader icon={<Activity className="h-4 w-4" />} title={t.dashboard.activity} detail={t.dashboard.overviewDetail} />
        <div className="mt-4 grid gap-3">
          {activities.map((item) => (
            <ActivityRow key={item.id} item={item} language={language} />
          ))}
        </div>
      </section>

      <section className="grid gap-3 md:grid-cols-4">
        <SmallStat label={t.status.backend} value={online ? t.common.online : t.common.offline} detail={settings.apiUrl} />
        <SmallStat label={t.common.camera} value={cameraOk ? t.common.available : t.common.pending} detail={settings.cameraSource === "local" ? t.settings.localCamera : t.settings.serverCamera} />
        <SmallStat label={t.status.usageCost} value={formatCost(usage?.estimated_cost_usd)} detail={`${formatNumber(usage?.requests, language)} ${t.status.requests}`} />
        <SmallStat label={t.dashboard.latestScan} value={result?.name || t.dashboard.noScan} detail={confidenceText(result, t)} />
      </section>
    </div>
  );
}

function DashboardMiniPanel({
  icon,
  title,
  detail,
  rows,
}: {
  icon: ReactNode;
  title: string;
  detail: string;
  rows: Array<{ title: string; detail: string; tone: ActivityTone }>;
}) {
  return (
    <section className="rounded-lg border border-mix-border bg-mix-surface p-4 shadow-sm">
      <PanelHeader icon={icon} title={title} detail={detail} />
      <div className="mt-4 grid gap-2">
        {rows.map((row) => (
          <div key={`${row.title}-${row.detail}`} className="rounded-lg border border-mix-border bg-white/70 p-3 dark:bg-black/10">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-extrabold">{row.title}</p>
                <p className="mt-1 line-clamp-2 text-xs leading-5 text-mix-textSecondary">{row.detail}</p>
              </div>
              <span className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${toneDot(row.tone)}`} />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function mergeRowsById(rows: TableRow[]): TableRow[] {
  const seen = new Set<string>();
  return rows.filter((row) => {
    if (seen.has(row.id)) return false;
    seen.add(row.id);
    return true;
  });
}

function buildSystemNotifications(tables: ManagementTables, language: Language, cameraReady: boolean): TableRow[] {
  const locale = language === "ar" ? "ar-IQ" : "en-US";
  const now = new Date().toLocaleString(locale);
  const rows: TableRow[] = [];
  const add = (id: string, title: string, module: string) => {
    rows.push({ id, title, module, time: now, status: language === "ar" ? "جديد" : "New" });
  };

  for (const row of [...tables.inventory, ...tables.rawMaterials]) {
    if (/low|منخفض/i.test(`${row.status} ${row.stock} ${row.quantity}`)) {
      add(`sys-low-${row.id}`, language === "ar" ? `مخزون منخفض: ${row.item || row.material}` : `Low stock: ${row.item || row.material}`, language === "ar" ? "المخزون" : "Inventory");
    }
    if (/near|expired|قريب|منتهي|منتهية/i.test(`${row.status} ${row.expiry}`)) {
      add(`sys-exp-${row.id}`, language === "ar" ? `تنبيه صلاحية: ${row.item || row.material}` : `Expiry alert: ${row.item || row.material}`, language === "ar" ? "الصلاحية" : "Expiry");
    }
  }

  for (const row of tables.quality) {
    if (/fail|review|راسب|مراجعة/i.test(row.result || "")) {
      add(`sys-qc-${row.id}`, language === "ar" ? `فحص جودة يحتاج متابعة: ${row.batch}` : `QC follow-up required: ${row.batch}`, language === "ar" ? "الجودة" : "Quality");
    }
  }

  for (const row of tables.maintenance) {
    if (/pending|overdue|معلقة|متأخرة/i.test(row.status || "")) {
      add(`sys-maint-${row.id}`, language === "ar" ? `صيانة معلقة: ${row.equipment}` : `Pending maintenance: ${row.equipment}`, language === "ar" ? "الصيانة" : "Maintenance");
    }
  }

  for (const row of tables.manufacturing) {
    if (/delayed|hold|متأخر|إيقاف/i.test(row.status || "")) {
      add(`sys-prod-${row.id}`, language === "ar" ? `إنتاج يحتاج متابعة: ${row.product}` : `Production needs follow-up: ${row.product}`, language === "ar" ? "الإنتاج" : "Production");
    }
  }

  if (!cameraReady) {
    add("sys-camera", language === "ar" ? "الكاميرا غير جاهزة أو بانتظار الإذن" : "Camera is unavailable or waiting for permission", language === "ar" ? "الكاميرا" : "Camera");
  }

  return rows;
}

function buildReportSummary(tables: ManagementTables, language: Language): string[] {
  const failedQc = tables.quality.filter((row) => /fail|review|راسب|مراجعة/i.test(row.result || "")).length;
  const lowStock = [...tables.inventory, ...tables.rawMaterials].filter((row) => /low|منخفض/i.test(`${row.status} ${row.stock} ${row.quantity}`)).length;
  const pendingMaintenance = tables.maintenance.filter((row) => /pending|progress|overdue|معلقة|قيد|متأخرة/i.test(row.status || "")).length;
  const delayedOrders = tables.orders.filter((row) => /delayed|متأخر/i.test(row.status || "")).length;

  return language === "ar"
    ? [
        `الموظفون: ${tables.employees.length}`,
        `الإنتاج: ${tables.manufacturing.length}`,
        `تنبيهات الجودة: ${failedQc}`,
        `مخزون منخفض: ${lowStock}`,
        `صيانة معلقة: ${pendingMaintenance}`,
        `طلبات متأخرة: ${delayedOrders}`,
      ]
    : [
        `Employees: ${tables.employees.length}`,
        `Production: ${tables.manufacturing.length}`,
        `QC alerts: ${failedQc}`,
        `Low stock: ${lowStock}`,
        `Pending maintenance: ${pendingMaintenance}`,
        `Delayed orders: ${delayedOrders}`,
      ];
}

function ReportsToolbar({
  t,
  language,
  tables,
  onGenerate,
  onDownload,
}: {
  t: Translation;
  language: Language;
  tables: ManagementTables;
  onGenerate: () => void;
  onDownload: () => void;
}) {
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const summary = buildReportSummary(tables, language);

  return (
    <section className="rounded-lg border border-mix-border bg-mix-surface p-4 shadow-sm">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-xl font-black">{t.reports.title}</h2>
          <p className="mt-1 text-sm leading-6 text-mix-textSecondary">{t.reports.detail}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <input
            type="date"
            value={fromDate}
            onChange={(event) => setFromDate(event.target.value)}
            className="h-10 rounded-lg border border-mix-border bg-white/70 px-3 text-xs font-bold outline-none transition focus:border-mix-accent dark:bg-black/10"
            dir="ltr"
          />
          <input
            type="date"
            value={toDate}
            onChange={(event) => setToDate(event.target.value)}
            className="h-10 rounded-lg border border-mix-border bg-white/70 px-3 text-xs font-bold outline-none transition focus:border-mix-accent dark:bg-black/10"
            dir="ltr"
          />
          <button
            type="button"
            onClick={onGenerate}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-mix-border bg-white/70 px-3 text-sm font-bold transition hover:border-mix-accent/60 dark:bg-black/10"
          >
            <FileText className="h-4 w-4" />
            {t.reports.generate}
          </button>
          <button
            type="button"
            onClick={onDownload}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-mix-accent px-3 text-sm font-extrabold text-white transition hover:bg-mix-accent2"
          >
            <FileDown className="h-4 w-4" />
            {t.reports.exportJson}
          </button>
        </div>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
        {summary.map((item) => {
          const [label, value] = item.split(": ");
          return (
            <SmallStat
              key={item}
              label={label}
              value={value || "0"}
              detail={fromDate || toDate ? `${fromDate || "..."} - ${toDate || "..."}` : t.reports.detail}
            />
          );
        })}
      </div>
    </section>
  );
}

function CameraMonitoringPanel({
  t,
  online,
  settings,
  localCameraReady,
  onLocalStatus,
  videoRef,
  result,
  error,
  statusText,
  statusTone,
  loading,
  chatLoading,
  autoMode,
  enableTextOutput,
  onIdentify,
  onToggleAuto,
}: {
  t: Translation;
  online: boolean;
  settings: Settings;
  localCameraReady: boolean;
  onLocalStatus: (ok: boolean) => void;
  videoRef: RefObject<HTMLVideoElement>;
  result: IdentifyResult | null;
  error: string | null;
  statusText: string;
  statusTone: StatusTone;
  loading: boolean;
  chatLoading: boolean;
  autoMode: boolean;
  enableTextOutput: boolean;
  onIdentify: () => void;
  onToggleAuto: () => void;
}) {
  return (
    <section className="rounded-lg border border-mix-border bg-mix-surface p-4 shadow-sm">
      <PanelHeader icon={<Camera className="h-4 w-4" />} title={t.camera.title} detail={t.camera.detail} />
      <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1.4fr)_360px]">
        <div className="overflow-hidden rounded-lg border border-mix-border">
          <CameraStream online={online} settings={settings} videoRef={videoRef} onLocalStatus={onLocalStatus} labels={t.camera} />
        </div>
        <div className="rounded-lg border border-mix-border bg-white/70 p-4 dark:bg-black/10">
          <PanelHeader icon={<Sparkles className="h-4 w-4" />} title={t.camera.inspectTitle} detail={t.camera.inspectDetail} />
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onIdentify}
              disabled={loading || chatLoading || (settings.cameraSource === "local" && !localCameraReady)}
              className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-mix-accent px-4 text-sm font-extrabold text-white shadow-sm transition hover:bg-mix-accent2 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? <RefreshCcw className="h-4 w-4 animate-spin" /> : <PlayCircle className="h-4 w-4" />}
              {loading ? t.camera.inspecting : t.camera.run}
            </button>
            <button
              type="button"
              onClick={onToggleAuto}
              className={`inline-flex h-11 items-center justify-center gap-2 rounded-lg border px-4 text-sm font-bold transition ${
                autoMode
                  ? "border-mix-accent bg-mix-accent/10 text-mix-accent"
                  : "border-mix-border bg-white/60 text-mix-textSecondary hover:border-mix-accent/60 dark:bg-black/10"
              }`}
            >
              <Activity className="h-4 w-4" />
              {autoMode ? t.camera.autoOn : t.camera.autoOff}
            </button>
          </div>
          <StatusStrip tone={statusTone} text={statusText} />
          {error && (
            <div className="mt-3 rounded-lg border border-mix-bad/30 bg-mix-bad/10 p-3 text-sm text-mix-bad">
              <div className="flex gap-2">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <p>{error}</p>
              </div>
            </div>
          )}
          <div className="mt-4 rounded-lg border border-mix-border bg-mix-surface p-4">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-mix-textSecondary">{t.camera.latest}</p>
            <p className="mt-2 text-2xl font-black">{result?.name || t.camera.noResult}</p>
            <p className="mt-1 text-sm text-mix-textSecondary">{confidenceText(result, t)}</p>
            <p className="mt-2 text-sm leading-6 text-mix-textSecondary">
              {enableTextOutput ? result?.description || t.camera.noInspection : t.camera.textOutputOff}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

function ChatPanel({
  t,
  chatDraft,
  chatHistory,
  chatLoading,
  onChatDraft,
  onSubmitChat,
  onClearChat,
  chatEndRef,
}: {
  t: Translation;
  chatDraft: string;
  chatHistory: LocalChatTurn[];
  chatLoading: boolean;
  onChatDraft: (value: string) => void;
  onSubmitChat: () => void;
  onClearChat: () => void;
  chatEndRef: RefObject<HTMLDivElement>;
}) {
  return (
    <section className="rounded-lg border border-mix-border bg-mix-surface p-4 shadow-sm">
      <PanelHeader icon={<MessageSquare className="h-4 w-4" />} title={t.assistant.title} detail={t.assistant.detail} />
      <div className="mt-4 max-h-[430px] overflow-y-auto rounded-lg border border-mix-border bg-white/70 p-3 dark:bg-black/10">
        {chatHistory.length === 0 ? (
          <div className="grid min-h-36 place-items-center text-center text-sm text-mix-textSecondary">
            <p>{t.assistant.empty}</p>
          </div>
        ) : (
          <div className="space-y-3">
            {chatHistory.map((item, index) => (
              <div
                key={`${item.role}-${index}`}
                className={`flex ${item.role === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[86%] rounded-lg px-3 py-2 text-sm leading-6 ${
                    item.isIdentify
                      ? "border border-mix-accent/30 bg-mix-accent/10 text-mix-accent"
                      : item.role === "user"
                        ? "bg-mix-accent text-white"
                        : "border border-mix-border bg-mix-surface text-mix-textPrimary"
                  }`}
                >
                  {item.content}
                </div>
              </div>
            ))}
            {chatLoading && (
              <div className="flex justify-start">
                <div className="rounded-lg border border-mix-border bg-mix-surface px-3 py-2 text-sm text-mix-textSecondary">
                  {t.assistant.typing}
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>
        )}
      </div>

      <div className="mt-3 flex gap-2">
        <input
          value={chatDraft}
          onChange={(event) => onChatDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              onSubmitChat();
            }
          }}
          placeholder={t.assistant.placeholder}
          className="min-w-0 flex-1 rounded-lg border border-mix-border bg-white/70 px-3 py-2 text-sm outline-none transition focus:border-mix-accent dark:bg-black/10"
        />
        <button
          type="button"
          onClick={onSubmitChat}
          disabled={chatLoading || !chatDraft.trim()}
          className="grid h-10 w-10 place-items-center rounded-lg bg-mix-accent text-white transition hover:bg-mix-accent2 disabled:cursor-not-allowed disabled:opacity-50"
          aria-label={t.assistant.send}
        >
          <SendHorizontal className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={onClearChat}
          disabled={chatLoading}
          className="grid h-10 w-10 place-items-center rounded-lg border border-mix-border bg-mix-surface text-mix-textSecondary transition hover:text-mix-textPrimary disabled:opacity-50"
          aria-label={t.assistant.clear}
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
    </section>
  );
}

function SettingsPage({
  t,
  language,
  onLanguageChange,
  online,
  health,
  usage,
  settings,
  factoryProfile,
  localCameraReady,
  onOpenSettings,
  onFactoryProfileChange,
}: {
  t: Translation;
  language: Language;
  onLanguageChange: (language: Language) => void;
  online: boolean;
  health: HealthSnapshot | null;
  usage: UsageTotals | null;
  settings: Settings;
  factoryProfile: FactoryProfile;
  localCameraReady: boolean;
  onOpenSettings: () => void;
  onFactoryProfileChange: (profile: FactoryProfile) => void;
}) {
  const updateProfile = (patch: Partial<FactoryProfile>) => {
    onFactoryProfileChange({ ...factoryProfile, ...patch });
  };

  return (
    <div className="grid gap-4">
      <section className="rounded-lg border border-mix-border bg-mix-surface p-4 shadow-sm">
        <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
          <div>
            <h2 className="text-xl font-black">{t.settings.pageTitle}</h2>
            <p className="mt-1 max-w-3xl text-sm leading-6 text-mix-textSecondary">{t.settings.pageDetail}</p>
          </div>
          <button
            type="button"
            onClick={onOpenSettings}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-mix-accent px-4 text-sm font-extrabold text-white transition hover:bg-mix-accent2"
          >
            <SettingsIcon className="h-4 w-4" />
            {t.settings.openModal}
          </button>
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-[0.8fr_1.2fr]">
        <section className="rounded-lg border border-mix-border bg-mix-surface p-4 shadow-sm">
          <PanelHeader icon={<Languages className="h-4 w-4" />} title={t.settings.languageTitle} detail={t.settings.languageDetail} />
          <div className="mt-4">
            <LanguageSwitch language={language} onChange={onLanguageChange} t={t} />
          </div>
        </section>

        <section className="rounded-lg border border-mix-border bg-mix-surface p-4 shadow-sm">
          <PanelHeader icon={<Database className="h-4 w-4" />} title={t.settings.apiTitle} detail={settings.apiUrl} />
          <div className="mt-4 grid gap-3 md:grid-cols-4">
            <SmallStat label={t.status.backend} value={online ? t.common.online : t.common.offline} detail={settings.apiUrl} />
            <SmallStat label={t.common.camera} value={(settings.cameraSource === "local" ? localCameraReady : !!health?.camera) ? t.common.available : t.common.pending} detail={settings.cameraSource === "local" ? t.settings.localCamera : t.settings.serverCamera} />
            <SmallStat label={t.settings.protectedConfig} value={t.common.available} detail={t.settings.protectedConfigDetail} />
            <SmallStat label={t.status.usageCost} value={formatCost(usage?.estimated_cost_usd)} detail={`${formatNumber(usage?.requests, language)} ${t.status.requests}`} />
          </div>
        </section>
      </div>

      <section className="rounded-lg border border-mix-border bg-mix-surface p-4 shadow-sm">
        <PanelHeader
          icon={<Building2 className="h-4 w-4" />}
          title={language === "ar" ? "بروفايل المصنع" : "Factory Profile"}
          detail={language === "ar" ? "إعدادات داخلية محفوظة محليا ويمكن نقلها لاحقا لقاعدة بيانات." : "Internal settings stored locally and ready to move to a backend database later."}
        />
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          <label className="block">
            <span className="text-xs font-bold uppercase text-mix-textSecondary">{language === "ar" ? "اسم المصنع" : "Factory name"}</span>
            <input
              value={factoryProfile.factoryName}
              onChange={(event) => updateProfile({ factoryName: event.target.value })}
              className="mt-2 w-full rounded-lg border border-mix-border bg-white/70 px-3 py-3 text-sm outline-none transition focus:border-mix-accent dark:bg-black/10"
            />
          </label>
          <label className="block">
            <span className="text-xs font-bold uppercase text-mix-textSecondary">{language === "ar" ? "اسم المستخدم/الملف" : "Profile name"}</span>
            <input
              value={factoryProfile.profileName}
              onChange={(event) => updateProfile({ profileName: event.target.value })}
              className="mt-2 w-full rounded-lg border border-mix-border bg-white/70 px-3 py-3 text-sm outline-none transition focus:border-mix-accent dark:bg-black/10"
            />
          </label>
          <label className="block">
            <span className="text-xs font-bold uppercase text-mix-textSecondary">{language === "ar" ? "مسار اللوجو" : "Logo path"}</span>
            <input
              value={factoryProfile.logoPath}
              onChange={(event) => updateProfile({ logoPath: event.target.value })}
              className="mt-2 w-full rounded-lg border border-mix-border bg-white/70 px-3 py-3 text-sm outline-none transition focus:border-mix-accent dark:bg-black/10"
              dir="ltr"
            />
          </label>
        </div>

        <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {[
            ["notifyLowStock", language === "ar" ? "تنبيهات المخزون المنخفض" : "Low stock alerts"],
            ["notifyExpiry", language === "ar" ? "تنبيهات الصلاحية" : "Expiry alerts"],
            ["notifyQc", language === "ar" ? "تنبيهات الجودة" : "QC alerts"],
            ["notifyMaintenance", language === "ar" ? "تنبيهات الصيانة" : "Maintenance alerts"],
            ["notifyProduction", language === "ar" ? "تنبيهات الإنتاج" : "Production alerts"],
            ["notifyCamera", language === "ar" ? "تنبيهات الكاميرا" : "Camera alerts"],
          ].map(([key, label]) => (
            <label key={key} className="flex items-center justify-between gap-3 rounded-lg border border-mix-border bg-white/70 p-3 text-sm font-bold dark:bg-black/10">
              <span>{label}</span>
              <input
                type="checkbox"
                checked={Boolean(factoryProfile[key as keyof FactoryProfile])}
                onChange={(event) => updateProfile({ [key]: event.target.checked } as Partial<FactoryProfile>)}
                className="h-4 w-4 accent-mix-accent"
              />
            </label>
          ))}
        </div>
      </section>
    </div>
  );
}

function LanguageSwitch({
  language,
  onChange,
  t,
  compact = false,
}: {
  language: Language;
  onChange: (language: Language) => void;
  t: Translation;
  compact?: boolean;
}) {
  return (
    <div className={`${compact ? "mt-4" : ""} inline-flex w-fit items-center gap-1 rounded-lg border border-mix-border bg-mix-surface p-1`}>
      {!compact && <Languages className="mx-2 h-4 w-4 text-mix-textSecondary" />}
      {LANGUAGE_OPTIONS.map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => onChange(option.value)}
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
  );
}

function NavButton({
  icon,
  label,
  active,
  collapsed = false,
  onClick,
}: {
  icon: ReactNode;
  label: string;
  active: boolean;
  collapsed?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      className={`flex items-center gap-2 rounded-lg px-3 py-2 text-start font-bold transition ${
        active ? "bg-mix-accent text-white" : "text-mix-textSecondary hover:bg-mix-surface hover:text-mix-textPrimary"
      } ${collapsed ? "md:justify-center md:px-2" : "md:justify-center md:px-2 xl:justify-start xl:px-3"}`}
    >
      <span className="shrink-0">{icon}</span>
      <span className={collapsed ? "md:hidden" : "md:hidden xl:inline"}>{label}</span>
    </button>
  );
}

function PanelHeader({ icon, title, detail }: { icon: ReactNode; title: string; detail: string }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="flex items-center gap-3">
        <span className="grid h-9 w-9 place-items-center rounded-lg border border-mix-border bg-white/70 text-mix-accent dark:bg-black/15">
          {icon}
        </span>
        <div>
          <h2 className="font-black">{title}</h2>
          <p className="text-xs text-mix-textSecondary">{detail}</p>
        </div>
      </div>
    </div>
  );
}

function HealthBadge({
  online,
  health,
  settings,
  localCameraReady,
  t,
}: {
  online: boolean;
  health: HealthSnapshot | null;
  settings: Settings;
  localCameraReady: boolean;
  t: Translation;
}) {
  const cameraOk = settings.cameraSource === "local" ? localCameraReady : !!health?.camera;

  return (
    <div className="inline-flex h-10 items-center gap-3 rounded-lg border border-mix-border bg-mix-surface px-3 text-xs font-bold">
      <span className="inline-flex items-center gap-1.5">
        <span className={`h-2 w-2 rounded-full ${online ? "bg-mix-good" : "bg-mix-bad"}`} />
        {t.common.api}
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className={`h-2 w-2 rounded-full ${cameraOk ? "bg-mix-good" : "bg-mix-warn"}`} />
        {t.common.camera}
      </span>
    </div>
  );
}

function StatusStrip({ tone, text }: { tone: StatusTone; text: string }) {
  const className =
    tone === "ok"
      ? "border-mix-good/30 bg-mix-good/10 text-mix-good"
      : tone === "bad"
        ? "border-mix-bad/30 bg-mix-bad/10 text-mix-bad"
        : tone === "busy"
          ? "border-mix-accent/30 bg-mix-accent/10 text-mix-accent"
          : "border-mix-border bg-white/70 text-mix-textSecondary dark:bg-black/10";

  return (
    <div className={`mt-3 flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-bold ${className}`}>
      {tone === "ok" ? <CheckCircle2 className="h-4 w-4" /> : <Activity className="h-4 w-4" />}
      <span>{text}</span>
    </div>
  );
}

function SmallStat({ label, value, detail }: { label: string; value: string; detail: string }) {
  return (
    <div className="rounded-lg border border-mix-border bg-white/70 p-4 dark:bg-black/10">
      <p className="text-xs font-bold uppercase tracking-[0.12em] text-mix-textSecondary">{label}</p>
      <p className="mt-2 truncate text-xl font-black">{value}</p>
      <p className="mt-1 text-xs text-mix-textSecondary">{detail}</p>
    </div>
  );
}

function MetricCard({ label, value, detail, tone }: { label: string; value: string; detail: string; tone: ActivityTone }) {
  return (
    <div className="rounded-lg border border-mix-border bg-white/70 p-4 shadow-sm dark:bg-black/10">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-bold uppercase tracking-[0.12em] text-mix-textSecondary">{label}</p>
        <span className={`h-2.5 w-2.5 rounded-full ${toneDot(tone)}`} />
      </div>
      <p className="mt-3 text-xl font-black">{value}</p>
      <p className="mt-1 text-xs leading-5 text-mix-textSecondary">{detail}</p>
    </div>
  );
}

function AlertCard({ title, detail, tone }: { title: string; detail: string; tone: ActivityTone }) {
  return (
    <div className="rounded-lg border border-mix-border bg-white/70 p-4 dark:bg-black/10">
      <div className="flex items-center justify-between gap-3">
        <p className="font-black">{title}</p>
        <span className={`h-2.5 w-2.5 rounded-full ${toneDot(tone)}`} />
      </div>
      <p className="mt-2 text-sm text-mix-textSecondary">{detail}</p>
    </div>
  );
}

function ActivityRow({ item, language }: { item: LocalActivity; language: Language }) {
  return (
    <div className="grid grid-cols-[auto_1fr] gap-3 rounded-lg border border-mix-border bg-white/70 p-3 dark:bg-black/10">
      <span className={`mt-1 h-2.5 w-2.5 rounded-full ${toneDot(item.tone)}`} />
      <div>
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm font-extrabold">{item.title[language]}</p>
          <p className="text-xs font-mono text-mix-textSecondary">{timeLabel(item.at, language)}</p>
        </div>
        <p className="mt-1 text-xs leading-5 text-mix-textSecondary">{item.detail[language]}</p>
      </div>
    </div>
  );
}

function StatusBadge({ label, tone }: { label: string; tone: ActivityTone }) {
  return (
    <span
      className={`rounded-full border px-2.5 py-1 text-xs font-extrabold ${
        tone === "success"
          ? "border-mix-good/30 bg-mix-good/10 text-mix-good"
          : tone === "warning"
            ? "border-mix-warn/30 bg-mix-warn/10 text-mix-warn"
            : tone === "danger"
              ? "border-mix-bad/30 bg-mix-bad/10 text-mix-bad"
              : "border-mix-accent/30 bg-mix-accent/10 text-mix-accent"
      }`}
    >
      {label}
    </span>
  );
}

function toneDot(tone: ActivityTone): string {
  if (tone === "success") return "bg-mix-good";
  if (tone === "warning") return "bg-mix-warn";
  if (tone === "danger") return "bg-mix-bad";
  return "bg-mix-accent";
}
