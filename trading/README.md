# Trading (Paper-First)

Autonomous paper-trading scaffold with:
- Alpaca paper execution adapter
- Polygon market data adapter
- Hard risk checks
- Kill switch
- JSONL audit log

## Safety defaults
- Paper mode only by default (`PAPER_ONLY=true`)
- No shorting unless enabled
- Position and daily-loss caps enforced before order submission

## Quick start
1. Copy env file:
   - `cp .env.example .env`
2. Fill API keys (Alpaca + Polygon)
3. Install deps:
   - `python3 -m venv .venv && source .venv/bin/activate`
   - `pip install -r requirements.txt`
4. Dry run (no orders):
   - `python runner.py --once --dry-run`
5. Paper order loop:
   - `python runner.py --interval 60`

## Kill switch
Create file `KILL_SWITCH` in `trading/` to halt all submissions.

## Notes
- This is not financial advice.
- Validate in paper mode with sufficient sample size before any live deployment.
