import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AdminController } from './admin/admin.controller';
import { AuthController } from './auth/auth.controller';
import { AuthGuard, RolesGuard } from './common/guards';
import { env } from './config/env';
import { databaseOptions } from './database/options';
import { OwnerController } from './owner/owner.controller';
import { Rating } from './ratings/rating.entity';
import { Store } from './stores/store.entity';
import { StoresController } from './stores/stores.controller';
import { StoresService } from './stores/stores.service';
import { User } from './users/user.entity';
import { UsersService } from './users/users.service';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({ useFactory: databaseOptions }),
    TypeOrmModule.forFeature([User, Store, Rating]),
    JwtModule.registerAsync({
      useFactory: () => ({ secret: env.jwtSecret, signOptions: { expiresIn: '8h' } }),
    }),
    ThrottlerModule.forRoot([{ limit: 300, ttl: 60_000 }]),
  ],
  controllers: [AuthController, AdminController, StoresController, OwnerController],
  providers: [
    UsersService,
    StoresService,
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: AuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AppModule {}
