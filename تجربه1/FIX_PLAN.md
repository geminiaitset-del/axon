# AXON 369 Safe Audit Fix Plan

## Audit Scope

This audit was performed from the existing source files, `requirements.md`, `design.md`, `implementation.md`, and `TESTING.md`.

No application code, camera logic, API keys, or environment files were modified.

## Safe Editing Rules

- Preserve the existing FastAPI routes and frontend API wrapper behavior unless a change is explicitly approved.
- Do not remove browser-local camera support.
- Do not remove backend camera stream/capture/identify support.
- Do not read, edit, expose, or move real API keys from `.env` or `.env.local`.
- Prefer UI, translation, validation, and connection fixes before risky backend/auth/database work.
- Test camera and API behavior before and after every approved implementation phase.

## Audit Notes

- Documentation files exist: `requirements.md`, `design.md`, `implementation.md`, and `TESTING.md`.
- `pnpm` through PowerShell is blocked by Windows execution policy. `pnpm.cmd` should be used instead.
- A safe TypeScript check was attempted with `pnpm.cmd exec tsc --noEmit`, but it timed out after 124 seconds. This should be re-run before code editing with a longer timeout or during a normal build check.
- Only `.env.example` files were inspected. Real environment files were not opened.

## Issues And Proposed Fixes

| Issue | File affected | Risk level | Proposed fix | Priority |
|---|---|---:|---|---:|
| Arabic UI text is encoded incorrectly and appears as mojibake instead of readable Arabic. | `web/lib/i18n.ts`, `web/lib/management.ts`, `web/app/page.tsx` | High | Replace all broken Arabic strings with valid UTF-8 Arabic while keeping the same translation keys and TypeScript types. | P0 |
| Arabic backend error messages and AI prompts are encoded incorrectly. | `server/main.py`, `server/vision.py`, `server/chat.py`, `server/tts.py` | High | Replace broken Arabic strings with valid UTF-8 Arabic without changing API routes, request bodies, response shapes, or provider settings. | P0 |
| Some Arabic strings are duplicated as "corrected" overrides but are still encoded incorrectly. | `server/main.py`, `server/vision.py`, `server/chat.py` | Medium | Remove confusing duplicate legacy definitions only after confirming behavior, or keep one clean UTF-8 definition per function/constant. | P1 |
| RTL/LTR behavior depends on client-side hydration, so a saved Arabic preference may briefly load as English/LTR first. | `web/app/layout.tsx`, `web/app/page.tsx`, `web/lib/i18n.ts` | Medium | Add a safe initial direction strategy for stored language, such as an early client script or hydration-safe document update. | P1 |
| Some layout controls use physical left/right positioning, which may not mirror properly in RTL. | `web/components/ThemeToggle.tsx`, `web/components/SettingsModal.tsx`, `web/app/page.tsx`, `web/components/CameraStream.tsx` | Medium | Replace visual left/right-only classes with logical positioning or RTL-aware classes where needed. | P1 |
| Theme toggle accessibility label is English-only. | `web/components/ThemeToggle.tsx` | Low | Pass translated labels from the app or read them from the translation file. | P2 |
| Language switch success toast says a generic "Action completed" instead of a clear language-change message. | `web/app/page.tsx`, `web/lib/i18n.ts` | Low | Add translated language-change success messages. | P3 |
| Auto camera inspection continues after leaving the Camera Monitoring page. If local camera unmounts, repeated inspections can fail every interval. | `web/app/page.tsx` | High | Stop `autoMode` when navigating away from camera, or run the interval only while `activePage === "camera"`. | P0 |
| Camera status shows local camera as available even if permission was denied or no local camera is working. | `web/app/page.tsx`, `web/components/CameraStream.tsx` | High | Use the existing `onLocalStatus` callback to track local camera readiness and feed it into dashboard/header camera status. | P0 |
| Dashboard and HealthBadge mark camera as OK whenever `cameraSource === "local"`, even before a stream is live. | `web/app/page.tsx` | High | Replace optimistic local-camera status with actual local camera readiness state. | P0 |
| Local camera loading message can say "Choose a camera" even while the browser default camera is opening. | `web/components/CameraStream.tsx`, `web/lib/i18n.ts` | Low | Show a clearer message for default camera startup and reserve "choose camera" for missing/denied devices. | P2 |
| Settings modal requests camera permission automatically when opened in local camera mode. This may surprise users. | `web/components/SettingsModal.tsx` | Medium | Consider moving permission request behind the Refresh/Select Camera action or clearly explain the prompt. | P2 |
| API URL concatenation can create double slashes if the saved API URL ends with `/`. | `web/lib/api.ts`, `web/components/CameraStream.tsx` | Low | Normalize API base URL in one helper before building endpoint URLs. | P2 |
| Frontend custom API key is stored in localStorage when custom API mode is used. This is risky for production. | `web/lib/settings.ts`, `web/components/SettingsModal.tsx`, `web/lib/api.ts` | High | Keep existing demo behavior only if approved, but add production-safe warning or disable custom key storage for presentation/deployment builds. | P1 |
| Backend CORS allows all origins. | `server/main.py` | Medium | Keep local demo working, but add an environment-based allowed origins list before deployment. | P2 |
| Backend routes do not enforce authenticated user roles. | `server/main.py`, future auth module | High | Plan backend authentication and authorization after UI fixes; do not change current API contracts until approved. | P2 |
| Login is demo-only and stored in localStorage. | `web/components/RoleLogin.tsx`, `web/lib/auth.ts`, future backend auth files | Medium | Keep demo login for graduation if desired, or add password/JWT auth as a later controlled phase. | P2 |
| Role permissions are enforced only by frontend navigation filtering. | `web/app/page.tsx`, `web/lib/auth.ts`, future backend auth files | Medium | Add backend-side permission checks after persistence/auth is approved. | P2 |
| Management table changes are in React state only and reset after refresh. | `web/app/page.tsx`, `web/components/ManagementTable.tsx`, future API/database files | Medium | Preserve in-memory demo behavior for now; later connect tables to backend/database endpoints. | P2 |
| Email fields can save invalid email text because validation only checks non-empty values. | `web/components/ManagementTable.tsx`, `web/lib/management.ts` | Medium | Add field-type validation for email, date, and selected values before saving. | P1 |
| Select fields are prefilled with the first option, so required select validation cannot catch "not selected" cases. | `web/components/ManagementTable.tsx` | Medium | Start select fields empty and require a user selection, or mark selected defaults intentionally in the UI. | P1 |
| Date fields rely on native browser input behavior only. | `web/components/ManagementTable.tsx` | Low | Add explicit date validation and friendly translated error messages. | P2 |
| Table actions do not write real audit log entries. | `web/components/ManagementTable.tsx`, `web/app/page.tsx`, future audit API | Medium | Add local audit activity first, then backend audit logging in a later phase. | P2 |
| Documents page manages metadata only and has no actual file upload/storage. | `web/lib/management.ts`, future document components/API | Medium | Add a clear demo message now; add validated file upload/storage later if approved. | P2 |
| Reports export only JSON and do not support PDF/Excel. | `web/app/page.tsx`, future report service | Low | Keep JSON for demo; add PDF/Excel export as a later enhancement. | P3 |
| Report download does not handle browser download failures or blocked downloads. | `web/app/page.tsx` | Low | Wrap report export in try/catch and show success/error toast. | P2 |
| `enableTextOutput` setting changes in the UI but does not control visible result text. | `web/lib/settings.ts`, `web/components/SettingsModal.tsx`, `web/app/page.tsx` | Medium | Either wire the setting to result display visibility or remove/rename it to avoid a dead toggle. | P1 |
| `chatAutoSend` exists in settings but has no visible UI or behavior. | `web/lib/settings.ts` | Low | Remove unused setting or implement a clear chat auto-send feature if required. | P3 |
| `speakText` API wrapper is exported but not connected to a visible button. | `web/lib/api.ts`, possible assistant/camera UI | Low | Keep if reserved for future, or add a clear "speak result" button if approved. | P3 |
| WebSocket endpoint exists but is not connected to the frontend. | `server/main.py`, `web/lib/api.ts`, future frontend hook | Low | Document as unused or add a dedicated live-inspection feature later. | P3 |
| WebSocket identify path does not accept the frontend custom API key header flow. | `server/main.py` | Medium | If WebSocket is used later, add a safe auth/key strategy without exposing secrets. | P3 |
| Assistant and camera audio playback failures are silently ignored. | `web/app/page.tsx` | Low | Show a non-blocking warning toast if audio cannot play. | P3 |
| Dashboard compliance score is hardcoded at `91%` instead of derived from compliance records. | `web/app/page.tsx` | Low | Derive score from compliance table statuses for a more credible demo. | P2 |
| Number and time formatting always use `en-US`, even in Arabic mode. | `web/lib/dashboard.ts`, `web/app/page.tsx` | Low | Format numbers/time by selected language, while keeping technical IDs unchanged. | P2 |
| Some older components appear unused and may contain outdated wording or behavior if reused later. | `web/components/StatusBar.tsx`, `web/components/IdentifyCard.tsx`, `web/components/HistoryTimeline.tsx`, `web/components/ParticlesBackground.tsx`, `web/components/AudioPlayer.tsx` | Low | Do not delete now; mark as legacy or update only if they are reconnected. | P3 |
| `next.config.mjs` allows remote images from any HTTP/HTTPS host. | `web/next.config.mjs` | Low | Restrict remote image hosts if external image optimization is actually needed. | P3 |
| `pnpm` command fails through PowerShell script policy. | Developer environment, run instructions | Low | Use `pnpm.cmd` in Windows commands or document the execution-policy-safe command. | P1 |
| TypeScript no-emit check timed out, so build health is not confirmed from this audit. | `web/package.json`, `web/tsconfig.json`, project build process | Medium | Re-run `pnpm.cmd exec tsc --noEmit` or `pnpm.cmd build` with a longer timeout before editing code. | P0 |

## Recommended Implementation Order

| Order | Work package | Reason |
|---:|---|---|
| 1 | Re-run safe build/type checks with enough time. | Confirms the starting point before edits. |
| 2 | Fix Arabic UTF-8 strings in frontend and backend. | This is the largest visible graduation-demo issue. |
| 3 | Fix camera auto-mode and local camera readiness status. | Prevents repeated failures and misleading camera status. |
| 4 | Improve form validation for email/date/select fields. | Directly addresses TESTING.md validation cases. |
| 5 | Wire or remove dead settings toggles. | Prevents buttons/toggles that appear functional but do nothing. |
| 6 | Improve RTL/LTR polish and translated accessibility labels. | Makes bilingual support presentation-ready. |
| 7 | Add safer API settings warnings and CORS/deployment notes. | Improves security posture without breaking demo API flows. |
| 8 | Add optional persistence/auth/report export improvements only after approval. | These changes are larger and can affect existing behavior. |

## Pre-Edit Test Checklist

- [ ] Run frontend with `pnpm.cmd dev` or the existing startup script.
- [ ] Run backend and open `http://localhost:8000/health`.
- [ ] Confirm login as Admin, Worker, and Quality Control Officer.
- [ ] Confirm all sidebar items open the expected in-app page.
- [ ] Confirm Arabic currently shows broken text so the fix has a before/after comparison.
- [ ] Confirm local camera permission behavior.
- [ ] Confirm backend camera behavior if hardware is available.
- [ ] Confirm `/identify-image`, `/chat`, `/usage`, and `/health` behavior.
- [ ] Re-run `pnpm.cmd exec tsc --noEmit` or `pnpm.cmd build` with a longer timeout.

## Approval Gate

No code should be changed until the project owner approves the implementation phase.

## Implementation Status - 2026-06-29

| Area | Status |
|---|---|
| Arabic mojibake cleanup | Fixed in active frontend/backend source files. |
| Camera auto-mode leaving page | Fixed. |
| Local camera readiness status | Fixed in active UI flow. |
| API URL trailing slash handling | Fixed in frontend API/camera URL construction. |
| Form validation | Improved for required/select/email/date fields. |
| Dead settings toggle for text output | Fixed by wiring result text visibility. |
| Dashboard pharmaceutical sections | Improved with batch, QC, attendance, and safety panels. |
| Frontend build verification | Blocked by broken/missing local `node_modules`; dependency repair required. |
| Production auth/database/CORS hardening | Still pending as production-phase work. |
