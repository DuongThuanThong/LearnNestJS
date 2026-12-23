import { IsOptional, IsUUID } from 'class-validator';

export class QueryReviewDto {
  @IsOptional()
  @IsUUID()
  bookId: string;
}
