import express from 'express';
import { SimpleCalls } from './application/simple-calls.js';
import { config } from './config.js';
import { createApp } from './http/app.js';

// A API sem Docker: nada de banco nem fila, e ninguém disca. Basta para o Dia 1.
// The API without Docker: no database, no queue, and nobody dials. Enough for Day 1.
const app = createApp({ calls: new SimpleCalls() });
app.use(express.static('public')); // a tela em React / the React screen

const server = app.listen(config.port, () => {
  console.log(`API em memória e tela / in-memory API and screen: http://localhost:${config.port}`);
});
process.once('SIGTERM', () => server.close());
process.once('SIGINT', () => server.close());
