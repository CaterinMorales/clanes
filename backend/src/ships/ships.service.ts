import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

export interface CreateShipInput {
  idCuenta: string;
  nombre: string;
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
}
