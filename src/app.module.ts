import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { BooksModule } from './modules/books/books.module.js';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { PrismaModule } from './database/prisma.module.js';
import { envValidationSchema } from './config/env.validation.js';
import { CategoriesModule } from './modules/categories/categories.module.js';
import { UsersModule } from './modules/users/users.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { AuthenticationModule } from '@nestjs/authentication';
import { ReviewsModule } from './reviews/reviews.module.js';
import { BorrowsModule } from './modules/borrows/borrows.module.js';
import { RedisModule } from './redis/redis.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validationSchema: envValidationSchema,
    }),
    AuthenticationModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        accessToken: {
          key: config.getOrThrow<string>('JWT_SECRET'),
          issuer: config.getOrThrow<string>('JWT_ISSUER'),
          audience: config.getOrThrow<string>('JWT_AUDIENCE'),
          ttl: '15m',
        },
        refreshToken: { ttl: '30d', absoluteTtl: '90d' },
      }),
    }),
    PrismaModule,
    RedisModule,
    BooksModule,
    CategoriesModule,
    UsersModule,
    AuthModule,
    BorrowsModule,
    ReviewsModule,
  ],
  controllers: [AppController],
   providers: [
      AppService,
   ],
})
export class AppModule {}
