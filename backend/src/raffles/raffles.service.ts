import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Prisma } from '../generated/prisma/client';
import { SorteoTipo, TicketCriterio, RankingCriterio } from '../generated/prisma/enums';

export interface CreateSorteoPremioInput {
  nombre: string;
  descripcion?: string;
  imagenUrl?: string;
  orden: number;
}

export interface CreateSorteoReglaTicketInput {
  criterio: TicketCriterio;
  montoPorTicket: number;
  fechaDesde: string | Date;
  fechaHasta: string | Date;
}

export interface CreateSorteoCriterioRankingInput {
  criterio: RankingCriterio;
  fechaDesde: string | Date;
  fechaHasta: string | Date;
}

export interface CreateSorteoInput {
  titulo: string;
  descripcion: string;
  imagenUrl?: string;
  tipo: SorteoTipo;
  fechaInicio: string | Date;
  incluirTodosLosBarcos?: boolean;
  participantesShipIds?: string[];
  premios: CreateSorteoPremioInput[];
  reglasTicket?: CreateSorteoReglaTicketInput[];
  criterioRanking?: CreateSorteoCriterioRankingInput;
}

export type UpdateSorteoInput = CreateSorteoInput;

const TIPOS_VALIDOS = Object.values(SorteoTipo);
const TICKET_CRITERIOS_VALIDOS = Object.values(TicketCriterio);
const RANKING_CRITERIOS_VALIDOS = Object.values(RankingCriterio);

const SORTEO_INCLUDE = {
  premios: { orderBy: { orden: 'asc' as const } },
  participantes: true,
  reglasTicket: true,
  criteriosRanking: true,
};

@Injectable()
export class RafflesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(input: CreateSorteoInput) {
    this.validate(input);

    const sorteoId = await this.prisma.$transaction(async (tx) => {
      const sorteo = await tx.sorteo.create({
        data: this.buildSorteoData(input),
      });

      await this.crearConfigRelacionada(tx, sorteo.id, input);

      return sorteo.id;
    });

    return this.findOne(sorteoId);
  }

  async update(id: string, input: CreateSorteoInput) {
    const existing = await this.prisma.sorteo.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Sorteo no encontrado.');
    }
    if (existing.estado !== 'BORRADOR') {
      throw new BadRequestException(
        'Solo se puede editar un sorteo mientras está en borrador.',
      );
    }

    this.validate(input);

    await this.prisma.$transaction(async (tx) => {
      await tx.sorteo.update({ where: { id }, data: this.buildSorteoData(input) });

      await tx.sorteoParticipante.deleteMany({ where: { sorteoId: id } });
      await tx.sorteoPremio.deleteMany({ where: { sorteoId: id } });
      await tx.sorteoReglaTicket.deleteMany({ where: { sorteoId: id } });
      await tx.sorteoCriterioRanking.deleteMany({ where: { sorteoId: id } });

      await this.crearConfigRelacionada(tx, id, input);
    });

    return this.findOne(id);
  }

  async findOne(id: string) {
    const sorteo = await this.prisma.sorteo.findUnique({
      where: { id },
      include: SORTEO_INCLUDE,
    });
    if (!sorteo) {
      throw new NotFoundException('Sorteo no encontrado.');
    }
    return sorteo;
  }

  async findAll() {
    return this.prisma.sorteo.findMany({
      orderBy: { createdAt: 'desc' },
      include: SORTEO_INCLUDE,
    });
  }

  private buildSorteoData(input: CreateSorteoInput) {
    return {
      titulo: input.titulo.trim(),
      descripcion: input.descripcion.trim(),
      imagenUrl: input.imagenUrl,
      tipo: input.tipo,
      fechaInicio: new Date(input.fechaInicio),
      incluirTodosLosBarcos:
        input.tipo === 'AZAR' ? Boolean(input.incluirTodosLosBarcos) : false,
    };
  }

  private async crearConfigRelacionada(
    tx: Prisma.TransactionClient,
    sorteoId: string,
    input: CreateSorteoInput,
  ) {
    await tx.sorteoPremio.createMany({
      data: input.premios.map((premio) => ({
        sorteoId,
        nombre: premio.nombre.trim(),
        descripcion: premio.descripcion?.trim(),
        imagenUrl: premio.imagenUrl,
        orden: premio.orden,
      })),
    });

    if (input.tipo === 'AZAR' && !input.incluirTodosLosBarcos) {
      const shipIds = input.participantesShipIds ?? [];
      if (shipIds.length > 0) {
        await tx.sorteoParticipante.createMany({
          data: shipIds.map((shipId) => ({ sorteoId, shipId })),
        });
      }
    }

    if (input.tipo === 'TICKETS') {
      await tx.sorteoReglaTicket.createMany({
        data: (input.reglasTicket ?? []).map((regla) => ({
          sorteoId,
          criterio: regla.criterio,
          montoPorTicket: regla.montoPorTicket,
          fechaDesde: new Date(regla.fechaDesde),
          fechaHasta: new Date(regla.fechaHasta),
        })),
      });
    }

    if (input.tipo === 'RANKING' && input.criterioRanking) {
      await tx.sorteoCriterioRanking.create({
        data: {
          sorteoId,
          criterio: input.criterioRanking.criterio,
          fechaDesde: new Date(input.criterioRanking.fechaDesde),
          fechaHasta: new Date(input.criterioRanking.fechaHasta),
        },
      });
    }
  }

  private validate(input: CreateSorteoInput) {
    if (!input.titulo?.trim()) {
      throw new BadRequestException('El título es obligatorio.');
    }
    if (!input.descripcion?.trim()) {
      throw new BadRequestException(
        'La descripción (reglas del sorteo) es obligatoria.',
      );
    }
    if (!TIPOS_VALIDOS.includes(input.tipo)) {
      throw new BadRequestException('Tipo de sorteo inválido.');
    }
    if (
      !input.fechaInicio ||
      Number.isNaN(new Date(input.fechaInicio).getTime())
    ) {
      throw new BadRequestException(
        'La fecha de inicio es obligatoria y debe ser válida.',
      );
    }
    if (!Array.isArray(input.premios) || input.premios.length === 0) {
      throw new BadRequestException('El sorteo debe tener al menos un premio.');
    }
    for (const premio of input.premios) {
      if (!premio.nombre?.trim()) {
        throw new BadRequestException('Cada premio debe tener un nombre.');
      }
      if (typeof premio.orden !== 'number' || premio.orden < 0) {
        throw new BadRequestException(
          'Cada premio debe tener un orden válido.',
        );
      }
    }

    if (input.tipo === 'AZAR') {
      const sinParticipantes =
        !input.participantesShipIds || input.participantesShipIds.length === 0;
      if (!input.incluirTodosLosBarcos && sinParticipantes) {
        throw new BadRequestException(
          'Debe incluir todos los barcos o elegir al menos un participante.',
        );
      }
    }

    if (input.tipo === 'TICKETS') {
      if (!input.reglasTicket || input.reglasTicket.length === 0) {
        throw new BadRequestException(
          'Un sorteo por tickets debe tener al menos una regla de ticket.',
        );
      }
      for (const regla of input.reglasTicket) {
        if (!TICKET_CRITERIOS_VALIDOS.includes(regla.criterio)) {
          throw new BadRequestException('Criterio de ticket inválido.');
        }
        if (regla.criterio === 'ASISTENCIA_GUERRA') {
          throw new BadRequestException(
            'El criterio de asistencia a guerras todavía no está disponible.',
          );
        }
        if (
          typeof regla.montoPorTicket !== 'number' ||
          regla.montoPorTicket <= 0
        ) {
          throw new BadRequestException(
            'El monto por ticket debe ser mayor a 0.',
          );
        }
        this.validarRangoFechas(regla.fechaDesde, regla.fechaHasta);
      }
    }

    if (input.tipo === 'RANKING') {
      if (!input.criterioRanking) {
        throw new BadRequestException(
          'Un sorteo por ranking debe tener un criterio configurado.',
        );
      }
      if (
        !RANKING_CRITERIOS_VALIDOS.includes(input.criterioRanking.criterio)
      ) {
        throw new BadRequestException('Criterio de ranking inválido.');
      }
      if (input.criterioRanking.criterio === 'CANTIDAD_GUERRAS') {
        throw new BadRequestException(
          'El criterio de cantidad de guerras todavía no está disponible.',
        );
      }
      this.validarRangoFechas(
        input.criterioRanking.fechaDesde,
        input.criterioRanking.fechaHasta,
      );
    }
  }

  private validarRangoFechas(desde: string | Date, hasta: string | Date) {
    const fechaDesde = new Date(desde);
    const fechaHasta = new Date(hasta);
    if (
      Number.isNaN(fechaDesde.getTime()) ||
      Number.isNaN(fechaHasta.getTime())
    ) {
      throw new BadRequestException('Rango de fechas inválido.');
    }
    if (fechaDesde >= fechaHasta) {
      throw new BadRequestException(
        'La fecha "desde" debe ser anterior a la fecha "hasta".',
      );
    }
  }
}
