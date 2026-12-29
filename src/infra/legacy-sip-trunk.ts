/**
 * PRONTO, e finja que não dá para mudar: uma biblioteca antiga da operadora, com
 * callback e códigos SIP. Ela SIMULA a ligação: espera um pouco e sorteia o fim.
 *
 * GIVEN, and pretend you cannot change it: an old library from the telephony
 * company, with callbacks and SIP codes. It SIMULATES the call: it waits a little
 * and picks a random ending.
 *
 *   200 atendeu / answered        486 ocupado / busy
 *   480 e 408 não atendeu / no answer      503 operadora fora / company down
 */
export type SipCallback = (error: Error | null, sipCode?: number) => void;

export class LegacySipTrunk {
  constructor(
    private readonly random: () => number = Math.random,
    private readonly ringMs = 300,
  ) {}

  placeCall(origin: string, destination: string, callback: SipCallback): void {
    setTimeout(() => {
      const n = this.random();
      if (n < 0.6) callback(null, 200);
      else if (n < 0.75) callback(null, 486);
      else if (n < 0.9) callback(null, 480);
      else if (n < 0.97) callback(null, 503);
      else callback(new Error('socket hang up'));
    }, this.ringMs);
  }
}
