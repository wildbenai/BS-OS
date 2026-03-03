# Browser Operator v2 — Decision Matrix

Use this matrix to decide whether an action in Decision OS should be automated by browser-operator-v2 or handled by direct API/service calls.

## Matrix

| Scenario | Reliability Need | UI Dependency | Suggested Path | Notes |
|---|---:|---:|---|---|
| Smoke test app load + tabs render | High | High | Browser operator | Validates user-visible baseline quickly |
| Create card / move lane / edit card | High | Medium | API first, browser confirm | API is faster and deterministic; run one UI confirmation flow |
| Today cap enforcement (max 5) | Critical | Medium | API + UI assertion | Enforce in backend, verify blocked move/create in UI |
| Calendar block CRUD | High | Low-Medium | API first | Reserve browser for final happy-path e2e |
| Feedback capture controls | Medium | High | Browser operator | Interaction semantics (buttons + note) best verified in UI |
| Bulk setup/seed data | High | None | Direct file/API seed | Keep browser out of high-volume setup |
| Regression check after CSS/layout changes | Medium | High | Browser operator screenshot pass | Compare visual snapshots manually |
| Incident triage in prod-like env | Medium | High | Browser operator + console logs | Pair with network/console capture |

## Recommendation Rules

1. **Business rules belong in API** (Today cap, required fields, validation).
2. **User affordances belong in browser checks** (tabs, controls, drag/drop behavior).
3. **Use browser automation for confidence, not all operations**.
4. **If flaky selector risk is high**, prefer API tests + one coarse UI smoke path.

## Minimal Acceptance for v0

- Browser test confirms tabs switch and core widgets render.
- API tests verify Today cap hard-stop at 5.
- One end-to-end path: create card -> move to Today -> capture feedback.
