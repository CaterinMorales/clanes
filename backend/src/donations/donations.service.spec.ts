import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { DonationsService } from './donations.service';
import { PrismaService } from '../prisma/prisma.service';

describe('DonationsService', () => {
  let service: DonationsService;
  let prisma: {
    donation: { create: jest.Mock };
    user: { findUnique: jest.Mock };
  };

  beforeEach(async () => {
    prisma = {
      donation: { create: jest.fn() },
      user: { findUnique: jest.fn() },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DonationsService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<DonationsService>(DonationsService);
  });

  describe('createDirect', () => {
    const validInput = {
      userId: 'user-1',
      monto: 100,
      moneda: 'ORO',
      motivo: 'Aporte al evento',
      tipo: 'OPCIONAL' as const,
    };

    it('crea la donación ya en estado APROBADA', async () => {
      prisma.user.findUnique.mockResolvedValue({ id: 'user-1' });
      prisma.donation.create.mockResolvedValue({
        id: 'donation-1',
        ...validInput,
        estado: 'APROBADA',
      });

      const result = await service.createDirect(validInput);

      expect(prisma.donation.create).toHaveBeenCalledWith({
        data: {
          userId: 'user-1',
          monto: 100,
          moneda: 'ORO',
          motivo: 'Aporte al evento',
          tipo: 'OPCIONAL',
          estado: 'APROBADA',
        },
      });
      expect(result.estado).toBe('APROBADA');
    });

    it('rechaza si el monto no es mayor a 0', async () => {
      await expect(
        service.createDirect({ ...validInput, monto: 0 }),
      ).rejects.toThrow(BadRequestException);
      expect(prisma.donation.create).not.toHaveBeenCalled();
    });

    it('rechaza si la moneda está vacía', async () => {
      await expect(
        service.createDirect({ ...validInput, moneda: '  ' }),
      ).rejects.toThrow(BadRequestException);
    });

    it('rechaza si el motivo está vacío', async () => {
      await expect(
        service.createDirect({ ...validInput, motivo: '' }),
      ).rejects.toThrow(BadRequestException);
    });

    it('rechaza un tipo de donación inválido', async () => {
      await expect(
        service.createDirect({
          ...validInput,
          tipo: 'INVALIDO' as unknown as typeof validInput.tipo,
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('rechaza si el jugador destinatario no existe', async () => {
      prisma.user.findUnique.mockResolvedValue(null);

      await expect(service.createDirect(validInput)).rejects.toThrow(
        NotFoundException,
      );
      expect(prisma.donation.create).not.toHaveBeenCalled();
    });
  });

  describe('createRequest', () => {
    const validInput = {
      monto: 50,
      moneda: 'PERLAS',
      motivo: 'Solicitud voluntaria',
    };
    const evidenciaUrl =
      'https://res.cloudinary.com/demo/image/upload/evidencia.jpg';

    it('crea la donación en estado PENDIENTE, tipo OPCIONAL, con la evidencia', async () => {
      prisma.donation.create.mockResolvedValue({
        id: 'donation-1',
        userId: 'user-1',
        ...validInput,
        tipo: 'OPCIONAL',
        estado: 'PENDIENTE',
        evidenciaUrl,
      });

      const result = await service.createRequest(
        'user-1',
        validInput,
        evidenciaUrl,
      );

      expect(prisma.donation.create).toHaveBeenCalledWith({
        data: {
          userId: 'user-1',
          monto: 50,
          moneda: 'PERLAS',
          motivo: 'Solicitud voluntaria',
          tipo: 'OPCIONAL',
          estado: 'PENDIENTE',
          evidenciaUrl,
        },
      });
      expect(result.estado).toBe('PENDIENTE');
      expect(result.tipo).toBe('OPCIONAL');
    });

    it('rechaza la solicitud si no se adjuntó evidencia', async () => {
      await expect(
        service.createRequest('user-1', validInput, undefined),
      ).rejects.toThrow(BadRequestException);
      expect(prisma.donation.create).not.toHaveBeenCalled();
    });

    it('rechaza si el monto no es mayor a 0, incluso con evidencia', async () => {
      await expect(
        service.createRequest(
          'user-1',
          { ...validInput, monto: 0 },
          evidenciaUrl,
        ),
      ).rejects.toThrow(BadRequestException);
      expect(prisma.donation.create).not.toHaveBeenCalled();
    });
  });
});
