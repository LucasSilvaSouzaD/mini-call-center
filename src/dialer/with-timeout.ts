/**
 * Desiste de esperar depois de `ms`. A linha telefônica fica livre para outra chamada.
 * Stops waiting after `ms`. The phone line is free for another call.
 */
export async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  const timeout = new Promise<never>((_, reject) => {
    setTimeout(() => reject(new Error(`Timed out after ${ms} ms`)), ms);
  });
  return Promise.race([promise, timeout]);
}
