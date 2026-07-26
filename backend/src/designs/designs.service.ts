import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

export interface MarkWinnersInput {
  shipIds: string[];
}

export interface SetQueueInput {
  shipIds: string[];
}

export interface ResolveTurnInput {
  gano: boolean;
}

export interface JoinQueueInput {
  shipId: string;
}

export interface CreateWinClaimInput {
  shipId: string;
}

export interface ResolveWinClaimInput {
  aprobar: boolean;
  motivoRechazo?: string;
}

export interface UpdateDesignInput {
  nombre?: string;
  imagenUrl?: string;
}

interface Requester {
  id: string;
  rol: string;
}

@Injectable()
export class DesignsService {
  constructor(private readonly prisma: PrismaService) {}

  async markWinners(designId: string, input: MarkWinnersInput) {
    if (!input.shipIds || input.shipIds.length === 0) {
      throw new BadRequestException('Debe indicar al menos un ganador.');
    }

    await this.ensureDesignExists(designId);

    const barcos = await this.ensureShipsAprobados(input.shipIds);

    await this.prisma.designWinner.createMany({
      data: barcos.map((barco) => ({
        designId,
        shipId: barco.id,
      })),
      skipDuplicates: true,
    });

    return { ganadoresMarcados: barcos.length };
  }

  async findPending(designId: string) {
    await this.ensureDesignExists(designId);

    const [ganadores, barcos] = await Promise.all([
      this.prisma.designWinner.findMany({
        where: { designId },
        select: { shipId: true },
      }),
      this.prisma.ship.findMany({
        where: { user: { estado: 'APROBADO' } },
      }),
    ]);

    const ganadoresIds = new Set(ganadores.map((g) => g.shipId));

    return barcos
      .filter((barco) => !ganadoresIds.has(barco.id))
      .map((barco) => ({
        shipId: barco.id,
        userId: barco.userId,
        nombreBarco: barco.nombre,
        nivelMapa: barco.nivelMapa,
      }))
      .sort((a, b) => b.nivelMapa - a.nivelMapa);
  }

  async findWinners(designId: string) {
    await this.ensureDesignExists(designId);

    const winners = await this.prisma.designWinner.findMany({
      where: { designId },
      include: { ship: true },
    });

    return winners.map((winner) => ({
      shipId: winner.shipId,
      userId: winner.ship.userId,
      nombreBarco: winner.ship.nombre,
    }));
  }

  async setQueue(designId: string, input: SetQueueInput) {
    if (!input.shipIds || input.shipIds.length === 0) {
      throw new BadRequestException(
        'Debe indicar al menos un barco para armar la cola.',
      );
    }

    await this.ensureDesignExists(designId);

    await this.ensureShipsAprobados(input.shipIds);

    await this.prisma.$transaction([
      this.prisma.designQueueEntry.deleteMany({ where: { designId } }),
      this.prisma.designQueueEntry.createMany({
        data: input.shipIds.map((shipId, index) => ({
          designId,
          shipId,
          orden: index,
        })),
      }),
    ]);

    return { enCola: input.shipIds.length };
  }

  async findQueue(designId: string) {
    await this.ensureDesignExists(designId);

    const [entradas, ganadores] = await Promise.all([
      this.prisma.designQueueEntry.findMany({
        where: { designId },
        orderBy: { orden: 'asc' },
        include: { ship: true },
      }),
      this.prisma.designWinner.findMany({
        where: { designId },
        select: { shipId: true },
      }),
    ]);

    const ganadoresIds = new Set(ganadores.map((g) => g.shipId));

    return entradas
      .filter((entrada) => !ganadoresIds.has(entrada.shipId))
      .map((entrada) => ({
        shipId: entrada.shipId,
        userId: entrada.ship.userId,
        nombreBarco: entrada.ship.nombre,
      }));
  }

  async resolveTurn(designId: string, input: ResolveTurnInput) {
    await this.ensureDesignExists(designId);

    const primero = await this.prisma.designQueueEntry.findFirst({
      where: { designId },
      orderBy: { orden: 'asc' },
      include: { ship: true },
    });
    if (!primero) {
      throw new BadRequestException('La cola de este diseño está vacía.');
    }

    if (input.gano) {
      await this.prisma.$transaction([
        this.prisma.designWinner.createMany({
          data: [{ designId, shipId: primero.shipId }],
          skipDuplicates: true,
        }),
        this.prisma.designQueueEntry.delete({ where: { id: primero.id } }),
      ]);
      return { shipId: primero.shipId, userId: primero.ship.userId, gano: true };
    }

    const ultimo = await this.prisma.designQueueEntry.findFirst({
      where: { designId },
      orderBy: { orden: 'desc' },
    });

    await this.prisma.designQueueEntry.update({
      where: { id: primero.id },
      data: { orden: (ultimo?.orden ?? primero.orden) + 1 },
    });

    return { shipId: primero.shipId, userId: primero.ship.userId, gano: false };
  }

  async removeFromQueue(
    designId: string,
    shipId: string,
    requester: Requester,
  ) {
    await this.ensureDesignExists(designId);
    await this.ensureOwnsShipOrIsAdmin(shipId, requester);

    await this.prisma.designQueueEntry.deleteMany({
      where: { designId, shipId },
    });
  }

  async joinQueue(designId: string, requester: Requester, input: JoinQueueInput) {
    await this.ensureDesignExists(designId);
    await this.ensureOwnsShipOrIsAdmin(input.shipId, requester);

    const yaGano = await this.prisma.designWinner.findUnique({
      where: { designId_shipId: { designId, shipId: input.shipId } },
    });
    if (yaGano) {
      throw new BadRequestException('Esta cuenta ya ganó este diseño.');
    }

    const ultimo = await this.prisma.designQueueEntry.findFirst({
      where: { designId },
      orderBy: { orden: 'desc' },
    });

    await this.prisma.designQueueEntry.upsert({
      where: { designId_shipId: { designId, shipId: input.shipId } },
      update: {},
      create: {
        designId,
        shipId: input.shipId,
        orden: (ultimo?.orden ?? -1) + 1,
      },
    });
  }

  async createWinClaim(
    designId: string,
    requester: Requester,
    input: CreateWinClaimInput,
  ) {
    await this.ensureDesignExists(designId);
    await this.ensureOwnsShipOrIsAdmin(input.shipId, requester);

    const yaGano = await this.prisma.designWinner.findUnique({
      where: { designId_shipId: { designId, shipId: input.shipId } },
    });
    if (yaGano) {
      throw new BadRequestException('Esta cuenta ya ganó este diseño.');
    }

    const reclamoPendiente = await this.prisma.designWinClaim.findFirst({
      where: { designId, shipId: input.shipId, estado: 'PENDIENTE' },
    });
    if (reclamoPendiente) {
      throw new BadRequestException(
        'Ya hay un reclamo pendiente de aprobación para esta cuenta y este diseño.',
      );
    }

    return this.prisma.designWinClaim.create({
      data: { designId, shipId: input.shipId },
    });
  }

  async findWinClaims(designId: string) {
    await this.ensureDesignExists(designId);

    const reclamos = await this.prisma.designWinClaim.findMany({
      where: { designId, estado: 'PENDIENTE' },
      include: { ship: true },
      orderBy: { createdAt: 'asc' },
    });

    return reclamos.map((reclamo) => ({
      claimId: reclamo.id,
      shipId: reclamo.shipId,
      userId: reclamo.ship.userId,
      nombreBarco: reclamo.ship.nombre,
    }));
  }

  async resolveWinClaim(
    designId: string,
    claimId: string,
    input: ResolveWinClaimInput,
  ) {
    await this.ensureDesignExists(designId);

    const reclamo = await this.prisma.designWinClaim.findUnique({
      where: { id: claimId },
    });
    if (!reclamo || reclamo.designId !== designId) {
      throw new NotFoundException('Reclamo no encontrado.');
    }
    if (reclamo.estado !== 'PENDIENTE') {
      throw new BadRequestException('Este reclamo ya fue resuelto.');
    }

    if (input.aprobar) {
      await this.prisma.$transaction([
        this.prisma.designWinner.createMany({
          data: [{ designId, shipId: reclamo.shipId }],
          skipDuplicates: true,
        }),
        this.prisma.designQueueEntry.deleteMany({
          where: { designId, shipId: reclamo.shipId },
        }),
        this.prisma.designWinClaim.update({
          where: { id: claimId },
          data: { estado: 'APROBADA' },
        }),
      ]);
      return { estado: 'APROBADA' as const };
    }

    if (!input.motivoRechazo?.trim()) {
      throw new BadRequestException(
        'Debe indicar un motivo para rechazar el reclamo.',
      );
    }

    await this.prisma.designWinClaim.update({
      where: { id: claimId },
      data: { estado: 'RECHAZADA', motivoRechazo: input.motivoRechazo.trim() },
    });
    return { estado: 'RECHAZADA' as const };
  }

  async update(designId: string, input: UpdateDesignInput) {
    await this.ensureDesignExists(designId);

    return this.prisma.design.update({
      where: { id: designId },
      data: {
        nombre: input.nombre?.trim(),
        imagenUrl: input.imagenUrl,
      },
    });
  }

  async remove(designId: string) {
    await this.ensureDesignExists(designId);

    await this.prisma.$transaction([
      this.prisma.designWinner.deleteMany({ where: { designId } }),
      this.prisma.designQueueEntry.deleteMany({ where: { designId } }),
      this.prisma.designWinClaim.deleteMany({ where: { designId } }),
      this.prisma.design.delete({ where: { id: designId } }),
    ]);
  }

  private async ensureOwnsShipOrIsAdmin(shipId: string, requester: Requester) {
    if (requester.rol === 'ADMIN') {
      return;
    }
    const ship = await this.prisma.ship.findUnique({ where: { id: shipId } });
    if (!ship || ship.userId !== requester.id) {
      throw new ForbiddenException('Esa cuenta no te pertenece.');
    }
  }

  private async ensureShipsAprobados(shipIds: string[]) {
    const barcos = await this.prisma.ship.findMany({
      where: { id: { in: shipIds }, user: { estado: 'APROBADO' } },
    });
    if (barcos.length !== new Set(shipIds).size) {
      throw new BadRequestException(
        'Uno o más barcos indicados no existen o no pertenecen a un jugador aprobado.',
      );
    }
    return barcos;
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
