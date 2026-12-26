import { Module } from '@nestjs/common';
import { LexiconModule } from '../lexicon/lexicon.module.js';
import { ReviewModule } from '../review/review.module.js';
import { LearningService } from './learning.service.js';
import { ReviewSessionService } from './review-session.service.js';
import { ReviewsController } from './reviews.controller.js';
import { TaughtWordsService } from './taught-words.service.js';
import { VocabularyController } from './vocabulary.controller.js';
import { VocabularyRepository } from './vocabulary.repository.js';

@Module({
  imports: [LexiconModule, ReviewModule],
  controllers: [VocabularyController, ReviewsController],
  providers: [LearningService, ReviewSessionService, TaughtWordsService, VocabularyRepository],
})
export class VocabularyModule {}
