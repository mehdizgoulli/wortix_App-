import { describe, expect, it } from 'vitest';
import { mixCards } from './mix-cards.js';

const card = (wordId: string, type: string) => ({ wordId, type });

describe('mixCards', () => {
  it('changes the question type and keeps the two cards of a word far apart', () => {
    const cards = ['a', 'b', 'c'].flatMap((id) => [card(id, 'ARTIKEL'), card(id, 'BEDEUTUNG')]);

    expect(mixCards(cards)).toEqual([
      card('a', 'ARTIKEL'),
      card('b', 'BEDEUTUNG'),
      card('c', 'ARTIKEL'),
      card('a', 'BEDEUTUNG'),
      card('b', 'ARTIKEL'),
      card('c', 'BEDEUTUNG'),
    ]);
  });

  it('keeps single cards and an empty list', () => {
    expect(mixCards([card('a', 'ARTIKEL'), card('b', 'ARTIKEL')])).toHaveLength(2);
    expect(mixCards([])).toEqual([]);
  });
});
