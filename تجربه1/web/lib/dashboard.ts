import type { IdentifyResult, UsageTotals } from "@/lib/api";
import type { Settings } from "@/lib/settings";
import type { UserRole } from "@/lib/auth";

export type ActivityTone = "info" | "success" | "warning" | "danger";

export type DashboardActivity = {
  id: string;
  title: string;
  detail: string;
  tone: ActivityTone;
  at: number;
};

export type HealthSnapshot = {
  camera: boolean;
  openrouter_key: boolean;
  model: string;
  voice: string;
};

export type MetricCard = {
  label: string;
  value: string;
  detail: string;
  tone: ActivityTone;
};

export const PHARMA_PRODUCTION_LINES = [
  { name: "Line P-01", area: "Tablet Compression", product: "Paracetamol 500mg", progress: 82, status: "Validated" },
  { name: "Line C-02", area: "Capsule Filling", product: "Amoxicillin 250mg", progress: 64, status: "In Process" },
  { name: "Line S-03", area: "Sterile Syrup", product: "Cough Syrup 120ml", progress: 91, status: "Packaging" },
  { name: "Line Q-04", area: "Blister Packaging", product: "Ibuprofen 400mg", progress: 73, status: "QC Hold" },
];

export const MEDICINE_BATCHES = [
  { batch: "AX-PCT-2406-A17", medicine: "Paracetamol 500mg", quantity: "48,000 tablets", stage: "Compression", release: "Pending QC" },
  { batch: "AX-AMX-2406-C09", medicine: "Amoxicillin 250mg", quantity: "18,500 capsules", stage: "Filling", release: "In Process" },
  { batch: "AX-IBU-2406-B22", medicine: "Ibuprofen 400mg", quantity: "31,200 tablets", stage: "Blister", release: "QC Hold" },
  { batch: "AX-CSY-2406-S04", medicine: "Cough Syrup 120ml", quantity: "6,800 bottles", stage: "Labeling", release: "Approved" },
];

export const QUALITY_CHECKS = [
  { test: "Weight Uniformity", batch: "AX-PCT-2406-A17", result: "Pass", score: "99.1%" },
  { test: "Dissolution", batch: "AX-IBU-2406-B22", result: "Review", score: "91.4%" },
  { test: "Seal Integrity", batch: "AX-CSY-2406-S04", result: "Pass", score: "98.8%" },
  { test: "Visual Inspection", batch: "AX-AMX-2406-C09", result: "Pass", score: "97.6%" },
];

export const WORKER_ATTENDANCE = [
  { shift: "Morning", present: 42, expected: 45, note: "3 late check-ins" },
  { shift: "Evening", present: 38, expected: 40, note: "Packaging fully staffed" },
  { shift: "QC Team", present: 11, expected: 12, note: "One analyst pending" },
];

export const SAFETY_MONITORING = [
  { area: "Cleanroom A", status: "Normal", detail: "Humidity 45%, temp 21C" },
  { area: "Raw Material Room", status: "Watch", detail: "PPE reminder issued" },
  { area: "Packaging Zone", status: "Normal", detail: "No open incidents" },
];

export const ALERT_REPORTS = [
  { title: "QC Hold", detail: "Ibuprofen batch AX-IBU-2406-B22 requires dissolution review.", tone: "warning" as const },
  { title: "Camera Check", detail: "Line P-01 inspection camera ready for visual scan.", tone: "success" as const },
  { title: "Attendance Gap", detail: "Morning shift is missing 3 worker confirmations.", tone: "info" as const },
];

export const WORKER_TASKS = [
  "Confirm line clearance before starting the batch.",
  "Scan medicine packs with the camera before handoff.",
  "Report damaged blister packs, missing labels, or color variation.",
  "Keep PPE and cleanroom rules visible during the shift.",
];

export function formatCost(value?: number): string {
  if (!value) return "$0.0000";
  return `$${value.toFixed(4)}`;
}

export function formatNumber(value?: number, language: "en" | "ar" = "en"): string {
  return new Intl.NumberFormat(language === "ar" ? "ar-IQ" : "en-US").format(value || 0);
}

export function confidenceLabel(result: IdentifyResult | null): string {
  if (!result) return "No camera inspection yet";
  return `${Math.round(result.confidence * 100)}% AI confidence`;
}

export function activityId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.round(Math.random() * 10000)}`;
}

export function buildMetricCards(params: {
  role: UserRole;
  online: boolean;
  health: HealthSnapshot | null;
  settings: Settings;
  usage: UsageTotals | null;
  result: IdentifyResult | null;
}): MetricCard[] {
  const { role, online, health, settings, usage, result } = params;
  const cameraValue = settings.cameraSource === "local"
    ? "Local camera"
    : health?.camera
      ? "Server camera live"
      : "Server camera waiting";

  const shared: MetricCard[] = [
    {
      label: "API Status",
      value: online ? "Online" : "Offline",
      detail: "Provider settings protected on backend",
      tone: online ? "success" : "danger",
    },
    {
      label: "Camera Monitoring",
      value: cameraValue,
      detail: settings.cameraSource === "local" ? "Browser camera preserved" : "MJPEG stream via backend",
      tone: settings.cameraSource === "local" || health?.camera ? "success" : "warning",
    },
    {
      label: "Latest Scan",
      value: result?.name || "Pending",
      detail: confidenceLabel(result),
      tone: result ? "success" : "info",
    },
  ];

  if (role === "worker") {
    return [
      ...shared,
      {
        label: "Shift Tasks",
        value: "4 active",
        detail: "Line clearance, scan, PPE and report",
        tone: "info",
      },
    ];
  }

  if (role === "qc") {
    return [
      ...shared,
      {
        label: "QC Checks",
        value: "4 active",
        detail: "1 batch requires review",
        tone: "warning",
      },
      {
        label: "Released Batches",
        value: "1 approved",
        detail: "3 batches still in process",
        tone: "success",
      },
    ];
  }

  return [
    ...shared,
    {
      label: "Medicine Batches",
      value: "4 active",
      detail: "1 QC hold, 1 approved",
      tone: "warning",
    },
    {
      label: "AI Requests",
      value: formatNumber(usage?.requests),
      detail: `${formatNumber(usage?.total_tokens)} tokens used`,
      tone: "info",
    },
    {
      label: "Estimated Cost",
      value: formatCost(usage?.estimated_cost_usd),
      detail: "Based on provider usage response",
      tone: "info",
    },
  ];
}

export function timeLabel(timestamp: number, language: "en" | "ar" = "en"): string {
  return new Intl.DateTimeFormat(language === "ar" ? "ar-IQ" : "en-US", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(new Date(timestamp));
}
