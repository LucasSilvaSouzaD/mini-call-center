import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { Redis } from 'ioredis';
import { config } from './config.js';
import { LiveCalls, onCallEvent } from './realtime/live-calls.js';

// PRONTO. Um servidor pequeno para a página ao vivo: npm run demo:live, e abra localhost:3001
// GIVEN. A tiny server for the live page: npm run demo:live, then open localhost:3001
const port = Number(process.env.LIVE_PORT ?? 3001);
const page = await readFile('public/live.html');
const server = createServer((_req, res) => {
  res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }).end(page);
});
const live = new LiveCalls(server);
const subscriber = new Redis(config.redisUrl);
await onCallEvent(subscriber, (event) => live.broadcast(event));
server.listen(port, () => console.log(`Página ao vivo / Live page: http://localhost:${port}`));

async function shutdown(): Promise<void> {
  subscriber.disconnect();
  await live.close();
  server.close();
}
process.once('SIGTERM', shutdown);
process.once('SIGINT', shutdown);
