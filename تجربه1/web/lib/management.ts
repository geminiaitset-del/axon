"use client";

import type { Language } from "@/lib/i18n";

export type ManagementPageId =
  | "users"
  | "employees"
  | "departments"
  | "roles"
  | "batches"
  | "manufacturing"
  | "productionLines"
  | "quality"
  | "inventory"
  | "warehouse"
  | "orders"
  | "rawMaterials"
  | "suppliers"
  | "maintenance"
  | "documents"
  | "audit"
  | "compliance"
  | "reports"
  | "notifications";

export const MANAGEMENT_PAGE_IDS: ManagementPageId[] = [
  "users",
  "employees",
  "departments",
  "roles",
  "batches",
  "manufacturing",
  "productionLines",
  "quality",
  "inventory",
  "warehouse",
  "orders",
  "rawMaterials",
  "suppliers",
  "maintenance",
  "documents",
  "audit",
  "compliance",
  "reports",
  "notifications",
];

export type FieldType = "text" | "email" | "date" | "select" | "number";

export type FieldConfig = {
  key: string;
  label: string;
  type?: FieldType;
  required?: boolean;
  options?: string[];
  min?: number;
};

export type TableRow = {
  id: string;
  [key: string]: string;
};

export type ManagementConfig = {
  title: string;
  description: string;
  addLabel: string;
  fields: FieldConfig[];
};

export type ManagementTables = Record<ManagementPageId, TableRow[]>;

export function createManagementConfigs(language: Language): Record<ManagementPageId, ManagementConfig> {
  return language === "ar" ? arConfigs : enConfigs;
}

export function createInitialTables(language: Language): ManagementTables {
  return language === "ar" ? arRows : enRows;
}

function row(id: string, values: Omit<TableRow, "id">): TableRow {
  return { id, ...values };
}

function emptyTables(): ManagementTables {
  return MANAGEMENT_PAGE_IDS.reduce((tables, id) => {
    tables[id] = [];
    return tables;
  }, {} as ManagementTables);
}

const enConfigs: Record<ManagementPageId, ManagementConfig> = {
  users: {
    title: "Users",
    description: "Manage internal AXON 369 accounts and role access.",
    addLabel: "Add User",
    fields: [
      { key: "name", label: "Name" },
      { key: "email", label: "Email", type: "email" },
      { key: "role", label: "Role", type: "select", options: ["Factory Owner / Admin", "Worker", "Quality Control Officer"] },
      { key: "status", label: "Status", type: "select", options: ["Active", "Inactive", "Suspended"] },
    ],
  },
  employees: {
    title: "Employees",
    description: "Track employees, departments, shifts, attendance, and cleanroom eligibility.",
    addLabel: "Add Employee",
    fields: [
      { key: "name", label: "Employee" },
      { key: "department", label: "Department" },
      { key: "shift", label: "Shift", type: "select", options: ["Morning", "Evening", "Night"] },
      { key: "attendance", label: "Attendance", type: "select", options: ["Present", "Late", "Absent", "Leave"] },
    ],
  },
  departments: {
    title: "Departments",
    description: "Organize production, QA, warehouse, maintenance, documentation, and safety teams.",
    addLabel: "Add Department",
    fields: [
      { key: "name", label: "Department" },
      { key: "manager", label: "Manager" },
      { key: "area", label: "Area" },
      { key: "status", label: "Status", type: "select", options: ["Active", "Validated", "Needs Review"] },
    ],
  },
  roles: {
    title: "Roles & Permissions",
    description: "Define internal access levels for factory users.",
    addLabel: "Add Role",
    fields: [
      { key: "role", label: "Role" },
      { key: "permissions", label: "Permissions" },
      { key: "scope", label: "Scope" },
      { key: "status", label: "Status", type: "select", options: ["Enabled", "Limited", "Disabled"] },
    ],
  },
  batches: {
    title: "Batch Management",
    description: "Track medicine batches from production to QC release.",
    addLabel: "Add Batch",
    fields: [
      { key: "batch", label: "Batch No." },
      { key: "medicine", label: "Medicine" },
      { key: "quantity", label: "Quantity", type: "number", min: 0 },
      { key: "release", label: "Release Status", type: "select", options: ["Pending QC", "In Process", "QC Hold", "Approved", "Rejected"] },
    ],
  },
  manufacturing: {
    title: "Production",
    description: "Monitor production jobs, stages, and schedule health.",
    addLabel: "Add Production Job",
    fields: [
      { key: "line", label: "Line" },
      { key: "product", label: "Product" },
      { key: "stage", label: "Stage" },
      { key: "status", label: "Status", type: "select", options: ["Scheduled", "In Process", "Packaging", "Delayed", "Completed", "QC Hold"] },
    ],
  },
  productionLines: {
    title: "Production Lines",
    description: "Manage validated production lines, capacity, and line status.",
    addLabel: "Add Production Line",
    fields: [
      { key: "line", label: "Line" },
      { key: "capacity", label: "Daily Capacity", type: "number", min: 0 },
      { key: "supervisor", label: "Supervisor" },
      { key: "status", label: "Status", type: "select", options: ["Running", "Idle", "Cleaning", "Maintenance", "Stopped"] },
    ],
  },
  quality: {
    title: "Quality Control",
    description: "Record QC checks, scores, and release decisions.",
    addLabel: "Add QC Check",
    fields: [
      { key: "test", label: "Test" },
      { key: "batch", label: "Batch" },
      { key: "result", label: "Result", type: "select", options: ["Pass", "Review", "Fail"] },
      { key: "score", label: "Score", type: "number", min: 0 },
    ],
  },
  inventory: {
    title: "Inventory",
    description: "Track finished goods, stock levels, and expiry alerts.",
    addLabel: "Add Inventory Item",
    fields: [
      { key: "item", label: "Item" },
      { key: "stock", label: "Stock", type: "number", min: 0 },
      { key: "expiry", label: "Expiry Date", type: "date" },
      { key: "status", label: "Status", type: "select", options: ["OK", "Low Stock", "Near Expiry", "Expired"] },
    ],
  },
  warehouse: {
    title: "Warehouse",
    description: "Manage warehouse zones, storage conditions, and occupancy.",
    addLabel: "Add Warehouse Record",
    fields: [
      { key: "zone", label: "Zone" },
      { key: "condition", label: "Condition" },
      { key: "occupancy", label: "Occupancy %", type: "number", min: 0 },
      { key: "status", label: "Status", type: "select", options: ["Normal", "Full", "Temperature Alert", "Cleaning"] },
    ],
  },
  orders: {
    title: "Orders",
    description: "Track internal and external medicine orders.",
    addLabel: "Add Order",
    fields: [
      { key: "order", label: "Order No." },
      { key: "customer", label: "Customer" },
      { key: "due", label: "Due Date", type: "date" },
      { key: "status", label: "Status", type: "select", options: ["New", "Processing", "Delayed", "Shipped", "Closed"] },
    ],
  },
  rawMaterials: {
    title: "Raw Materials",
    description: "Manage APIs, excipients, lot numbers, and material expiry.",
    addLabel: "Add Raw Material",
    fields: [
      { key: "material", label: "Material" },
      { key: "lot", label: "Lot No." },
      { key: "quantity", label: "Quantity", type: "number", min: 0 },
      { key: "expiry", label: "Expiry Date", type: "date" },
      { key: "status", label: "Status", type: "select", options: ["Released", "Quarantine", "Low Stock", "Near Expiry", "Expired"] },
    ],
  },
  suppliers: {
    title: "Suppliers",
    description: "Manage approved suppliers, materials, and qualification status.",
    addLabel: "Add Supplier",
    fields: [
      { key: "supplier", label: "Supplier" },
      { key: "material", label: "Material" },
      { key: "contact", label: "Contact Email", type: "email" },
      { key: "status", label: "Status", type: "select", options: ["Approved", "Pending Audit", "Blocked"] },
    ],
  },
  maintenance: {
    title: "Maintenance",
    description: "Track equipment maintenance, due dates, and open work orders.",
    addLabel: "Add Maintenance Task",
    fields: [
      { key: "equipment", label: "Equipment" },
      { key: "owner", label: "Owner" },
      { key: "due", label: "Due Date", type: "date" },
      { key: "status", label: "Status", type: "select", options: ["Scheduled", "Pending", "In Progress", "Completed", "Overdue"] },
    ],
  },
  documents: {
    title: "Documents",
    description: "Control SOPs, batch records, certificates, and validation files.",
    addLabel: "Add Document",
    fields: [
      { key: "document", label: "Document" },
      { key: "type", label: "Type", type: "select", options: ["SOP", "Batch Record", "Certificate", "Validation", "Deviation"] },
      { key: "owner", label: "Owner" },
      { key: "status", label: "Status", type: "select", options: ["Approved", "Draft", "Under Review", "Expired"] },
    ],
  },
  audit: {
    title: "Audit Logs",
    description: "Trace important user and system actions for compliance.",
    addLabel: "Add Audit Log",
    fields: [
      { key: "event", label: "Action" },
      { key: "user", label: "User" },
      { key: "module", label: "Module" },
      { key: "time", label: "Date/Time" },
      { key: "outcome", label: "Outcome", type: "select", options: ["Success", "Warning", "Failed"] },
    ],
  },
  compliance: {
    title: "Regulatory Compliance",
    description: "Track GMP, ISO, inspection readiness, and corrective actions.",
    addLabel: "Add Compliance Item",
    fields: [
      { key: "standard", label: "Standard" },
      { key: "requirement", label: "Requirement" },
      { key: "owner", label: "Owner" },
      { key: "status", label: "Status", type: "select", options: ["Compliant", "Action Needed", "Scheduled", "Overdue"] },
    ],
  },
  reports: {
    title: "Reports",
    description: "Generate production, inventory, quality, employee, maintenance, warehouse, and order reports from stored data.",
    addLabel: "Add Report",
    fields: [
      { key: "report", label: "Report" },
      { key: "period", label: "Period" },
      { key: "owner", label: "Owner" },
      { key: "status", label: "Status", type: "select", options: ["Generated", "Draft", "Shared"] },
    ],
  },
  notifications: {
    title: "Notifications",
    description: "Internal alerts generated from stock, expiry, QC, maintenance, production, and camera status.",
    addLabel: "Add Notification",
    fields: [
      { key: "title", label: "Title" },
      { key: "module", label: "Module" },
      { key: "time", label: "Date/Time" },
      { key: "status", label: "Status", type: "select", options: ["New", "Read", "Resolved"] },
    ],
  },
};

const arConfigs: Record<ManagementPageId, ManagementConfig> = {
  users: { ...enConfigs.users, title: "المستخدمون", description: "إدارة حسابات AXON 369 الداخلية وصلاحيات الوصول.", addLabel: "إضافة مستخدم", fields: [
    { key: "name", label: "الاسم" }, { key: "email", label: "البريد الإلكتروني", type: "email" },
    { key: "role", label: "الدور", type: "select", options: ["مالك المصنع / المدير", "عامل", "مسؤول ضبط الجودة"] },
    { key: "status", label: "الحالة", type: "select", options: ["نشط", "غير نشط", "معلق"] },
  ] },
  employees: { ...enConfigs.employees, title: "الموظفون", description: "متابعة الموظفين والأقسام والورديات والحضور.", addLabel: "إضافة موظف", fields: [
    { key: "name", label: "الموظف" }, { key: "department", label: "القسم" },
    { key: "shift", label: "الوردية", type: "select", options: ["صباحية", "مسائية", "ليلية"] },
    { key: "attendance", label: "الحضور", type: "select", options: ["حاضر", "متأخر", "غائب", "إجازة"] },
  ] },
  departments: { ...enConfigs.departments, title: "الأقسام", description: "تنظيم الإنتاج والجودة والمخازن والصيانة والتوثيق والسلامة.", addLabel: "إضافة قسم", fields: [
    { key: "name", label: "القسم" }, { key: "manager", label: "المدير" }, { key: "area", label: "المنطقة" },
    { key: "status", label: "الحالة", type: "select", options: ["نشط", "مؤهل", "يحتاج مراجعة"] },
  ] },
  roles: { ...enConfigs.roles, title: "الأدوار والصلاحيات", description: "تعريف مستويات الوصول لمستخدمي المصنع.", addLabel: "إضافة دور", fields: [
    { key: "role", label: "الدور" }, { key: "permissions", label: "الصلاحيات" }, { key: "scope", label: "النطاق" },
    { key: "status", label: "الحالة", type: "select", options: ["مفعل", "محدود", "معطل"] },
  ] },
  batches: { ...enConfigs.batches, title: "إدارة التشغيلات", description: "تتبع تشغيلات الأدوية من الإنتاج حتى إطلاق الجودة.", addLabel: "إضافة تشغيلة", fields: [
    { key: "batch", label: "رقم التشغيلة" }, { key: "medicine", label: "الدواء" },
    { key: "quantity", label: "الكمية", type: "number", min: 0 },
    { key: "release", label: "حالة الإطلاق", type: "select", options: ["بانتظار الجودة", "قيد العمل", "إيقاف جودة", "معتمدة", "مرفوضة"] },
  ] },
  manufacturing: { ...enConfigs.manufacturing, title: "الإنتاج", description: "متابعة أوامر الإنتاج والمراحل وحالة الجدول.", addLabel: "إضافة أمر إنتاج", fields: [
    { key: "line", label: "الخط" }, { key: "product", label: "المنتج" }, { key: "stage", label: "المرحلة" },
    { key: "status", label: "الحالة", type: "select", options: ["مجدول", "قيد العمل", "تغليف", "متأخر", "مكتمل", "إيقاف جودة"] },
  ] },
  productionLines: { ...enConfigs.productionLines, title: "خطوط الإنتاج", description: "إدارة خطوط الإنتاج المؤهلة والسعة والحالة.", addLabel: "إضافة خط إنتاج", fields: [
    { key: "line", label: "الخط" }, { key: "capacity", label: "السعة اليومية", type: "number", min: 0 },
    { key: "supervisor", label: "المشرف" }, { key: "status", label: "الحالة", type: "select", options: ["يعمل", "متوقف مؤقتا", "تنظيف", "صيانة", "متوقف"] },
  ] },
  quality: { ...enConfigs.quality, title: "ضبط الجودة", description: "تسجيل فحوصات الجودة والدرجات وقرارات الإطلاق.", addLabel: "إضافة فحص جودة", fields: [
    { key: "test", label: "الفحص" }, { key: "batch", label: "التشغيلة" },
    { key: "result", label: "النتيجة", type: "select", options: ["ناجح", "مراجعة", "راسب"] },
    { key: "score", label: "الدرجة", type: "number", min: 0 },
  ] },
  inventory: { ...enConfigs.inventory, title: "المخزون", description: "متابعة المنتجات النهائية ومستويات المخزون والصلاحية.", addLabel: "إضافة مادة مخزون", fields: [
    { key: "item", label: "الصنف" }, { key: "stock", label: "المخزون", type: "number", min: 0 },
    { key: "expiry", label: "تاريخ الانتهاء", type: "date" },
    { key: "status", label: "الحالة", type: "select", options: ["جيد", "مخزون منخفض", "قريب الانتهاء", "منتهي"] },
  ] },
  warehouse: { ...enConfigs.warehouse, title: "المستودع", description: "إدارة مناطق التخزين والظروف ونسبة الإشغال.", addLabel: "إضافة سجل مستودع", fields: [
    { key: "zone", label: "المنطقة" }, { key: "condition", label: "الظروف" },
    { key: "occupancy", label: "الإشغال %", type: "number", min: 0 },
    { key: "status", label: "الحالة", type: "select", options: ["طبيعي", "ممتلئ", "تنبيه حرارة", "تنظيف"] },
  ] },
  orders: { ...enConfigs.orders, title: "الطلبات", description: "تتبع طلبات الأدوية الداخلية والخارجية.", addLabel: "إضافة طلب", fields: [
    { key: "order", label: "رقم الطلب" }, { key: "customer", label: "العميل" }, { key: "due", label: "تاريخ الاستحقاق", type: "date" },
    { key: "status", label: "الحالة", type: "select", options: ["جديد", "قيد المعالجة", "متأخر", "تم الشحن", "مغلق"] },
  ] },
  rawMaterials: { ...enConfigs.rawMaterials, title: "المواد الخام", description: "إدارة المواد الفعالة والمساعدة وأرقام اللوط والصلاحية.", addLabel: "إضافة مادة خام", fields: [
    { key: "material", label: "المادة" }, { key: "lot", label: "رقم اللوط" },
    { key: "quantity", label: "الكمية", type: "number", min: 0 }, { key: "expiry", label: "تاريخ الانتهاء", type: "date" },
    { key: "status", label: "الحالة", type: "select", options: ["مفرج عنها", "حجر", "مخزون منخفض", "قريب الانتهاء", "منتهية"] },
  ] },
  suppliers: { ...enConfigs.suppliers, title: "الموردون", description: "إدارة الموردين المعتمدين والمواد وحالة التأهيل.", addLabel: "إضافة مورد", fields: [
    { key: "supplier", label: "المورد" }, { key: "material", label: "المادة" },
    { key: "contact", label: "بريد التواصل", type: "email" },
    { key: "status", label: "الحالة", type: "select", options: ["معتمد", "بانتظار التدقيق", "محظور"] },
  ] },
  maintenance: { ...enConfigs.maintenance, title: "الصيانة", description: "متابعة صيانة المعدات ومواعيدها وأوامر العمل.", addLabel: "إضافة مهمة صيانة", fields: [
    { key: "equipment", label: "المعدة" }, { key: "owner", label: "المسؤول" }, { key: "due", label: "تاريخ الاستحقاق", type: "date" },
    { key: "status", label: "الحالة", type: "select", options: ["مجدولة", "معلقة", "قيد التنفيذ", "مكتملة", "متأخرة"] },
  ] },
  documents: { ...enConfigs.documents, title: "الوثائق", description: "ضبط إجراءات التشغيل وسجلات التشغيل والشهادات وملفات التحقق.", addLabel: "إضافة وثيقة", fields: [
    { key: "document", label: "الوثيقة" }, { key: "type", label: "النوع", type: "select", options: ["SOP", "سجل تشغيلة", "شهادة", "تحقق", "انحراف"] },
    { key: "owner", label: "المسؤول" }, { key: "status", label: "الحالة", type: "select", options: ["معتمدة", "مسودة", "قيد المراجعة", "منتهية"] },
  ] },
  audit: { ...enConfigs.audit, title: "سجلات التدقيق", description: "تتبع إجراءات المستخدم والنظام للامتثال.", addLabel: "إضافة سجل تدقيق", fields: [
    { key: "event", label: "الإجراء" }, { key: "user", label: "المستخدم" }, { key: "module", label: "الوحدة" }, { key: "time", label: "الوقت" },
    { key: "outcome", label: "النتيجة", type: "select", options: ["نجاح", "تحذير", "فشل"] },
  ] },
  compliance: { ...enConfigs.compliance, title: "الامتثال التنظيمي", description: "متابعة GMP و ISO والجاهزية التفتيشية والإجراءات التصحيحية.", addLabel: "إضافة بند امتثال", fields: [
    { key: "standard", label: "المعيار" }, { key: "requirement", label: "المتطلب" }, { key: "owner", label: "المسؤول" },
    { key: "status", label: "الحالة", type: "select", options: ["ممتثل", "يحتاج إجراء", "مجدول", "متأخر"] },
  ] },
  reports: { ...enConfigs.reports, title: "التقارير", description: "إنشاء تقارير من بيانات الإنتاج والمخزون والجودة والموظفين والصيانة والمستودع والطلبات.", addLabel: "إضافة تقرير", fields: [
    { key: "report", label: "التقرير" }, { key: "period", label: "الفترة" }, { key: "owner", label: "المسؤول" },
    { key: "status", label: "الحالة", type: "select", options: ["تم الإنشاء", "مسودة", "تمت المشاركة"] },
  ] },
  notifications: { ...enConfigs.notifications, title: "الإشعارات", description: "تنبيهات داخلية من المخزون والصلاحية والجودة والصيانة والإنتاج والكاميرا.", addLabel: "إضافة إشعار", fields: [
    { key: "title", label: "العنوان" }, { key: "module", label: "الوحدة" }, { key: "time", label: "الوقت" },
    { key: "status", label: "الحالة", type: "select", options: ["جديد", "مقروء", "محلول"] },
  ] },
};

const enRows: ManagementTables = {
  ...emptyTables(),
  users: [
    row("user-1", { name: "Nabaa Admin", email: "admin@axon369.local", role: "Factory Owner / Admin", status: "Active" }),
    row("user-2", { name: "QC Officer", email: "qc@axon369.local", role: "Quality Control Officer", status: "Active" }),
  ],
  employees: [
    row("emp-1", { name: "Sara Ali", department: "Quality Control", shift: "Morning", attendance: "Present" }),
    row("emp-2", { name: "Omar Hassan", department: "Production", shift: "Evening", attendance: "Late" }),
    row("emp-3", { name: "Mina Yousif", department: "Warehouse", shift: "Morning", attendance: "Present" }),
  ],
  departments: [
    row("dep-1", { name: "Production", manager: "Omar Hassan", area: "Cleanroom A", status: "Active" }),
    row("dep-2", { name: "Quality Control", manager: "Sara Ali", area: "QC Lab", status: "Validated" }),
  ],
  roles: [
    row("role-1", { role: "Factory Owner / Admin", permissions: "All modules", scope: "Factory", status: "Enabled" }),
    row("role-2", { role: "Worker", permissions: "Production, documents, camera", scope: "Assigned shift", status: "Limited" }),
  ],
  batches: [
    row("batch-1", { batch: "AMX-2401", medicine: "Amoxicillin 500mg", quantity: "12000", release: "Pending QC" }),
    row("batch-2", { batch: "PCM-2408", medicine: "Paracetamol 500mg", quantity: "18000", release: "Approved" }),
  ],
  manufacturing: [
    row("prod-1", { line: "Line A", product: "Amoxicillin 500mg", stage: "Granulation", status: "In Process" }),
    row("prod-2", { line: "Line B", product: "Paracetamol 500mg", stage: "Packaging", status: "Delayed" }),
  ],
  productionLines: [
    row("pline-1", { line: "Line A", capacity: "24000", supervisor: "Omar Hassan", status: "Running" }),
    row("pline-2", { line: "Line B", capacity: "18000", supervisor: "Mina Yousif", status: "Cleaning" }),
  ],
  quality: [
    row("qc-1", { test: "Assay", batch: "AMX-2401", result: "Review", score: "87" }),
    row("qc-2", { test: "Dissolution", batch: "PCM-2408", result: "Pass", score: "96" }),
  ],
  inventory: [
    row("inv-1", { item: "Paracetamol 500mg", stock: "4200", expiry: "2027-02-20", status: "OK" }),
    row("inv-2", { item: "Amoxicillin 500mg", stock: "480", expiry: "2026-08-15", status: "Low Stock" }),
  ],
  warehouse: [
    row("wh-1", { zone: "Cold Zone", condition: "8C monitored", occupancy: "72", status: "Normal" }),
    row("wh-2", { zone: "Raw Material Room", condition: "Humidity 62%", occupancy: "91", status: "Temperature Alert" }),
  ],
  orders: [
    row("ord-1", { order: "ORD-1007", customer: "Baghdad Medical Store", due: "2026-07-05", status: "Processing" }),
    row("ord-2", { order: "ORD-1008", customer: "Basra Clinic Group", due: "2026-06-30", status: "Delayed" }),
  ],
  rawMaterials: [
    row("raw-1", { material: "Amoxicillin API", lot: "API-AMX-17", quantity: "65", expiry: "2026-08-10", status: "Near Expiry" }),
    row("raw-2", { material: "Microcrystalline Cellulose", lot: "EXC-MCC-44", quantity: "520", expiry: "2027-01-12", status: "Released" }),
  ],
  suppliers: [
    row("sup-1", { supplier: "MedChem Supply", material: "Amoxicillin API", contact: "qa@medchem.example", status: "Approved" }),
    row("sup-2", { supplier: "CleanPack Co.", material: "Blister foil", contact: "sales@cleanpack.example", status: "Pending Audit" }),
  ],
  maintenance: [
    row("mnt-1", { equipment: "Tablet Press TP-02", owner: "Maintenance Team", due: "2026-07-03", status: "Pending" }),
    row("mnt-2", { equipment: "HVAC Cleanroom A", owner: "Facilities", due: "2026-06-28", status: "Overdue" }),
  ],
  documents: [
    row("doc-1", { document: "SOP-QC-014 Assay Testing", type: "SOP", owner: "QC Officer", status: "Approved" }),
    row("doc-2", { document: "Batch Record AMX-2401", type: "Batch Record", owner: "Production", status: "Under Review" }),
  ],
  audit: [
    row("audit-1", { event: "System initialized", user: "AXON 369", module: "System", time: new Date().toLocaleString("en-US"), outcome: "Success" }),
  ],
  compliance: [
    row("cmp-1", { standard: "GMP", requirement: "Line clearance evidence", owner: "Production", status: "Compliant" }),
    row("cmp-2", { standard: "ISO 9001", requirement: "Supplier audit", owner: "QA", status: "Action Needed" }),
  ],
  reports: [
    row("rep-1", { report: "Daily Production Snapshot", period: "Today", owner: "AXON 369", status: "Generated" }),
  ],
  notifications: [
    row("not-1", { title: "Low stock: Amoxicillin 500mg", module: "Inventory", time: new Date().toLocaleString("en-US"), status: "New" }),
  ],
};

const arRows: ManagementTables = {
  ...emptyTables(),
  users: [
    row("user-1", { name: "مدير نبأ", email: "admin@axon369.local", role: "مالك المصنع / المدير", status: "نشط" }),
    row("user-2", { name: "مسؤول الجودة", email: "qc@axon369.local", role: "مسؤول ضبط الجودة", status: "نشط" }),
  ],
  employees: [
    row("emp-1", { name: "سارة علي", department: "ضبط الجودة", shift: "صباحية", attendance: "حاضر" }),
    row("emp-2", { name: "عمر حسن", department: "الإنتاج", shift: "مسائية", attendance: "متأخر" }),
    row("emp-3", { name: "مينا يوسف", department: "المستودع", shift: "صباحية", attendance: "حاضر" }),
  ],
  departments: [
    row("dep-1", { name: "الإنتاج", manager: "عمر حسن", area: "الغرفة النظيفة A", status: "نشط" }),
    row("dep-2", { name: "ضبط الجودة", manager: "سارة علي", area: "مختبر الجودة", status: "مؤهل" }),
  ],
  roles: [
    row("role-1", { role: "مالك المصنع / المدير", permissions: "كل الوحدات", scope: "المصنع", status: "مفعل" }),
    row("role-2", { role: "عامل", permissions: "الإنتاج، الوثائق، الكاميرا", scope: "الوردية المحددة", status: "محدود" }),
  ],
  batches: [
    row("batch-1", { batch: "AMX-2401", medicine: "أموكسيسيلين 500mg", quantity: "12000", release: "بانتظار الجودة" }),
    row("batch-2", { batch: "PCM-2408", medicine: "باراسيتامول 500mg", quantity: "18000", release: "معتمدة" }),
  ],
  manufacturing: [
    row("prod-1", { line: "الخط A", product: "أموكسيسيلين 500mg", stage: "التحبيب", status: "قيد العمل" }),
    row("prod-2", { line: "الخط B", product: "باراسيتامول 500mg", stage: "التغليف", status: "متأخر" }),
  ],
  productionLines: [
    row("pline-1", { line: "الخط A", capacity: "24000", supervisor: "عمر حسن", status: "يعمل" }),
    row("pline-2", { line: "الخط B", capacity: "18000", supervisor: "مينا يوسف", status: "تنظيف" }),
  ],
  quality: [
    row("qc-1", { test: "اختبار الفاعلية", batch: "AMX-2401", result: "مراجعة", score: "87" }),
    row("qc-2", { test: "اختبار الذوبان", batch: "PCM-2408", result: "ناجح", score: "96" }),
  ],
  inventory: [
    row("inv-1", { item: "باراسيتامول 500mg", stock: "4200", expiry: "2027-02-20", status: "جيد" }),
    row("inv-2", { item: "أموكسيسيلين 500mg", stock: "480", expiry: "2026-08-15", status: "مخزون منخفض" }),
  ],
  warehouse: [
    row("wh-1", { zone: "منطقة التبريد", condition: "8C مراقبة", occupancy: "72", status: "طبيعي" }),
    row("wh-2", { zone: "غرفة المواد الخام", condition: "الرطوبة 62%", occupancy: "91", status: "تنبيه حرارة" }),
  ],
  orders: [
    row("ord-1", { order: "ORD-1007", customer: "مخزن بغداد الطبي", due: "2026-07-05", status: "قيد المعالجة" }),
    row("ord-2", { order: "ORD-1008", customer: "مجموعة عيادات البصرة", due: "2026-06-30", status: "متأخر" }),
  ],
  rawMaterials: [
    row("raw-1", { material: "مادة أموكسيسيلين فعالة", lot: "API-AMX-17", quantity: "65", expiry: "2026-08-10", status: "قريب الانتهاء" }),
    row("raw-2", { material: "مايكروكريستالاين سليلوز", lot: "EXC-MCC-44", quantity: "520", expiry: "2027-01-12", status: "مفرج عنها" }),
  ],
  suppliers: [
    row("sup-1", { supplier: "MedChem Supply", material: "مادة أموكسيسيلين فعالة", contact: "qa@medchem.example", status: "معتمد" }),
    row("sup-2", { supplier: "CleanPack Co.", material: "رقائق تغليف", contact: "sales@cleanpack.example", status: "بانتظار التدقيق" }),
  ],
  maintenance: [
    row("mnt-1", { equipment: "مكبس أقراص TP-02", owner: "فريق الصيانة", due: "2026-07-03", status: "معلقة" }),
    row("mnt-2", { equipment: "HVAC الغرفة النظيفة A", owner: "الخدمات", due: "2026-06-28", status: "متأخرة" }),
  ],
  documents: [
    row("doc-1", { document: "SOP-QC-014 اختبار الفاعلية", type: "SOP", owner: "مسؤول الجودة", status: "معتمدة" }),
    row("doc-2", { document: "سجل تشغيلة AMX-2401", type: "سجل تشغيلة", owner: "الإنتاج", status: "قيد المراجعة" }),
  ],
  audit: [
    row("audit-1", { event: "تهيئة النظام", user: "AXON 369", module: "النظام", time: new Date().toLocaleString("ar-IQ"), outcome: "نجاح" }),
  ],
  compliance: [
    row("cmp-1", { standard: "GMP", requirement: "دليل تفريغ الخط", owner: "الإنتاج", status: "ممتثل" }),
    row("cmp-2", { standard: "ISO 9001", requirement: "تدقيق الموردين", owner: "الجودة", status: "يحتاج إجراء" }),
  ],
  reports: [
    row("rep-1", { report: "ملخص الإنتاج اليومي", period: "اليوم", owner: "AXON 369", status: "تم الإنشاء" }),
  ],
  notifications: [
    row("not-1", { title: "مخزون منخفض: أموكسيسيلين 500mg", module: "المخزون", time: new Date().toLocaleString("ar-IQ"), status: "جديد" }),
  ],
};
