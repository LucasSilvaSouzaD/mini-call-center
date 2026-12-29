// Roda os SEUS testes contra o código correto e 5 cópias quebradas.
// Runs YOUR tests against the correct code and 5 broken copies.
import { spawnSync } from 'node:child_process';
import { readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const report = path.join(tmpdir(), `mutants-${process.pid}.json`);

function run(mutant) {
  spawnSync(
    process.execPath,
    ['node_modules/vitest/vitest.mjs', 'run', 'tests/day5/dial-window.test.ts', '--reporter=json', `--outputFile=${report}`],
    { env: { ...process.env, MUTANT: mutant ?? '' }, stdio: 'ignore' },
  );
  try {
    const result = JSON.parse(readFileSync(report, 'utf8'));
    return { passed: result.numPassedTests, failed: result.numFailedTests, ok: result.success };
  } finally {
    rmSync(report, { force: true });
  }
}

const baseline = run();
if (!baseline.ok || baseline.passed === 0) {
  console.log('Primeiro escreva testes que passam no código correto: npm run next -- 5.1\nFirst write tests that pass on the correct code.');
  process.exit(1);
}
console.log(`Código correto / Correct code: ${baseline.passed} testes passam / tests pass`);

let survived = 0;
for (const mutant of ['1', '2', '3', '4', '5']) {
  const caught = run(mutant).failed > 0;
  if (!caught) survived++;
  console.log(`${caught ? '✅ pega     / caught  ' : '❌ escapou  / SURVIVED'}  cópia / copy ${mutant}`);
}
console.log(survived ? `${survived} cópias quebradas passaram pelos seus testes. / broken copies got past your tests.` : 'Seus testes pegaram todas. / Your tests caught them all.');
process.exit(survived ? 1 : 0);
