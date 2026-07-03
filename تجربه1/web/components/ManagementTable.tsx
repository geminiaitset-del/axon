"use client";

import { ArrowUpDown, ChevronLeft, ChevronRight, Edit3, Eye, Plus, Save, Search, Trash2, X } from "lucide-react";
import { useMemo, useState } from "react";
import type { FieldConfig, TableRow } from "@/lib/management";

type TableCopy = {
  add: string;
  edit: string;
  delete: string;
  save: string;
  cancel: string;
  actions: string;
  required: string;
  noRows: string;
  deleteTitle: string;
  deleteMessage: string;
  confirm: string;
  validationMessage: string;
  invalidEmail: string;
  invalidDate: string;
  invalidNumber: string;
  selectRequired: string;
  formHelp: string;
  view: string;
  details: string;
  searchPlaceholder: string;
  filterAll: string;
  previous: string;
  next: string;
  page: string;
};

export type TableAction = {
  type: "add" | "edit" | "delete" | "status";
  row: TableRow;
  previous?: TableRow;
  field?: string;
  value?: string;
};

type Props = {
  title: string;
  description: string;
  addLabel: string;
  fields: FieldConfig[];
  rows: TableRow[];
  copy: TableCopy;
  dir: "ltr" | "rtl";
  onRowsChange: (rows: TableRow[], action?: TableAction) => void;
  onNotify: (message: string, tone: "success" | "error") => void;
  successMessages: {
    added: string;
    updated: string;
    deleted: string;
    statusUpdated: string;
  };
};

type ModalMode = "add" | "edit" | null;
type SortDirection = "asc" | "desc";

const PAGE_SIZE = 8;

export default function ManagementTable({
  title,
  description,
  addLabel,
  fields,
  rows,
  copy,
  dir,
  onRowsChange,
  onNotify,
  successMessages,
}: Props) {
  const [mode, setMode] = useState<ModalMode>(null);
  const [draft, setDraft] = useState<TableRow>(() => createEmptyRow(fields));
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [detailRow, setDetailRow] = useState<TableRow | null>(null);
  const [formError, setFormError] = useState("");
  const [query, setQuery] = useState("");
  const [filterValue, setFilterValue] = useState("");
  const [sortKey, setSortKey] = useState(fields[0]?.key || "");
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc");
  const [page, setPage] = useState(1);

  const filterField = useMemo(() => fields.find((field) => field.type === "select"), [fields]);
  const statusField = useMemo(() => fields.find(isStatusLikeField), [fields]);
  const deleteRow = useMemo(() => rows.find((row) => row.id === deleteId) || null, [deleteId, rows]);

  const filteredRows = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const filtered = rows.filter((row) => {
      const matchesSearch = !needle || fields.some((field) => String(row[field.key] || "").toLowerCase().includes(needle));
      const matchesFilter = !filterField || !filterValue || row[filterField.key] === filterValue;
      return matchesSearch && matchesFilter;
    });

    return [...filtered].sort((a, b) => {
      const left = String(a[sortKey] || "");
      const right = String(b[sortKey] || "");
      const numericLeft = Number(left);
      const numericRight = Number(right);
      const bothNumeric = left !== "" && right !== "" && !Number.isNaN(numericLeft) && !Number.isNaN(numericRight);
      const result = bothNumeric ? numericLeft - numericRight : left.localeCompare(right, undefined, { numeric: true, sensitivity: "base" });
      return sortDirection === "asc" ? result : -result;
    });
  }, [fields, filterField, filterValue, query, rows, sortDirection, sortKey]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const visibleRows = filteredRows.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const openAdd = () => {
    setDraft(createEmptyRow(fields));
    setFormError("");
    setMode("add");
  };

  const openEdit = (row: TableRow) => {
    setDraft({ ...row });
    setFormError("");
    setMode("edit");
  };

  const closeModal = () => {
    setMode(null);
    setFormError("");
  };

  const saveRow = () => {
    const validationError = validateDraft(fields, draft, copy);
    if (validationError) {
      setFormError(validationError);
      onNotify(validationError, "error");
      return;
    }

    if (mode === "edit") {
      const previous = rows.find((row) => row.id === draft.id);
      const nextRow = { ...draft };
      onRowsChange(rows.map((row) => (row.id === draft.id ? nextRow : row)), {
        type: "edit",
        row: nextRow,
        previous,
      });
      onNotify(successMessages.updated, "success");
    } else {
      const nextRow = { ...draft, id: makeId("row") };
      onRowsChange([nextRow, ...rows], { type: "add", row: nextRow });
      onNotify(successMessages.added, "success");
    }

    closeModal();
  };

  const confirmDelete = () => {
    if (!deleteRow) return;
    onRowsChange(rows.filter((row) => row.id !== deleteRow.id), { type: "delete", row: deleteRow });
    setDeleteId(null);
    onNotify(successMessages.deleted, "success");
  };

  const updateStatus = (row: TableRow, field: FieldConfig, value: string) => {
    const nextRow = { ...row, [field.key]: value };
    onRowsChange(rows.map((item) => (item.id === row.id ? nextRow : item)), {
      type: "status",
      row: nextRow,
      previous: row,
      field: field.key,
      value,
    });
    onNotify(successMessages.statusUpdated, "success");
  };

  const toggleSort = (field: FieldConfig) => {
    setSortKey(field.key);
    setSortDirection((current) => (sortKey === field.key && current === "asc" ? "desc" : "asc"));
  };

  return (
    <section className="min-w-0 max-w-full rounded-lg border border-mix-border bg-mix-surface p-3 shadow-sm sm:p-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div className="min-w-0">
          <h2 className="break-words text-xl font-black">{title}</h2>
          <p className="mt-1 max-w-3xl text-sm leading-6 text-mix-textSecondary">{description}</p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-lg bg-mix-accent px-4 py-2 text-sm font-extrabold text-white transition hover:bg-mix-accent2 sm:w-auto"
        >
          <Plus className="h-4 w-4" />
          {addLabel}
        </button>
      </div>

      <div className="mt-4 grid gap-3 lg:grid-cols-[minmax(0,1fr)_220px]">
        <label className="relative block">
          <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-mix-textSecondary" />
          <input
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setPage(1);
            }}
            placeholder={copy.searchPlaceholder}
            className="h-10 w-full rounded-lg border border-mix-border bg-white/70 px-9 text-sm outline-none transition focus:border-mix-accent dark:bg-black/10"
          />
        </label>
        {filterField ? (
          <select
            value={filterValue}
            onChange={(event) => {
              setFilterValue(event.target.value);
              setPage(1);
            }}
            className="h-10 w-full rounded-lg border border-mix-border bg-white/70 px-3 text-sm font-bold outline-none transition focus:border-mix-accent dark:bg-black/10 lg:w-auto"
          >
            <option value="">{copy.filterAll}</option>
            {(filterField.options || []).map((option) => (
              <option key={option} value={option}>{option}</option>
            ))}
          </select>
        ) : null}
      </div>

      <div className="mt-4 max-w-full overflow-x-auto rounded-lg border border-mix-border/60">
        <table className="w-full min-w-[760px] text-start text-sm sm:min-w-[900px]">
          <thead className="text-xs uppercase text-mix-textSecondary">
            <tr className="border-b border-mix-border">
              {fields.map((field) => (
                <th key={field.key} className="py-3 pe-4 text-start font-extrabold">
                  <button
                    type="button"
                    onClick={() => toggleSort(field)}
                    className="inline-flex items-center gap-1.5 transition hover:text-mix-textPrimary"
                  >
                    {field.label}
                    <ArrowUpDown className="h-3.5 w-3.5" />
                  </button>
                </th>
              ))}
              <th className="py-3 text-start font-extrabold">{copy.actions}</th>
            </tr>
          </thead>
          <tbody>
            {visibleRows.length === 0 ? (
              <tr>
                <td colSpan={fields.length + 1} className="py-8 text-center text-mix-textSecondary">
                  {copy.noRows}
                </td>
              </tr>
            ) : (
              visibleRows.map((row) => (
                <tr key={row.id} className="border-b border-mix-border/70">
                  {fields.map((field) => (
                    <td key={field.key} className="py-3 pe-4">
                      {statusField?.key === field.key ? (
                        <select
                          value={row[field.key] || ""}
                          onChange={(event) => updateStatus(row, field, event.target.value)}
                          className="max-w-[180px] rounded-full border border-mix-border bg-white/70 px-2.5 py-1 text-xs font-extrabold outline-none transition focus:border-mix-accent dark:bg-black/10"
                        >
                          {(field.options || []).map((option) => (
                            <option key={option} value={option}>{option}</option>
                          ))}
                        </select>
                      ) : (
                        <span className={`${valueClass(field, row[field.key])} break-words`}>
                          {row[field.key]}
                        </span>
                      )}
                    </td>
                  ))}
                  <td className="py-3">
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setDetailRow(row)}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-mix-border bg-white/70 px-3 text-xs font-bold text-mix-textPrimary transition hover:border-mix-accent/60 dark:bg-black/10"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        {copy.view}
                      </button>
                      <button
                        type="button"
                        onClick={() => openEdit(row)}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-mix-border bg-white/70 px-3 text-xs font-bold text-mix-textPrimary transition hover:border-mix-accent/60 dark:bg-black/10"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        {copy.edit}
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteId(row.id)}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-mix-bad/30 bg-mix-bad/10 px-3 text-xs font-bold text-mix-bad transition hover:bg-mix-bad/15"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        {copy.delete}
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex flex-col gap-2 text-xs font-bold text-mix-textSecondary sm:flex-row sm:items-center sm:justify-between">
        <span>{copy.page} {currentPage} / {totalPages} - {filteredRows.length} records</span>
        <div className="grid grid-cols-2 gap-2 sm:flex">
          <button
            type="button"
            disabled={currentPage <= 1}
            onClick={() => setPage((value) => Math.max(1, value - 1))}
            className="inline-flex h-10 items-center justify-center gap-1 rounded-lg border border-mix-border bg-white/70 px-3 transition hover:border-mix-accent/60 disabled:opacity-50 dark:bg-black/10"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            {copy.previous}
          </button>
          <button
            type="button"
            disabled={currentPage >= totalPages}
            onClick={() => setPage((value) => Math.min(totalPages, value + 1))}
            className="inline-flex h-10 items-center justify-center gap-1 rounded-lg border border-mix-border bg-white/70 px-3 transition hover:border-mix-accent/60 disabled:opacity-50 dark:bg-black/10"
          >
            {copy.next}
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {mode && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-3 backdrop-blur-sm sm:p-4" dir={dir}>
          <section className="max-h-[92vh] w-full max-w-[calc(100vw-1.5rem)] overflow-y-auto rounded-lg border border-mix-border bg-mix-panel p-4 shadow-xl sm:max-w-xl sm:p-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-lg font-black">{mode === "edit" ? copy.edit : addLabel}</h3>
                <p className="mt-1 text-xs text-mix-textSecondary">{copy.formHelp}</p>
              </div>
              <IconClose onClick={closeModal} label={copy.cancel} />
            </div>

            <div className="mt-5 grid gap-3">
              {fields.map((field) => (
                <label key={field.key} className="block">
                  <span className="text-xs font-bold uppercase text-mix-textSecondary">
                    {field.label}
                    {field.required === false ? "" : " *"}
                  </span>
                  {field.type === "select" ? (
                    <select
                      value={draft[field.key] || ""}
                      onChange={(event) => setDraft((previous) => ({ ...previous, [field.key]: event.target.value }))}
                      className="mt-2 min-h-11 w-full rounded-lg border border-mix-border bg-mix-surface px-3 py-3 text-sm outline-none transition focus:border-mix-accent"
                    >
                      <option value="">{copy.required}</option>
                      {(field.options || []).map((option) => (
                        <option key={option} value={option}>{option}</option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type={field.type || "text"}
                      value={draft[field.key] || ""}
                      min={field.min}
                      onChange={(event) => setDraft((previous) => ({ ...previous, [field.key]: event.target.value }))}
                      className="mt-2 min-h-11 w-full rounded-lg border border-mix-border bg-mix-surface px-3 py-3 text-sm outline-none transition focus:border-mix-accent"
                      dir={field.type === "email" || field.type === "date" || field.type === "number" ? "ltr" : dir}
                    />
                  )}
                </label>
              ))}
            </div>

            {formError && (
              <p className="mt-3 rounded-lg border border-mix-bad/30 bg-mix-bad/10 px-3 py-2 text-sm font-bold text-mix-bad">
                {formError}
              </p>
            )}

            <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row">
              <button
                type="button"
                onClick={closeModal}
                className="h-11 flex-1 rounded-lg border border-mix-border bg-mix-surface text-sm font-bold transition hover:border-mix-accent/60"
              >
                {copy.cancel}
              </button>
              <button
                type="button"
                onClick={saveRow}
                className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-mix-accent text-sm font-extrabold text-white transition hover:bg-mix-accent2"
              >
                <Save className="h-4 w-4" />
                {copy.save}
              </button>
            </div>
          </section>
        </div>
      )}

      {detailRow && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-3 backdrop-blur-sm sm:p-4" dir={dir}>
          <section className="max-h-[92vh] w-full max-w-[calc(100vw-1.5rem)] overflow-y-auto rounded-lg border border-mix-border bg-mix-panel p-4 shadow-xl sm:max-w-xl sm:p-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-lg font-black">{copy.details}</h3>
                <p className="mt-1 text-xs text-mix-textSecondary">{title}</p>
              </div>
              <IconClose onClick={() => setDetailRow(null)} label={copy.cancel} />
            </div>
            <div className="mt-5 grid gap-2">
              {fields.map((field) => (
                <div key={field.key} className="rounded-lg border border-mix-border bg-mix-surface p-3">
                  <p className="text-xs font-bold uppercase text-mix-textSecondary">{field.label}</p>
                  <p className="mt-1 break-words font-extrabold">{detailRow[field.key] || "-"}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {deleteRow && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-3 backdrop-blur-sm sm:p-4" dir={dir}>
          <section className="max-h-[92vh] w-full max-w-[calc(100vw-1.5rem)] overflow-y-auto rounded-lg border border-mix-border bg-mix-panel p-4 shadow-xl sm:max-w-md sm:p-5">
            <h3 className="text-lg font-black">{copy.deleteTitle}</h3>
            <p className="mt-2 text-sm leading-6 text-mix-textSecondary">{copy.deleteMessage}</p>
            <div className="mt-4 rounded-lg border border-mix-border bg-mix-surface p-3 text-sm font-bold">
              {fields.map((field) => deleteRow[field.key]).filter(Boolean).slice(0, 2).join(" - ")}
            </div>
            <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row">
              <button
                type="button"
                onClick={() => setDeleteId(null)}
                className="h-11 flex-1 rounded-lg border border-mix-border bg-mix-surface text-sm font-bold transition hover:border-mix-accent/60"
              >
                {copy.cancel}
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-mix-bad text-sm font-extrabold text-white transition hover:opacity-90"
              >
                <Trash2 className="h-4 w-4" />
                {copy.confirm}
              </button>
            </div>
          </section>
        </div>
      )}
    </section>
  );
}

function IconClose({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="grid h-9 w-9 place-items-center rounded-lg border border-mix-border text-mix-textSecondary transition hover:text-mix-textPrimary"
      aria-label={label}
    >
      <X className="h-4 w-4" />
    </button>
  );
}

function createEmptyRow(fields: FieldConfig[]): TableRow {
  return fields.reduce<TableRow>((row, field) => {
    row[field.key] = "";
    return row;
  }, { id: "" });
}

function validateDraft(fields: FieldConfig[], draft: TableRow, copy: TableCopy): string {
  for (const field of fields) {
    const value = String(draft[field.key] || "").trim();
    const required = field.required !== false;

    if (required && !value) {
      return `${field.label}: ${field.type === "select" ? copy.selectRequired : copy.required}`;
    }

    if (!value) continue;

    if (field.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      return `${field.label}: ${copy.invalidEmail}`;
    }

    if (field.type === "date" && Number.isNaN(Date.parse(value))) {
      return `${field.label}: ${copy.invalidDate}`;
    }

    if (field.type === "number") {
      const numeric = Number(value);
      if (Number.isNaN(numeric) || numeric < (field.min ?? 0)) {
        return `${field.label}: ${copy.invalidNumber}`;
      }
    }
  }

  return "";
}

function isStatusLikeField(field: FieldConfig): boolean {
  return field.type === "select" && /status|release|result|attendance/i.test(field.key);
}

function valueClass(field: FieldConfig, value?: string): string {
  if (field.type === "date" || field.type === "email" || field.type === "number") return "font-mono text-xs";
  if (field.type === "select" || /status|result|release/i.test(field.key)) {
    return `inline-flex rounded-full border px-2.5 py-1 text-xs font-extrabold ${toneClass(value || "")}`;
  }
  return "font-semibold";
}

function toneClass(value: string): string {
  if (/fail|failed|rejected|expired|overdue|blocked|متأخر|راسب|مرفوض|منتهي|محظور/i.test(value)) {
    return "border-mix-bad/30 bg-mix-bad/10 text-mix-bad";
  }
  if (/review|pending|hold|low|near|delayed|warning|quarantine|مراجعة|معلق|منخفض|قريب|حجر|تحذير|إيقاف/i.test(value)) {
    return "border-mix-warn/30 bg-mix-warn/10 text-mix-warn";
  }
  return "border-mix-good/30 bg-mix-good/10 text-mix-good";
}

function makeId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.round(Math.random() * 10000)}`;
}
