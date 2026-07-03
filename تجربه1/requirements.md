# AXON 369 Requirements Document

## Project Overview

**Project name:** AXON 369  
**Project type:** Bilingual Arabic/English pharmaceutical factory management system  
**Current implementation:** Next.js frontend with a FastAPI backend, local/server camera integration, OpenRouter AI integration, text-to-speech support, role-based demo login, and in-memory pharmaceutical management pages.

AXON 369 is designed as a graduation-project-ready dashboard for pharmaceutical factory operations. It focuses on batch tracking, production monitoring, quality control, raw material inventory, regulatory compliance, camera-based visual inspection, and API-assisted AI functionality.

Arabic examples used in the interface should include labels such as:

| English | Arabic |
|---|---|
| Dashboard | لوحة التحكم |
| Batch Management | إدارة التشغيلات |
| Quality Control | ضبط الجودة |
| Camera Monitoring | مراقبة الكاميرا |

## Problem Statement

Pharmaceutical factories require accurate tracking of medicine batches, raw materials, expiry dates, quality checks, worker activity, documentation, and compliance evidence. Generic factory dashboards do not fully represent pharmaceutical workflows such as batch release, QC hold, GMP evidence, or expiry alerting.

AXON 369 addresses this problem by providing a bilingual, role-aware, visually professional dashboard that connects factory data, camera monitoring, and AI/API inspection into one system.

## Project Objectives

| Objective | Status | Notes |
|---|---|---|
| Rename and brand the system as AXON 369 | Existing | `web/lib/brand.ts`, metadata, README, API title, and scripts use AXON 369. |
| Specialize the system for pharmaceutical factories | Existing | Current pages and sample data focus on batches, medicines, QC, inventory, compliance, and reports. |
| Provide Arabic and English interface support | Needs improvement | Language state, localStorage persistence, and RTL/LTR direction exist, but inspected Arabic source strings currently show encoding issues and should be corrected to clean UTF-8 Arabic. |
| Provide role-based login | Existing, demo-level | Admin, Worker, and QC roles exist in frontend localStorage. Backend-enforced authentication is required for production. |
| Keep local camera integration | Existing | Browser camera uses `getUserMedia` and sends frames to `/identify-image`. |
| Keep backend camera integration | Existing | Backend exposes `/stream`, `/capture`, and `/identify` using Pi/USB camera fallback logic. |
| Keep API integration | Existing | Frontend calls FastAPI routes; backend integrates OpenRouter vision/chat and TTS. |
| Make pages/buttons functional | Existing, demo-level | Page navigation and CRUD-style table buttons are functional in memory. Persistent storage is required for production. |
| Support uploaded logo replacement | Existing | `BrandLogo` uses `/axon1.png`; uploaded logo asset exists in `web/public/axon1.png`. |

## Target Users

| User | Description |
|---|---|
| Factory Owner / Admin | Oversees all departments, users, reports, API status, production, QC, inventory, and compliance. |
| Worker | Uses operational views for manufacturing tasks, documents, inventory awareness, attendance, camera monitoring, and assistant support. |
| Quality Control Officer | Reviews batches, QC checks, compliance, documents, reports, inventory alerts, and camera inspection results. |
| Graduation Evaluator | Reviews the system as a complete demo of pharmaceutical factory management and AI/camera integration. |

## User Roles

| Role | Status | Current Access Behavior |
|---|---|---|
| Factory Owner / Admin | Existing | Can access all pages in the frontend navigation. |
| Worker | Existing | Receives a limited page set for operational work. |
| Quality Control Officer | Existing | Receives QC-focused access to batches, quality, inventory, documents, audit, compliance, reports, camera, assistant, and settings. |
| Backend-authenticated user roles | Required to implement | Current role checks are frontend-only and stored in localStorage. |

## Functional Requirements

| ID | Requirement | Status | Notes |
|---|---|---|---|
| FR-01 | Display a login screen with role selection | Existing | Implemented in `RoleLogin.tsx`. |
| FR-02 | Save role session locally | Existing | `axon369:role-session` in localStorage. |
| FR-03 | Support Admin, Worker, and QC roles | Existing | `UserRole = "admin" | "worker" | "qc"`. |
| FR-04 | Provide dashboard page with metrics and alerts | Existing | Implemented in `web/app/page.tsx`. |
| FR-05 | Provide Users page | Existing, demo-level | CRUD-style in-memory table. |
| FR-06 | Provide Employees page | Existing, demo-level | CRUD-style in-memory table. |
| FR-07 | Provide Departments page | Existing, demo-level | CRUD-style in-memory table. |
| FR-08 | Provide Roles & Permissions page | Existing, demo-level | CRUD-style in-memory table; no server-enforced permissions. |
| FR-09 | Provide Batch Management page | Existing, demo-level | Includes medicine batch sample data and CRUD actions. |
| FR-10 | Provide Manufacturing page | Existing, demo-level | Includes production lines and statuses. |
| FR-11 | Provide Quality Control page | Existing, demo-level | Includes QC checks and result statuses. |
| FR-12 | Provide Inventory page | Existing, demo-level | Includes raw materials, stock, expiry date, and status. |
| FR-13 | Provide Documents page | Existing, demo-level | Represents document records; no real file storage yet. |
| FR-14 | Provide Audit Logs page | Existing, demo-level | Sample audit data; frontend actions are not persisted as real audit records. |
| FR-15 | Provide Regulatory Compliance page | Existing, demo-level | Sample compliance data. |
| FR-16 | Provide Reports page | Existing | Report table plus JSON export/generate actions. |
| FR-17 | Provide Settings page/modal | Existing | Camera, API mode, output toggles, language status, API/camera status. |
| FR-18 | Provide Logout action | Existing | Clears role session and returns to login. |
| FR-19 | Provide AI assistant chat | Existing | Calls `/chat` through `sendChat`. |
| FR-20 | Provide camera inspection | Existing | Calls `/identify-image` for local camera and `/identify` for backend camera. |
| FR-21 | Persist table changes | Required to implement | Current table changes are in React state and reset on page reload. |

## Non-Functional Requirements

| Requirement | Status | Notes |
|---|---|---|
| Responsive layout | Existing | Tailwind responsive grids are used across dashboard, tables, login, camera page, and settings modal. |
| Professional pharmaceutical style | Existing | Clean industrial-medical color palette and dashboard layout are present. |
| Arabic-friendly typography | Existing | `Cairo` and `Tajawal` fonts are loaded in `layout.tsx`. |
| Fast startup for demo | Existing | Startup scripts and direct backend/frontend commands are present. |
| Maintainable code organization | Needs improvement | Helpers exist, but `web/app/page.tsx` is large and could be split into page components. |
| Data persistence | Required to implement | No database is currently connected. |
| Production security | Required to implement | Current login and role control are frontend demo mechanisms. |
| Accessibility | Needs improvement | Buttons have text/icons, but full keyboard/focus/a11y audit is not documented as complete. |

## Login Requirements

| Requirement | Status | Notes |
|---|---|---|
| Allow Admin login | Existing | Selectable role in login screen. |
| Allow Worker login | Existing | Selectable role in login screen. |
| Allow QC Officer login | Existing | Selectable role in login screen. |
| Allow display name entry | Existing | Optional input in `RoleLogin.tsx`. |
| Store login state | Existing | Stored in localStorage. |
| Validate empty name | Existing by fallback | Empty name falls back to role title. |
| Password-based authentication | Required to implement | No password, backend session, or token auth exists. |
| Server-side authorization | Required to implement | Frontend page filtering exists; backend does not enforce roles. |

## Admin Requirements

| Requirement | Status |
|---|---|
| View all pages | Existing |
| Manage users | Existing, demo-level |
| Manage employees | Existing, demo-level |
| Manage departments | Existing, demo-level |
| Manage roles and permissions | Existing, demo-level |
| Manage batches, production, QC, inventory, documents, compliance, reports | Existing, demo-level |
| View API/camera status | Existing |
| Export reports | Existing |
| Persist admin changes to backend/database | Required to implement |
| Enforce admin-only actions securely | Required to implement |

## Worker Requirements

| Requirement | Status |
|---|---|
| Login as Worker | Existing |
| View operational pages only | Existing, frontend-level |
| Access manufacturing page | Existing |
| Access documents page | Existing |
| Access inventory awareness | Existing |
| Access camera monitoring | Existing |
| Access AI assistant | Existing |
| Submit real worker attendance | Required to implement |
| Persist worker actions to backend/database | Required to implement |

## Pharmaceutical Factory Requirements

| Requirement | Status | Notes |
|---|---|---|
| Batch tracking | Existing, demo-level | Batch table includes batch number, medicine, quantity, and release status. |
| Raw material inventory | Existing, demo-level | Inventory table includes materials, stock, expiry, and status. |
| Expiry date alerts | Existing, demo-level | Dashboard derives alert count from inventory statuses. |
| Quality control checks | Existing, demo-level | QC table includes test, batch, result, and score. |
| Production status | Existing, demo-level | Manufacturing table and dashboard cards show line/stage/status. |
| Compliance status | Existing, demo-level | Compliance table includes standards and status. |
| Audit logs | Existing, demo-level | Audit page has records but not true event logging. |
| Document management | Existing, demo-level | Document records exist; file upload/storage is required for production. |
| GMP/ISO readiness | Needs improvement | Compliance page models readiness but lacks full workflow evidence storage. |

## Camera Requirements

| Requirement | Status | Notes |
|---|---|---|
| Browser local camera support | Existing | Uses `navigator.mediaDevices.getUserMedia`. |
| Backend camera stream support | Existing | Uses `/stream` MJPEG from FastAPI. |
| Backend capture support | Existing | `/capture` returns JPEG from Pi/USB camera if available. |
| Visual inspection from local camera | Existing | Local frame is sent to `/identify-image`. |
| Visual inspection from backend camera | Existing | Backend camera frame is processed by `/identify`. |
| Camera device selection | Existing | Settings modal enumerates video input devices. |
| Camera fallback when no hardware exists | Existing | Backend `NoCamera` fallback keeps server alive. |
| Physical camera availability | Environment-dependent | `/health` can return `camera:false` when no camera is connected. |

## API Requirements

| Requirement | Status | Notes |
|---|---|---|
| Backend health endpoint | Existing | `/health`. |
| Usage endpoint | Existing | `/usage` reads in-memory/file totals. |
| Vision endpoint | Existing | `/identify` and `/identify-image`. |
| Chat endpoint | Existing | `/chat`. |
| Speech endpoint | Existing | `/speak` and `/audio/{id}`. |
| WebSocket endpoint | Existing | `/ws`. |
| API key stored in backend env | Existing | `server/.env.example` documents `OPENROUTER_API_KEY`. |
| Avoid frontend API key exposure | Needs improvement | Frontend has optional custom API key field stored in localStorage for local demos; production should disable this and rely on backend secrets. |
| API retry behavior | Existing | Vision/chat wrappers include retryable status handling. |

## Bilingual Arabic/English Requirements

| Requirement | Status | Notes |
|---|---|---|
| Language switch button | Existing | Available on login, sidebar/header, and settings page. |
| Save selected language | Existing | Uses `axon369:language` in localStorage. |
| English LTR layout | Existing | `LANGUAGE_DIR.en = "ltr"`. |
| Arabic RTL layout | Existing | `LANGUAGE_DIR.ar = "rtl"`. |
| All visible text translated | Needs improvement | Translation structure exists, but inspected Arabic strings currently appear encoded incorrectly in source output. |
| Arabic-friendly fonts | Existing | Cairo and Tajawal are configured. |
| Correct Arabic alignment | Existing structurally | Uses `dir` and `text-start`; visual verification is still required after Arabic text cleanup. |

## Logo/Image Replacement Requirements

| Requirement | Status | Notes |
|---|---|---|
| Use uploaded logo | Existing | `web/public/axon1.png` exists and is referenced by `BRAND_LOGO_SRC`. |
| Display logo on login | Existing | `RoleLogin` uses `BrandLogo`. |
| Display logo in sidebar | Existing | Main shell uses `BrandLogo`. |
| Display logo in header | Existing | Dashboard header uses `BrandLogo`. |
| Avoid generating a logo | Existing | The project uses uploaded asset, not generated art. |
| Easy replacement | Existing | Replace `web/public/axon1.png` with the desired file name/content or update `BRAND_LOGO_SRC`. |

## Dashboard Requirements

| Requirement | Status |
|---|---|
| Dashboard overview cards | Existing |
| Batch status summary | Existing |
| Expiry alert summary | Existing |
| QC summary | Existing |
| Compliance status | Existing |
| Worker attendance summary | Existing |
| API usage/status | Existing |
| Latest camera scan | Existing |
| Activity log display | Existing, in-memory |
| Mobile/laptop responsive layout | Existing |

## Reports Requirements

| Requirement | Status | Notes |
|---|---|---|
| Reports page | Existing | Report table is present. |
| Generate report button | Existing | Adds a demo report row in state. |
| Export report button | Existing | Downloads JSON report from current state. |
| PDF/Excel export | Required to implement | Current export is JSON only. |
| Persistent report archive | Required to implement | Report rows reset on reload. |

## Security Requirements

| Requirement | Status | Notes |
|---|---|---|
| Do not expose production API keys | Needs improvement | Backend `.env` is the correct location; frontend custom key field should be disabled for production. |
| Backend authentication | Required to implement | No JWT/session/password backend exists. |
| Server-side authorization | Required to implement | Role access is currently frontend-only. |
| CORS restrictions | Required to implement | Backend currently allows all origins. |
| Protect camera endpoints | Required to implement | Camera/API endpoints accept optional `X-API-Key` but do not enforce user auth. |
| Input validation | Existing, partial | FastAPI validates chat/speak body lengths; frontend tables validate required fields. |
| Audit trail | Needs improvement | Audit page has sample data; real audit logging is not implemented. |

## Validation Requirements

| Requirement | Status | Notes |
|---|---|---|
| Validate required table fields | Existing | `ManagementTable` checks required fields before saving. |
| Validate custom API URL | Existing | Settings modal checks `http://` or `https://` for custom endpoint. |
| Validate chat empty message | Existing | Empty chat submit shows error. |
| Validate FastAPI request sizes | Existing | Pydantic constraints for chat/speak text. |
| Validate document upload | Required to implement | No real document upload exists. |
| Validate database writes | Required to implement | No backend persistence layer exists. |

## Expected Outputs

| Output | Status |
|---|---|
| Professional AXON 369 login screen | Existing |
| Role-based dashboard access | Existing, frontend-level |
| Bilingual UI switch | Existing, needs Arabic text cleanup |
| Pharmaceutical dashboard pages | Existing, demo-level |
| Add/edit/delete management tables | Existing, in-memory |
| Camera monitoring and inspection | Existing |
| API health and usage visibility | Existing |
| JSON report export | Existing |
| Graduation-ready documentation | Existing after this document set |
| Production-ready authentication/database | Required to implement |

## Requirements Checklist

- [x] Project is documented as AXON 369.
- [x] Pharmaceutical factory workflow is defined.
- [x] Admin, Worker, and QC roles are documented.
- [x] Existing camera and API requirements are documented.
- [x] Arabic/English and RTL/LTR requirements are documented.
- [x] Logo replacement requirements are documented.
- [x] Dashboard and reports requirements are documented.
- [x] Security and validation requirements are documented.
- [x] Missing production features are marked as Required to implement.
- [ ] Arabic source text encoding should be corrected in a future implementation step.
- [ ] Backend authentication, authorization, and persistent database should be implemented for production.

## Implementation Update - 2026-06-29

| Area | Updated Status | Notes |
|---|---|---|
| Arabic/English interface | Existing | Arabic mojibake was corrected in the active frontend/backend source files. |
| RTL/LTR support | Existing | The app updates `lang` and `dir`; selected RTL/LTR UI controls were improved. |
| Camera integration | Existing | Existing local and backend camera flows were preserved. Camera readiness is now represented more accurately in the UI. |
| API integration | Existing | Existing API routes and keys were preserved. API URL construction was made safer for trailing slashes. |
| Forms validation | Needs improvement, improved | Required, select, email, and date validation were improved in the reusable management table. |
| Reports | Existing, improved | JSON export remains; export failure now shows an error message. |
| Production auth/database | Required to implement | Demo login and in-memory data are still intentionally preserved for graduation demo safety. |
