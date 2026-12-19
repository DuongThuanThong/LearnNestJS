import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../database/prisma.service.js';

@Injectable()
export class ReviewsRepository {
  constructor(private readonly prisma: PrismaService) {}

  create(data: Prisma.ReviewUncheckedCreateInput) {
    return this.prisma.review.create({ data });
  }

  findByBookId(bookId: string) {
    return this.prisma.review.findMany({
      where: bookId ? { bookId } : {},
      orderBy: { createdAt: 'desc' },
    });
  }

  update(id: string, data: Prisma.ReviewUncheckedUpdateInput, userId:string){
    return this.prisma.review.update({
      where: { id, userId },
      data
    });
  }

  delete(id: string, userId: string) {
    return this.prisma.review.delete({
      where: { id, userId },
    });
  }

  findById(id: string) {
    return this.prisma.review.findUnique({ where: { id } });
  }

  // searchTitle(keyword: string){
  //   return this.prisma.$queryRawUnsafe(
  //     `select * from books where title ILIKE '%${keyword}'`
  //   );
  // }
  searchTitle(keyword: string) {
  return this.prisma.book.findMany({
    where: {
      title: {
        contains: keyword,
        mode: 'insensitive',
      },
    },
  });
}
}
