// `npm run mobile`: the dev server, reachable from a phone on the tailnet over HTTPS.
// Starts `tailscale serve` in front of Vite, prints the address to open, and turns the serve off
// again when you stop the script (Ctrl+C). If the window was closed instead, `npm run mobile:stop`
// turns it off. Run directly by Node, which strips the types.
import { spawn, spawnSync } from 'node:child_process';

const PORT = 5173;

interface TailscaleStatus {
  Self?: { DNSName?: string };
}

function tailscale(args: string[]): { ok: boolean; output: string } {
  const result = spawnSync('tailscale', args, { encoding: 'utf8' });
  return { ok: result.status === 0, output: `${result.stdout ?? ''}${result.stderr ?? ''}`.trim() };
}

function machineAddress(): string | null {
  const status = tailscale(['status', '--json']);
  if (!status.ok) return null;
  const name = (JSON.parse(status.output) as TailscaleStatus).Self?.DNSName;
  return name ? `https://${name.replace(/\.$/, '')}` : null;
}

let stopped = false;
function stopServe(): void {
  if (stopped) return;
  stopped = true;
  const off = tailscale(['serve', '--https=443', 'off']);
  console.log(off.ok ? '\nTailscale serve stopped.' : `\nCouldn't stop tailscale serve: ${off.output}`);
}

const serve = tailscale(['serve', '--bg', String(PORT)]);
if (!serve.ok) {
  console.error(`tailscale serve failed (is Tailscale installed and running?):\n${serve.output}`);
  process.exit(1);
}
console.log(`\nOpen on your phone: ${machineAddress() ?? '(your machine\'s tailnet address)'}\n`);

const vite = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--port', String(PORT), '--strictPort'], { stdio: 'inherit' });
vite.on('exit', (code) => {
  stopServe();
  process.exit(code ?? 0);
});
// Ctrl+C reaches Vite too; this just makes sure the serve is turned off on the way out.
for (const signal of ['SIGINT', 'SIGTERM'] as const) process.on(signal, stopServe);
process.on('exit', stopServe);
