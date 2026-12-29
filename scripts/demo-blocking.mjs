// Terminal 1: npm run dev      Terminal 2: npm run demo:block
// Chama /health a cada 50 ms durante um relatório pesado e mostra a pior espera.
// Calls /health every 50 ms while a heavy report runs, and prints the worst wait.
const base = process.env.BASE_URL ?? 'http://localhost:3000';
const calls = 1_000_000;

async function measure(route) {
  let running = true;
  let worst = 0;
  let answered = 0;
  const report = fetch(`${base}${route}?calls=${calls}`).then(async (res) => {
    if (!res.ok) throw new Error(`${route} respondeu / answered ${res.status}. (tarefa / task 1.2)`);
    await res.json();
  });
  const done = report.finally(() => (running = false));
  done.catch(() => {});
  while (running) {
    const start = performance.now();
    await fetch(`${base}/health`);
    worst = Math.max(worst, performance.now() - start);
    answered++;
    await new Promise((r) => setTimeout(r, 50));
  }
  await done;
  console.log(`${route.padEnd(26)} pior espera / worst wait: ${worst.toFixed(0).padStart(5)} ms   respostas / answers: ${answered}`);
}

try {
  await measure('/reports/quality-blocking');
  await measure('/reports/quality');
} catch (error) {
  console.error(error.cause?.code === 'ECONNREFUSED' ? 'Ligue a API antes / Start the API first: npm run dev' : error.message);
  process.exitCode = 1;
}
