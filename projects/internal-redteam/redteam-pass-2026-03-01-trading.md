# Red Team Pass — Trading Stack (2026-03-01)

## Scope
- `trading/` (mean-reversion, daily bars, paper)
- `trading-hi/` (higher-intensity, minute bars, paper)
- Shared Alpaca paper execution

## Verdict
**GO_WITH_LIMITS**

Rationale: architecture is safe enough for paper experimentation, but data quality and execution realism are still the dominant risk. Run campaign, do not promote to live yet.

---

## 1) Top 3 Failure Modes

1. **Execution realism gap**
   - Paper fills and latency do not match live behavior, especially in high-intensity paths.

2. **Signal fragility from short sample windows**
   - Recent backtest outcomes may reflect favorable regime rather than persistent edge.

3. **Operational drift (cron + config + silent failures)**
   - Multiple scheduled loops can fail silently or overlap without immediate visibility.

---

## 2) Earliest Warning Signals

1. **Execution gap signs**
   - Rising discrepancy between expected entry and observed fill prices.
   - Frequent fills at prices unlikely in real live conditions.

2. **Edge degradation signs**
   - Rolling 20-trade expectancy drops below zero.
   - Win rate declines with no corresponding risk reduction.

3. **Ops drift signs**
   - Missing cycle logs within expected cron windows.
   - Error events cluster in `audit.jsonl` without alerting.

---

## 3) Cheapest Mitigations

1. **Tighten realism assumptions now**
   - Increase modeled slippage for high-intensity path.
   - Restrict strategy windows and symbol set further for consistency.

2. **Define hard campaign gates**
   - Minimum sample size threshold before interpretation.
   - Mandatory drawdown/expectancy pass to continue.

3. **Add watchdog checks**
   - Daily heartbeat report from logs (cycles, errors, submissions).
   - Trigger alert if no cycle output in >2 cron intervals.

---

## 4) Decision

- **GO_WITH_LIMITS** for paper campaigns this week.
- **NO_GO** for live capital until all are true:
  1) stable campaign metrics over minimum sample,
  2) no unresolved operational alerts,
  3) execution assumptions stress-tested against stricter slippage model.

## Immediate next actions
1. Add campaign pass/fail gates doc + auto-check script.
2. Add daily watchdog summary from both `trading/` and `trading-hi/` logs.
3. Re-run backtests with stricter slippage assumptions and compare rank stability.
