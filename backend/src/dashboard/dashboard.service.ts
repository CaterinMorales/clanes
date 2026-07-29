import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Moneda } from '../generated/prisma/enums';

export interface DashboardResumenInput {
  desde?: string;
  hasta?: string;
  topN?: number;
  actividadN?: number;
}

const TOP_N_DEFAULT = 5;
const ACTIVIDAD_N_DEFAULT = 10;
const MONEDAS = Object.values(Moneda) as Moneda[];

interface RangoFecha {
  gte?: Date;
  lte?: Date;
}

interface SumaPorBarco {
  shipId: string;
  moneda: Moneda;
  _sum: { monto: unknown };
}

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async resumen(input: DashboardResumenInput) {
    const rangoFecha = this.parseRango(input.desde, input.hasta);
    const topN = input.topN ?? TOP_N_DEFAULT;
    const actividadN = input.actividadN ?? ACTIVIDAD_N_DEFAULT;

    const [sumasPorBarco, actividadReciente] = await Promise.all([
      this.prisma.donation.groupBy({
        by: ['shipId', 'moneda'],
        where: {
          estado: 'APROBADA',
          ...(rangoFecha ? { fecha: rangoFecha } : {}),
        },
        _sum: { monto: true },
      }),
      this.actividadReciente(rangoFecha, actividadN),
    ]);

    const totalesPorMoneda = this.totalesPorMoneda(sumasPorBarco);
    const rankingBarcos = await this.rankingBarcos(sumasPorBarco, topN);

    return { totalesPorMoneda, rankingBarcos, actividadReciente };
  }

  private parseRango(desde?: string, hasta?: string): RangoFecha | undefined {
    if (!desde && !hasta) {
      return undefined;
    }

    const rango: RangoFecha = {};
    if (desde) {
      const fechaDesde = new Date(desde);
      if (Number.isNaN(fechaDesde.getTime())) {
        throw new BadRequestException(
          'El parámetro "desde" no es una fecha válida.',
        );
      }
      rango.gte = fechaDesde;
    }
    if (hasta) {
      const fechaHasta = new Date(hasta);
      if (Number.isNaN(fechaHasta.getTime())) {
        throw new BadRequestException(
          'El parámetro "hasta" no es una fecha válida.',
        );
      }
      rango.lte = fechaHasta;
    }
    return rango;
  }

  private totalesPorMoneda(sumasPorBarco: SumaPorBarco[]) {
    return MONEDAS.map((moneda) => ({
      moneda,
      total: sumasPorBarco
        .filter((suma) => suma.moneda === moneda)
        .reduce((acc, suma) => acc + Number(suma._sum.monto ?? 0), 0),
    }));
  }

  private async rankingBarcos(sumas: SumaPorBarco[], topN: number) {
    const shipIds = [...new Set(sumas.map((suma) => suma.shipId))];
    const ships = await this.prisma.ship.findMany({
      where: { id: { in: shipIds } },
      select: { id: true, nombre: true, idCuenta: true },
    });
    const shipsPorId = new Map(ships.map((ship) => [ship.id, ship]));

    const ranking: Record<
      Moneda,
      { shipId: string; nombreBarco: string; idCuenta: string; total: number }[]
    > = { ORO: [], PERLAS: [] };

    for (const moneda of MONEDAS) {
      ranking[moneda] = sumas
        .filter((suma) => suma.moneda === moneda)
        .map((suma) => {
          const ship = shipsPorId.get(suma.shipId);
          return {
            shipId: suma.shipId,
            nombreBarco: ship?.nombre ?? '',
            idCuenta: ship?.idCuenta ?? '',
            total: Number(suma._sum.monto ?? 0),
          };
        })
        .sort((a, b) => b.total - a.total)
        .slice(0, topN);
    }

    return ranking;
  }

  private async actividadReciente(
    rangoFecha: RangoFecha | undefined,
    actividadN: number,
  ) {
    const [donaciones, retornos] = await Promise.all([
      this.prisma.donation.findMany({
        where: {
          estado: 'APROBADA',
          ...(rangoFecha ? { fecha: rangoFecha } : {}),
        },
        orderBy: { fecha: 'desc' },
        take: actividadN,
        include: { ship: { select: { nombre: true, idCuenta: true } } },
      }),
      this.prisma.retorno.findMany({
        where: rangoFecha ? { fecha: rangoFecha } : {},
        orderBy: { fecha: 'desc' },
        take: actividadN,
        include: { ship: { select: { nombre: true, idCuenta: true } } },
      }),
    ]);

    const movimientos = [
      ...donaciones.map((donacion) => ({
        tipo: 'DONACION' as const,
        id: donacion.id,
        shipId: donacion.shipId,
        nombreBarco: donacion.ship.nombre,
        idCuenta: donacion.ship.idCuenta,
        monto: Number(donacion.monto),
        moneda: donacion.moneda,
        motivo: donacion.motivo,
        tipoDonacion: donacion.tipo,
        fecha: donacion.fecha,
      })),
      ...retornos.map((retorno) => ({
        tipo: 'RETORNO' as const,
        id: retorno.id,
        shipId: retorno.shipId,
        nombreBarco: retorno.ship.nombre,
        idCuenta: retorno.ship.idCuenta,
        monto: Number(retorno.monto),
        moneda: retorno.moneda,
        motivo: null,
        tipoDonacion: null,
        fecha: retorno.fecha,
      })),
    ];

    return movimientos
      .sort((a, b) => b.fecha.getTime() - a.fecha.getTime())
      .slice(0, actividadN);
  }
}
