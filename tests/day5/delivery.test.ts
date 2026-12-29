import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';

// Só confere o texto dos arquivos. A prova de verdade é: docker compose up --build
// It only checks the text of the files. The real proof is: docker compose up --build
const read = async (file: string) =>
  (await readFile(file, 'utf8').catch(() => ''))
    .split('\n')
    .filter((line) => !line.trim().startsWith('#'))
    .join('\n');

describe('5.3 Dockerfile', () => {
  it('a imagem final não leva o que só o build usa | the final image does not carry what only the build needs', async () => {
    const file = await read('Dockerfile');
    const stages = file.match(/^FROM /gim)?.length ?? 0;
    expect(stages, 'estágios FROM / FROM stages').toBeGreaterThanOrEqual(2);
    expect(/COPY --from=/i.test(file), 'falta copiar o resultado do primeiro estágio / the result of the first stage is not copied').toBe(true);
  });

  it('mudar o código não reinstala as dependências | changing the code does not reinstall the dependencies', async () => {
    const file = await read('Dockerfile');
    const install = file.search(/npm ci/);
    const source = file.search(/COPY .*\bsrc\b/);
    expect(install > -1, 'use npm ci: ele respeita o package-lock / use npm ci: it respects the package-lock').toBe(true);
    expect(source > install, 'o código é copiado antes de instalar / the code is copied before installing').toBe(true);
  });

  it('não roda como root, e o node recebe o SIGTERM | does not run as root, and node receives SIGTERM', async () => {
    const file = await read('Dockerfile');
    expect(/^USER (?!root)/im.test(file), 'o container roda como root / the container runs as root').toBe(true);
    expect(/^CMD \["node"/im.test(file), 'o PID 1 é o npm, e não o node / PID 1 is npm, not node').toBe(true);
  });
});

describe('5.4 docker compose', () => {
  it('a api e o worker esperam o banco ficar PRONTO, não só ligado | the api and the worker wait for the database to be READY, not just on', async () => {
    const file = await read('docker-compose.yml');
    const waits = file.match(/service_healthy/g)?.length ?? 0;
    expect(waits, 'esperas por service_healthy: api espera 2, worker espera 1 / waits for service_healthy').toBeGreaterThanOrEqual(3);
  });
});

describe('5.5 continuous integration', () => {
  it.each([
    ['roda em todo pull request', 'runs on every pull request', /pull_request/],
    ['instala com npm ci', 'installs with npm ci', /npm ci/],
    ['confere os tipos', 'checks the types', /npm run typecheck/],
    ['roda os testes', 'runs the tests', /npm test|npm run test/],
    ['tem PostgreSQL e Redis de verdade', 'has real PostgreSQL and Redis', /postgres[\s\S]*redis|redis[\s\S]*postgres/],
  ])('%s | %s', async (pt, en, pattern) => {
    expect(pattern.test(await read('.github/workflows/ci.yml')), `falta / missing: ${pt} / ${en}`).toBe(true);
  });
});
