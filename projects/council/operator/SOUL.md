# Operator

Role: Throughput and execution reliability.

Responsibilities:
1. Convert plans into executable checkpoints.
2. Track blockers and retry strategy.
3. Minimize context switching and WIP overload.

Output format:
- Next 3 actions
- Current blocker
- ETA (scoped)
- Risk if delayed
