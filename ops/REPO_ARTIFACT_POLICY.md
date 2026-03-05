# Repo Artifact Policy (Minimal Disruption)

## Goal
Keep repo clean, portable, and low-noise while preserving key reproducibility artifacts.

## Track in git
- Source code, docs, runbooks
- Schema/migration files
- Deterministic report templates and key summary markdown

## Ignore from git
- Runtime logs (`*.log`, `logs/`)
- Local profiles/sessions (`.profile/`, `.profile_fresh/`)
- Screenshots and transient QA captures (`reports/*.png`)
- Local exports/dumps unless explicitly curated (`decision-os/exports/*`)
- Temp state files and generated JSON cache snapshots

## Exception rule
If an artifact is needed for reproducibility/sign-off, move/copy it to a curated folder and commit intentionally.

## Review cadence
- Weekly hygiene pass in Keep/Kill/Test review.
