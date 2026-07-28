import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

export interface CreateAnnouncementInput {
  titulo: string;
  contenido: string;
  autorId: string;
  linkUrl?: string;
}

export interface UpdateAnnouncementInput {
  titulo?: string;
  contenido?: string;
}

@Injectable()
export class AnnouncementsService {
  constructor(private readonly prisma: PrismaService) {}

  findAll() {
    return this.prisma.announcement.findMany({
      orderBy: { createdAt: 'desc' },
    });
  }

  async create(input: CreateAnnouncementInput) {
    this.validateCreate(input);

    return this.prisma.announcement.create({
      data: {
        titulo: input.titulo.trim(),
        contenido: input.contenido.trim(),
        autorId: input.autorId,
        linkUrl: input.linkUrl,
      },
    });
  }

  async update(id: string, input: UpdateAnnouncementInput) {
    await this.ensureExists(id);

    if (input.titulo !== undefined && !input.titulo.trim()) {
      throw new BadRequestException('El título no puede estar vacío.');
    }
    if (input.contenido !== undefined && !input.contenido.trim()) {
      throw new BadRequestException('El contenido no puede estar vacío.');
    }

    return this.prisma.announcement.update({
      where: { id },
      data: {
        titulo: input.titulo?.trim(),
        contenido: input.contenido?.trim(),
      },
    });
  }

  async remove(id: string) {
    await this.ensureExists(id);
    return this.prisma.announcement.delete({ where: { id } });
  }

  private async ensureExists(id: string) {
    const announcement = await this.prisma.announcement.findUnique({
      where: { id },
    });
    if (!announcement) {
      throw new NotFoundException('Anuncio no encontrado.');
    }
  }

  private validateCreate(input: CreateAnnouncementInput) {
    if (!input.titulo?.trim()) {
      throw new BadRequestException('El título es obligatorio.');
    }
    if (!input.contenido?.trim()) {
      throw new BadRequestException('El contenido es obligatorio.');
    }
  }
}
