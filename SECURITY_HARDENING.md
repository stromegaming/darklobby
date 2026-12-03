# Security hardening workstream

Branch: `security/hardening`

## Changes currently prepared

- `contact.html`: trims visitor fields, validates required values and length limits, checks email format, HTML-encodes visitor-supplied text before persistence as defense-in-depth, and displays a generic submission error using `textContent`.
- `admin/dashboard.html`: rewrites the recent-message and full-message renderers to build DOM nodes and place database-controlled text through `textContent`. Action buttons use event listeners rather than embedding message values in inline HTML handlers.
- `tests/security-regression.test.mjs`: static regression checks for the above behaviors.

The contact-message renderers are hardened, but this is not a complete stored-XSS remediation: other dashboard sections still use `innerHTML` with Firebase-derived values. Continue auditing every database-backed renderer and use DOM APIs, context-aware output encoding, strict URL validation, and delegated event listeners.

## Critical work that remains before production

### P0 — Replace browser-generated login OTP

In `admin/admin.html`, the login OTP is generated and compared in browser JavaScript, then delivered through EmailJS from the client. This is not a secure second factor: a user controlling the browser can inspect or alter the OTP and verification logic. A trusted backend (for example, a Firebase Cloud Function) must generate OTPs with a cryptographically secure random generator, store only a hash, enforce expiry/one-time use/server-side attempt limits and rate limits, send email using server-side credentials, and verify the submitted code before authorizing the session.

### P0 — Firebase Realtime Database rules

The deployed database rules were not available in this repository review and have not been verified. Export and inspect the live rules in Firebase Console. Ensure unauthenticated visitors cannot read admin-only nodes or write arbitrary values to admin/configuration/security nodes. Enforce admin custom claims and validate allowed paths, field types, lengths, and payload sizes in rules or trusted backend code. Do not assume the Firebase web API key is a server secret.

### P0 — Audit remaining dashboard renderers

Other dashboard functions still render Firebase-derived categories, hosted-file fields/URLs, software stats, navigation logs, security logs, and visit records using template strings and `innerHTML`. Some values are inserted into inline event-handler attributes. Convert these to DOM construction with `textContent`, validated URL properties, and event listeners. Do not interpolate untrusted data into HTML, JavaScript, CSS, or URL contexts.

### P0/P1 — Admin session and credential override

The `sessionStorage.isAdminLoggedIn` flag is client-controlled and must never authorize access. Firebase Auth state is useful for navigation, but actual privileges must be enforced through custom claims and database/backend rules. The dashboard credential-override OTP is also generated and verified client-side; move the complete override operation to a trusted backend and require recent authentication / reauthentication.

## Validation

Run:

```sh
node --test tests/security-regression.test.mjs
```

These are static source regression checks, not a penetration test. Live Firebase rules, deployed backend behavior, EmailJS restrictions, and browser runtime behavior must be verified separately. Do not merge or deploy until the P0 backend and rules work is completed and reviewed.
