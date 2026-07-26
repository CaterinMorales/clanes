import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Moneda } from '../generated/prisma/enums';

export interface CreateReturnInput {
  shipId: string;
  monto: number;
  moneda: Moneda;
}

const MONEDAS_VALIDAS = Object.values(Moneda);

@Injectable()
export class ReturnsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(input: CreateReturnInput) {
    this.validate(input);

    const ship = await this.prisma.ship.findUnique({
      where: { id: input.shipId },
    });
    if (!ship) {
      throw new NotFoundException('Barco no encontrado.');
    }

    return this.prisma.retorno.create({
      data: {
        shipId: input.shipId,
        monto: input.monto,
        moneda: input.moneda,
      },
    });
  }

  /**
   * Resumen por jugador (no todavía por barco individual — eso es [32.2]):
   * suma el donado/retornado de todos los barcos de cada jugador, mostrando
   * el nombre de su barco más antiguo como etiqueta.
   */
  async findSummary() {
    const users = await this.prisma.user.findMany({
      where: { estado: 'APROBADO', ships: { some: {} } },
      orderBy: { createdAt: 'asc' },
      select: {
        id: true,
        ships: {
          orderBy: { createdAt: 'asc' },
          select: { id: true, nombre: true },
        },
      },
    });

    const [donaciones, retornos] = await Promise.all([
      this.prisma.donation.groupBy({
        by: ['shipId', 'moneda'],
        where: { estado: 'APROBADA' },
        _sum: { monto: true },
      }),
      this.prisma.retorno.groupBy({
        by: ['shipId', 'moneda'],
        _sum: { monto: true },
      }),
    ]);

    const sumaPara = (
      rows: { shipId: string; moneda: Moneda; _sum: { monto: unknown } }[],
      shipIds: string[],
      moneda: Moneda,
    ) =>
      rows
        .filter((row) => shipIds.includes(row.shipId) && row.moneda === moneda)
        .reduce((total, row) => total + Number(row._sum.monto ?? 0), 0);

    return users.map((user) => {
      const shipIds = user.ships.map((ship) => ship.id);
      const donadoOro = sumaPara(donaciones, shipIds, 'ORO');
      const donadoPerlas = sumaPara(donaciones, shipIds, 'PERLAS');
      const retornadoOro = sumaPara(retornos, shipIds, 'ORO');
      const retornadoPerlas = sumaPara(retornos, shipIds, 'PERLAS');

      return {
        userId: user.id,
        barco: user.ships[0]?.nombre ?? '—',
        donadoOro,
        donadoPerlas,
        retornadoOro,
        retornadoPerlas,
        restanteOro: donadoOro - retornadoOro,
        restantePerlas: donadoPerlas - retornadoPerlas,
      };
    });
  }

  private validate(input: CreateReturnInput) {
    if (!input.shipId) {
      throw new BadRequestException('Falta el barco destinatario.');
    }
    if (
      typeof input.monto !== 'number' ||
      Number.isNaN(input.monto) ||
      input.monto <= 0
    ) {
      throw new BadRequestException('El monto debe ser mayor a 0.');
    }
    if (!MONEDAS_VALIDAS.includes(input.moneda)) {
      throw new BadRequestException('Moneda inválida.');
    }
  }
}
