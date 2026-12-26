import type { Gender } from './read-nouns.js';

export const ARTICLES = ['der', 'die', 'das'] as const;

export type Article = (typeof ARTICLES)[number];

const GENDER_OF: Record<Article, Gender> = { der: 'MASCULINE', die: 'FEMININE', das: 'NEUTER' };
const ARTICLE_OF: Record<Gender, Article> = { MASCULINE: 'der', FEMININE: 'die', NEUTER: 'das' };

export const genderOf = (article: Article): Gender => GENDER_OF[article];
export const articleOf = (gender: Gender): Article => ARTICLE_OF[gender];
