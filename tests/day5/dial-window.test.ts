import { describe, it } from 'vitest';
// import { isWithinDialWindow } from '../../src/domain/dial-window.js';

/**
 * CHAMADO 5.1: agora quem escreve os testes é VOCÊ, para a regra de horário da central
 * (src/domain/dial-window.ts). Troque cada it.todo por um teste de verdade.
 * Depois rode `npm run mutants`: ele usa seus testes contra 5 cópias quebradas da regra.
 * Dica: São Paulo é UTC-3; new Date('2027-01-04T12:00:00Z') é segunda, 09:00.
 *
 * TICKET 5.1: now YOU write the tests, for the rule about calling hours
 * (src/domain/dial-window.ts). Replace each it.todo with a real test.
 * Then run `npm run mutants`: it uses your tests against 5 broken copies of the rule.
 * Tip: São Paulo is UTC-3; new Date('2027-01-04T12:00:00Z') is Monday, 09:00.
 */
describe('5.1 isWithinDialWindow', () => {
  it.todo('segunda ao meio-dia pode ligar | Monday at noon is allowed');
  it.todo('e exatamente nos limites de horário? | and exactly at the time limits?');
  it.todo('e no fim de semana? | and on the weekend?');
});
