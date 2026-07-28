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
   * Un jugador con 2+ barcos aparece con una fila por cada uno: donaciones y
   * retornos ya no se mezclan entre cuentas del mismo jugador (Etapa 32).
   */
  async findSummary() {
    const ships = await this.prisma.ship.findMany({
      where: { user: { estado: 'APROBADO' } },
      orderBy: { createdAt: 'asc' },
      select: { id: true, nombre: true, userId: true },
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
      shipId: string,
      moneda: Moneda,
    ) =>
      rows.find((row) => row.shipId === shipId && row.moneda === moneda)
        ?._sum.monto ?? 0;

    return ships.map((ship) => {
      const donadoOro = sumaPara(donaciones, ship.id, 'ORO');
      const donadoPerlas = sumaPara(donaciones, ship.id, 'PERLAS');
      const retornadoOro = sumaPara(retornos, ship.id, 'ORO');
      const retornadoPerlas = sumaPara(retornos, ship.id, 'PERLAS');

      return {
        shipId: ship.id,
        userId: ship.userId,
        barco: ship.nombre,
        donadoOro,
        donadoPerlas,
        retornadoOro,
        retornadoPerlas,
        restanteOro: Number(donadoOro) - Number(retornadoOro),
        restantePerlas: Number(donadoPerlas) - Number(retornadoPerlas),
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
