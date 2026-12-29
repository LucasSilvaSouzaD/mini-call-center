/**
 * Erro de regra de negócio, não de bug.
 * An error from a business rule, not from a bug.
 */
export class DomainError extends Error {
  constructor(message: string) {
    super(message);
    this.name = new.target.name;
  }
}

/**
 * A entrada está errada. O HTTP transforma em 400.
 * The input is wrong. The HTTP layer turns it into 400.
 */
export class ValidationError extends DomainError {}

/**
 * A chamada não pode ir do status atual para o pedido.
 * The call cannot go from its current status to the requested one.
 */
export class InvalidTransitionError extends DomainError {
  constructor(from: string, to: string) {
    super(`Cannot go from "${from}" to "${to}"`);
  }
}
