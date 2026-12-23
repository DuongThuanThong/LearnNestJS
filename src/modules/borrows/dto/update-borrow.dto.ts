import { PartialType } from '@nestjs/swagger';
import { CreateBorrowDto } from './create-borrow.dto.js';

export class UpdateBorrowDto extends PartialType(CreateBorrowDto) {}
