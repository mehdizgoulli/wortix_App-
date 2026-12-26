import { describe, expect, it } from 'vitest';
import { chooseNewWords, newWordGoal } from './choose-new-words.js';

const word = (name: string, confusableGroup: string | null = null) => ({ name, confusableGroup });
const names = (words: { name: string }[]) => words.map(({ name }) => name);

describe('newWordGoal', () => {
  it('gives fewer new words when many reviews are waiting', () => {
    expect([0, 39, 40, 79, 80, 500].map(newWordGoal)).toEqual([12, 12, 6, 6, 0, 0]);
  });
});

describe('chooseNewWords', () => {
  it('takes the first words in order', () => {
    expect(names(chooseNewWords([word('a'), word('b'), word('c')], [], 2))).toEqual(['a', 'b']);
  });

  it('leaves out a word that is easily mixed up with another one of today', () => {
    const candidates = [word('Stunde', 'zeit'), word('Minute', 'zeit'), word('Brot')];

    expect(names(chooseNewWords(candidates, [], 3))).toEqual(['Stunde', 'Brot']);
    expect(names(chooseNewWords(candidates, [word('Zeit', 'zeit')], 3))).toEqual(['Brot']);
  });

  it('takes nothing when the goal is reached', () => {
    expect(chooseNewWords([word('a')], [], 0)).toEqual([]);
    expect(chooseNewWords([word('a')], [], -3)).toEqual([]);
  });
});
