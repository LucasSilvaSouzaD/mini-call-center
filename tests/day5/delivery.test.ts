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
  it('tem um estágio de build e um final menor | has a build stage and a smaller final stage', async () => {
    const file = await read('Dockerfile');
    expect(file.match(/^FROM /gim)?.length).toBeGreaterThanOrEqual(2);
    expect(file).toMatch(/COPY --from=/i);
  });

  it('copia o package.json antes do código, para aproveitar o cache | copies the package files before the source, to reuse the layer cache', async () => {
    const file = await read('Dockerfile');
    const install = file.search(/npm ci/);
    const source = file.search(/COPY .*\bsrc\b/);
    expect(install).toBeGreaterThan(-1);
    expect(source).toBeGreaterThan(install);
  });

  it('não roda como root e inicia o node direto | does not run as root and starts node directly', async () => {
    const file = await read('Dockerfile');
    expect(file).toMatch(/^USER (?!root)/im);
    expect(file).toMatch(/^CMD \["node"/im);
  });
});

describe('5.4 docker compose', () => {
  it('tem a api e o worker, esperando o banco ficar saudável | has the api and the worker, waiting for a healthy database', async () => {
    const file = await read('docker-compose.yml');
    expect(file).toMatch(/^ {2}api:/m);
    expect(file).toMatch(/^ {2}worker:/m);
    expect(file).toMatch(/service_healthy/);
  });
});

describe('5.5 continuous integration', () => {
  it('instala, confere os tipos e testa em todo pull request | installs, checks types and tests on every pull request', async () => {
    const file = await read('.github/workflows/ci.yml');
    expect(file).toMatch(/pull_request/);
    expect(file).toMatch(/npm ci/);
    expect(file).toMatch(/npm run typecheck/);
    expect(file).toMatch(/npm test|npm run test/);
    expect(file).toMatch(/postgres/);
    expect(file).toMatch(/redis/);
  });
});
