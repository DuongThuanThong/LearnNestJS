import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import type { AppUser } from '../modules/users/users.js';
import { ReviewsService } from './reviews.service.js';
import { CreateReviewDto } from './dto/create-review.dto.js';
import { QueryReviewDto } from './dto/query-review.dto.js';
import { UpdateReviewDto } from './dto/update-review.dto.js';

@Controller('reviews')
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  @Post()
  create(@CurrentUser() user: AppUser, @Body() dto: CreateReviewDto) {
    return this.reviewsService.create(user, dto);
  }

  @Get()
  findAll(@Query() query: QueryReviewDto) {
    return this.reviewsService.findAll(query);
  }

  @Patch(':id')update(
    @Param('id', ParseUUIDPipe) id: string, 
    @Body() dto: UpdateReviewDto, 
    @CurrentUser() user: AppUser
  ): Promise<{ id: string; bookId: string; userId: string; content: string; rating: number; createdAt: Date; updatedAt: Date; }> {
    return this.reviewsService.update(id, dto, user.id);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AppUser,
  ) {
    return this.reviewsService.remove(id, user.id);
  }

  @Get('search')
  searchTitle(@Query('keyword')keyword: string){
    return this.reviewsService.searchTitle(keyword);
  }
}
