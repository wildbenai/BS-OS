# Rook Gate — New Front Admission

A new front can only be added when all checks pass:

1. Owner assigned (human/agent/process)
2. Health signal exists (watchdog/report/log)
3. Kill criterion exists
4. Next checkpoint scheduled
5. Downside summary written (top 3 risks)

Decision states:
- GO
- GO_WITH_LIMITS
- NO_GO

If NO_GO: do not spawn execution; add to backlog with unblock conditions.
