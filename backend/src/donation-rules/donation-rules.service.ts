import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { NivelCondicion, Moneda } from '../generated/prisma/enums';
import { NotificationsService } from '../notifications/notifications.service';
import { DiscordNotifierService } from '../discord/discord-notifier.service';

const CONDICION_LABELS: Record<NivelCondicion, string> = {
  IGUAL: 'igual a',
  MAYOR_IGUAL: 'mayor o igual a',
  MENOR_IGUAL: 'menor o igual a',
};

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
    private readonly discordNotifierService: DiscordNotifierService,
  ) {}

  async create(input: CreateDonationRuleInput) {
    this.validate(input);

    const barcosQueCumplen = await this.findBarcosQueCumplen(
      input.condicion,
      input.nivel,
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

      if (barcosQueCumplen.length > 0) {
        await tx.donation.createMany({
          data: barcosQueCumplen.map(({ shipId }) => ({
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

      return { rule, donacionesGeneradas: barcosQueCumplen.length };
    });

    if (barcosQueCumplen.length > 0) {
      await this.notifyObligacionGenerada(
        barcosQueCumplen.map(({ userId }) => userId),
        input.motivo.trim(),
      );
      await this.discordNotifierService.enviarGeneral(
        `Nueva donación obligatoria generada para ${barcosQueCumplen.length} barco(s): ${input.motivo.trim()}.`,
      );
    }

    return result;
  }

  /**
   * Aplica retroactivamente una regla ya existente a un barco declarado
   * después de que la regla se creó (Etapa 33) — evita que un barco nuevo
   * quede fuera de las obligaciones vigentes del clan hasta la próxima
   * regla. Reutiliza el mismo criterio de evaluación que `create()`.
   */
  async aplicarReglaABarco(reglaId: string, shipId: string) {
    const rule = await this.prisma.donationRule.findUnique({
      where: { id: reglaId },
    });
    if (!rule) {
      throw new NotFoundException('Regla de donación no encontrada.');
    }

    const ship = await this.prisma.ship.findUnique({ where: { id: shipId } });
    if (!ship) {
      throw new NotFoundException('Barco no encontrado.');
    }

    const yaAplicada = await this.prisma.donation.findFirst({
      where: { donationRuleId: reglaId, shipId },
    });
    if (yaAplicada) {
      throw new BadRequestException(
        'Este barco ya tiene una donación generada por esta regla.',
      );
    }

    if (!this.cumpleCondicion(rule.condicion, rule.nivel, ship.nivelMapa)) {
      throw new BadRequestException(
        `El barco no cumple la condición de la regla (nivel de mapa ${ship.nivelMapa}, la regla exige ${CONDICION_LABELS[rule.condicion]} ${rule.nivel}).`,
      );
    }

    const donation = await this.prisma.donation.create({
      data: {
        shipId,
        monto: rule.monto,
        moneda: rule.moneda,
        motivo: rule.motivo,
        tipo: 'OBLIGATORIA',
        estado: 'PENDIENTE',
        donationRuleId: rule.id,
      },
    });

    await this.notifyObligacionGenerada([ship.userId], rule.motivo);
    await this.discordNotifierService.enviarGeneral(
      `Nueva donación obligatoria generada: ${ship.nombre} — ${rule.motivo}.`,
    );

    return donation;
  }

  async findAllWithSummary() {
    const rules = await this.prisma.donationRule.findMany({
      orderBy: { createdAt: 'desc' },
    });

    if (rules.length === 0) {
      return [];
    }

    const ruleIds = rules.map((rule) => rule.id);

    const [counts, donacionesPorRegla] = await Promise.all([
      this.prisma.donation.groupBy({
        by: ['donationRuleId', 'estado'],
        where: { donationRuleId: { not: null } },
        _count: { _all: true },
      }),
      this.prisma.donation.findMany({
        where: { donationRuleId: { in: ruleIds } },
        select: { donationRuleId: true, shipId: true },
      }),
    ]);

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
      const shipIdsAplicados = donacionesPorRegla
        .filter((donation) => donation.donationRuleId === rule.id)
        .map((donation) => donation.shipId);

      return {
        ...rule,
        donacionesGeneradas,
        donacionesAprobadas,
        donacionesPendientes,
        shipIdsAplicados,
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
   * Cada barco declarado se evalúa de forma independiente contra su propio
   * nivelMapa — un jugador con 2 barcos que califican genera 2 donaciones
   * (una por barco), no una sola imputada arbitrariamente a uno de ellos.
   */
  private async findBarcosQueCumplen(
    condicion: NivelCondicion,
    nivel: number,
  ): Promise<{ shipId: string; userId: string; nombre: string }[]> {
    const ships = await this.prisma.ship.findMany({
      where: { user: { estado: 'APROBADO' } },
      select: { id: true, userId: true, nombre: true, nivelMapa: true },
    });

    return ships
      .filter((ship) => this.cumpleCondicion(condicion, nivel, ship.nivelMapa))
      .map((ship) => ({
        shipId: ship.id,
        userId: ship.userId,
        nombre: ship.nombre,
      }));
  }

  private cumpleCondicion(
    condicion: NivelCondicion,
    nivelReferencia: number,
    nivelBarco: number,
  ): boolean {
    switch (condicion) {
      case 'IGUAL':
        return nivelBarco === nivelReferencia;
      case 'MAYOR_IGUAL':
        return nivelBarco >= nivelReferencia;
      case 'MENOR_IGUAL':
        return nivelBarco <= nivelReferencia;
      default:
        return false;
    }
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
