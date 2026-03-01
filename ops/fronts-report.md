# Front Portfolio Report

## WIP Status
- build: 2
- stabilize: 1
- test: 1

## Limit Checks
- build: 2/3 → OK
- test: 1/3 → OK

## Fronts
- [yellow] trading-core (build, high)
  - objective: Run 7-day paper campaign with evidence-based gates.
  - checkpoint: daily 08:00 AEST digest
  - kill: No gate progress after 5 trading days
- [yellow] trading-hi (test, medium)
  - objective: Validate high-intensity model with guardrails.
  - checkpoint: daily watchdog + weekly slippage review
  - kill: Persistent spread/volume skips with no fills for 1 week
- [yellow] gmail-ai-reply (stabilize, high)
  - objective: Maintain draft-quality and resolver-first context reliability.
  - checkpoint: daily loop health + weekly quality sample
  - kill: Repeated failures or low-confidence draft quality
- [yellow] rag-lifeos (build, high)
  - objective: Complete quality pass and maintain resolver-first retrieval.
  - checkpoint: weekly eval benchmark
  - kill: Regression on retrieval quality metrics
