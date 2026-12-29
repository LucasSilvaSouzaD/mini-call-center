// Cópia quebrada de propósito de src/domain/dial-window.ts. Não leia: seus testes devem pegar o erro.
// A deliberately broken copy. Do not read it: your tests should catch the error.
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
  return hour >= 9 && hour <= 21;
}
