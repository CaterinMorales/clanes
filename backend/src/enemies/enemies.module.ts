import { Module } from '@nestjs/common';
import { EnemiesService } from './enemies.service';
import { EnemiesController } from './enemies.controller';

@Module({
  controllers: [EnemiesController],
  providers: [EnemiesService],
})
export class EnemiesModule {}
