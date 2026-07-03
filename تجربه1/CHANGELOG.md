# AXON 369 Changelog

## 2026-06-29

### Recovery And Responsive Stability

- Fixed the blank/unformatted UI condition caused by a stale/corrupted Next.js development cache where the page HTML referenced `/_next/static/css/app/layout.css` but the CSS endpoint returned `404`.
- Cleaned the generated `.next` cache, reinstalled frontend dependencies with `npm.cmd install`, restarted the dev server, and verified that the CSS bundle loads correctly.
- Added inline logo dimensions and image constraints in `BrandLogo` so the uploaded AXON logo cannot render at its raw image size if CSS is temporarily delayed.
- Improved the app shell responsiveness: mobile uses a slide-in drawer, tablet uses a compact sidebar, and desktop keeps the collapsible sidebar.
- Added `data-testid` hooks for mobile sidebar open/close/backdrop checks without changing the visible UI.
- Improved horizontal overflow protection in the main layout and global CSS.
- Improved management table responsiveness with contained horizontal scrolling, touch-friendly pagination/buttons, and mobile-safe modals.
- Verified all main navigation pages open without fatal runtime errors in headless browser checks.
- Verified responsive behavior at 320, 375, 414, 768, 834, 1024, 1280, 1440, and 1920 pixel widths.

### Internal System Functionality

- Converted management modules from demo-only state into a persistent internal data layer using browser `localStorage`.
- Added full functional modules for Production Lines, Warehouse, Orders, Raw Materials, Suppliers, Maintenance, and Notifications.
- Upgraded all management tables with search, filter, sort, pagination, view details, add, edit, delete, inline status updates, validation, and notifications.
- Added automatic audit logging for login, logout, add, edit, delete, status changes, and report generation.
- Updated the dashboard to calculate operational metrics from stored system data instead of hardcoded demo values.
- Added generated internal notifications for low stock, expiry alerts, QC follow-up, maintenance, delayed production, and camera availability.
- Reports now include real summary cards and generated report rows based on stored production, inventory, quality, employee, maintenance, warehouse, and order data.
- Settings now persist factory profile, profile name, logo path, and notification preferences.
- AI Assistant requests now include a safe summary of stored system data so it can answer operational questions without exposing provider configuration.

### Security

- Hidden provider credential and AI vision model controls from the normal dashboard UI.
- Removed the visible custom provider credential input from the settings modal.
- Sanitized frontend settings persistence so provider credentials are not saved in browser `localStorage`.
- Added a user-facing protected configuration note explaining that provider credentials and AI inspection settings are managed only through backend environment/config files.
- Removed frontend support for sending AI provider keys through `X-API-Key` request headers.
- Removed `apiKey` from browser dashboard settings; old localStorage values are cleaned on load.
- Updated FastAPI routes so AI vision/chat use only server-side `OPENROUTER_API_KEY`.
- Changed `/health` to report server-managed AI configuration without exposing the actual model name.
- Added `SECURITY.md` with safe local/deployment secret handling guidance.

### UI

- Added a collapsible desktop sidebar with a clear menu toggle.
- Added a mobile sidebar overlay that closes when the user clicks outside it.
- Preserved active sidebar item highlighting across Arabic RTL and English LTR layouts.
- Replaced dashboard/provider status cards that exposed provider/model wording with safer API, camera, usage, and protected configuration status.
- Linked the application browser icon metadata to the existing `axon1.png` logo asset.

### Verification

- `npm.cmd run build` completed successfully for the Next.js frontend.
