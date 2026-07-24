import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

export interface CreateEventInput {
  nombre: string;
  fechaInicio: string;
  fechaFin?: string;
}

export interface CreateDesignInput {
  nombre: string;
}

@Injectable()
export class EventsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(input: CreateEventInput) {
    const { fechaInicio, fechaFin } = this.validateEvent(input);

    return this.prisma.event.create({
      data: {
        nombre: input.nombre.trim(),
        fechaInicio,
        fechaFin,
      },
    });
  }

  async createDesign(eventId: string, input: CreateDesignInput) {
    if (!input.nombre?.trim()) {
      throw new BadRequestException('El nombre del diseño es obligatorio.');
    }

    const event = await this.prisma.event.findUnique({
      where: { id: eventId },
    });
    if (!event) {
      throw new NotFoundException('Evento no encontrado.');
    }

    return this.prisma.design.create({
      data: {
        eventId,
        nombre: input.nombre.trim(),
      },
    });
  }

  findAll() {
    return this.prisma.event.findMany({
      include: { designs: true },
      orderBy: { fechaInicio: 'desc' },
    });
  }

  private validateEvent(input: CreateEventInput) {
    if (!input.nombre?.trim()) {
      throw new BadRequestException('El nombre del evento es obligatorio.');
    }

    const fechaInicio = new Date(input.fechaInicio);
    if (Number.isNaN(fechaInicio.getTime())) {
      throw new BadRequestException('La fecha de inicio no es válida.');
    }

    let fechaFin: Date | undefined;
    if (input.fechaFin) {
      fechaFin = new Date(input.fechaFin);
      if (Number.isNaN(fechaFin.getTime())) {
        throw new BadRequestException('La fecha de fin no es válida.');
      }
      if (fechaFin.getTime() < fechaInicio.getTime()) {
        throw new BadRequestException(
          'La fecha de fin no puede ser anterior a la fecha de inicio.',
        );
      }
    }

    return { fechaInicio, fechaFin };
  }
}
