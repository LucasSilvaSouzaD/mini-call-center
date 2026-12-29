import { describe } from 'vitest';
import { InMemoryCallRepository } from '../../src/infra/in-memory-call-repository.js';
import { repositoryContract } from '../support/repository-contract.js';

describe('2.2 InMemoryCallRepository (Repository)', () => {
  repositoryContract(() => new InMemoryCallRepository());
});
