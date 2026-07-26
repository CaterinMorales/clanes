import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { NivelCondicion, Moneda } from '../generated/prisma/enums';
import { NotificationsService } from '../notifications/notifications.service';

export interface CreateDonationRuleInput {
  monto: number;
  moneda: Moneda;
  motivo: string;
  condicion: NivelCondicion;
  nivel: number;
}

const CONDICIONES_VALIDAS = Object.values(NivelCondicion);
const MONEDAS_VALIDAS = Object.values(Moneda);

@Injectable()
export class DonationRulesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationsService: NotificationsService,
  ) {}

  async create(input: CreateDonationRuleInput) {
    this.validate(input);

    const jugadoresQueCumplen = await this.findJugadoresQueCumplen(
      input.condicion,
      input.nivel,
    );
    const shipIdPorUsuario = await this.resolveShipIdsPorUsuario(
      jugadoresQueCumplen,
    );

    const result = await this.prisma.$transaction(async (tx) => {
      const rule = await tx.donationRule.create({
        data: {
          monto: input.monto,
          moneda: input.moneda,
          motivo: input.motivo.trim(),
          condicion: input.condicion,
          nivel: input.nivel,
        },
      });

      const shipIds = jugadoresQueCumplen
        .map((userId) => shipIdPorUsuario.get(userId))
        .filter((shipId): shipId is string => !!shipId);

      if (shipIds.length > 0) {
        await tx.donation.createMany({
          data: shipIds.map((shipId) => ({
            shipId,
            monto: input.monto,
            moneda: input.moneda,
            motivo: input.motivo.trim(),
            tipo: 'OBLIGATORIA' as const,
            estado: 'PENDIENTE' as const,
            donationRuleId: rule.id,
          })),
        });
      }

      return { rule, donacionesGeneradas: shipIds.length };
    });

    if (jugadoresQueCumplen.length > 0) {
      await this.notifyObligacionGenerada(
        jugadoresQueCumplen,
        input.motivo.trim(),
      );
    }

    return result;
  }

  async findAllWithSummary() {
    const rules = await this.prisma.donationRule.findMany({
      orderBy: { createdAt: 'desc' },
    });

    if (rules.length === 0) {
      return [];
    }

    const counts = await this.prisma.donation.groupBy({
      by: ['donationRuleId', 'estado'],
      where: { donationRuleId: { not: null } },
      _count: { _all: true },
    });

    return rules.map((rule) => {
      const countsDeLaRegla = counts.filter(
        (count) => count.donationRuleId === rule.id,
      );
      const donacionesGeneradas = countsDeLaRegla.reduce(
        (total, count) => total + count._count._all,
        0,
      );
      const donacionesAprobadas =
        countsDeLaRegla.find((count) => count.estado === 'APROBADA')?._count
          ._all ?? 0;
      const donacionesPendientes =
        countsDeLaRegla.find((count) => count.estado === 'PENDIENTE')?._count
          ._all ?? 0;

      return {
        ...rule,
        donacionesGeneradas,
        donacionesAprobadas,
        donacionesPendientes,
      };
    });
  }

  private async notifyObligacionGenerada(userIds: string[], motivo: string) {
    await this.notificationsService.createMany(
      userIds.map((userId) => ({
        userId,
        tipo: 'OBLIGACION_GENERADA' as const,
        mensaje: `Se generó una donación obligatoria pendiente: ${motivo}.`,
      })),
    );
  }

  /**
   * Resuelve el barco al que se le imputa la donación obligatoria generada
   * para cada jugador: hoy (pendiente [32.2]) se sigue generando **una sola**
   * donación por jugador, no una por barco calificado — se le asigna a su
   * barco más antiguo declarado. El día que se evalúe/genere por barco
   * (Etapa 32, sub-tarea 32.2), este método deja de ser necesario.
   */
  private async resolveShipIdsPorUsuario(
    userIds: string[],
  ): Promise<Map<string, string>> {
    if (userIds.length === 0) {
      return new Map();
    }

    const ships = await this.prisma.ship.findMany({
      where: { userId: { in: userIds } },
      orderBy: { createdAt: 'asc' },
      select: { id: true, userId: true },
    });

    const shipIdPorUsuario = new Map<string, string>();
    for (const ship of ships) {
      if (!shipIdPorUsuario.has(ship.userId)) {
        shipIdPorUsuario.set(ship.userId, ship.id);
      }
    }
    return shipIdPorUsuario;
  }

  /**
   * Un jugador puede tener más de un barco: se lo evalúa por el nivel más
   * alto entre todos sus barcos (si califica por su barco principal, la
   * obligación aplica aunque haya declarado otro barco de nivel menor).
   */
  private async findJugadoresQueCumplen(
    condicion: NivelCondicion,
    nivel: number,
  ): Promise<string[]> {
    const ships = await this.prisma.ship.findMany({
      where: { user: { estado: 'APROBADO' } },
      select: { userId: true, nivelMapa: true },
    });

    const maxPorUsuario = new Map<string, number>();
    for (const ship of ships) {
      const actual = maxPorUsuario.get(ship.userId) ?? -Infinity;
      if (ship.nivelMapa > actual) {
        maxPorUsuario.set(ship.userId, ship.nivelMapa);
      }
    }

    const cumple = (nivelJugador: number) => {
      switch (condicion) {
        case 'IGUAL':
          return nivelJugador === nivel;
        case 'MAYOR_IGUAL':
          return nivelJugador >= nivel;
        case 'MENOR_IGUAL':
          return nivelJugador <= nivel;
        default:
          return false;
      }
    };

    return Array.from(maxPorUsuario.entries())
      .filter(([, nivelJugador]) => cumple(nivelJugador))
      .map(([userId]) => userId);
  }

  private validate(input: CreateDonationRuleInput) {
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
    if (!input.motivo?.trim()) {
      throw new BadRequestException('El motivo es obligatorio.');
    }
    if (!CONDICIONES_VALIDAS.includes(input.condicion)) {
      throw new BadRequestException('Condición de nivel inválida.');
    }
    if (
      typeof input.nivel !== 'number' ||
      Number.isNaN(input.nivel) ||
      input.nivel < 0
    ) {
      throw new BadRequestException(
        'El nivel de referencia debe ser un número válido.',
      );
    }
  }
}
