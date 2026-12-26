import { Module } from '@nestjs/common';
import { WordRepository } from './word.repository.js';

@Module({ providers: [WordRepository], exports: [WordRepository] })
export class LexiconModule {}
