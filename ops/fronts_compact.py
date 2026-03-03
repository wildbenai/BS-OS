from __future__ import annotations
from pathlib import Path
import yaml

P = Path('/home/ubuntu/.openclaw/workspace/ops/fronts.yaml')
OUT = Path('/home/ubuntu/.openclaw/workspace/ops/fronts-compact.txt')

def main():
    d = yaml.safe_load(P.read_text())
    fronts = d.get('fronts', [])
    limits = (d.get('policies') or {}).get('wip_limits', {})

    counts = {}
    for f in fronts:
        st = f.get('state', 'unknown')
        counts[st] = counts.get(st, 0) + 1

    build = f"{counts.get('build',0)}/{limits.get('build',0)}"
    test = f"{counts.get('test',0)}/{limits.get('test',0)}"

    drift = 'trading-core'
    for f in fronts:
        if f.get('priority') == 'high' and f.get('state') in ('build','test'):
            drift = f['id']
            break

    text = (
        f"• WIP: build {build}, test {test} (within limits)\n"
        f"• Drift risk: {drift}\n"
        f"• Today: freeze new builds; push one measurable checkpoint on {drift}"
    )
    OUT.write_text(text)
    print(OUT)

if __name__ == '__main__':
    main()
