# RAG/LLM Routing Policy (v1)

This file explains how `router.yaml` should be used.

## Objectives
- Keep recurring cost low
- Preserve quality on high-stakes tasks
- Avoid spending premium tokens on low-value transforms

## Tiering
- **Tier 0:** Local embeddings (`local-hash`) for retrieval indexing
- **Tier 1:** Local LLM (Ollama, 8B quantized) for repetitive/low-risk tasks
- **Tier 2:** Fast API model (Haiku-class) for standard drafting/synthesis
- **Tier 3:** Premium API model for strategy, ambiguity, and sensitive operations

## Budget Behavior
- **Soft cap ($120/mo):** shift medium tasks from API-fast to local when acceptable
- **Hard cap ($200/mo):** block premium calls unless user explicitly overrides

## Escalation Rules
- Escalate one tier when confidence is low
- Escalate when user dissatisfaction repeats
- Escalate when facts must be verified or risk is high

## Suggested Implementation Hook
- Classify each task into `task_type`
- Read `router.yaml`
- Select provider by priority + budget state + confidence
- Log event to `rag/router-usage.jsonl`

## First Iteration Plan
1. Add `task_type` classifier in assistant runtime glue code
2. Start with conservative confidence thresholds
3. Review weekly usage logs and adjust thresholds
