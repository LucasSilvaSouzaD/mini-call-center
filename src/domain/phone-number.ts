import { ValidationError } from '../errors.js';

/**
 * Um número de telefone. É um VALUE OBJECT do DDD: não tem id, não muda, e dois iguais
 * são o mesmo. Se ele existe, é válido.
 * A phone number. It is a DDD VALUE OBJECT: it has no id, it never changes, and two equal
 * ones are the same. If it exists, it is valid.
 */
export class PhoneNumber {
  private constructor(readonly value: string) {}

  /** Para quando o número TEM que ser válido. / For when the number MUST be valid. */
  static parse(input: unknown): PhoneNumber {
    const phone = PhoneNumber.tryParse(input);
    if (!phone) throw new ValidationError(`Telefone inválido / Invalid phone number: ${String(input)}`);
    return phone;
  }

  /** Devolve null se o número for inválido. / Returns null if the number is invalid. */
  static tryParse(input: unknown): PhoneNumber | null {
    if (typeof input !== 'string') return null;
    return /^\+?\d{3,15}$/.test(input) ? new PhoneNumber(input) : null;
  }

  equals(other: PhoneNumber): boolean {
    return this.value === other.value;
  }
}
