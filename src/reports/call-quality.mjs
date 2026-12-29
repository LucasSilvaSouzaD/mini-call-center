// PRONTO. JavaScript puro, para uma worker thread carregar sem build.
// GIVEN. Plain JavaScript, so a worker thread can load it without a build.

const PACKETS_PER_CALL = 500; // 10 s de voz / 10 s of voice
const GOOD_JITTER_MS = 30;

/**
 * Relatório de qualidade: simula os pacotes de voz de cada ligação e calcula o
 * jitter (a variação do atraso). Muito jitter = voz picotada. É pesado de propósito.
 *
 * Quality report: simulates the voice packets of each call and calculates the
 * jitter (how much the delay changes). High jitter = choppy voice. Heavy on purpose.
 *
 * @param {number} calls
 * @returns {{ calls: number, good: number, bad: number, averageJitterMs: number }}
 */
export function analyzeQuality(calls) {
  if (!Number.isInteger(calls) || calls < 1) {
    throw new RangeError('calls must be a positive integer');
  }
  let random = 42; // mesma semente, mesmo resultado / same seed, same result
  let good = 0;
  let total = 0;

  for (let call = 0; call < calls; call++) {
    const instability = 10 + (call % 100);
    let jitter = 0;
    let previousDelay = 0;
    for (let packet = 0; packet < PACKETS_PER_CALL; packet++) {
      random = (Math.imul(random, 1_103_515_245) + 12_345) & 0x7fffffff;
      const delay = (random / 0x7fffffff) * instability;
      jitter += (Math.abs(delay - previousDelay) - jitter) / 16; // RFC 3550
      previousDelay = delay;
    }
    if (jitter < GOOD_JITTER_MS) good++;
    total += jitter;
  }
  return { calls, good, bad: calls - good, averageJitterMs: Math.round((total / calls) * 10) / 10 };
}
