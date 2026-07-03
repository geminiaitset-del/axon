# AXON 369 Implementation Document

## Current Project Structure Analysis

The project is located under:

```text
C:\Users\nabaa\Downloads\Telegram Desktop\تجربه1\تجربه1
```

High-level structure:

```text
AXON 369 project root
├── server/                  FastAPI backend
├── web/                     Next.js frontend
├── scripts/release/         Release packaging scripts
├── logs/                    Runtime logs
├── image.png                Root copy of logo asset
├── README.md                Short project overview
├── start.bat / start.ps1    Windows startup scripts
├── start.sh                 Linux startup script
├── install_full_win.bat     Windows full installer
└── install_full_linux.sh    Linux full installer
```

Generated or environment-specific folders:

- `web/node_modules/`
- `web/.next/`
- `server/.venv/`
- `server/__pycache__/`
- `logs/`

These should not be manually edited for feature implementation.

## Existing Files and Their Purpose

### Frontend

| File | Purpose | Status |
|---|---|---|
| `web/app/page.tsx` | Main client app shell, role navigation, dashboard, pages, camera, assistant, reports, settings. | Existing |
| `web/app/layout.tsx` | Next.js root layout, metadata, Cairo/Tajawal fonts. | Existing |
| `web/app/globals.css` | CSS variables, light/dark palette, global scrollbar, camera scanline animation. | Existing |
| `web/tailwind.config.js` | Tailwind theme extension, colors, fonts, animations. | Existing |
| `web/package.json` | Frontend dependencies and scripts. | Existing |
| `web/.env.example` | Example frontend API URL. | Existing |
| `web/public/axon1.png` | Uploaded logo asset used by the app. | Existing |
| `web/public/image.png` | Additional logo/image asset copy. | Existing |

### Frontend Components

| File | Purpose | Status |
|---|---|---|
| `web/components/RoleLogin.tsx` | Role-based demo login UI. | Existing |
| `web/components/BrandLogo.tsx` | Shared logo renderer. | Existing |
| `web/components/CameraStream.tsx` | Local/browser camera and backend MJPEG stream UI. | Existing |
| `web/components/ManagementTable.tsx` | Reusable CRUD-style table with add/edit/delete modals. | Existing |
| `web/components/SettingsModal.tsx` | Camera/API/output settings modal. | Existing |
| `web/components/ThemeToggle.tsx` | Light/dark theme toggle. | Existing |
| `web/components/StatusBar.tsx` | Older status component. | Existing, appears secondary/unused |
| `web/components/IdentifyCard.tsx` | Older identify result card. | Existing, appears secondary/unused |
| `web/components/HistoryTimeline.tsx` | Older history timeline component. | Existing, appears secondary/unused |
| `web/components/AudioPlayer.tsx` | Audio playback helper. | Existing |
| `web/components/ParticlesBackground.tsx` | Decorative background component. | Existing, appears secondary/unused |

### Frontend Libraries

| File | Purpose | Status |
|---|---|---|
| `web/lib/api.ts` | Fetch wrappers for `/health`, `/usage`, `/identify`, `/identify-image`, `/chat`, `/speak`, audio URLs, stream URLs. | Existing |
| `web/lib/auth.ts` | Frontend demo role session helpers. | Existing |
| `web/lib/settings.ts` | Settings model and localStorage persistence. | Existing |
| `web/lib/brand.ts` | Brand constants: `AXON 369`, tagline, logo path. | Existing |
| `web/lib/i18n.ts` | Language options, translation object, RTL/LTR direction, localStorage language persistence. | Existing, Arabic text needs encoding cleanup |
| `web/lib/management.ts` | Management page configs and sample data. | Existing, Arabic data needs encoding cleanup |
| `web/lib/dashboard.ts` | Older pharma dashboard sample helpers and metric utilities. | Existing |
| `web/lib/utils.ts` | Utility helpers. | Existing |

### Backend

| File | Purpose | Status |
|---|---|---|
| `server/main.py` | FastAPI app, routes, CORS, usage, audio cache, WebSocket, camera/API orchestration. | Existing |
| `server/camera.py` | Pi Camera/USB camera/NoCamera abstraction and MJPEG generator. | Existing |
| `server/vision.py` | OpenRouter vision integration for image identification. | Existing, Arabic prompts/messages need encoding cleanup |
| `server/chat.py` | OpenRouter chat assistant integration. | Existing, Arabic prompts/messages need encoding cleanup |
| `server/tts.py` | Edge-TTS/gTTS Arabic speech synthesis. | Existing, Arabic error text needs encoding cleanup |
| `server/requirements.txt` | Python dependencies. | Existing |
| `server/.env.example` | Example backend environment variables. | Existing |
| `server/usage_stats.json` | API usage totals. | Existing |
| `server/setup.bat`, `server/setup.sh` | Backend setup scripts. | Existing |

## Technologies Used

| Area | Technology |
|---|---|
| Frontend framework | Next.js 14 |
| UI library | React 18 |
| Language | TypeScript |
| Styling | Tailwind CSS |
| Icons | lucide-react |
| Fonts | Cairo, Tajawal through `next/font/google` |
| Backend framework | FastAPI |
| Backend server | Uvicorn |
| Validation | Pydantic |
| HTTP client | httpx |
| Camera backend | OpenCV, optional picamera2 |
| Camera frontend | Browser MediaDevices API |
| AI provider | OpenRouter chat completions |
| Text-to-speech | edge-tts, gTTS fallback |
| Storage | localStorage, JSON usage file |

## Setup Steps Inside VS Code

1. Open VS Code.
2. Open the folder:

```text
C:\Users\nabaa\Downloads\Telegram Desktop\تجربه1\تجربه1
```

3. Open an integrated terminal in the project root.
4. Install backend and frontend dependencies if not already installed:

```bat
install_full_win.bat
```

5. Confirm environment files:

```text
server/.env
web/.env.local
```

Do not commit or show real API keys. Use `server/.env.example` and `web/.env.example` only for documentation.

## How to Run the Project Locally

### Recommended Windows Start

From the project root:

```bat
start.bat
```

or:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\start.ps1
```

Expected URLs:

| Service | URL |
|---|---|
| Frontend | `http://localhost:3000` |
| Backend API | `http://localhost:8000` |
| API health | `http://localhost:8000/health` |

### Manual Frontend Start

```bat
cd web
pnpm install
pnpm build
pnpm start
```

or using the local Next CLI:

```bat
cd web
node node_modules\next\dist\bin\next start -p 3000
```

### Manual Backend Start

```bat
cd server
.venv\Scripts\python.exe -m uvicorn main:app --host 0.0.0.0 --port 8000
```

## How Login Works

Current implementation:

1. If no role session exists, `RoleLogin` is displayed.
2. User selects one role:
   - Factory Owner / Admin
   - Worker
   - Quality Control Officer
3. User may enter a display name.
4. Session is saved to localStorage as `axon369:role-session`.
5. Navigation is filtered by role in the frontend.
6. Logout clears the localStorage session.

Status:

| Capability | Status |
|---|---|
| Role selection | Existing |
| Display name | Existing |
| Session persistence | Existing |
| Frontend role filtering | Existing |
| Password authentication | Required to implement |
| Backend role enforcement | Required to implement |

## How Language Switching Works

Current implementation:

1. Language options are defined in `web/lib/i18n.ts`.
2. Selected language is stored as `axon369:language`.
3. English uses `ltr`.
4. Arabic uses `rtl`.
5. The frontend updates `document.documentElement.lang` and `document.documentElement.dir`.
6. Components use `translations[language]` for labels.

Status:

| Capability | Status |
|---|---|
| English language option | Existing |
| Arabic language option | Existing |
| localStorage language persistence | Existing |
| RTL/LTR direction switching | Existing |
| Full Arabic text quality | Needs improvement |

Important risk:

Some inspected Arabic strings previously appeared as mojibake. This was corrected to clean UTF-8 Arabic during the 2026-06-29 implementation update.

## How Logo Replacement Works

Current implementation:

| File | Purpose |
|---|---|
| `web/lib/brand.ts` | Defines `BRAND_LOGO_SRC = "/axon1.png"`. |
| `web/public/axon1.png` | Uploaded logo used by the frontend. |
| `web/components/BrandLogo.tsx` | Displays the logo in login, sidebar, and header. |

To replace the logo:

1. Replace `web/public/axon1.png` with the new uploaded image.
2. Keep the same file name, or update `BRAND_LOGO_SRC` if using a different name.
3. Restart/rebuild the frontend if running in production mode.

Status: Existing.

## How Camera Integration Works

### Local Browser Camera

Current flow:

```text
CameraStream
  -> navigator.mediaDevices.getUserMedia()
  -> video element
  -> canvas capture in page.tsx
  -> POST /identify-image
  -> OpenRouter vision result
```

Status: Existing.

### Backend Camera

Current flow:

```text
CameraManager
  -> Pi Camera if available
  -> USB camera if available
  -> NoCamera fallback if no hardware
  -> /stream for MJPEG preview
  -> /identify for server-side frame inspection
```

Status: Existing.

Important note:

If no physical camera is connected, `/health` may return:

```json
{"camera": false}
```

This does not mean the system is broken. It means no backend camera frame is available in the current environment.

## How API Integration Works

Frontend API calls are centralized in `web/lib/api.ts`.

| Frontend Function | Backend Route | Purpose |
|---|---|---|
| `checkHealth` | `GET /health` | Check backend, camera, key, model, voice. |
| `getUsage` | `GET /usage` | Read API usage totals. |
| `identifyFromServer` | `POST /identify` | Inspect backend camera frame. |
| `identifyFromBlob` | `POST /identify-image` | Inspect local browser camera frame. |
| `sendChat` | `POST /chat` | AI assistant response. |
| `speakText` | `POST /speak` | Generate speech audio. |
| `audioUrl` | `GET /audio/{id}` | Play generated audio. |
| `streamUrl` | `GET /stream` | Backend camera MJPEG stream. |

Backend API keys:

- Preferred location: `server/.env`.
- Example template: `server/.env.example`.
- The frontend can optionally send `X-API-Key` for local demos, but this is not recommended for production.

## How Each Page Should Be Connected

Current page connection model:

| Page | Current Connection | Future Production Connection |
|---|---|---|
| Dashboard | Reads React state, API health/usage, camera result | Backend dashboard summary endpoint |
| Users | In-memory table | Users API + database |
| Employees | In-memory table | Employees API + attendance records |
| Departments | In-memory table | Departments API |
| Roles & Permissions | In-memory table | Role/permission API with server enforcement |
| Batch Management | In-memory table | Batch API + batch history |
| Manufacturing | In-memory table | Production line API |
| Quality Control | In-memory table | QC API + batch release workflow |
| Inventory | In-memory table | Inventory API + expiry calculations |
| Documents | In-memory table | Document metadata API + file storage |
| Audit Logs | Sample table | Backend audit log API |
| Regulatory Compliance | In-memory table | Compliance API + evidence tracking |
| Reports | In-memory table + JSON export | Report generation API + PDF/Excel exports |
| Camera Monitoring | Connected to FastAPI camera/vision routes | Existing flow can remain, with auth added |
| AI Assistant | Connected to FastAPI chat route | Existing flow can remain, with auth added |
| Settings | localStorage + modal | User preferences API if needed |

## What Buttons Should Do

| Button/Action | Current Behavior | Status |
|---|---|---|
| Login role cards | Select active role | Existing |
| Enter AXON 369 | Saves role session and opens dashboard | Existing |
| Language switch | Updates language and localStorage | Existing |
| Sidebar page buttons | Open selected in-app page | Existing |
| Logout | Clears role session | Existing |
| Add | Opens add modal in management table | Existing |
| Edit | Opens edit modal for selected row | Existing |
| Delete | Opens confirmation modal and removes row | Existing |
| Save | Validates required fields and saves in state | Existing |
| Generate Report | Adds a report row | Existing |
| Export JSON Report | Downloads current state as JSON | Existing |
| Run Inspection | Calls camera/API inspection flow | Existing |
| Auto On/Off | Toggles repeated inspection interval | Existing |
| Send assistant message | Calls `/chat` | Existing |
| Clear assistant chat | Clears frontend chat history | Existing |
| Open Settings Modal | Opens settings modal | Existing |
| Refresh camera list | Requests camera permission and enumerates devices | Existing |
| Save Settings | Validates custom API URL and saves local settings | Existing |
| Theme toggle | Toggles visual theme | Existing |

## Testing Checklist

### Frontend Tests

- [ ] Open `http://localhost:3000`.
- [ ] Confirm logo appears on login.
- [ ] Switch language to Arabic and English.
- [ ] Confirm Arabic direction is RTL and English direction is LTR.
- [ ] Login as Factory Owner / Admin.
- [ ] Login as Worker and confirm limited navigation.
- [ ] Login as Quality Control Officer and confirm QC-focused navigation.
- [ ] Test every sidebar item.
- [ ] Add, edit, and delete a row on each management page.
- [ ] Try saving an empty required field and confirm validation.
- [ ] Generate a report.
- [ ] Export JSON report.
- [ ] Open settings modal.
- [ ] Test custom API URL validation.
- [ ] Test theme toggle.
- [ ] Test mobile screen width.

### Backend Tests

- [ ] Open `http://localhost:8000/`.
- [ ] Open `http://localhost:8000/health`.
- [ ] Open `http://localhost:8000/usage`.
- [ ] Test `/stream` if backend camera is connected.
- [ ] Test `/capture` if backend camera is connected.
- [ ] Test `/identify-image` through local camera mode.
- [ ] Test `/identify` through backend camera mode.
- [ ] Test `/chat` through assistant page.
- [ ] Confirm `/audio/{id}` plays generated audio when returned.

### Security Tests

- [ ] Confirm real API keys are only in backend `.env`.
- [ ] Confirm no real keys are committed to frontend files.
- [ ] Confirm frontend optional custom API key is disabled or removed before production.
- [ ] Confirm CORS is restricted before deployment.
- [ ] Confirm protected pages require real auth before deployment.

## Known Risks

| Risk | Status | Recommendation |
|---|---|---|
| Arabic text appears encoded incorrectly in inspected source | Needs improvement | Replace mojibake strings with valid UTF-8 Arabic. |
| Login is frontend-only | Required to implement | Add backend auth, password hashing, JWT/session cookies. |
| Role permissions are frontend-only | Required to implement | Enforce permissions on backend routes. |
| Management table data is in memory | Required to implement | Add database persistence. |
| Optional frontend API key field | Needs improvement | Remove/disable for production and use backend `.env` only. |
| CORS allows all origins | Required to implement | Restrict origins for deployment. |
| Documents page has no real file upload | Required to implement | Add file upload/storage and validation. |
| Audit page is sample data | Required to implement | Write real backend audit logs. |
| Camera hardware may be unavailable | Environment-dependent | Use local browser camera or connect USB/Pi camera. |
| Older/unused components remain | Needs improvement | Clean unused components after confirming no dependencies. |

## Suggested Improvements

1. Fix Arabic UTF-8 strings across frontend and backend.
2. Split `web/app/page.tsx` into smaller page components.
3. Add backend authentication and authorization.
4. Add persistent database storage.
5. Add API routes for users, employees, batches, QC, inventory, reports, documents, audit, and compliance.
6. Add PDF/Excel report generation.
7. Add real document upload and storage.
8. Add real audit logging for add/edit/delete actions.
9. Restrict CORS and remove frontend custom API key for production.
10. Add automated tests for frontend pages and backend routes.
11. Add deployment scripts and environment validation.

## Deployment Preparation Steps

Before final deployment or presentation:

1. Confirm clean logo asset at `web/public/axon1.png`.
2. Fix Arabic text encoding.
3. Run frontend build:

```bat
cd web
pnpm build
```

4. Confirm backend starts:

```bat
cd server
.venv\Scripts\python.exe -m uvicorn main:app --host 0.0.0.0 --port 8000
```

5. Verify:

```text
http://localhost:3000
http://localhost:8000/health
```

6. Confirm no real API keys are in frontend files.
7. Confirm camera mode works on the presentation machine.
8. Prepare sample login roles:

| Role | Demo Name |
|---|---|
| Factory Owner / Admin | Admin Presenter |
| Worker | Production Worker |
| Quality Control Officer | QC Officer |

9. Prepare demo flow:

```text
Login -> Dashboard -> Batch Management -> Quality Control -> Inventory -> Camera Monitoring -> Reports -> Language Switch -> Logout
```

## Implementation Checklist

- [x] Current project structure analyzed.
- [x] Existing files and purposes documented.
- [x] Technologies used documented.
- [x] VS Code setup steps documented.
- [x] Local run steps documented.
- [x] Login behavior documented.
- [x] Language switching behavior documented.
- [x] Logo replacement behavior documented.
- [x] Camera integration documented.
- [x] API integration documented.
- [x] Page connections and button actions documented.
- [x] Testing checklist added.
- [x] Known risks and suggested improvements added.
- [x] Deployment preparation steps added.
- [ ] Arabic source strings should be repaired in a future code task.
- [ ] Database and real authentication should be implemented before production use.

## Implementation Update - 2026-06-29

### Files Updated

| File | Purpose of change |
|---|---|
| `web/lib/i18n.ts` | Rebuilt clean Arabic/English translations and added validation/status messages. |
| `web/lib/management.ts` | Rebuilt pharmaceutical sample data and Arabic table labels with valid UTF-8. |
| `web/app/page.tsx` | Improved camera readiness, auto-inspection behavior, dashboard panels, report export handling, settings wiring, and validation copy. |
| `web/components/ManagementTable.tsx` | Added stronger required/select/email/date validation. |
| `web/components/CameraStream.tsx` | Report actual local camera readiness and normalize backend stream URL. |
| `web/components/SettingsModal.tsx` | Added production warning for frontend custom API keys and improved RTL-aware key controls. |
| `web/components/ThemeToggle.tsx` | Added translated labels and RTL-aware knob movement. |
| `web/components/StatusBar.tsx` | Updated legacy visible labels to AXON 369 wording. |
| `web/lib/api.ts` | Normalized API base URLs before route calls. |
| `web/lib/dashboard.ts` | Added language-aware number/time formatting. |
| `web/lib/brand.ts` and `web/app/layout.tsx` | Unified visible brand name as AXON 369. |
| `server/chat.py` and `server/vision.py` | Cleaned AXON 369 pharmaceutical prompts and Arabic messages while preserving OpenRouter integration. |
| `server/main.py` | Updated visible API branding and error text. |
| `README.md`, `server/setup.bat`, `server/setup.sh` | Updated documentation labels and logo path guidance. |

### Verification Notes

- Python syntax check passed for the backend files.
- Frontend build/type-check could not complete because local `node_modules` links are broken/missing; `pnpm install --frozen-lockfile` also timed out in this environment.
- Existing API keys and real environment files were not read or changed.
