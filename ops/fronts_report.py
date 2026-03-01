from __future__ import annotations

from pathlib import Path
import yaml

P = Path('/home/ubuntu/.openclaw/workspace/ops/fronts.yaml')
OUT = Path('/home/ubuntu/.openclaw/workspace/ops/fronts-report.md')


def main():
    d = yaml.safe_load(P.read_text())
    fronts = d.get('fronts', [])
    pol = d.get('policies', {})

    lines = ['# Front Portfolio Report', '']
    lines.append('## WIP Status')

    counts = {}
    for f in fronts:
        st = f.get('state', 'unknown')
        counts[st] = counts.get(st, 0) + 1

    for st, c in sorted(counts.items()):
        lines.append(f'- {st}: {c}')

    limits = (pol.get('wip_limits') or {})
    lines.append('')
    lines.append('## Limit Checks')
    for st, limit in limits.items():
        c = counts.get(st, 0)
        ok = 'OK' if c <= limit else 'BREACH'
        lines.append(f'- {st}: {c}/{limit} → {ok}')

    lines.append('')
    lines.append('## Fronts')
    for f in fronts:
        lines.append(f"- [{f.get('health','?')}] {f['id']} ({f.get('state')}, {f.get('priority')})")
        lines.append(f"  - objective: {f.get('objective')}")
        lines.append(f"  - checkpoint: {f.get('next_checkpoint')}")
        lines.append(f"  - kill: {f.get('kill_criteria')}")

    OUT.write_text('\n'.join(lines) + '\n')
    print(OUT)
    print('\n'.join(lines))


if __name__ == '__main__':
    main()
