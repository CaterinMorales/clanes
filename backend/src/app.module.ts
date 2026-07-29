import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ServeStaticModule } from '@nestjs/serve-static';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { join } from 'path';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { ShipsModule } from './ships/ships.module';
import { CloudinaryModule } from './cloudinary/cloudinary.module';
import { DonationsModule } from './donations/donations.module';
import { DonationRulesModule } from './donation-rules/donation-rules.module';
import { FinesModule } from './fines/fines.module';
import { EventsModule } from './events/events.module';
import { DesignsModule } from './designs/designs.module';
import { EnemiesModule } from './enemies/enemies.module';
import { NotificationsModule } from './notifications/notifications.module';
import { AnnouncementsModule } from './announcements/announcements.module';
import { ClanSettingsModule } from './clan-settings/clan-settings.module';
import { ReturnsModule } from './returns/returns.module';
import { PermissionsModule } from './permissions/permissions.module';
import { RafflesModule } from './raffles/raffles.module';
import { DashboardModule } from './dashboard/dashboard.module';

@Module({
  imports: [
    ServeStaticModule.forRoot({
      rootPath: join(__dirname, 'public'),
      exclude: ['/api', '/api/*splat', '/auth/google', '/auth/google/callback'],
    }),
    ThrottlerModule.forRoot([{ ttl: 60000, limit: 100 }]),
    PrismaModule,
    AuthModule,
    UsersModule,
    ShipsModule,
    CloudinaryModule,
    DonationsModule,
    DonationRulesModule,
    FinesModule,
    EventsModule,
    DesignsModule,
    EnemiesModule,
    NotificationsModule,
    AnnouncementsModule,
    ClanSettingsModule,
    ReturnsModule,
    PermissionsModule,
    RafflesModule,
    DashboardModule,
  ],
  controllers: [AppController],
  providers: [AppService, { provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
