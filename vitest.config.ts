import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

// Só na chamado 5.1: MUTANT=1 troca o dial-window correto por uma cópia quebrada.
// Ticket 5.1 only: MUTANT=1 swaps the correct dial-window for a broken copy.
const mutant = process.env.MUTANT;

export default defineConfig({
  resolve: {
    alias: mutant
      ? [
          {
            find: /^.*\/domain\/dial-window\.js$/,
            replacement: fileURLToPath(new URL(`./mutants/dial-window.${mutant}.ts`, import.meta.url)),
          },
        ]
      : [],
  },
  test: {
    include: ['tests/**/*.test.{ts,tsx}'],
    // Os testes usam o mesmo banco de verdade, então roda um arquivo por vez.
    // The tests share one real database, so one file runs at a time.
    fileParallelism: false,
    testTimeout: 15_000,
    hookTimeout: 60_000,
  },
});
