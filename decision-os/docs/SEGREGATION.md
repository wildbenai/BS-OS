# Segregation Rule

- `sailing-dashboard` remains sailing/weather/race app only.
- `decision-os` owns personal ops features (board/calendar/review/decision/feedback).
- No new Decision OS work should be implemented in `sailing-dashboard`.
- Existing experimental Decision OS code in `sailing-dashboard` should be migrated here, then removed from sailing-dashboard in a cleanup pass.
