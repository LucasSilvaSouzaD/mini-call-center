/**
 * TAREFA 1.4: a operadora pode nunca responder, e a linha ficaria presa. Rejeite com
 * "Timed out after X ms" se a Promise demorar demais. Promise.race ajuda. Limpe o timer
 * em TODOS os casos (finally).
 *
 * TASK 1.4: the telephony company may never answer, and the line would be stuck. Reject
 * with "Timed out after X ms" if the Promise takes too long. Promise.race helps. Clear
 * the timer in EVERY case (finally).
 */
export async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  throw new Error('TODO 1.4');
}
