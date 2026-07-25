import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

export interface MarkWinnersInput {
  userIds: string[];
}

export interface SetQueueInput {
  userIds: string[];
}

export interface ResolveTurnInput {
  gano: boolean;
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

  async setQueue(designId: string, input: SetQueueInput) {
    if (!input.userIds || input.userIds.length === 0) {
      throw new BadRequestException(
        'Debe indicar al menos un jugador para armar la cola.',
      );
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

    await this.prisma.$transaction([
      this.prisma.designQueueEntry.deleteMany({ where: { designId } }),
      this.prisma.designQueueEntry.createMany({
        data: input.userIds.map((userId, index) => ({
          designId,
          userId,
          orden: index,
        })),
      }),
    ]);

    return { enCola: input.userIds.length };
  }

  async findQueue(designId: string) {
    await this.ensureDesignExists(designId);

    const [entradas, ganadores] = await Promise.all([
      this.prisma.designQueueEntry.findMany({
        where: { designId },
        orderBy: { orden: 'asc' },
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
      }),
      this.prisma.designWinner.findMany({
        where: { designId },
        select: { userId: true },
      }),
    ]);

    const ganadoresIds = new Set(ganadores.map((g) => g.userId));

    return entradas
      .filter((entrada) => !ganadoresIds.has(entrada.userId))
      .map((entrada) => ({
        userId: entrada.userId,
        nombreBarco: entrada.user.ships[0]?.nombre ?? '—',
      }));
  }

  async resolveTurn(designId: string, input: ResolveTurnInput) {
    await this.ensureDesignExists(designId);

    const primero = await this.prisma.designQueueEntry.findFirst({
      where: { designId },
      orderBy: { orden: 'asc' },
    });
    if (!primero) {
      throw new BadRequestException('La cola de este diseño está vacía.');
    }

    if (input.gano) {
      await this.prisma.$transaction([
        this.prisma.designWinner.createMany({
          data: [{ designId, userId: primero.userId }],
          skipDuplicates: true,
        }),
        this.prisma.designQueueEntry.delete({ where: { id: primero.id } }),
      ]);
      return { userId: primero.userId, gano: true };
    }

    const ultimo = await this.prisma.designQueueEntry.findFirst({
      where: { designId },
      orderBy: { orden: 'desc' },
    });

    await this.prisma.designQueueEntry.update({
      where: { id: primero.id },
      data: { orden: (ultimo?.orden ?? primero.orden) + 1 },
    });

    return { userId: primero.userId, gano: false };
  }

  async removeFromQueue(designId: string, userId: string) {
    await this.ensureDesignExists(designId);

    await this.prisma.designQueueEntry.deleteMany({
      where: { designId, userId },
    });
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
