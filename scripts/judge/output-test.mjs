// Run: node scripts/judge/output-test.mjs public/pyodide-worker.mjs "$PWD/public/pyodide/"
// Runs public/pyodide-worker.mjs in Node with the real Pyodide and checks the captured output.
import { pathToFileURL } from "node:url";
const workerPath = process.argv[2], indexURL = process.argv[3];
const msgs = [];
let waiting = null;
globalThis.self = { postMessage: (m) => { msgs.push(m); if (waiting && (m.type === "done" || m.type === "ready" || m.type === "fatal")) { const w = waiting; waiting = null; w(m); } } };
await import(pathToFileURL(workerPath).href);
const send = (m) => new Promise((res) => { waiting = res; self.onmessage({ data: m }); });
const ready = await send({ type: "init", indexURL });
if (ready.type !== "ready") { console.log("init failed", ready); process.exit(1); }
let id = 0;
async function judge(code, stdin) {
  const my = ++id; msgs.length = 0;
  const done = await send({ type: "run", id: my, code, stdin, maxOutput: 4_000_000 });
  // what the runner sees: stdout messages that arrived BEFORE "done"
  const idx = msgs.indexOf(done);
  return { out: msgs.slice(0, idx).filter((m) => m.type === "stdout" && m.id === my).map((m) => m.text).join(""), done };
}
const cases = [
  ["print with end=' ' (no final newline)", "n = int(input())\nfor i in range(1, n + 1):\n    print(i, end=' ')", "5\n", "1 2 3 4 5"],
  ["sys.stdout.write without newline", "import sys\nsys.stdout.write(str(sum(map(int, input().split()))))", "2 3\n", "5"],
  ["print(..., end='')", "print('Yes', end='')", "", "Yes"],
  ["normal print", "print(42)", "", "42"],
  ["Cyrillic + emoji output", "print('Ответ: ✓ 🎉', end='')", "", "Ответ: ✓ 🎉"],
  ["output before an error is kept", "print('partial', end='')\nraise ValueError('x')", "", "partial"],
  ["big output without final newline", "print(' '.join(map(str, range(20000))), end='')", "", null],
];
let bad = 0;
for (const [name, code, stdin, expect] of cases) {
  const { out } = await judge(code, stdin);
  const ok = expect === null ? out.trim().split(/\s+/).length === 20000 : out.trim() === expect;
  if (!ok) bad++;
  console.log(`${ok ? "✓" : "✗"} ${name.padEnd(40)} got ${JSON.stringify(out.slice(0, 40))}`);
}
console.log(bad ? `\n${bad} failed` : "\nall outputs captured correctly");
process.exit(bad ? 1 : 0);
