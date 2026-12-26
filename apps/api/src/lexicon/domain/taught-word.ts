import type { Article } from './article.js';
import type { Example } from './example.js';

export interface NounForms {
  article: Article;
  word: string;
  plural: string | null;
}

export interface TaughtWord {
  id: string;
  noun: NounForms;
  isPluralRare: boolean;
  female: NounForms | null;
  /** Other nouns that fit the definition too. */
  accepted: NounForms[];
  emoji: string;
  definition: string;
  example: Example;
  phrase: string;
  confusableGroup: string | null;
}
