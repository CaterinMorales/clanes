import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Moneda } from '../generated/prisma/enums';

export interface CreateReturnInput {
  userId: string;
  monto: number;
  moneda: Moneda;
}

const MONEDAS_VALIDAS = Object.values(Moneda);

@Injectable()
export class ReturnsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(input: CreateReturnInput) {
    this.validate(input);

    const user = await this.prisma.user.findUnique({
      where: { id: input.userId },
    });
    if (!user) {
      throw new NotFoundException('Jugador no encontrado.');
    }

    return this.prisma.retorno.create({
      data: {
        userId: input.userId,
        monto: input.monto,
        moneda: input.moneda,
      },
    });
  }

  async findSummary() {
    const users = await this.prisma.user.findMany({
      where: { estado: 'APROBADO', ships: { some: {} } },
      orderBy: { createdAt: 'asc' },
      select: {
        id: true,
        ships: {
          orderBy: { createdAt: 'asc' },
          take: 1,
          select: { nombre: true },
        },
      },
    });

    const [donaciones, retornos] = await Promise.all([
      this.prisma.donation.groupBy({
        by: ['userId', 'moneda'],
        where: { estado: 'APROBADA' },
        _sum: { monto: true },
      }),
      this.prisma.retorno.groupBy({
        by: ['userId', 'moneda'],
        _sum: { monto: true },
      }),
    ]);

    const sumaPara = (
      rows: { userId: string; moneda: Moneda; _sum: { monto: unknown } }[],
      userId: string,
      moneda: Moneda,
    ) =>
      rows.find((row) => row.userId === userId && row.moneda === moneda)?._sum
        .monto ?? 0;

    return users.map((user) => {
      const donadoOro = sumaPara(donaciones, user.id, 'ORO');
      const donadoPerlas = sumaPara(donaciones, user.id, 'PERLAS');
      const retornadoOro = sumaPara(retornos, user.id, 'ORO');
      const retornadoPerlas = sumaPara(retornos, user.id, 'PERLAS');

      return {
        userId: user.id,
        barco: user.ships[0]?.nombre ?? '—',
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
    if (!input.userId) {
      throw new BadRequestException('Falta el jugador destinatario.');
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
