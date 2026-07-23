import { Module } from '@nestjs/common';
import { ShipsService } from './ships.service';
import { ShipsController } from './ships.controller';
import { PlayersController } from './players.controller';

@Module({
  controllers: [ShipsController, PlayersController],
  providers: [ShipsService],
})
export class ShipsModule {}
