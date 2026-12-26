import { describe, expect, it } from 'vitest';
import { advance } from './learning-queue';

describe('advance', () => {
  it('puts the next question of a word behind three others', () => {
    expect(advance(['a', 'b', 'c', 'd', 'e'], 'a2')).toEqual(['b', 'c', 'd', 'a2', 'e']);
  });

  it('works at the end of the queue', () => {
    expect(advance(['a', 'b'], 'a2')).toEqual(['b', 'a2']);
    expect(advance(['a'], 'a2')).toEqual(['a2']);
    expect(advance(['a'], null)).toEqual([]);
  });
});
