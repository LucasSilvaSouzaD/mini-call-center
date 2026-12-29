// A lista de tarefas, na ordem. / The list of tasks, in order.
const g = {
  1: 'docs/dia-1-node.md',
  2: 'docs/dia-2-oop.md',
  3: 'docs/dia-3-postgresql.md',
  4: 'docs/dia-4-redis-bull.md',
  5: 'docs/dia-5-testes-docker.md',
  A: 'docs/extras-websocket-rabbitmq.md',
  B: 'docs/extras-websocket-rabbitmq.md',
};

const task = (id, star, pt, en, test, ...files) => ({ id, day: id[0], star, pt, en, test, files, guide: g[id[0]] });

export const tasks = [
  task('1.1', true, 'API: criar e consultar chamadas', 'API: create and read calls', 'tests/day1/1-api.test.ts', 'src/application/simple-calls.ts', 'src/http/app.ts'),
  task('1.2', true, 'Relatório de qualidade sem travar a API', 'Quality report without blocking the API', 'tests/day1/2-quality-report.test.ts', 'src/reports/quality-worker.mjs', 'src/reports/quality-in-worker.ts', 'src/http/app.ts'),
  task('1.3', true, 'Histórico de chamadas em lotes', 'Call history in batches', 'tests/day1/3-call-history.test.ts', 'src/history/call-history.ts'),
  task('1.4', false, 'Linhas limitadas e tempo máximo de toque', 'Limited lines and maximum ringing time', 'tests/day1/4-lines-and-timeout.test.ts', 'src/campaigns/run-with-lines.ts', 'src/dialer/with-timeout.ts'),
  task('1.5', false, 'Importar uma campanha em CSV', 'Import a CSV campaign', 'tests/day1/5-campaign.test.ts', 'src/campaigns/import-csv.ts', 'src/http/app.ts'),
  task('2.1', true, 'A chamada e suas regras', 'The call and its rules', 'tests/day2/1-call.test.ts', 'src/domain/call.ts'),
  task('2.2', true, 'Repositório em memória', 'In-memory repository', 'tests/day2/2-repository.test.ts', 'src/infra/in-memory-call-repository.ts'),
  task('2.3', true, 'Escolher o atendente', 'Choose the agent', 'tests/day2/3-patterns.test.ts', 'src/domain/agent-selector.ts'),
  task('2.4', true, 'Avisos do que aconteceu com a chamada', 'Announcing what happened to the call', 'tests/day2/3-patterns.test.ts', 'src/domain/call-events.ts'),
  task('2.5', false, 'Conversar com a operadora antiga', 'Talk to the old telephony company', 'tests/day2/3-patterns.test.ts', 'src/infra/legacy-trunk-adapter.ts'),
  task('2.6', true, 'Juntar tudo em "criar uma chamada"', 'Put it together in "create a call"', 'tests/day2/4-call-service.test.ts', 'src/application/call-service.ts'),
  task('3.1', true, 'Guardar as chamadas no PostgreSQL', 'Store the calls in PostgreSQL', 'tests/day3/1-repository.test.ts', 'src/infra/postgres-call-repository.ts'),
  task('3.2', true, 'Consultas do painel', 'Dashboard queries', 'tests/day3/2-queries.test.ts', 'src/infra/call-queries.ts'),
  task('3.3', false, 'Tudo ou nada: transação', 'All or nothing: transaction', 'tests/day3/2-queries.test.ts', 'src/infra/call-queries.ts'),
  task('3.4', false, 'Dois discadores, nenhuma ligação repetida', 'Two dialers, no repeated call', 'tests/day3/2-queries.test.ts', 'src/infra/call-queries.ts'),
  task('3.5', true, 'Índices para 100 mil chamadas', 'Indexes for 100,000 calls', 'tests/day3/3-indexes.test.ts', 'db/migrations/002_indexes.sql'),
  task('3.6', false, 'Exportar o relatório grande', 'Export the big report', 'tests/day3/4-export.test.ts', 'src/infra/export-calls.ts'),
  task('4.1', true, 'O discador', 'The dialer', 'tests/day4/1-dialer.test.ts', 'src/dialer/dial-processor.ts'),
  task('4.2', true, 'A fila de chamadas', 'The call queue', 'tests/day4/1-dialer.test.ts', 'src/dialer/dial-queue.ts'),
  task('4.3', false, 'Resumo do painel com cache', 'Dashboard summary with cache', 'tests/day4/3-cache.test.ts', 'src/infra/summary-cache.ts', 'src/http/app.ts'),
  task('5.1', true, 'Testes da regra de horário', 'Tests for the calling hours', 'tests/day5/dial-window.test.ts', 'tests/day5/dial-window.test.ts'),
  task('5.2', true, 'A central inteira funcionando', 'The whole call center working', 'tests/day5/acceptance.test.ts'),
  task('5.3', true, 'Dockerfile', 'Dockerfile', 'tests/day5/delivery.test.ts', 'Dockerfile'),
  task('5.4', false, 'API e discador no Docker Compose', 'API and dialer in Docker Compose', 'tests/day5/delivery.test.ts', 'docker-compose.yml'),
  task('5.5', false, 'Testes automáticos no GitHub', 'Automatic tests on GitHub', 'tests/day5/delivery.test.ts', '.github/workflows/ci.yml'),
  task('A.1', false, 'Painel ao vivo com WebSocket', 'Live dashboard with WebSocket', 'tests/extras/websocket.test.ts', 'src/realtime/live-calls.ts'),
  task('A.2', false, 'Do discador até o painel, com Redis', 'From the dialer to the dashboard, with Redis', 'tests/extras/websocket.test.ts', 'src/realtime/live-calls.ts'),
  task('B', false, 'Chamada encerrada, com RabbitMQ', 'Call finished, with RabbitMQ', 'tests/extras/rabbitmq.test.ts', 'src/messaging/call-finished.ts'),
];
