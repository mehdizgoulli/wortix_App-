import { expect, it } from 'vitest';

it('fails on purpose to prove that main is protected', () => {
  expect(1).toBe(2);
});
