import { IsInt, IsString, IsUUID, Length, Max, Min } from 'class-validator';

export class CreateReviewDto {
  @IsUUID()
  bookId!: string;

  @IsString()
  @Length(1, 2000)
  content!: string;

  @IsInt()
  @Min(1)
  @Max(5)
  rating!: number;
}
