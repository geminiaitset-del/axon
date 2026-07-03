# AXON 369 Testing Plan

## Project Information

| Item | Details |
|---|---|
| Project name | AXON 369 |
| Project type | Bilingual Arabic/English pharmaceutical factory management system |
| Frontend | Next.js web application |
| Backend | FastAPI service |
| Main frontend URL | `http://localhost:3000` |
| Main backend URL | `http://localhost:8000` |
| Testing status values | Pass / Fail / Not Tested |

## Testing Notes

- This document is for manual and graduation-demo testing.
- The default status for every case is `Not Tested`.
- Change the status to `Pass` only after the expected result is confirmed.
- Change the status to `Fail` if the feature does not work as expected.
- Do not expose API keys while testing.
- Camera tests depend on browser permission and available camera hardware.
- Backend camera tests may show unavailable if no USB/Pi camera is connected.

## Pre-Test Checklist

| Test ID | Feature | Steps | Expected Result | Status |
|---|---|---|---|---|
| PRE-001 | Project startup | Start the backend service, then start the frontend service. | Frontend opens on `http://localhost:3000` and backend opens on `http://localhost:8000`. | Not Tested |
| PRE-002 | Backend health | Open `http://localhost:8000/health`. | Health response is returned without server crash. | Not Tested |
| PRE-003 | Frontend load | Open `http://localhost:3000`. | Login page or existing session dashboard loads successfully. | Not Tested |
| PRE-004 | Browser console | Open browser developer tools and refresh the page. | No critical JavaScript errors appear in the console. | Not Tested |

## Login Testing

| Test ID | Feature | Steps | Expected Result | Status |
|---|---|---|---|---|
| LOG-001 | Admin login screen | Open the frontend with no active session. | AXON 369 login page appears with role choices. | Not Tested |
| LOG-002 | Admin login | Select Factory Owner / Admin, enter a display name, then submit. | User enters the dashboard with Admin access. | Not Tested |
| LOG-003 | Admin navigation access | After Admin login, review the sidebar. | Admin can see all main system pages. | Not Tested |
| LOG-004 | Worker login | Logout, select Worker, enter a display name, then submit. | User enters the dashboard with Worker access. | Not Tested |
| LOG-005 | Worker navigation access | After Worker login, review the sidebar. | Worker sees only worker-appropriate pages. | Not Tested |
| LOG-006 | Empty display name | Login with a selected role but leave the display name empty. | System logs in using a default role-based display name. | Not Tested |
| LOG-007 | Session persistence | Login, refresh the browser page. | The selected role session remains active after refresh. | Not Tested |
| LOG-008 | Logout | Click Logout from the sidebar. | Session is cleared and the login page appears again. | Not Tested |

## Arabic/English Language Switch Testing

| Test ID | Feature | Steps | Expected Result | Status |
|---|---|---|---|---|
| LNG-001 | English option | Select English from the language switch. | Visible UI text changes to English. | Not Tested |
| LNG-002 | Arabic option | Select Arabic / العربية from the language switch. | Visible UI text changes to Arabic. | Not Tested |
| LNG-003 | Login language switch | Switch language from the login page. | Login page labels, buttons, and role text update correctly. | Not Tested |
| LNG-004 | Dashboard language switch | Login and switch language from the dashboard/header. | Dashboard labels and navigation text update correctly. | Not Tested |
| LNG-005 | Settings language switch | Open Settings and switch language if available. | Settings labels update and match the selected language. | Not Tested |
| LNG-006 | Language persistence | Select Arabic, refresh the page. | Arabic remains selected after refresh. | Not Tested |
| LNG-007 | Return to English | Select English after Arabic mode. | UI returns to English without layout errors. | Not Tested |

## RTL and LTR Layout Testing

| Test ID | Feature | Steps | Expected Result | Status |
|---|---|---|---|---|
| DIR-001 | English LTR layout | Select English and inspect page direction. | Layout direction is left-to-right. | Not Tested |
| DIR-002 | Arabic RTL layout | Select Arabic and inspect page direction. | Layout direction is right-to-left. | Not Tested |
| DIR-003 | Sidebar direction | Switch between Arabic and English. | Sidebar alignment changes correctly for RTL/LTR. | Not Tested |
| DIR-004 | Table direction | Open a table page in Arabic, then English. | Table text alignment follows the selected language direction. | Not Tested |
| DIR-005 | Modal direction | Open add/edit/settings modal in Arabic and English. | Modal labels, inputs, and buttons align correctly. | Not Tested |
| DIR-006 | Mixed content display | View technical values such as API URLs, batch IDs, and numbers in Arabic mode. | Technical values remain readable and do not break the RTL layout. | Not Tested |

## Logo Replacement Testing

| Test ID | Feature | Steps | Expected Result | Status |
|---|---|---|---|---|
| LOGO-001 | Login logo | Open the login page. | Uploaded AXON logo appears on the login page. | Not Tested |
| LOGO-002 | Sidebar logo | Login and inspect the sidebar. | Uploaded AXON logo appears in the sidebar. | Not Tested |
| LOGO-003 | Header logo | Login and inspect the dashboard/header area. | Uploaded AXON logo appears where the system brand is shown. | Not Tested |
| LOGO-004 | Logo quality | Inspect logo on desktop and mobile widths. | Logo is not stretched, blurry, hidden, or cut off. | Not Tested |
| LOGO-005 | Old logo removal | Search visible UI for the old logo/image. | No old logo appears in the interface. | Not Tested |

## Sidebar Buttons Testing

| Test ID | Feature | Steps | Expected Result | Status |
|---|---|---|---|---|
| SID-001 | Dashboard button | Click Dashboard in the sidebar. | Dashboard page opens. | Not Tested |
| SID-002 | Users button | Login as Admin and click Users. | Users page opens with a populated table or clear content. | Not Tested |
| SID-003 | Employees button | Click Employees. | Employees page opens with employee/attendance data. | Not Tested |
| SID-004 | Departments button | Click Departments. | Departments page opens with department data. | Not Tested |
| SID-005 | Roles & Permissions button | Login as Admin and click Roles & Permissions. | Roles & Permissions page opens. | Not Tested |
| SID-006 | Batch Management button | Click Batch Management. | Medicine batch tracking page opens. | Not Tested |
| SID-007 | Manufacturing button | Click Manufacturing. | Manufacturing or production line page opens. | Not Tested |
| SID-008 | Quality Control button | Click Quality Control. | QC checks page opens. | Not Tested |
| SID-009 | Inventory button | Click Inventory. | Raw material inventory page opens. | Not Tested |
| SID-010 | Documents button | Click Documents. | Documents page opens with document records or clear placeholders. | Not Tested |
| SID-011 | Audit Logs button | Click Audit Logs. | Audit logs page opens. | Not Tested |
| SID-012 | Regulatory Compliance button | Click Regulatory Compliance. | Compliance page opens. | Not Tested |
| SID-013 | Reports button | Click Reports. | Reports page opens. | Not Tested |
| SID-014 | Camera Monitoring button | Click Camera Monitoring. | Camera page opens without crashing. | Not Tested |
| SID-015 | Settings button | Click Settings. | Settings page or settings modal opens. | Not Tested |
| SID-016 | Logout button | Click Logout. | User returns to login page. | Not Tested |
| SID-017 | No dead sidebar links | Click every visible sidebar item for each role. | Every item opens a page or performs a clear action. | Not Tested |

## Dashboard Buttons Testing

| Test ID | Feature | Steps | Expected Result | Status |
|---|---|---|---|---|
| DASH-001 | Dashboard load | Login and open Dashboard. | KPI cards, alerts, status panels, and activity sections display. | Not Tested |
| DASH-002 | Refresh/status action | Use any dashboard refresh/status button if available. | Dashboard/API status updates or shows a clear message. | Not Tested |
| DASH-003 | Settings action | Click dashboard/header settings button. | Settings modal opens. | Not Tested |
| DASH-004 | Theme action | Click theme toggle if available. | Theme changes without breaking layout. | Not Tested |
| DASH-005 | Language action | Click language switch from dashboard/header. | Text and layout direction update. | Not Tested |
| DASH-006 | Report shortcut | Click any dashboard report-related button or link if available. | Reports page opens or a clear report action occurs. | Not Tested |
| DASH-007 | Camera shortcut | Click any dashboard camera-related button or link if available. | Camera Monitoring page opens or a clear camera action occurs. | Not Tested |
| DASH-008 | Alert interaction | Click alert/report/status actions if available. | Action works or displays a clear modal/message. | Not Tested |
| DASH-009 | No dead dashboard buttons | Click every visible dashboard button. | Every button performs an action or shows a clear message. | Not Tested |

## Camera Integration Testing

| Test ID | Feature | Steps | Expected Result | Status |
|---|---|---|---|---|
| CAM-001 | Camera page load | Open Camera Monitoring page. | Camera page loads without app crash. | Not Tested |
| CAM-002 | Browser camera permission | Select/use local camera mode and allow browser permission. | Local camera preview appears. | Not Tested |
| CAM-003 | Browser camera denied | Deny camera permission. | Clear camera permission error message appears. | Not Tested |
| CAM-004 | Camera device selection | Open Settings and refresh/select camera device. | Available devices are listed or a clear message appears. | Not Tested |
| CAM-005 | Local image inspection | Start local camera and click Run Inspection. | Frame is sent to API and an inspection result or API error appears. | Not Tested |
| CAM-006 | Backend camera stream | Select backend/server camera mode if available. | MJPEG/backend camera stream appears when hardware is available. | Not Tested |
| CAM-007 | Backend camera unavailable | Test backend camera without connected hardware. | System shows unavailable status without crashing. | Not Tested |
| CAM-008 | Auto inspection toggle | Enable auto inspection mode if available. | Inspection repeats at intervals and can be stopped. | Not Tested |
| CAM-009 | Camera result display | Complete a successful inspection. | Result shows name/description/confidence or clear inspection output. | Not Tested |
| CAM-010 | Camera cleanup | Leave the camera page or logout. | Camera stream stops or releases resources cleanly. | Not Tested |

## API Integration Testing

| Test ID | Feature | Steps | Expected Result | Status |
|---|---|---|---|---|
| API-001 | Root endpoint | Open `http://localhost:8000/`. | Backend returns a valid response. | Not Tested |
| API-002 | Health endpoint | Open `http://localhost:8000/health`. | Health JSON returns backend status, model/key/camera indicators if implemented. | Not Tested |
| API-003 | Usage endpoint | Open `http://localhost:8000/usage`. | Usage JSON returns without server error. | Not Tested |
| API-004 | Frontend health display | Open dashboard/settings and inspect API status. | API status is shown clearly in the UI. | Not Tested |
| API-005 | Chat endpoint from UI | Open AI Assistant, send a valid message. | Assistant returns a response or clear API error. | Not Tested |
| API-006 | Empty chat validation | Send an empty assistant message. | UI blocks submit or shows validation message. | Not Tested |
| API-007 | Image identify endpoint | Run local camera inspection. | `/identify-image` flow returns result or clear error. | Not Tested |
| API-008 | Server identify endpoint | Run backend camera inspection if hardware exists. | `/identify` flow returns result or clear camera/API error. | Not Tested |
| API-009 | Speech/audio response | Trigger a feature that returns audio if enabled. | Audio URL plays or a clear voice-disabled/error message appears. | Not Tested |
| API-010 | API unavailable behavior | Stop backend and use frontend API action. | Frontend shows clear connection error and does not crash. | Not Tested |

## Forms Validation Testing

| Test ID | Feature | Steps | Expected Result | Status |
|---|---|---|---|---|
| FORM-001 | Add required fields | Open any management page and click Add. Leave required fields empty and save. | Validation message appears and record is not saved. | Not Tested |
| FORM-002 | Add valid record | Fill all required fields and save. | New record appears in the table. | Not Tested |
| FORM-003 | Edit record | Click Edit on an existing row, change a field, save. | Updated value appears in the table. | Not Tested |
| FORM-004 | Delete record | Click Delete on an existing row and confirm. | Record is removed from the table. | Not Tested |
| FORM-005 | Cancel add/edit | Open add/edit modal and click Cancel/Close. | No unwanted changes are saved. | Not Tested |
| FORM-006 | Email validation | On pages with email fields, enter invalid email format. | System blocks invalid value or clearly marks the input. | Not Tested |
| FORM-007 | Date validation | On pages with date fields, enter/select date values. | Date is accepted and displayed correctly. | Not Tested |
| FORM-008 | Select validation | On pages with select fields, save without choosing required option. | Validation message appears if the field is required. | Not Tested |
| FORM-009 | Settings API URL validation | Open Settings, enter invalid custom API URL, save. | System rejects invalid URL and shows an error. | Not Tested |
| FORM-010 | Settings save | Enter valid settings and save. | Settings are saved and remain after refresh if persistence is enabled. | Not Tested |

## Reports Testing

| Test ID | Feature | Steps | Expected Result | Status |
|---|---|---|---|---|
| REP-001 | Reports page load | Open Reports page. | Reports table/content appears. | Not Tested |
| REP-002 | Generate report | Click Generate Report. | New report record appears or clear success message is shown. | Not Tested |
| REP-003 | Export report | Click Export JSON Report or available export button. | Report file downloads successfully. | Not Tested |
| REP-004 | Report content | Open exported report file. | File contains relevant AXON 369/pharmaceutical factory report data. | Not Tested |
| REP-005 | Empty report handling | Try export if there are no generated reports or data is minimal. | System handles empty data clearly without crashing. | Not Tested |
| REP-006 | Role report access | Login as Admin and Worker, then open Reports if visible. | Access matches the intended role permissions. | Not Tested |

## Responsive Design Testing

| Test ID | Feature | Steps | Expected Result | Status |
|---|---|---|---|---|
| RES-001 | Desktop layout | Test at 1366x768 or larger. | Sidebar, dashboard, tables, and header fit cleanly. | Not Tested |
| RES-002 | Laptop layout | Test at common laptop width around 1280px. | No text overlap or broken controls. | Not Tested |
| RES-003 | Tablet layout | Test around 768px width. | Layout adapts and remains usable. | Not Tested |
| RES-004 | Mobile layout | Test around 390px width. | Pages remain readable, buttons usable, tables scroll or adapt. | Not Tested |
| RES-005 | Arabic mobile layout | Test Arabic mode on mobile width. | RTL layout remains aligned and readable. | Not Tested |
| RES-006 | English mobile layout | Test English mode on mobile width. | LTR layout remains aligned and readable. | Not Tested |
| RES-007 | Modal responsiveness | Open settings/add/edit modals on mobile width. | Modal fits screen and scrolls if needed. | Not Tested |
| RES-008 | Camera responsiveness | Open camera page on mobile width. | Camera preview maintains aspect ratio and controls remain usable. | Not Tested |
| RES-009 | Table responsiveness | Open management tables on mobile width. | Table content is readable through scrolling or responsive layout. | Not Tested |

## Error Handling Testing

| Test ID | Feature | Steps | Expected Result | Status |
|---|---|---|---|---|
| ERR-001 | Backend offline | Stop backend and refresh/use API-dependent UI. | Frontend shows a clear backend/API connection error. | Not Tested |
| ERR-002 | Invalid API URL | Save invalid custom API URL in Settings. | Validation prevents saving and shows an error. | Not Tested |
| ERR-003 | Missing API key | Run API features without configured provider key. | System shows provider/key unavailable message without crashing. | Not Tested |
| ERR-004 | Camera permission denied | Deny local camera permission. | Clear permission error appears. | Not Tested |
| ERR-005 | Camera unavailable | Use camera feature with no camera connected. | System shows unavailable status without crashing. | Not Tested |
| ERR-006 | Form validation error | Save a form with missing required fields. | Error message appears and invalid data is not saved. | Not Tested |
| ERR-007 | Network interruption | Disconnect network or block API, then run chat/inspection. | Clear network/API error appears. | Not Tested |
| ERR-008 | Long assistant message | Send a very long assistant message. | System handles validation or returns a clear error. | Not Tested |
| ERR-009 | Failed report export | Block downloads or use unsupported browser setting. | System either downloads correctly or shows clear failure behavior. | Not Tested |
| ERR-010 | Unknown page/action | Try any available action repeatedly or in unusual order. | App remains stable and does not show a blank page. | Not Tested |

## Functional Internal System Testing

| Test ID | Feature | Steps | Expected Result | Status |
|---|---|---|---|---|
| SYS-001 | Persistent internal storage | Add a record in Employees, refresh the browser, then reopen Employees. | The new record remains visible after refresh. | Not Tested |
| SYS-002 | Table search | Open any populated management page and search for a known value. | Table filters to matching records only. | Not Tested |
| SYS-003 | Table filter | Use the status filter on a management page with multiple statuses. | Only rows matching the selected status remain visible. | Not Tested |
| SYS-004 | Table sorting | Click a sortable column header. | Rows reorder by that column and the sort direction toggles on repeated clicks. | Not Tested |
| SYS-005 | Table pagination | Add enough records to exceed one page. | Pagination controls appear and move between pages correctly. | Not Tested |
| SYS-006 | View details action | Click View on a table row. | A details modal opens with the selected row values. | Not Tested |
| SYS-007 | Status update action | Change a row status from the table action control. | The row status updates, a success message appears, and the audit log records the change. | Not Tested |
| SYS-008 | Negative quantity validation | Add or edit an inventory/raw material quantity with a negative number. | Form blocks save and shows a clear validation message. | Not Tested |
| SYS-009 | Invalid date validation | Enter an invalid date in a date field if the browser permits manual input. | Form blocks save or keeps a valid browser date value. | Not Tested |
| SYS-010 | Audit log add action | Add a record in any module, then open Audit Logs. | Audit Logs contains an Add action with user, module, time, and details. | Not Tested |
| SYS-011 | Audit log edit action | Edit a record, then open Audit Logs. | Audit Logs contains an Edit action for that module. | Not Tested |
| SYS-012 | Audit log delete action | Delete a record, then open Audit Logs. | Audit Logs contains a Delete action for that module. | Not Tested |
| SYS-013 | Dashboard recalculation | Add a low-stock inventory item, then return to Dashboard. | Low stock dashboard count increases from stored data. | Not Tested |
| SYS-014 | Active batch metric | Add or update a batch status to Active/In Production. | Active batch dashboard count updates from batch data. | Not Tested |
| SYS-015 | QC pass rate metric | Add pass/fail QC records. | QC Pass Rate dashboard value recalculates from QC rows. | Not Tested |
| SYS-016 | Maintenance metric | Add a pending maintenance record. | Pending Maintenance dashboard value updates. | Not Tested |
| SYS-017 | Notifications generation | Create low stock, expiry, failed QC, pending maintenance, or delayed production conditions. | Notifications page shows generated internal notifications. | Not Tested |
| SYS-018 | Report summary cards | Open Reports and inspect summary cards. | Cards are calculated from stored production, inventory, quality, employee, maintenance, warehouse, and order data. | Not Tested |
| SYS-019 | Generated report row | Click Generate Report. | A new report record is added and Audit Logs records report creation. | Not Tested |
| SYS-020 | Settings factory profile | Change factory name/profile/logo path in Settings, save, and refresh. | Settings persist and visible brand/profile values update. | Not Tested |
| SYS-021 | Notification preferences | Disable a notification preference in Settings and create the matching condition. | The system respects the saved preference where implemented. | Not Tested |
| SYS-022 | AI system summary | Open AI Assistant and ask for a factory summary. | Assistant receives safe stored-system context and responds when backend/provider is available. | Not Tested |
| SYS-023 | AI fallback | Stop backend or remove provider key server-side, then send an assistant message. | UI shows a clear fallback/error message without exposing keys. | Not Tested |
| SYS-024 | Role visibility | Login as each role and compare visible sidebar modules. | Each role sees only intended modules. | Not Tested |
| SYS-025 | Logout audit | Login, logout, then login again as Admin and open Audit Logs. | Login/logout actions are recorded. | Not Tested |

## Demo Acceptance Checklist

| Item | Status |
|---|---|
| Login works for Admin and Worker. | Not Tested |
| Arabic/English switch works. | Not Tested |
| RTL/LTR layout works. | Not Tested |
| Uploaded logo appears in all required locations. | Not Tested |
| All sidebar buttons are connected. | Not Tested |
| Dashboard buttons are functional or show clear messages. | Not Tested |
| Camera page works or handles unavailable camera clearly. | Not Tested |
| API health, usage, chat, and inspection flows are tested. | Not Tested |
| Forms validate required fields. | Not Tested |
| Reports can be generated/exported. | Not Tested |
| Responsive layout is tested on desktop and mobile. | Not Tested |
| Error messages are clear and do not crash the system. | Not Tested |
| CRUD, search, filter, sort, pagination, view details, and status updates work in management tables. | Not Tested |
| Stored data persists after refresh on the same browser/device. | Not Tested |
| Audit logs record important internal actions. | Not Tested |
| Notifications are generated from real stored conditions. | Not Tested |

## Implementation Test Notes - 2026-06-29

| Check | Result | Notes |
|---|---|---|
| Backend Python syntax | Pass | `python -m py_compile server\main.py server\chat.py server\vision.py server\tts.py server\camera.py` completed successfully. |
| Frontend production build | Pass | `npm.cmd run build` completed successfully for the Next.js frontend. |
| Backend health endpoint | Pass | `http://localhost:8000/health` returned a healthy backend response in the local environment. |
| Frontend dev server | Pass | `http://localhost:3000` returned HTTP 200 in the local environment. |
| Headless dashboard smoke check | Pass | Login/dashboard render, new module navigation labels, computed dashboard metrics, and console-error smoke checks completed without critical errors. |
| Full manual browser QA | Not Tested | Complete manual Pass/Fail marking should still be done on the presentation machine with real camera permissions and the selected browser. |
