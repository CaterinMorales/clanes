import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { PermissionsService } from './permissions.service';
import { PrismaService } from '../prisma/prisma.service';

describe('PermissionsService', () => {
  let service: PermissionsService;
  let prisma: {
    permission: { findMany: jest.Mock; findUnique: jest.Mock };
    rolePermission: {
      upsert: jest.Mock;
      deleteMany: jest.Mock;
      findMany: jest.Mock;
    };
  };

  beforeEach(async () => {
    prisma = {
      permission: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
      },
      rolePermission: {
        upsert: jest.fn(),
        deleteMany: jest.fn(),
        findMany: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PermissionsService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<PermissionsService>(PermissionsService);
  });

  describe('findAll', () => {
    it('arma la estructura esperada con los roles que tienen cada permiso', async () => {
      prisma.permission.findMany.mockResolvedValue([
        {
          id: 'perm-1',
          clave: 'donaciones.aprobar',
          etiqueta: 'Aprobar donación',
          descripcion: null,
          roles: [{ role: 'ADMIN' }, { role: 'SUPER_ADMIN' }],
        },
      ]);

      const result = await service.findAll();

      expect(prisma.permission.findMany).toHaveBeenCalledWith({
        orderBy: { clave: 'asc' },
        include: { roles: true },
      });
      expect(result).toEqual([
        {
          id: 'perm-1',
          clave: 'donaciones.aprobar',
          etiqueta: 'Aprobar donación',
          descripcion: null,
          roles: ['ADMIN', 'SUPER_ADMIN'],
        },
      ]);
    });
  });

  describe('setRolePermission', () => {
    it('crea la fila de RolePermission cuando habilitado es true', async () => {
      prisma.permission.findUnique.mockResolvedValue({
        id: 'perm-1',
        clave: 'donaciones.aprobar',
        etiqueta: 'Aprobar donación',
        descripcion: null,
      });
      prisma.rolePermission.findMany.mockResolvedValue([{ role: 'ADMIN' }]);

      await service.setRolePermission('perm-1', 'ADMIN' as any, true);

      expect(prisma.rolePermission.upsert).toHaveBeenCalledWith({
        where: {
          role_permissionId: { role: 'ADMIN', permissionId: 'perm-1' },
        },
        update: {},
        create: { role: 'ADMIN', permissionId: 'perm-1' },
      });
      expect(prisma.rolePermission.deleteMany).not.toHaveBeenCalled();
    });

    it('borra la fila de RolePermission cuando habilitado es false', async () => {
      prisma.permission.findUnique.mockResolvedValue({
        id: 'perm-1',
        clave: 'donaciones.aprobar',
        etiqueta: 'Aprobar donación',
        descripcion: null,
      });
      prisma.rolePermission.findMany.mockResolvedValue([]);

      await service.setRolePermission('perm-1', 'ADMIN' as any, false);

      expect(prisma.rolePermission.deleteMany).toHaveBeenCalledWith({
        where: { role: 'ADMIN', permissionId: 'perm-1' },
      });
      expect(prisma.rolePermission.upsert).not.toHaveBeenCalled();
    });

    it('lanza NotFoundException si el permiso no existe', async () => {
      prisma.permission.findUnique.mockResolvedValue(null);

      await expect(
        service.setRolePermission('no-existe', 'ADMIN' as any, true),
      ).rejects.toThrow(NotFoundException);
      expect(prisma.rolePermission.upsert).not.toHaveBeenCalled();
      expect(prisma.rolePermission.deleteMany).not.toHaveBeenCalled();
    });
  });
});
