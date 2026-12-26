import { Module } from '@nestjs/common';
import { CardRepository } from './card.repository.js';
import { CardService } from './card.service.js';

@Module({ providers: [CardRepository, CardService], exports: [CardService] })
export class ReviewModule {}
