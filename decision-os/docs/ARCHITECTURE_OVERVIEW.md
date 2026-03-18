# Architecture Overview

## Layers
1. **Client** (`client/`)
   - Board / Calendar / Review / Access views
2. **API Server** (`server/index.js`)
   - CRUD + recurrence + review + print endpoints
3. **Persistence** (`data/store.json`)
   - local JSON store with schema backfill helpers

## Core entities
- cards
- blocks (calendar events)
- feedback + review queue/results
- users/groups/memberships/memberProfiles
- settings (review templates, permissions, integration stubs)

## Security model
- write endpoints enforce role policy via middleware
- non-owner write denied by default

## Print path
- Build DTO from events/tasks/conflicts/member
- Render HTML template
- Optional PDF via Playwright

## Integration philosophy
- BS.OS is system of record
- external systems are adapters (read-first)
