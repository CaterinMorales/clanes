import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { DonationType } from '../generated/prisma/enums';

export interface CreateDonationInput {
  userId: string;
  monto: number;
  moneda: string;
  motivo: string;
  tipo: DonationType;
}

export interface CreateDonationRequestInput {
  monto: number;
  moneda: string;
  motivo: string;
}

const TIPOS_VALIDOS = Object.values(DonationType);

@Injectable()
export class DonationsService {
  constructor(private readonly prisma: PrismaService) {}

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
        moneda: input.moneda.trim(),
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
        moneda: input.moneda.trim(),
        motivo: input.motivo.trim(),
        tipo: 'OPCIONAL',
        estado: 'PENDIENTE',
        evidenciaUrl,
      },
    });
  }

  private validateMonto(input: {
    monto: number;
    moneda: string;
    motivo: string;
  }) {
    if (
      typeof input.monto !== 'number' ||
      Number.isNaN(input.monto) ||
      input.monto <= 0
    ) {
      throw new BadRequestException('El monto debe ser mayor a 0.');
    }
    if (!input.moneda?.trim()) {
      throw new BadRequestException('La moneda es obligatoria.');
    }
    if (!input.motivo?.trim()) {
      throw new BadRequestException('El motivo es obligatorio.');
    }
  }
}
