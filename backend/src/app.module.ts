import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { ShipsModule } from './ships/ships.module';
import { CloudinaryModule } from './cloudinary/cloudinary.module';
import { DonationsModule } from './donations/donations.module';

@Module({
  imports: [
    PrismaModule,
    AuthModule,
    UsersModule,
    ShipsModule,
    CloudinaryModule,
    DonationsModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
