/**
 * PRONTO e correto. No Dia 5 VOCÊ escreve os testes desta regra.
 * O horário em que a central pode ligar para clientes (regra fictícia, sempre no
 * horário de São Paulo):
 *   segunda a sexta  das 09:00 (já pode) às 21:00 (já não pode)
 *   sábado           das 10:00 (já pode) às 16:00 (já não pode)
 *   domingo          nunca
 *
 * GIVEN and correct. On Day 5 YOU write the tests for this rule.
 * The hours when the call center may call customers (a fictional rule, always in
 * São Paulo time):
 *   Monday to Friday  09:00 (allowed) to 21:00 (not allowed anymore)
 *   Saturday          10:00 (allowed) to 16:00 (not allowed anymore)
 *   Sunday            never
 */
export function isWithinDialWindow(date: Date): boolean {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Sao_Paulo',
    weekday: 'short',
    hour: 'numeric',
    hourCycle: 'h23',
  }).formatToParts(date);
  const weekday = parts.find((p) => p.type === 'weekday')?.value;
  const hour = Number(parts.find((p) => p.type === 'hour')?.value);

  if (weekday === 'Sun') return false;
  if (weekday === 'Sat') return hour >= 10 && hour < 16;
  return hour >= 9 && hour < 21;
}
