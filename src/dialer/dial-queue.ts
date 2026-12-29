import type { Queue } from 'bullmq';

export const DIAL_QUEUE = 'dial';

export interface DialJob {
  callId: string;
}

/** Põe a chamada na fila do discador. / Puts the call in the dialer's queue. */
export async function enqueueDial(
  queue: Queue<DialJob>,
  callId: string,
  backoffMs = 1_000,
): Promise<void> {
  await queue.add(
    'dial',
    { callId },
    {
      jobId: callId, // mesmo id duas vezes = um job / same id twice = one job
      attempts: 2,
      backoff: { type: 'exponential', delay: backoffMs },
      removeOnComplete: { age: 3_600 },
      removeOnFail: { age: 86_400 },
    },
  );
}
