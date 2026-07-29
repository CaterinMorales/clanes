import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { DashboardService } from './dashboard.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ApprovedGuard } from '../auth/guards/approved.guard';

@Controller('dashboard')
@UseGuards(JwtAuthGuard, ApprovedGuard)
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('resumen')
  resumen(
    @Query('desde') desde?: string,
    @Query('hasta') hasta?: string,
    @Query('topN') topN?: string,
    @Query('actividadN') actividadN?: string,
  ) {
    return this.dashboardService.resumen({
      desde,
      hasta,
      topN: topN ? Number(topN) : undefined,
      actividadN: actividadN ? Number(actividadN) : undefined,
    });
  }
}
