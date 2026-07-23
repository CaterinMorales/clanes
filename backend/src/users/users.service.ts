import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  findPending() {
    return this.prisma.user.findMany({
      where: { estado: 'PENDIENTE' },
      orderBy: { createdAt: 'asc' },
    });
  }

  async approve(id: string) {
    await this.ensureExists(id);
    return this.prisma.user.update({
      where: { id },
      data: { estado: 'APROBADO' },
    });
  }

  async reject(id: string) {
    await this.ensureExists(id);
    return this.prisma.user.update({
      where: { id },
      data: { estado: 'RECHAZADO' },
    });
  }

  private async ensureExists(id: string) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) {
      throw new NotFoundException('Usuario no encontrado.');
    }
  }
}
