import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';

export interface CreateEventInput {
  nombre: string;
  fechaInicio: string;
  fechaFin?: string;
}

export interface CreateDesignInput {
  nombre: string;
  imagenUrl?: string;
}

export type EventEstado = 'PROXIMAMENTE' | 'EN_CURSO' | 'FINALIZADO';

@Injectable()
export class EventsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationsService: NotificationsService,
  ) {}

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

  async update(id: string, input: CreateEventInput) {
    const event = await this.prisma.event.findUnique({ where: { id } });
    if (!event) {
      throw new NotFoundException('Evento no encontrado.');
    }

    const { fechaInicio, fechaFin } = this.validateEvent(input);

    return this.prisma.event.update({
      where: { id },
      data: {
        nombre: input.nombre.trim(),
        fechaInicio,
        fechaFin: fechaFin ?? null,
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

    const design = await this.prisma.design.create({
      data: {
        eventId,
        nombre: input.nombre.trim(),
        imagenUrl: input.imagenUrl,
      },
    });

    const jugadores = await this.prisma.user.findMany({
      where: { estado: 'APROBADO' },
      select: { id: true },
    });
    await this.notificationsService.createMany(
      jugadores.map((jugador) => ({
        userId: jugador.id,
        tipo: 'DISENO_DISPONIBLE' as const,
        mensaje: `Nuevo diseño disponible: ${design.nombre}.`,
        referenciaId: design.id,
      })),
    );

    return design;
  }

  async findAll(incluirFinalizados = false) {
    const events = await this.prisma.event.findMany({
      include: { designs: true },
      orderBy: { fechaInicio: 'desc' },
    });

    const eventosConEstado = events.map((event) => ({
      ...event,
      estado: this.calcularEstado(event.fechaInicio, event.fechaFin),
    }));

    if (incluirFinalizados) {
      return eventosConEstado;
    }

    return eventosConEstado.filter((event) => event.estado !== 'FINALIZADO');
  }

  private calcularEstado(
    fechaInicio: Date,
    fechaFin: Date | null,
    ahora: Date = new Date(),
  ): EventEstado {
    if (ahora.getTime() < fechaInicio.getTime()) {
      return 'PROXIMAMENTE';
    }
    if (fechaFin && ahora.getTime() > fechaFin.getTime()) {
      return 'FINALIZADO';
    }
    return 'EN_CURSO';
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
