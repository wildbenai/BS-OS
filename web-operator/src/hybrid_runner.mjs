import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';

const ROOT = process.cwd();
const LOG = path.join(ROOT, 'logs', 'hybrid-last.json');

function run(cmd, args, env = {}) {
  return new Promise((resolve) => {
    const p = spawn(cmd, args, { stdio: 'pipe', env: { ...process.env, ...env } });
    let out = '';
    let err = '';
    p.stdout.on('data', d => out += d.toString());
    p.stderr.on('data', d => err += d.toString());
    p.on('close', code => resolve({ code, out, err }));
  });
}

async function main() {
  const task = process.argv[2] || './tasks/amazon-white-ankle-socks-cart.json';

  // 1) Try autonomous/headless first
  const headless = await run('node', ['src/operator.mjs', '--task', task]);
  if (headless.code === 0 && headless.out.includes('TASK_OK')) {
    fs.writeFileSync(LOG, JSON.stringify({ mode: 'autonomous', ok: true, output: headless.out }, null, 2));
    console.log('HYBRID_OK_AUTONOMOUS');
    return;
  }

  // 2) Try resilient amazon smart flow if relevant
  if (task.includes('amazon')) {
    const smart = await run('node', ['src/amazon_smart_cart.mjs']);
    if (smart.out.includes('CHECKPOINT_REQUIRED:payment_submit')) {
      fs.writeFileSync(LOG, JSON.stringify({ mode: 'autonomous-smart', ok: true, output: smart.out, err: smart.err }, null, 2));
      console.log('HYBRID_OK_AUTONOMOUS_SMART');
      return;
    }

    // 2b) Try Stagehand operator flow if API key exists
    if (process.env.OPENAI_API_KEY) {
      const sh = await run('node', ['src/stagehand_amazon.mjs']);
      if (sh.out.includes('CHECKPOINT_REQUIRED:payment_submit')) {
        fs.writeFileSync(LOG, JSON.stringify({ mode: 'autonomous-stagehand', ok: true, output: sh.out, err: sh.err }, null, 2));
        console.log('HYBRID_OK_AUTONOMOUS_STAGEHAND');
        return;
      }
    }
  }

  // 3) Escalate to interactive/browser-relay mode
  const reason = (headless.err || headless.out || '').slice(0, 4000);
  fs.writeFileSync(LOG, JSON.stringify({
    mode: 'interactive-required',
    ok: false,
    reason,
    action: 'Attach Chrome tab with OpenClaw Browser Relay and re-run task manually.'
  }, null, 2));

  console.log('HYBRID_ESCALATE_INTERACTIVE');
  console.log('Reason:', reason.split('\n')[0]);
}

main();
