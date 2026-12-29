// Os padrões já combinam com o docker-compose.yml.
// The defaults already match docker-compose.yml.
export const config = {
  port: Number(process.env.PORT ?? 3000),
  databaseUrl:
    process.env.DATABASE_URL ?? 'postgres://callcenter:callcenter@localhost:5434/callcenter',
  redisUrl: process.env.REDIS_URL ?? 'redis://localhost:6380',
  rabbitUrl: process.env.RABBIT_URL ?? 'amqp://guest:guest@localhost:5674',
};
