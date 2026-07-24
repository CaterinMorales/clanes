import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

export interface CreateEnemyInput {
  nombre: string;
  idJugador: string;
  clan: string;
  notas?: string;
}

export interface UpdateEnemyInput {
  nombre?: string;
  idJugador?: string;
  clan?: string;
  notas?: string;
}

@Injectable()
export class EnemiesService {
  constructor(private readonly prisma: PrismaService) {}

  findAll() {
    return this.prisma.enemy.findMany({ orderBy: { nombre: 'asc' } });
  }

  async create(input: CreateEnemyInput) {
    this.validateCreate(input);

    return this.prisma.enemy.create({
      data: {
        nombre: input.nombre.trim(),
        idJugador: input.idJugador.trim(),
        clan: input.clan.trim(),
        notas: input.notas?.trim() || null,
      },
    });
  }

  async update(id: string, input: UpdateEnemyInput) {
    await this.ensureExists(id);

    if (input.nombre !== undefined && !input.nombre.trim()) {
      throw new BadRequestException('El nombre no puede estar vacío.');
    }
    if (input.idJugador !== undefined && !input.idJugador.trim()) {
      throw new BadRequestException('El ID de jugador no puede estar vacío.');
    }
    if (input.clan !== undefined && !input.clan.trim()) {
      throw new BadRequestException('El clan no puede estar vacío.');
    }

    return this.prisma.enemy.update({
      where: { id },
      data: {
        nombre: input.nombre?.trim(),
        idJugador: input.idJugador?.trim(),
        clan: input.clan?.trim(),
        notas:
          input.notas !== undefined ? input.notas.trim() || null : undefined,
      },
    });
  }

  async remove(id: string) {
    await this.ensureExists(id);
    return this.prisma.enemy.delete({ where: { id } });
  }

  private async ensureExists(id: string) {
    const enemy = await this.prisma.enemy.findUnique({ where: { id } });
    if (!enemy) {
      throw new NotFoundException('Enemigo no encontrado.');
    }
  }

  private validateCreate(input: CreateEnemyInput) {
    if (!input.nombre?.trim()) {
      throw new BadRequestException('El nombre es obligatorio.');
    }
    if (!input.idJugador?.trim()) {
      throw new BadRequestException('El ID de jugador es obligatorio.');
    }
    if (!input.clan?.trim()) {
      throw new BadRequestException('El clan es obligatorio.');
    }
  }
}
