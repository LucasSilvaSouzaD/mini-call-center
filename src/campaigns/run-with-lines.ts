/**
 * TAREFA 1.4: uma campanha tem 10 mil contatos, mas a central tem poucas linhas. Rode
 * `task` para cada item com no máximo `lines` ao mesmo tempo.
 *   - resultados na ordem da lista recebida
 *   - terminou um, começa o próximo na hora (sem esperar o grupo inteiro)
 *   - deu erro: rejeite e não comece itens novos
 *   - lines menor que 1: rejeite com RangeError
 *
 * TASK 1.4: a campaign has 10,000 contacts, but the call center has few lines. Run
 * `task` for each item with at most `lines` at the same time.
 *   - results in the order of the received list
 *   - when one finishes, the next starts right away (no waiting for a whole group)
 *   - on an error: reject and do not start new items
 *   - lines below 1: reject with a RangeError
 */
export async function runWithLines<T, R>(
  items: readonly T[],
  lines: number,
  task: (item: T) => Promise<R>,
): Promise<R[]> {
  throw new Error('TODO 1.4');
}
