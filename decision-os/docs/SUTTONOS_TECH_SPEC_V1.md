# SuttonOS Technical Spec v1.0

Date: 2026-03-18
Status: Approved to build
Owner: Skippy

## Context
SuttonOS is a BS.OS sub-program focused on family calendar and planning, including A4 PDF output for weekly/monthly per member.
Deployment target: self-hosted on AWS, git-versioned, custom domain.

## Principles
1. BS.OS remains system of record.
2. Google/Motion are adapters (read-first).
3. Family-safe defaults: strict permissions, no outbound invites by default.
4. Print quality is first-class, not an afterthought.

## Core Requirements (Phase 1)

### 1) Data model extensions
Add/persist:
- calendarEvent.seriesId (nullable)
- calendarEvent.recurrenceRule (daily/weekly/monthly + interval + count/endDate)
- calendarEvent.recurrenceScope metadata for updates (single/future/all)
- memberProfile (displayName, color, groupId, role)
- printTemplateConfig (layout toggles, density, branding)

### 2) PDF output (A4)
Endpoints:
- `GET /api/print/weekly?memberId=<id>&weekStart=<YYYY-MM-DD>`
- `GET /api/print/monthly?memberId=<id>&month=<YYYY-MM>`

Output content:
- events + linked tasks + planning blocks
- conflict marker(s)
- role/member color legend
- generatedAt timestamp

Initial rendering approach:
- server-side HTML template -> PDF (Playwright print-to-PDF)

### 3) Calendar UX alignment with print
- Ensure week and month views map to printable structures
- Member filter required in calendar
- “Print Preview” action from calendar and member profile

### 4) Permissions model
- owner: full
- adult-member: write own/shared group items (configurable)
- member: limited write or read (config default read)
- child: read-only

Enforce server-side in write endpoints.

## API Contracts (new)
- `GET /api/members`
- `POST /api/members`
- `PATCH /api/members/:id`
- `POST /api/calendar/events/:id/recurrence-update` with scope
- `GET /api/print/weekly`
- `GET /api/print/monthly`

## AWS Hosting Plan

### Runtime
- EC2 or ECS single-service start (EC2 quickest)
- Node app behind Nginx/Caddy reverse proxy
- TLS via Let’s Encrypt
- systemd service for app process

### Domain
- custom domain (to be provided by Ben)
- DNS A/AAAA to AWS public endpoint
- optional `app.<domain>` pattern

### Storage
- current JSON storage acceptable for v1 private use
- prepare migration path to Postgres for v2 scale/reliability

### Observability
- health endpoint checks
- restart policy via systemd
- daily backup snapshot of data store

## Git/versioning
- keep `decision-os` as dedicated repo root history
- tag milestones:
  - `suttonos-v1-alpha`
  - `suttonos-v1-beta`

## Build ticket order
1. Member profile + filters
2. Recurrence metadata + update scopes hardening
3. Print template DTOs + HTML generator
4. PDF endpoints
5. Print preview UI hooks
6. AWS deployment manifest + domain runbook
7. smoke tests for print + recurrence + permissions

## Risks
- Recurrence edge cases (timezone/scope semantics)
- PDF rendering consistency across environments
- JSON concurrency limitations under high edit rates

## Exit criteria (Phase 1 done)
- Weekly and monthly A4 PDFs generated per member
- Role model enforced on writes
- Calendar member filtering + print preview available
- Deployable on AWS with custom domain runbook
