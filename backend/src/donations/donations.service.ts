import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import {
  DonationType,
  DonationStatus,
  Moneda,
} from '../generated/prisma/enums';
import { NotificationsService } from '../notifications/notifications.service';
import { DiscordNotifierService } from '../discord/discord-notifier.service';

export interface CreateDonationInput {
  shipId: string;
  monto: number;
  moneda: Moneda;
  motivo: string;
  tipo: DonationType;
}

export interface CreateDonationRequestInput {
  shipId?: string;
  monto: number;
  moneda: Moneda;
  motivo: string;
}

export interface UpdateDonationInput {
  shipId: string;
  monto: number;
  moneda: Moneda;
  motivo: string;
}

export interface FindDonationsFilters {
  tipo?: string;
  estado?: string;
}

const TIPOS_VALIDOS = Object.values(DonationType);
const ESTADOS_VALIDOS = Object.values(DonationStatus);
const MONEDAS_VALIDAS = Object.values(Moneda);

@Injectable()
export class DonationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationsService: NotificationsService,
    private readonly discordNotifierService: DiscordNotifierService,
  ) {}

  async createDirect(input: CreateDonationInput) {
    if (!input.shipId) {
      throw new BadRequestException('Falta el barco destinatario.');
    }
    this.validateMonto(input);
    if (!TIPOS_VALIDOS.includes(input.tipo)) {
      throw new BadRequestException('Tipo de donación inválido.');
    }

    const ship = await this.prisma.ship.findUnique({
      where: { id: input.shipId },
    });
    if (!ship) {
      throw new NotFoundException('Barco no encontrado.');
    }

    return this.prisma.donation.create({
      data: {
        shipId: input.shipId,
        monto: input.monto,
        moneda: input.moneda,
        motivo: input.motivo.trim(),
        tipo: input.tipo,
        estado: 'APROBADA',
      },
    });
  }

  async createRequest(
    userId: string,
    input: CreateDonationRequestInput,
    evidenciaUrl: string | undefined,
  ) {
    this.validateMonto(input);
    if (!evidenciaUrl) {
      throw new BadRequestException('Debe adjuntar una imagen como evidencia.');
    }
    const shipId = await this.resolveShipId(userId, input.shipId);

    const donation = await this.prisma.donation.create({
      data: {
        shipId,
        monto: input.monto,
        moneda: input.moneda,
        motivo: input.motivo.trim(),
        tipo: 'OPCIONAL',
        estado: 'PENDIENTE',
        evidenciaUrl,
      },
      include: { ship: { select: { nombre: true } } },
    });
    await this.discordNotifierService.enviarAccionAdmin(
      `Donación pendiente de revisión: ${donation.ship.nombre} — ${donation.motivo}.`,
    );
    return donation;
  }

  async findAll(filters: FindDonationsFilters) {
    if (filters.tipo && !TIPOS_VALIDOS.includes(filters.tipo as DonationType)) {
      throw new BadRequestException('Tipo de donación inválido.');
    }
    if (
      filters.estado &&
      !ESTADOS_VALIDOS.includes(filters.estado as DonationStatus)
    ) {
      throw new BadRequestException('Estado de donación inválido.');
    }

    const donations = await this.prisma.donation.findMany({
      where: {
        ...(filters.tipo ? { tipo: filters.tipo as DonationType } : {}),
        ...(filters.estado ? { estado: filters.estado as DonationStatus } : {}),
      },
      include: { ship: { select: { nombre: true } } },
      orderBy: { fecha: 'desc' },
    });

    return donations.map((donation) => this.mapDonation(donation));
  }

  async findPending() {
    const donations = await this.prisma.donation.findMany({
      where: { estado: 'PENDIENTE', evidenciaUrl: { not: null } },
      include: { ship: { select: { nombre: true } } },
      orderBy: { fecha: 'desc' },
    });

    return donations.map((donation) => this.mapDonation(donation));
  }

  async attachEvidence(id: string, userId: string, evidenciaUrl: string) {
    const donation = await this.prisma.donation.findUnique({
      where: { id },
      include: { ship: { select: { userId: true, nombre: true } } },
    });
    if (!donation) {
      throw new NotFoundException('Donación no encontrada.');
    }
    if (donation.ship.userId !== userId) {
      throw new ForbiddenException(
        'No podés subir evidencia de una donación que no es tuya.',
      );
    }
    if (donation.estado !== 'PENDIENTE') {
      throw new BadRequestException(
        'Solo se puede subir evidencia a una donación pendiente.',
      );
    }
    if (donation.evidenciaUrl) {
      throw new BadRequestException(
        'Esta donación ya tiene evidencia cargada.',
      );
    }

    const updated = await this.prisma.donation.update({
      where: { id },
      data: { evidenciaUrl },
    });
    await this.discordNotifierService.enviarAccionAdmin(
      `Donación pendiente de revisión: ${donation.ship.nombre} — ${donation.motivo}.`,
    );
    return updated;
  }

  /**
   * Solo se pueden editar donaciones `PENDIENTE` — una vez `APROBADA` o
   * `RECHAZADA` quedan como registro histórico, igual que el resto de las
   * entidades del sistema.
   */
  async updateDonation(id: string, input: UpdateDonationInput) {
    const donation = await this.prisma.donation.findUnique({ where: { id } });
    if (!donation) {
      throw new NotFoundException('Donación no encontrada.');
    }
    if (donation.estado !== 'PENDIENTE') {
      throw new BadRequestException(
        'Solo se pueden editar donaciones pendientes.',
      );
    }
    this.validateMonto(input);

    if (input.shipId !== donation.shipId) {
      const ship = await this.prisma.ship.findUnique({
        where: { id: input.shipId },
      });
      if (!ship) {
        throw new NotFoundException('Barco no encontrado.');
      }
    }

    return this.prisma.donation.update({
      where: { id },
      data: {
        shipId: input.shipId,
        monto: input.monto,
        moneda: input.moneda,
        motivo: input.motivo.trim(),
      },
    });
  }

  private mapDonation(donation: {
    id: string;
    shipId: string;
    ship: { nombre: string };
    monto: unknown;
    moneda: Moneda;
    fecha: Date;
    motivo: string;
    tipo: DonationType;
    estado: DonationStatus;
    evidenciaUrl: string | null;
    comentarioAdmin: string | null;
    motivoRechazo: string | null;
  }) {
    return {
      id: donation.id,
      shipId: donation.shipId,
      barco: donation.ship.nombre,
      monto: donation.monto,
      moneda: donation.moneda,
      fecha: donation.fecha,
      motivo: donation.motivo,
      tipo: donation.tipo,
      estado: donation.estado,
      evidenciaUrl: donation.evidenciaUrl,
      comentarioAdmin: donation.comentarioAdmin,
      motivoRechazo: donation.motivoRechazo,
    };
  }

  async findMe(userId: string) {
    const donations = await this.prisma.donation.findMany({
      where: { ship: { userId } },
      include: { ship: { select: { nombre: true, idCuenta: true } } },
      orderBy: { fecha: 'desc' },
    });

    return donations.map((donation) => ({
      id: donation.id,
      barco: donation.ship.nombre,
      idCuenta: donation.ship.idCuenta,
      monto: donation.monto,
      moneda: donation.moneda,
      fecha: donation.fecha,
      motivo: donation.motivo,
      tipo: donation.tipo,
      estado: donation.estado,
      evidenciaUrl: donation.evidenciaUrl,
      comentarioAdmin: donation.comentarioAdmin,
      motivoRechazo: donation.motivoRechazo,
    }));
  }

  async approve(id: string) {
    const existing = await this.ensurePending(id);
    const donation = await this.prisma.donation.update({
      where: { id },
      data: { estado: 'APROBADA' },
    });
    await this.notificationsService.create({
      userId: existing.ship.userId,
      tipo: 'DONACION_APROBADA',
      mensaje: `Tu donación de ${existing.motivo} fue aprobada.`,
      referenciaId: donation.id,
    });
    return donation;
  }

  async reject(id: string, motivoRechazo: string) {
    if (!motivoRechazo?.trim()) {
      throw new BadRequestException(
        'Debe indicar un motivo para rechazar la solicitud.',
      );
    }
    const existing = await this.ensurePending(id);
    const donation = await this.prisma.donation.update({
      where: { id },
      data: { estado: 'RECHAZADA', motivoRechazo: motivoRechazo.trim() },
    });
    await this.notificationsService.create({
      userId: existing.ship.userId,
      tipo: 'DONACION_RECHAZADA',
      mensaje: `Tu donación de ${existing.motivo} fue rechazada. Motivo: ${motivoRechazo.trim()}`,
      referenciaId: donation.id,
    });
    return donation;
  }

  private async ensurePending(id: string) {
    const donation = await this.prisma.donation.findUnique({
      where: { id },
      include: { ship: { select: { userId: true } } },
    });
    if (!donation) {
      throw new NotFoundException('Donación no encontrada.');
    }
    if (donation.estado !== 'PENDIENTE') {
      throw new BadRequestException(
        'Solo se pueden aprobar o rechazar solicitudes pendientes.',
      );
    }
    return donation;
  }

  /**
   * Resuelve para qué barco es una solicitud de donación de autogestión: si
   * el jugador indicó un barco, valida que sea suyo; si no indicó ninguno,
   * solo se puede inferir automáticamente si tiene una única cuenta
   * declarada (con 2+ cuentas debe elegir explícitamente, ver [32.3]).
   */
  private async resolveShipId(
    userId: string,
    shipIdInput: string | undefined,
  ): Promise<string> {
    if (shipIdInput) {
      const ship = await this.prisma.ship.findUnique({
        where: { id: shipIdInput },
      });
      if (!ship || ship.userId !== userId) {
        throw new ForbiddenException('El barco indicado no te pertenece.');
      }
      return ship.id;
    }

    const ships = await this.prisma.ship.findMany({
      where: { userId },
      orderBy: { createdAt: 'asc' },
    });
    if (ships.length === 0) {
      throw new BadRequestException(
        'Debe declarar un barco antes de solicitar una donación.',
      );
    }
    if (ships.length > 1) {
      throw new BadRequestException(
        'Debe indicar para qué barco es la donación.',
      );
    }
    return ships[0].id;
  }

  private validateMonto(input: {
    monto: number;
    moneda: Moneda;
    motivo: string;
  }) {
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
  }
}
