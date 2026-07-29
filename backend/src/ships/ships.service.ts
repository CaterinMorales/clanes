import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

export interface CreateShipInput {
  idCuenta: string;
  nombre: string;
}

export interface UpdateShipInput {
  idCuenta?: string;
  nombre?: string;
  nivelMapa?: number;
  fullCanones?: boolean;
  fullMastiles?: boolean;
  fullCubiertasOro?: boolean;
  fullCubiertasPerlas?: boolean;
}

export interface UpdateMyShipInput {
  idCuenta?: string;
  nombre?: string;
}

@Injectable()
export class ShipsService {
  constructor(private readonly prisma: PrismaService) {}

  async createMany(userId: string, ships: CreateShipInput[]) {
    if (!ships.length) {
      throw new BadRequestException('Debe declarar al menos un barco.');
    }

    for (const ship of ships) {
      if (!ship.idCuenta?.trim() || !ship.nombre?.trim()) {
        throw new BadRequestException(
          'Cada barco debe tener idCuenta y nombre.',
        );
      }
      this.validateIdCuenta(ship.idCuenta.trim());
    }

    const idsCuenta = ships.map((ship) => ship.idCuenta.trim());
    if (new Set(idsCuenta).size !== idsCuenta.length) {
      throw new BadRequestException(
        'No se puede declarar el mismo ID de cuenta más de una vez en la misma solicitud.',
      );
    }

    const existentes = await this.prisma.ship.findMany({
      where: { idCuenta: { in: idsCuenta } },
    });
    if (existentes.length > 0) {
      throw new BadRequestException(
        `El ID de cuenta ya está registrado: ${existentes
          .map((ship) => ship.idCuenta)
          .join(', ')}`,
      );
    }

    return this.prisma.ship.createManyAndReturn({
      data: ships.map((ship) => ({
        userId,
        idCuenta: ship.idCuenta.trim(),
        nombre: ship.nombre.trim(),
      })),
    });
  }

  async findPlayers() {
    const ships = await this.prisma.ship.findMany({
      where: { user: { estado: { in: ['APROBADO', 'DESACTIVADO'] } } },
      include: { user: { select: { estado: true, rol: true } } },
      orderBy: { createdAt: 'asc' },
    });

    return ships.map((ship) => ({
      id: ship.id,
      userId: ship.userId,
      idCuenta: ship.idCuenta,
      nombreBarco: ship.nombre,
      nivelMapa: ship.nivelMapa,
      fullCanones: ship.fullCanones,
      fullMastiles: ship.fullMastiles,
      fullCubiertasOro: ship.fullCubiertasOro,
      fullCubiertasPerlas: ship.fullCubiertasPerlas,
      imagenUrl: ship.imagenUrl,
      estadoUsuario: ship.user.estado,
      rolUsuario: ship.user.rol,
    }));
  }

  async findMine(userId: string) {
    const ships = await this.prisma.ship.findMany({
      where: { userId },
      orderBy: { createdAt: 'asc' },
    });

    return ships.map((ship) => ({
      id: ship.id,
      idCuenta: ship.idCuenta,
      nombreBarco: ship.nombre,
      nivelMapa: ship.nivelMapa,
      fullCanones: ship.fullCanones,
      fullMastiles: ship.fullMastiles,
      fullCubiertasOro: ship.fullCubiertasOro,
      fullCubiertasPerlas: ship.fullCubiertasPerlas,
      imagenUrl: ship.imagenUrl,
    }));
  }

  async updateShip(id: string, data: UpdateShipInput) {
    const ship = await this.prisma.ship.findUnique({ where: { id } });
    if (!ship) {
      throw new NotFoundException('Barco no encontrado.');
    }

    if (data.nombre !== undefined && !data.nombre.trim()) {
      throw new BadRequestException(
        'El nombre del barco no puede estar vacío.',
      );
    }

    let idCuenta: string | undefined;
    if (data.idCuenta !== undefined) {
      idCuenta = data.idCuenta.trim();
      this.validateIdCuenta(idCuenta);

      const otroBarco = await this.prisma.ship.findFirst({
        where: { idCuenta, NOT: { id } },
      });
      if (otroBarco) {
        throw new BadRequestException(
          'Ese ID de cuenta ya está registrado en otro barco.',
        );
      }
    }

    return this.prisma.ship.update({
      where: { id },
      data: {
        idCuenta,
        nombre: data.nombre?.trim(),
        nivelMapa: data.nivelMapa,
        fullCanones: data.fullCanones,
        fullMastiles: data.fullMastiles,
        fullCubiertasOro: data.fullCubiertasOro,
        fullCubiertasPerlas: data.fullCubiertasPerlas,
      },
    });
  }

  async updateMine(userId: string, shipId: string, data: UpdateMyShipInput) {
    const ship = await this.prisma.ship.findUnique({ where: { id: shipId } });
    if (!ship || ship.userId !== userId) {
      throw new NotFoundException('Barco no encontrado.');
    }

    // No delegar `data` tal cual: sin ValidationPipe/whitelist en este
    // proyecto, un body con campos extra (nivelMapa, full*) llegaría intacto
    // hasta acá pese a que UpdateMyShipInput no los declara. Se reconstruye
    // el payload explícitamente para que solo nombre/idCuenta puedan tocarse
    // por esta vía.
    return this.updateShip(shipId, {
      idCuenta: data.idCuenta,
      nombre: data.nombre,
    });
  }

  async updateMyImage(userId: string, shipId: string, imagenUrl: string) {
    const ship = await this.prisma.ship.findUnique({ where: { id: shipId } });
    if (!ship || ship.userId !== userId) {
      throw new NotFoundException('Barco no encontrado.');
    }

    return this.prisma.ship.update({
      where: { id: shipId },
      data: { imagenUrl },
    });
  }

  async removeMine(userId: string, shipId: string) {
    const ship = await this.prisma.ship.findUnique({ where: { id: shipId } });
    if (!ship || ship.userId !== userId) {
      throw new NotFoundException('Barco no encontrado.');
    }

    const [ganador, enCola, reclamoPendiente] = await Promise.all([
      this.prisma.designWinner.findFirst({ where: { shipId } }),
      this.prisma.designQueueEntry.findFirst({ where: { shipId } }),
      this.prisma.designWinClaim.findFirst({
        where: { shipId, estado: 'PENDIENTE' },
      }),
    ]);
    if (ganador || enCola || reclamoPendiente) {
      throw new BadRequestException(
        'Esta cuenta ya tiene registros asociados a un diseño. Comunicate con un administrador para eliminarla.',
      );
    }

    await this.prisma.ship.delete({ where: { id: shipId } });
  }

  private validateIdCuenta(idCuenta: string) {
    if (!/^\d{1,15}$/.test(idCuenta)) {
      throw new BadRequestException(
        'El ID de cuenta debe ser numérico, de máximo 15 dígitos.',
      );
    }
  }
}
