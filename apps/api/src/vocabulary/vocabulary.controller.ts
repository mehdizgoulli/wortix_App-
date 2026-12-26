import { Body, Controller, Get, HttpCode, Param, Post } from '@nestjs/common';
import {
  learningAnswerSchema,
  learningResultSchema,
  nextQuestionSchema,
  todaySchema,
  type LearningAnswer,
  type LearningResult,
  type NextQuestion,
  type Today,
} from '@wortix/contracts';
import { z } from 'zod';
import type { StoredSession } from '../auth/auth.repository.js';
import { CurrentSession } from '../auth/http/current-session.decorator.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import { LearningService } from './learning.service.js';
import { TaughtWordsService } from './taught-words.service.js';

const idPipe = new ZodValidationPipe(z.uuid());

@Controller('vocabulary')
export class VocabularyController {
  constructor(
    private readonly learning: LearningService,
    private readonly taughtWords: TaughtWordsService,
  ) {}

  @Get('today')
  async today(@CurrentSession() { user }: StoredSession): Promise<Today> {
    return todaySchema.parse(await this.learning.getToday(user.id, new Date()));
  }

  /** The learner has seen the word. From now on it is asked. */
  @Post('words/:wordId/start')
  @HttpCode(200)
  async start(
    @CurrentSession() { user }: StoredSession,
    @Param('wordId', idPipe) wordId: string,
  ): Promise<NextQuestion> {
    return nextQuestionSchema.parse(await this.learning.start(user.id, wordId, new Date()));
  }

  @Post('words/:wordId/answers')
  @HttpCode(200)
  async answer(
    @CurrentSession() { user }: StoredSession,
    @Param('wordId', idPipe) wordId: string,
    @Body(new ZodValidationPipe(learningAnswerSchema)) answer: LearningAnswer,
  ): Promise<LearningResult> {
    return learningResultSchema.parse(
      await this.learning.answer(user.id, wordId, answer, new Date()),
    );
  }

  @Post('words/:wordId/reports')
  @HttpCode(204)
  async report(
    @CurrentSession() { user }: StoredSession,
    @Param('wordId', idPipe) wordId: string,
  ): Promise<void> {
    await this.taughtWords.report(user.id, wordId, new Date());
  }
}
