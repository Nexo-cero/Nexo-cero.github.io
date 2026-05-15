# Verification System Design — BoscasExpress v2.1

## Overview

Add a tiered identity verification system for all roles (worker, client, company) backed by an admin review panel. No external services required — only email, file uploads, and server-side logic.

## Architecture

### New Database Tables

**Table: `user_verification`**
```sql
CREATE TABLE user_verification (
    user_id             INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    level               TEXT DEFAULT 'basic',
    cedula              TEXT,
    cedula_validated    INTEGER DEFAULT 0,
    admin_verified      INTEGER DEFAULT 0,
    verified_at         TEXT,
    verified_by         INTEGER REFERENCES users(id)
);
```

**Table: `verification_documents`**
```sql
CREATE TABLE verification_documents (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    doc_type    TEXT NOT NULL,
    file_path   TEXT NOT NULL,
    status      TEXT DEFAULT 'pending',
    notes       TEXT,
    created_at  TEXT DEFAULT (datetime('now')),
    reviewed_at TEXT,
    reviewed_by INTEGER REFERENCES users(id)
);
```

**Column in `users` table:**
- `is_admin` INTEGER DEFAULT 0

### Verification Levels

| Level | Requirements | Badge | Benefits |
|---|---|---|---|
| basic | Email verified + profile complete | none | Standard access |
| verified | Cedula valid format + >= 1 document approved + admin approval | badge "verified" | Priority in search, profile badge |
| trusted | Verified + 5 completed jobs + avg rating >= 4.0 | badge "trusted" | Gold badge, top search priority |

Note: trusted level only applies to workers (requires job history).

### Document Types by Role

| Role | Required docs | Optional docs |
|---|---|---|
| worker | Cedula (front + back), Diploma/degree | Criminal record (record policivo) |
| client | Cedula (front) | none |
| company | RUC or commercial license, representative cedula | none |

### Cedula Format Validation (Panama)

Recognized formats:
- `PE-NNNN-NNNNN` (Panameno nacido en el extranjero)
- `E-NNNN-NNNNN` (Extranjero residente)
- `N-NNNN-NNNNN` (Naturalizacion)
- `NN-NNNN-NNNNN` (Provincias: 1-13)
- `NIT-NNNNNN-NNNNNN` (Company tax ID)

### Admin Panel

- Route: `/admin.html` (protected, requires `is_admin = 1`)
- Section: "Verification Requests" — list of pending document reviews
  - Shows: user name, email, role, uploaded docs (thumbnails/links)
  - Actions: Approve (with optional note), Reject (with required reason)
  - History: previously reviewed requests
- Section: "User Management" — search users, view details, suspend/unsuspend
- Section: "Activity Log" — all admin actions with timestamps

### API Endpoints

**Verification (JWT required):**
- `POST /api/verification/upload-doc` — Upload a verification document (multipart)
- `GET /api/verification/my-docs` — List own documents and status
- `POST /api/verification/request-review` — Request admin review (all docs must be uploaded)
- `GET /api/verification/my-status` — Get current verification level

**Admin (JWT + admin middleware):**
- `GET /api/admin/verification-requests` — List pending requests
- `GET /api/admin/verification-requests/:id` — Request detail + docs
- `POST /api/admin/verification-requests/:id/approve` — Approve with optional note
- `POST /api/admin/verification-requests/:id/reject` — Reject with required reason
- `GET /api/admin/users` — List/search users
- `GET /api/admin/users/:id` — User detail
- `POST /api/admin/users/:id/suspend` — Suspend user
- `POST /api/admin/users/:id/unsuspend` — Unsuspend user
- `GET /api/admin/activity-log` — Recent admin actions

### New Columns in `users` Table

Three new columns:
- `is_admin` INTEGER DEFAULT 0
- `is_suspended` INTEGER DEFAULT 0
- `verification_requested` INTEGER DEFAULT 0

### Rate Limiting

- Login: max 5 attempts per minute per IP
- Register: max 3 registrations per hour per IP
- Doc upload: max 10 uploads per hour per user

### File Upload Rules

- Max file size: 5MB per document
- Allowed types: image/jpeg, image/png, image/webp, application/pdf
- All docs go to `uploads/verification/` subdirectory
- Filename format: `{doc_type}-{userId}-{timestamp}.{ext}`

## Auth Middleware Updates

New middleware `requireAdmin` added:
```js
function requireAdmin(req, res, next) {
    if (!req.user || !req.user.is_admin) {
        return res.status(403).json({ message: 'Access denied. Admin only.' });
    }
    next();
}
```

JWT payload extended with `is_admin` field.

## Seed Admin Account

Create admin account on first run (if not exists):
- Email: `admin@boscasexpress.com`
- Password: generated from `.env` variable `ADMIN_PASSWORD` or default `admin123`
- `is_admin = 1`
- `is_verified = 1`

## Rate Limiter Implementation

Simple in-memory rate limiter (no external dependency):
- Track IP + endpoint in a Map with timestamps
- Cleanup stale entries every 5 minutes
- Return 429 Too Many Requests on limit exceeded

## File Structure Changes

| File | Action |
|---|---|
| `server.js` | Add tables, routes, admin middleware, rate limiter |
| `js/auth.js` | Add `is_admin` to session handling |
| `js/profile.js` | Add document upload UI + verification status display |
| `js/main.js` | Add admin route handler |
| `js/admin.js` | New file — admin panel logic |
| `admin.html` | New file — admin panel layout |
| `uploads/verification/` | New directory for verification docs |
| `mailer.js` | Add verification status email template |

## Verification Flow Details

1. User registers and verifies email (existing flow)
2. User completes profile (existing flow)
3. User uploads verification documents via profile page
4. User clicks "Request Verification" button
5. System checks all required docs are uploaded; sets `verification_requested = 1`
6. Admin sees new request in admin panel
7. Admin reviews documents (can view/download images)
8. Admin approves or rejects (with reason)
9. If approved: `user_verification.level = 'verified'`, email notification sent
10. If rejected: user sees reason, can re-upload and re-request

## Security Considerations

- All verification routes require JWT authentication
- Admin routes require both JWT + `is_admin` check
- Documents are stored server-side, served via `/uploads/verification/` (express.static)
- Rate limiting on auth endpoints prevents brute force
- Suspended users cannot log in (checked in authenticateToken)
- Cedula format validation done server-side before saving
