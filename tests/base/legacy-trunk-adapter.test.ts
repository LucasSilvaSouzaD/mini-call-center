import { describe, expect, it, vi } from 'vitest';
import type { CallSnapshot } from '../../src/calls-api.js';
import type { SipCallback } from '../../src/infra/legacy-sip-trunk.js';
import { LegacyTrunkAdapter } from '../../src/infra/legacy-trunk-adapter.js';

describe('base Adapter: old SIP library behind our interface', () => {
  const call = { from: '1000', to: '1101' } as CallSnapshot;
  const trunkAnswering = (error: Error | null, code?: number) => ({
    placeCall: vi.fn((_from: string, _to: string, callback: SipCallback) => callback(error, code)),
  });

  it.each([
    [200, { outcome: 'answered' }],
    [486, { outcome: 'failed', reason: 'busy' }],
    [480, { outcome: 'failed', reason: 'no_answer' }],
    [408, { outcome: 'failed', reason: 'no_answer' }],
    [503, { outcome: 'failed', reason: 'trunk_error' }],
    [999, { outcome: 'failed', reason: 'trunk_error' }],
  ])('traduz o código SIP %i | translates SIP code %i', async (code, expected) => {
    const trunk = trunkAnswering(null, code);
    expect(await new LegacyTrunkAdapter(trunk).dial(call)).toEqual(expected);
    expect(trunk.placeCall).toHaveBeenCalledWith('1000', '1101', expect.any(Function));
  });

  it('transforma erro da biblioteca em resultado | translates a library error instead of throwing it', async () => {
    const adapter = new LegacyTrunkAdapter(trunkAnswering(new Error('socket hang up')));
    expect(await adapter.dial(call)).toEqual({ outcome: 'failed', reason: 'trunk_error' });
  });
});
