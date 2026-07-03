# AXON 369

AXON 369 is a bilingual Arabic/English pharmaceutical factory management system. It includes role-based access, internal factory modules, local camera monitoring, backend API integration, AI assistance, reports, audit logs, and responsive RTL/LTR layouts.

The current implementation is designed for graduation demo and internal-factory simulation use. It preserves the FastAPI backend, camera logic, and server-side AI provider configuration.

## Main Features

- Arabic and English interface with saved language preference.
- RTL layout for Arabic and LTR layout for English.
- Role-based login for Factory Owner/Admin, Worker, and Quality Control Officer.
- Protected dashboard experience with session persistence and logout.
- Functional pharmaceutical factory modules with add, edit, delete, view, search, filter, sort, pagination, status updates, and validation.
- Real dashboard metrics calculated from stored system data.
- Generated notifications for low stock, expiring materials, failed QC checks, pending maintenance, delayed production, and camera availability.
- Audit logs for login, logout, add, edit, delete, status changes, and report creation.
- Reports generated from stored production, inventory, quality, employee, maintenance, warehouse, and order data.
- Settings for language, theme, factory profile, logo path, user profile, and notification preferences.
- Camera Monitoring page using the existing browser/backend camera logic.
- AI Assistant that can summarize stored system data without exposing API keys.

## Roles

| Role | Purpose |
|---|---|
| Factory Owner / Admin | Full access to system modules, settings, reports, users, roles, and audit logs. |
| Worker | Operational access to dashboard, manufacturing, inventory, documents, camera, assistant, and settings. |
| Quality Control Officer | Access to dashboard, quality control, batches, inventory, compliance, reports, camera, assistant, and settings. |

## Functional Modules

- Dashboard
- Users
- Employees
- Departments
- Roles & Permissions
- Production
- Production Lines
- Batch Management
- Quality Control
- Inventory
- Warehouse
- Orders
- Raw Materials
- Suppliers
- Maintenance
- Reports
- Audit Logs
- Documents
- Regulatory Compliance
- Notifications
- Settings
- Camera Monitoring
- AI Assistant

## Project Structure

```text
server/  FastAPI backend, camera stream, OpenRouter vision/chat, TTS, usage stats
web/     Next.js dashboard, role login, local camera, API client, UI modules
```

Important frontend files:

```text
web/app/page.tsx                 Main application shell, routing, dashboard, reports, settings, camera, assistant
web/components/ManagementTable.tsx Functional table CRUD/search/filter/sort/pagination component
web/components/BrandLogo.tsx     Shared logo component with configurable logo path
web/lib/management.ts            Module definitions, fields, statuses, and seed data
web/lib/internalStore.ts         Temporary internal localStorage data layer
web/lib/i18n.ts                  Arabic/English UI translations
web/lib/api.ts                   Safe frontend API client
```

## Storage Method

AXON 369 currently uses browser `localStorage` as a temporary internal database for demo and graduation use. This keeps all module data persistent after refresh on the same browser/device.

| Key | Purpose |
|---|---|
| `axon369:internal-tables:v2` | Persistent module rows for employees, batches, inventory, reports, audit logs, and other internal modules. |
| `axon369:factory-profile:v1` | Factory name, profile name, logo path, and notification preferences. |
| `axon369:role-session` | Current logged-in role and display name. |
| `axon369:language` | Selected Arabic/English language. |
| `axon369:settings` | Safe UI/API settings. Provider keys are not stored here. |

For production use, replace `web/lib/internalStore.ts` with real backend/database APIs while keeping the same table data shape.

## API Key Security

Keep provider keys on the backend only. AXON 369 does not store, display, or send the AI provider key from the browser.

```text
OPENROUTER_API_KEY=your-real-provider-key
```

Local development:

```bat
cd server
copy .env.example .env
```

Then add the real `OPENROUTER_API_KEY` value to `server/.env`.

Deployment:

- Add `OPENROUTER_API_KEY` as a backend/server secret in the hosting provider dashboard.
- Do not put provider keys in `web/.env.local`, frontend code, GitHub Pages, localStorage, or request headers.
- Keep `server/.env` private. It is ignored by `.gitignore`.
- Rotate the provider key if it was ever copied into frontend files, browser storage, screenshots, or Git history.

## Camera Modes

- Local camera: browser `getUserMedia`, submitted to `/identify-image`.
- Backend camera: Raspberry Pi / USB camera stream through `/stream`, inspected through `/identify`.
- If camera hardware or permission is unavailable, the UI shows a safe message instead of crashing.

## Run On Windows

Recommended:

```bat
install_all.bat
run_all.bat
```

Or run directly:

```bat
start.bat
```

Manual backend:

```bat
cd server
.venv\Scripts\python.exe -m uvicorn main:app --host 0.0.0.0 --port 8000
```

Manual frontend:

```bat
cd web
npm.cmd install
npm.cmd run dev
```

Expected URLs:

| Service | URL |
|---|---|
| Frontend | `http://localhost:3000` |
| Backend | `http://localhost:8000` |
| Backend health | `http://localhost:8000/health` |

## Run On Linux/macOS

```bash
chmod +x install_all.sh run_all.sh
./install_all.sh
./run_all.sh
```

## Build Check

```bat
cd web
npm.cmd run build
```

## Testing Guide

Use `TESTING.md` for the full manual test plan. The most important checks are:

- Login/logout for each role.
- Arabic/English switching and RTL/LTR direction.
- Sidebar navigation for all visible role modules.
- Add/edit/delete/view/search/filter/status update in each management module.
- Dashboard values update after changing stored records.
- Reports generate from stored data.
- Notifications appear for low stock, expiry, QC, maintenance, delayed production, and camera status.
- Audit logs record important actions.
- Camera page handles available and unavailable camera states.
- AI Assistant works when backend/provider is available and shows a clear fallback when unavailable.

## Logo Replacement

The shared logo path is configurable from Settings. For the default asset, replace:

```text
web/public/axon1.png
```

The login page, sidebar, dashboard header, and shared brand areas use the common `BrandLogo` component.

## Remaining Production Work

- Replace localStorage with a real database and backend CRUD APIs.
- Add production-grade backend authentication and authorization.
- Add multi-user synchronization.
- Add real document upload/storage.
- Restrict CORS origins before public deployment.
- Confirm camera hardware and AI provider settings on the final deployment server.
