import { Readable } from 'node:stream';
import { describe, expect, it } from 'vitest';
import type { NewCall } from '../../src/calls-api.js';
import { importCsv } from '../../src/campaigns/import-csv.js';
import { Call } from '../../src/domain/call.js';
import { PhoneNumber } from '../../src/domain/phone-number.js';
import { ValidationError } from '../../src/errors.js';

describe('2.3 PhoneNumber: value object', () => {
  it.each([
    ['1001', '1001'],
    ['+5511999990000', '+5511999990000'],
    ['+55 11 99999-0000', '+5511999990000'],
    ['(11) 99999-0000', '+5511999990000'],
    ['11.3333.0000', '+551133330000'],
    ['5511999990000', '+5511999990000'],
    [' 11999990000 ', '+5511999990000'],
  ])('"%s" vira / becomes %s', (input, expected) => {
    expect(PhoneNumber.parse(input).value).toBe(expected);
  });

  it.each([[''], ['12'], ['ligue-me'], ['11 9999x-0000'], ['999990000'], ['+55'], ['+55119999900001234'], [undefined], [11999990000]])(
    'recusa / refuses "%s"',
    (input) => {
      expect(PhoneNumber.tryParse(input)).toBeNull();
      expect(() => PhoneNumber.parse(input)).toThrow(ValidationError);
    },
  );

  it('dois jeitos de escrever, o mesmo número | two ways of writing, the same number', () => {
    expect(PhoneNumber.parse('(11) 99999-0000').equals(PhoneNumber.parse('+5511999990000'))).toBe(true);
    expect(PhoneNumber.parse('1001').equals(PhoneNumber.parse('1002'))).toBe(false);
  });

  it('a chamada e a campanha já ganham a regra nova | the call and the campaign get the new rule for free', async () => {
    expect(Call.create({ from: '1000', to: '(11) 99999-0000' }).toSnapshot().to).toBe('+5511999990000');

    const saved: NewCall[] = [];
    await importCsv(Readable.from([Buffer.from('1000,(11) 99999-0000\n')]), 10, async (batch) => {
      saved.push(...batch);
    });
    expect(saved).toEqual([{ from: '1000', to: '+5511999990000' }]);
  });
});
