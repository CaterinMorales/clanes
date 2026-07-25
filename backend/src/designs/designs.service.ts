import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

export interface MarkWinnersInput {
  userIds: string[];
}

@Injectable()
export class DesignsService {
  constructor(private readonly prisma: PrismaService) {}

  async markWinners(designId: string, input: MarkWinnersInput) {
    if (!input.userIds || input.userIds.length === 0) {
      throw new BadRequestException('Debe indicar al menos un ganador.');
    }

    await this.ensureDesignExists(designId);

    const jugadores = await this.prisma.user.findMany({
      where: { id: { in: input.userIds }, estado: 'APROBADO' },
      select: { id: true },
    });
    if (jugadores.length !== new Set(input.userIds).size) {
      throw new BadRequestException(
        'Uno o más jugadores indicados no existen o no están aprobados.',
      );
    }

    await this.prisma.designWinner.createMany({
      data: jugadores.map((jugador) => ({
        designId,
        userId: jugador.id,
      })),
      skipDuplicates: true,
    });

    return { ganadoresMarcados: jugadores.length };
  }

  async findPending(designId: string) {
    await this.ensureDesignExists(designId);

    const [ganadores, ships] = await Promise.all([
      this.prisma.designWinner.findMany({
        where: { designId },
        select: { userId: true },
      }),
      this.prisma.ship.findMany({
        where: { user: { estado: 'APROBADO' } },
      }),
    ]);

    const ganadoresIds = new Set(ganadores.map((g) => g.userId));

    const maxPorUsuario = new Map<
      string,
      { nombreBarco: string; nivelMapa: number }
    >();
    for (const ship of ships) {
      if (ganadoresIds.has(ship.userId)) {
        continue;
      }
      const actual = maxPorUsuario.get(ship.userId);
      if (!actual || ship.nivelMapa > actual.nivelMapa) {
        maxPorUsuario.set(ship.userId, {
          nombreBarco: ship.nombre,
          nivelMapa: ship.nivelMapa,
        });
      }
    }

    return Array.from(maxPorUsuario.entries())
      .map(([userId, data]) => ({ userId, ...data }))
      .sort((a, b) => b.nivelMapa - a.nivelMapa);
  }

  async findWinners(designId: string) {
    await this.ensureDesignExists(designId);

    const winners = await this.prisma.designWinner.findMany({
      where: { designId },
      include: {
        user: {
          select: {
            ships: {
              orderBy: { createdAt: 'asc' },
              take: 1,
              select: { nombre: true },
            },
          },
        },
      },
    });

    return winners.map((winner) => ({
      userId: winner.userId,
      nombreBarco: winner.user.ships[0]?.nombre ?? '—',
    }));
  }

  private async ensureDesignExists(designId: string) {
    const design = await this.prisma.design.findUnique({
      where: { id: designId },
    });
    if (!design) {
      throw new NotFoundException('Diseño no encontrado.');
    }
  }
}
