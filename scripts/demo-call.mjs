// Cria uma chamada e acompanha até o fim. / Creates a call and follows it to the end.
//   npm run demo:call            uma chamada / one call
//   npm run demo:call -- 10      dez chamadas / ten calls
const base = process.env.BASE_URL ?? 'http://localhost:3000';
const amount = Number(process.argv[2] ?? 1);
const label = {
  queued: '⏳ na fila / queued',
  dialing: '📞 discando / dialing',
  answered: '✅ atendida / answered',
  failed: '❌ falhou / failed',
};

async function follow(n) {
  const to = `+55119${String(90_000_000 + n)}`;
  const res = await fetch(`${base}/calls`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ from: '1000', to }),
  });
  if (res.status !== 201) throw new Error(`POST /calls respondeu / answered ${res.status}. Veja o terminal da API / Check the API terminal`);
  const { id } = await res.json();

  let last = '';
  const end = Date.now() + 30_000;
  while (Date.now() < end) {
    const call = await (await fetch(`${base}/calls/${id}`)).json();
    const now = `${label[call.status]}  tentativas / attempts: ${call.attempts}`;
    if (now !== last) console.log(`${to}  ${now}${call.failureReason ? `  (${call.failureReason})` : ''}`);
    last = now;
    if (call.status === 'answered' || call.status === 'failed') return;
    await new Promise((r) => setTimeout(r, 100));
  }
  console.log(`${to}  ainda na fila: o discador está ligado? / still queued: is the dialer on?`);
}

try {
  await Promise.all(Array.from({ length: amount }, (_, n) => follow(n)));
} catch (error) {
  console.error(error.cause?.code === 'ECONNREFUSED' ? 'Ligue a API antes / Start the API first: npm run dev' : error.message);
  process.exitCode = 1;
}
