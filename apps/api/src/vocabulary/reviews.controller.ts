import { Body, Controller, Get, HttpCode, Param, Post } from '@nestjs/common';
import {
  answerResultSchema,
  dueReviewsSchema,
  reviewAnswerSchema,
  type AnswerResult,
  type DueReviews,
  type ReviewAnswer,
} from '@wortix/contracts';
import { z } from 'zod';
import type { StoredSession } from '../auth/auth.repository.js';
import { CurrentSession } from '../auth/http/current-session.decorator.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import { ReviewSessionService } from './review-session.service.js';

@Controller('reviews')
export class ReviewsController {
  constructor(private readonly session: ReviewSessionService) {}

  @Get('due')
  async due(@CurrentSession() { user }: StoredSession): Promise<DueReviews> {
    return dueReviewsSchema.parse(await this.session.findDue(user.id, new Date()));
  }

  @Post(':cardId/answers')
  @HttpCode(200)
  async answer(
    @CurrentSession() { user }: StoredSession,
    @Param('cardId', new ZodValidationPipe(z.uuid())) cardId: string,
    @Body(new ZodValidationPipe(reviewAnswerSchema)) answer: ReviewAnswer,
  ): Promise<AnswerResult> {
    return answerResultSchema.parse(await this.session.answer(user.id, cardId, answer, new Date()));
  }
}
