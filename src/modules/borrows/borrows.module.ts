import { Module } from '@nestjs/common';
import { BorrowsService } from './borrows.service.js';
import { BorrowsController } from './borrows.controller.js';

@Module({
  controllers: [BorrowsController],
  providers: [BorrowsService],
})
export class BorrowsModule {}
