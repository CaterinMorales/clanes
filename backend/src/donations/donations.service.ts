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

export interface CreateDonationInput {
  userId: string;
  monto: number;
  moneda: Moneda;
  motivo: string;
  tipo: DonationType;
}

export interface CreateDonationRequestInput {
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
  ) {}

  async createDirect(input: CreateDonationInput) {
    if (!input.userId) {
      throw new BadRequestException('Falta el jugador destinatario.');
    }
    this.validateMonto(input);
    if (!TIPOS_VALIDOS.includes(input.tipo)) {
      throw new BadRequestException('Tipo de donación inválido.');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: input.userId },
    });
    if (!user) {
      throw new NotFoundException('Jugador no encontrado.');
    }

    return this.prisma.donation.create({
      data: {
        userId: input.userId,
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

    return this.prisma.donation.create({
      data: {
        userId,
        monto: input.monto,
        moneda: input.moneda,
        motivo: input.motivo.trim(),
        tipo: 'OPCIONAL',
        estado: 'PENDIENTE',
        evidenciaUrl,
      },
    });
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
      include: {
        user: {
          select: {
            ships: {
              orderBy: { createdAt: 'asc' },
              take: 1,
              select: { nombre: true },
            },
          },
        },
      },
      orderBy: { fecha: 'desc' },
    });

    return donations.map((donation) => this.mapDonation(donation));
  }

  async findPending() {
    const donations = await this.prisma.donation.findMany({
      where: { estado: 'PENDIENTE', evidenciaUrl: { not: null } },
      include: {
        user: {
          select: {
            ships: {
              orderBy: { createdAt: 'asc' },
              take: 1,
              select: { nombre: true },
            },
          },
        },
      },
      orderBy: { fecha: 'desc' },
    });

    return donations.map((donation) => this.mapDonation(donation));
  }

  async attachEvidence(id: string, userId: string, evidenciaUrl: string) {
    const donation = await this.prisma.donation.findUnique({ where: { id } });
    if (!donation) {
      throw new NotFoundException('Donación no encontrada.');
    }
    if (donation.userId !== userId) {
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

    return this.prisma.donation.update({
      where: { id },
      data: { evidenciaUrl },
    });
  }

  private mapDonation(donation: {
    id: string;
    user: { ships: { nombre: string }[] };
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
      barco: donation.user.ships[0]?.nombre ?? '—',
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
      where: { userId },
      orderBy: { fecha: 'desc' },
    });

    return donations.map((donation) => ({
      id: donation.id,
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
      userId: existing.userId,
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
      userId: existing.userId,
      tipo: 'DONACION_RECHAZADA',
      mensaje: `Tu donación de ${existing.motivo} fue rechazada. Motivo: ${motivoRechazo.trim()}`,
      referenciaId: donation.id,
    });
    return donation;
  }

  private async ensurePending(id: string) {
    const donation = await this.prisma.donation.findUnique({ where: { id } });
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
