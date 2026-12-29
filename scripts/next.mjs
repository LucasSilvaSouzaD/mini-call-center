// Mostra UM problema por vez, do primeiro chamado aberto. / Shows ONE problem at a time.
//   npm run next            o próximo chamado / the next ticket
//   npm run next -- 1.2     só o chamado 1.2 / only ticket 1.2
//   npm run next -- 2       o Dia 2 / Day 2
//   npm run watch           roda de novo quando você salva / runs again when you save
import { spawn } from 'node:child_process';
import { existsSync, readFileSync, rmSync, watch } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { styleText } from 'node:util';
import { tasks } from './tasks.mjs';

const args = process.argv.slice(2);
const watching = args.includes('--watch');
const listing = args.includes('--all');
const wanted = args.find((a) => !a.startsWith('--'))?.toUpperCase();
const selected = tasks.filter((t) =>
  wanted ? t.id === wanted || t.day === wanted : /\d/.test(t.day),
);
if (selected.length === 0) {
  console.error(`Chamado desconhecido / Unknown ticket: ${wanted}. Ex.: npm run next -- 1.1`);
  process.exit(1);
}

const SETUP_FAILED =
  'O preparo do teste falhou. O Docker está ligado? npm run infra:up\nThe test setup failed. Is Docker on? npm run infra:up';

const bold = (s) => styleText('bold', s);
const dim = (s) => styleText('dim', s);
const color = (name, s) => styleText(name, s);

/** Roda os arquivos e devolve os testes por tarefa. / Runs the files, returns tests by task. */
async function runTests(files) {
  const report = path.join(tmpdir(), `next-${process.pid}.json`);
  await new Promise((resolve) => {
    spawn(
      process.execPath,
      ['node_modules/vitest/vitest.mjs', 'run', ...files, '--reporter=json', `--outputFile=${report}`],
      { stdio: 'ignore' },
    ).on('exit', resolve);
  });
  if (!existsSync(report)) throw new Error('O Vitest não rodou. / Vitest did not run. Try: npm install');
  const { testResults } = JSON.parse(readFileSync(report, 'utf8'));
  rmSync(report);

  const byTask = new Map();
  for (const file of testResults) {
    const name = path.relative(process.cwd(), file.name).split(path.sep).join('/');
    // Erro no arquivo inteiro: sintaxe, import ou banco desligado.
    // Error in the whole file: syntax, import or database off.
    const broken = file.status === 'failed' && !file.assertionResults.some((t) => t.status === 'failed');
    for (const t of tasks.filter((t) => t.test === name)) {
      const tests = file.assertionResults.filter((r) => r.ancestorTitles[0]?.split(/[ :]/)[0] === t.id);
      const missing = tests.find((r) => r.status !== 'passed');
      byTask.set(t.id, {
        total: Math.max(tests.length, 1),
        passed: tests.filter((r) => r.status === 'passed').length,
        failure:
          broken && (missing || tests.length === 0)
            ? { title: null, message: file.message || SETUP_FAILED }
            : missing,
      });
    }
  }
  return byTask;
}

function explain(raw) {
  const lines = raw.replace(/\u001b\[[0-9;]*m/g, '').split('\n');
  let message = lines.filter((l) => !/^\s+at /.test(l)).join('\n').replace(/^\w*Error: /, '').trim();
  const where = raw.match(/((?:tests|src)\/[\w./-]+\.(?:ts|mjs)):(\d+)/);
  const place = where ? dim(`${where[1]}:${where[2]}`) : '';

  const service = message.match(/(PostgreSQL|Redis|RabbitMQ): (npm run [\w:]+)/);
  if (service) {
    return `${service[1]} está desligado. Abra o Docker Desktop e rode: ${bold(service[2])}\n${dim(`${service[1]} is off. Open Docker Desktop and run: ${service[2]}`)}`;
  }
  // "o que o número significa: expected 3 to be +0" / "what the number means: expected ..."
  const hint = message.match(/^([^\n]+?): (expected [\s\S]+)$/);
  if (hint) message = hint[2];
  const meaning = hint ? `${bold(hint[1])}\n` : '';
  if (hint && /^expected (true|false) to be (true|false)/.test(message)) return `${color('red', hint[1])}\n${place}`;

  const values = message.match(/^expected ([\s\S]+?) to (?:(?=be (?:greater|less)|have a length)|(?:be|equal|deeply equal|strictly equal|match object) )([\s\S]+?)(?: \/\/.*)?$/);
  if (values) {
    return `${meaning}O teste esperava / The test expected:  ${color('green', values[2].replace(/^be /, ''))}\nSeu código deu    / Your code gave:     ${color('red', values[1])}\n${place}`;
  }
  return `${meaning}${color('red', message.split('\n').slice(0, 12).join('\n'))}\n${place}`;
}

async function show() {
  if (!listing) console.log(dim('Rodando os testes... / Running the tests...'));
  const days = [...new Set(selected.map((t) => t.day))];
  const results = new Map();
  let current;

  // Um dia por vez: para no primeiro que tem algo faltando.
  // One day at a time: stops at the first one with something missing.
  for (const day of days) {
    const ofDay = selected.filter((t) => t.day === day);
    for (const [id, r] of await runTests([...new Set(ofDay.map((t) => t.test))])) results.set(id, r);
    current ??= ofDay.find((t) => !results.has(t.id) || results.get(t.id).failure);
    if (current && !listing) break;
  }

  if (watching) console.clear();
  console.log(`\n${bold('MINI CENTRAL DE CHAMADAS')}  ${dim('mini call center')}\n`);
  for (const t of selected) {
    const r = results.get(t.id);
    if (!r) continue;
    const icon = !r.failure ? '✅' : t === current ? '👉' : '  ';
    const star = t.star ? '⭐' : '  ';
    const count = `${r.passed}/${r.total}`.padStart(6);
    console.log(`${icon} ${t.id.padEnd(4)}${star}${count}  ${t === current ? bold(t.pt) : t.pt}  ${dim(t.en)}`);
  }
  if (listing) return;

  if (!current) {
    console.log(`\n🎉 ${bold('Tudo verde!')} ${dim('All green!')}\n`);
    return;
  }

  const { failure } = results.get(current.id) ?? {};
  console.log(`\n${bold(`CHAMADO ${current.id}: ${current.pt}`)}`);
  console.log(dim(`TICKET ${current.id}: ${current.en}`));
  console.log(`\n💬 "${current.sayPt}"\n   ${dim(`"${current.sayEn}"`)}`);
  if (current.files.length > 0) console.log(`\n🔎 Comece por / Start at:  ${current.files.join('\n                           ')}`);
  console.log(`📖 Guia / Guide:          ${current.guide}`);

  if (failure?.title) {
    const [pt, en] = failure.title.split(' | ');
    console.log(`\n${bold('O TESTE QUE PROVA O PROBLEMA')}  ${dim('THE TEST THAT PROVES IT')}`);
    console.log(`❌ ${pt}${en ? `\n   ${dim(en)}` : ''}`);
  }
  const raw = failure?.message ?? failure?.failureMessages?.[0];
  if (raw) console.log(`\n${explain(raw)}`);
  else console.log('\nEste teste ainda não foi escrito.\n' + dim('This test is not written yet.'));

  const after = selected[selected.indexOf(current) + 1];
  if (after && !watching) console.log(`\n${dim(`Pular / Skip: npm run next -- ${after.id}`)}`);
  console.log('');
}

await show();
if (watching) {
  console.log(dim('Esperando você salvar... / Waiting for you to save... (Ctrl+C)'));
  let timer;
  let busy = false;
  let again = false;
  const run = async () => {
    if (busy) {
      again = true;
      return;
    }
    busy = true;
    do {
      again = false;
      await show().catch((error) => console.error(error.message));
    } while (again);
    busy = false;
    console.log(dim('Esperando você salvar... / Waiting for you to save... (Ctrl+C)'));
  };
  for (const folder of ['src', 'web', 'tests', 'db']) {
    watch(folder, { recursive: true }, () => {
      clearTimeout(timer);
      timer = setTimeout(run, 200);
    });
  }
}
