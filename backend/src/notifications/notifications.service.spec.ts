import { Test, TestingModule } from '@nestjs/testing';
import { NotificationsService } from './notifications.service';
import { PrismaService } from '../prisma/prisma.service';

describe('NotificationsService', () => {
  let service: NotificationsService;
  let prisma: {
    notification: { create: jest.Mock; createMany: jest.Mock };
  };

  beforeEach(async () => {
    prisma = {
      notification: {
        create: jest.fn(),
        createMany: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        NotificationsService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<NotificationsService>(NotificationsService);
  });

  describe('create', () => {
    it('crea una notificación con los datos indicados', async () => {
      prisma.notification.create.mockResolvedValue({ id: 'notif-1' });

      const result = await service.create({
        userId: 'user-1',
        tipo: 'INGRESO_APROBADO',
        mensaje: 'Tu ingreso al clan fue aprobado.',
      });

      expect(prisma.notification.create).toHaveBeenCalledWith({
        data: {
          userId: 'user-1',
          tipo: 'INGRESO_APROBADO',
          mensaje: 'Tu ingreso al clan fue aprobado.',
          referenciaId: undefined,
        },
      });
      expect(result.id).toBe('notif-1');
    });

    it('persiste referenciaId cuando se indica', async () => {
      prisma.notification.create.mockResolvedValue({ id: 'notif-1' });

      await service.create({
        userId: 'user-1',
        tipo: 'DONACION_APROBADA',
        mensaje: 'Tu donación fue aprobada.',
        referenciaId: 'donation-1',
      });

      expect(prisma.notification.create).toHaveBeenCalledWith({
        data: {
          userId: 'user-1',
          tipo: 'DONACION_APROBADA',
          mensaje: 'Tu donación fue aprobada.',
          referenciaId: 'donation-1',
        },
      });
    });
  });

  describe('createMany', () => {
    it('crea una notificación por cada input indicado', async () => {
      prisma.notification.createMany.mockResolvedValue({ count: 2 });

      await service.createMany([
        { userId: 'user-1', tipo: 'DISENO_DISPONIBLE', mensaje: 'Mensaje 1' },
        { userId: 'user-2', tipo: 'DISENO_DISPONIBLE', mensaje: 'Mensaje 1' },
      ]);

      expect(prisma.notification.createMany).toHaveBeenCalledWith({
        data: [
          {
            userId: 'user-1',
            tipo: 'DISENO_DISPONIBLE',
            mensaje: 'Mensaje 1',
            referenciaId: undefined,
          },
          {
            userId: 'user-2',
            tipo: 'DISENO_DISPONIBLE',
            mensaje: 'Mensaje 1',
            referenciaId: undefined,
          },
        ],
      });
    });

    it('no llama a prisma si la lista está vacía', async () => {
      const result = await service.createMany([]);

      expect(prisma.notification.createMany).not.toHaveBeenCalled();
      expect(result).toEqual({ count: 0 });
    });
  });
});
