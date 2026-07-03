# AXON 369 Design Document

## System Architecture

AXON 369 currently uses a two-layer architecture:

```text
Browser / Next.js UI
  - Role login
  - Bilingual dashboard
  - CRUD-style in-memory tables
  - Local camera capture
  - API client wrappers
        |
        | HTTP / WebSocket
        v
FastAPI Backend
  - Health and usage
  - Camera stream/capture
  - Uploaded image identification
  - Server camera identification
  - Chat assistant
  - Text-to-speech audio
        |
        +--> OpenRouter vision/chat API
        +--> Edge-TTS / gTTS
        +--> Pi Camera / USB camera / NoCamera fallback
```

| Layer | Technology | Status |
|---|---|---|
| Frontend | Next.js 14, React 18, TypeScript, Tailwind CSS | Existing |
| Backend | FastAPI, Uvicorn, Pydantic | Existing |
| Camera | Browser `getUserMedia`, OpenCV, optional Pi Camera | Existing |
| AI API | OpenRouter chat completions for vision/chat | Existing |
| Speech | Edge-TTS with gTTS fallback | Existing |
| Persistence | localStorage and `usage_stats.json` | Needs improvement |
| Database | None | Required to implement |

## Page Structure

The current frontend is implemented as a single Next.js route (`web/app/page.tsx`) with internal page state.

| Page | Route Style | Status | Purpose |
|---|---|---|---|
| Login | In-app screen before session | Existing | Select role and display name. |
| Dashboard | In-app page state | Existing | Overview metrics, alerts, activity, API/camera status. |
| Users | In-app page state | Existing, demo-level | Manage user records. |
| Employees | In-app page state | Existing, demo-level | Manage employees and attendance labels. |
| Departments | In-app page state | Existing, demo-level | Manage department records. |
| Roles & Permissions | In-app page state | Existing, demo-level | Model role permissions. |
| Batch Management | In-app page state | Existing, demo-level | Track medicine batches. |
| Manufacturing | In-app page state | Existing, demo-level | Track production lines. |
| Quality Control | In-app page state | Existing, demo-level | Track QC checks. |
| Inventory | In-app page state | Existing, demo-level | Track raw materials and expiry status. |
| Documents | In-app page state | Existing, demo-level | Track document records. |
| Audit Logs | In-app page state | Existing, demo-level | Show sample traceability records. |
| Regulatory Compliance | In-app page state | Existing, demo-level | Track GMP/ISO/compliance items. |
| Reports | In-app page state | Existing | Generate a report row and export JSON. |
| Camera Monitoring | In-app page state | Existing | View camera and run AI inspection. |
| AI Assistant | In-app page state | Existing | Chat with backend assistant. |
| Settings | In-app page state and modal | Existing | Language, camera, API, and output settings. |
| Logout | Sidebar action | Existing | Clears role session. |

## UI/UX Design Plan

The UI should communicate a clean pharmaceutical and industrial dashboard style:

- Use dense but readable operational layouts.
- Prioritize tables, metrics, statuses, alerts, and workflow actions.
- Keep navigation predictable through a left sidebar.
- Use cards only for metrics, modals, and repeated records.
- Keep action buttons clearly labeled and paired with icons.
- Support both laptop and mobile layouts.
- Avoid marketing-style landing pages; the first logged-in screen should be operational.

## Arabic/English Language Switch Design

| Element | Design |
|---|---|
| Location | Login screen, sidebar/header area, and settings page. |
| Options | `English` and `العربية`. |
| Persistence | Selected language is stored in localStorage key `axon369:language`. |
| Translation source | `web/lib/i18n.ts`. |
| Direction source | `LANGUAGE_DIR`, where English is `ltr` and Arabic is `rtl`. |
| Current risk | Arabic strings in inspected files appear encoded incorrectly; text should be fixed to clean UTF-8 Arabic. |

## RTL/LTR Layout Design

| Language | Direction | Design Rules |
|---|---|---|
| English | LTR | Left-to-right text, standard table and form alignment. |
| Arabic | RTL | Right-to-left page direction, `text-start` for automatic alignment, Arabic labels, Arabic-friendly font. |

The root document direction is updated by the frontend based on the selected language. Modal and table components also receive direction props.

## Color Palette

The current palette is defined in `web/app/globals.css` and exposed through Tailwind `mix.*` colors.

| Token | Light Value | Dark Value | Usage |
|---|---|---|---|
| `--bg` | `#f4f7f9` | `#111827` | Page background |
| `--panel` | `#ffffff` | `#17202a` | Main panels |
| `--sidebar` | `#eef3f6` | `#0f1720` | Sidebar |
| `--surface` | translucent white | translucent dark | Cards, inputs |
| `--border` | subtle dark alpha | subtle light alpha | Borders |
| `--text-primary` | `#17202a` | `#f8fafc` | Primary text |
| `--text-secondary` | `#667085` | `#a7b0bd` | Secondary text |
| `--accent` | `#2563eb` | `#3b82f6` | Main actions |
| `--accent2` | `#0891b2` | `#22d3ee` | Supporting accent |
| `--accent3` | `#f59e0b` | `#fbbf24` | Warning/accent |

## Typography

| Font | Source | Usage |
|---|---|---|
| Cairo | `next/font/google` | Main sans font; supports Arabic and Latin. |
| Tajawal | `next/font/google` | Display font; Arabic-friendly headings. |
| System monospace | Browser system | Batch IDs, API URLs, technical values. |

## Sidebar Design

The sidebar should:

- Show the AXON 369 logo and tagline.
- Show the selected role session.
- Provide role-filtered navigation.
- Use icon + label buttons.
- Keep active page highlighted with the accent color.
- Include a logout button.
- Collapse naturally into a top block on smaller screens through responsive grid behavior.

## Dashboard Design

The dashboard should include:

| Section | Content |
|---|---|
| Header | Role workspace label, current page title, health badge, language switch, theme toggle, settings button. |
| KPI cards | Active batches, expiry alerts, QC checks, compliance status, worker attendance, API requests. |
| Operational overview | Manufacturing line cards and production stages. |
| Priority alerts | Expiry, QC, camera readiness. |
| Activity log | Recent local UI/API/camera events. |
| API/camera status | Backend, provider key, model, latest scan. |

## Admin Pages Design

Admin should see all pages:

- Users
- Employees
- Departments
- Roles & Permissions
- Batch Management
- Manufacturing
- Quality Control
- Inventory
- Documents
- Audit Logs
- Regulatory Compliance
- Reports
- Camera Monitoring
- AI Assistant
- Settings

Current admin pages use the shared `ManagementTable` component for add/edit/delete actions. This is suitable for demo, but production should connect each table to backend persistence.

## Worker Pages Design

Worker should see operationally relevant pages:

- Dashboard
- Employees
- Manufacturing
- Inventory
- Documents
- Reports
- Camera Monitoring
- AI Assistant
- Settings

Design emphasis:

- Fewer administrative controls.
- Clear shift, task, document, and camera access.
- Easy access to inspection and assistant actions.

## Pharmaceutical Factory Modules

| Module | Status | Data Type |
|---|---|---|
| Batch Management | Existing, demo-level | Batch number, medicine, quantity, release status. |
| Manufacturing | Existing, demo-level | Line, product, stage, status. |
| Quality Control | Existing, demo-level | Test, batch, result, score. |
| Inventory | Existing, demo-level | Material, stock, expiry date, status. |
| Documents | Existing, demo-level | Document, type, owner, status. |
| Audit Logs | Existing, demo-level | Event, user, time, outcome. |
| Compliance | Existing, demo-level | Standard, requirement, owner, status. |
| Reports | Existing | Report, period, owner, status; JSON export. |

## Camera Page Design

The camera page is split into two areas:

| Area | Purpose |
|---|---|
| Camera preview | Displays browser-local video or backend MJPEG stream. |
| Inspection panel | Runs AI inspection, toggles auto mode, displays status/errors/latest result. |

Camera modes:

- **Local camera:** Browser video stream, frame captured into a canvas, sent to `/identify-image`.
- **Backend camera:** MJPEG preview from `/stream`, inspection through `/identify`.

## API Data Flow Design

### Health and Usage

```text
Frontend
  -> GET /health
  -> GET /usage
  -> display API/camera/model/usage status
```

### Local Camera Inspection

```text
Browser camera
  -> canvas JPEG blob
  -> POST /identify-image
  -> backend OpenRouter vision call
  -> response with name, description, confidence, usage, audio_url
  -> frontend updates latest scan, activity, usage, optional audio playback
```

### Backend Camera Inspection

```text
FastAPI CameraManager
  -> JPEG from Pi/USB camera
  -> POST /identify
  -> OpenRouter vision
  -> response to frontend
```

### Assistant Chat

```text
User message
  -> POST /chat
  -> OpenRouter chat
  -> optional TTS audio
  -> frontend chat history and usage update
```

## Components List

| Component/File | Purpose |
|---|---|
| `web/app/page.tsx` | Main app shell, page navigation, dashboard, camera, assistant, settings, reports actions. |
| `web/components/RoleLogin.tsx` | Role selection login screen. |
| `web/components/BrandLogo.tsx` | Shared logo display using `/axon1.png`. |
| `web/components/CameraStream.tsx` | Local/server camera preview and status overlays. |
| `web/components/ManagementTable.tsx` | Shared add/edit/delete table component. |
| `web/components/SettingsModal.tsx` | Camera/API/output settings modal. |
| `web/components/ThemeToggle.tsx` | Dark/light theme toggle. |
| `web/lib/i18n.ts` | Language options, translations, direction, localStorage persistence. |
| `web/lib/management.ts` | Page configs and sample data for management tables. |
| `web/lib/api.ts` | Frontend API wrapper functions. |
| `web/lib/settings.ts` | Settings model and localStorage persistence. |
| `web/lib/auth.ts` | Demo role session localStorage helpers. |
| `server/main.py` | FastAPI app and routes. |
| `server/camera.py` | Pi/USB/NoCamera camera abstraction and MJPEG generator. |
| `server/vision.py` | OpenRouter image identification. |
| `server/chat.py` | OpenRouter chat assistant. |
| `server/tts.py` | Edge-TTS/gTTS speech generation. |

## Navigation Flow

```text
Open app
  -> No role session?
       -> Login screen
       -> Select role and display name
       -> Save role session
  -> Dashboard shell
       -> Sidebar page button
       -> Render selected page in content area
       -> Settings modal available from header/settings page
       -> Logout clears session and returns to login
```

Role filtering is currently handled in the frontend. Server-side enforcement is required for production.

## Data Model

Current frontend records use generic `TableRow` objects:

```ts
type TableRow = {
  id: string;
  [key: string]: string;
};
```

Each page defines fields through `FieldConfig`:

```ts
type FieldConfig = {
  key: string;
  label: string;
  type?: "text" | "email" | "date" | "select";
  required?: boolean;
  options?: string[];
};
```

Recommended future backend models:

| Entity | Suggested Fields |
|---|---|
| User | id, name, email, role, status, password_hash, created_at |
| Employee | id, name, department_id, shift, attendance_status |
| Department | id, name, manager_id, area, status |
| Role | id, role_name, permissions, scope, status |
| Batch | id, batch_no, medicine, quantity, stage, release_status |
| QC Check | id, batch_id, test_name, result, score, checked_by, checked_at |
| Inventory Item | id, material, stock_qty, unit, expiry_date, status |
| Document | id, title, type, owner, status, file_url |
| Audit Log | id, user_id, action, entity, outcome, timestamp |
| Compliance Item | id, standard, requirement, owner, status |
| Report | id, title, period, owner, status, generated_file_url |

## Local Storage / Database Design

Current storage:

| Key/File | Purpose | Status |
|---|---|---|
| `axon369:role-session` | Demo login session | Existing |
| `axon369:settings` | API, camera, output settings | Existing |
| `axon369:language` | Selected language | Existing |
| `server/usage_stats.json` | Backend API usage totals | Existing |
| React state | Management table edits | Existing, temporary |

Database requirement:

- Required to implement for production.
- Recommended options: SQLite for local graduation demo, PostgreSQL/MySQL for deployment.
- Backend should own persistence, validation, and role enforcement.

## Error Handling Design

| Area | Current Behavior | Design Requirement |
|---|---|---|
| API errors | Frontend extracts HTTP body/detail and shows toast/status | Existing |
| Camera permission errors | Camera stream/settings show local errors | Existing |
| Backend camera unavailable | Backend returns 503; frontend can use local camera | Existing |
| OpenRouter transient errors | Retry logic for 429/502/503/504 | Existing |
| Form validation | Required field validation in `ManagementTable`; custom URL validation in settings | Existing |
| Arabic error text | Some inspected source strings are mojibake | Needs improvement |
| Production logging | Minimal logs/files | Required to implement for production |

## Responsive Design Plan

Current responsive behavior:

- Main layout uses a sidebar + content grid on large screens.
- Sidebar becomes a top section on smaller screens.
- Management tables use horizontal overflow.
- Cards use responsive grids.
- Settings modal uses scrollable max-height.
- Camera preview uses a stable 16:9 aspect ratio.

Future responsive improvements:

- Add mobile-friendly table cards for narrow screens.
- Add collapsible sidebar.
- Validate Arabic text wrapping after fixing encoding.
- Add visual testing screenshots for laptop and mobile.

## Design Checklist

- [x] Architecture is documented.
- [x] Page structure is documented.
- [x] UI/UX design plan is documented.
- [x] Language switch and RTL/LTR design are documented.
- [x] Color palette and typography are documented.
- [x] Sidebar, dashboard, admin, worker, camera, and API flows are documented.
- [x] Components and navigation flow are documented.
- [x] Data model and localStorage/database design are documented.
- [x] Error handling and responsive design are documented.
- [ ] Arabic source strings should be repaired to valid UTF-8.
- [ ] Persistent database and backend authorization should be designed in detail before production deployment.

## Implementation Update - 2026-06-29

| Design Area | Result |
|---|---|
| Bilingual UI | Clean Arabic and English source strings are now used in the active frontend translation and management-data files. |
| RTL/LTR | Theme toggle, settings controls, and page direction handling were improved for bilingual presentation. |
| Dashboard | Additional pharmaceutical dashboard panels were added for medicine batches, QC, attendance, and safety monitoring. |
| Camera UI | Camera readiness is no longer assumed for local camera mode; it is based on actual local stream status. |
| Settings UI | API-key guidance now warns that frontend custom keys are for local demos only. |
| Responsive UI | Existing responsive grid/card patterns were preserved and extended for new dashboard panels. |
