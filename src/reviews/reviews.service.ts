import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { ReviewsRepository } from './reviews.repository.js';
import { CreateReviewDto } from './dto/create-review.dto.js';
import { QueryReviewDto } from './dto/query-review.dto.js';
import { AppUser } from '../modules/users/users.js';
import { UpdateReviewDto } from './dto/update-review.dto.js';

@Injectable()
export class ReviewsService {
  constructor(private readonly reviewsRepository: ReviewsRepository) {}

  async create(user: AppUser, dto: CreateReviewDto) {
      return await this.reviewsRepository.create({
        bookId: dto.bookId,
        userId: user.id,
        content: dto.content,
        rating: dto.rating,
      });
  }

  findAll(query: QueryReviewDto) {
    return this.reviewsRepository.findByBookId(query.bookId);
  }

  async update(id: string, dto: UpdateReviewDto, userId: string) {
    try{
      return await this.reviewsRepository.update(id, dto, userId);
    }catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2025'
      ) {
        throw new NotFoundException(`Review ${id} not found`);
      }
      throw error;
    }
  } 

  async remove(id: string, userId: string) {
    try {
      await this.reviewsRepository.delete(id, userId);
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2025'
      ) {
        throw new NotFoundException(`Review ${id} not found`);
      }
      throw error;
    }
  }

  searchTitle (keyword: string){
    return this.reviewsRepository.searchTitle(keyword);
  }
}
