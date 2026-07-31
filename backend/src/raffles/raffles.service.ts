import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Prisma, Sorteo } from '../generated/prisma/client';
import {
  SorteoTipo,
  TicketCriterio,
  RankingCriterio,
} from '../generated/prisma/enums';
import { NotificationsService } from '../notifications/notifications.service';
import { AnnouncementsService } from '../announcements/announcements.service';
import { DiscordNotifierService } from '../discord/discord-notifier.service';

export interface CreateSorteoPremioInput {
  nombre: string;
  descripcion?: string;
  imagenUrl?: string;
  orden: number;
  cantidadAlAgua?: number;
}

export interface CreateSorteoReglaTicketInput {
  criterio: TicketCriterio;
  montoPorTicket: number;
  fechaDesde: string | Date;
  fechaHasta: string | Date;
}

export interface CreateSorteoCriterioRankingInput {
  criterio: RankingCriterio;
  fechaDesde: string | Date;
  fechaHasta: string | Date;
}

export interface CreateSorteoInput {
  titulo: string;
  descripcion: string;
  imagenUrl?: string;
  tipo: SorteoTipo;
  fechaInicio: string | Date;
  incluirTodosLosBarcos?: boolean;
  participantesShipIds?: string[];
  premios: CreateSorteoPremioInput[];
  reglasTicket?: CreateSorteoReglaTicketInput[];
  criterioRanking?: CreateSorteoCriterioRankingInput;
}

export type UpdateSorteoInput = CreateSorteoInput;

const TIPOS_VALIDOS = Object.values(SorteoTipo);
const TICKET_CRITERIOS_VALIDOS = Object.values(TicketCriterio);
const RANKING_CRITERIOS_VALIDOS = Object.values(RankingCriterio);

const SORTEO_INCLUDE = {
  premios: { orderBy: { orden: 'asc' as const } },
  participantes: true,
  reglasTicket: true,
  criteriosRanking: true,
  ganadores: {
    where: { estado: 'VALIDO' as const },
    include: { ship: true },
  },
};

@Injectable()
export class RafflesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationsService: NotificationsService,
    private readonly announcementsService: AnnouncementsService,
    private readonly discordNotifierService: DiscordNotifierService,
  ) {}

  async create(input: CreateSorteoInput) {
    this.validate(input);

    const sorteoId = await this.prisma.$transaction(async (tx) => {
      const sorteo = await tx.sorteo.create({
        data: this.buildSorteoData(input),
      });

      await this.crearConfigRelacionada(tx, sorteo.id, input);

      return sorteo.id;
    });

    return this.findOne(sorteoId);
  }

  async update(id: string, input: CreateSorteoInput) {
    const existing = await this.prisma.sorteo.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Sorteo no encontrado.');
    }
    if (existing.estado !== 'BORRADOR') {
      throw new BadRequestException(
        'Solo se puede editar un sorteo mientras está en borrador.',
      );
    }

    this.validate(input);

    await this.prisma.$transaction(async (tx) => {
      await tx.sorteo.update({
        where: { id },
        data: this.buildSorteoData(input),
      });

      await tx.sorteoParticipante.deleteMany({ where: { sorteoId: id } });
      await tx.sorteoPremio.deleteMany({ where: { sorteoId: id } });
      await tx.sorteoReglaTicket.deleteMany({ where: { sorteoId: id } });
      await tx.sorteoCriterioRanking.deleteMany({ where: { sorteoId: id } });

      await this.crearConfigRelacionada(tx, id, input);
    });

    return this.findOne(id);
  }

  async findOne(id: string) {
    const sorteo = await this.prisma.sorteo.findUnique({
      where: { id },
      include: SORTEO_INCLUDE,
    });
    if (!sorteo) {
      throw new NotFoundException('Sorteo no encontrado.');
    }
    return sorteo;
  }

  async findAll() {
    return this.prisma.sorteo.findMany({
      orderBy: { createdAt: 'desc' },
      include: SORTEO_INCLUDE,
    });
  }

  /**
   * Sorteos visibles para cualquier jugador aprobado (a diferencia de
   * `findAll`, admin-only, que también lista los `BORRADOR`) — usado en
   * Inicio para mostrar la cuenta regresiva de los sorteos en curso.
   */
  async findPublicados() {
    return this.prisma.sorteo.findMany({
      where: {
        estado: { in: ['PUBLICADO', 'EN_CURSO'] },
        visibleParaJugadores: true,
      },
      orderBy: { fechaInicio: 'asc' },
      include: SORTEO_INCLUDE,
    });
  }

  /**
   * Permite a un admin ocultar/mostrar un sorteo ya publicado a los
   * jugadores sin tocar su `estado` — a diferencia de revertir y volver a
   * llamar `publicar()`, esto no re-dispara notificaciones ni un anuncio
   * nuevo.
   */
  async actualizarVisibilidad(id: string, visible: boolean) {
    const existing = await this.prisma.sorteo.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Sorteo no encontrado.');
    }

    await this.prisma.sorteo.update({
      where: { id },
      data: { visibleParaJugadores: visible },
    });

    return this.findOne(id);
  }

  /**
   * Pasa un sorteo de BORRADOR a PUBLICADO: notifica a los jugadores
   * habilitados a participar según el tipo, y publica un anuncio automático.
   */
  async publicar(sorteoId: string, autorId: string) {
    const sorteo = await this.prisma.sorteo.findUnique({
      where: { id: sorteoId },
    });
    if (!sorteo) {
      throw new NotFoundException('Sorteo no encontrado.');
    }
    if (sorteo.estado !== 'BORRADOR') {
      throw new BadRequestException(
        'Solo se puede publicar un sorteo que esté en borrador.',
      );
    }

    const destinatarios = await this.obtenerDestinatariosPublicacion(sorteo);

    await this.prisma.sorteo.update({
      where: { id: sorteoId },
      data: { estado: 'PUBLICADO' },
    });

    if (destinatarios.length > 0) {
      await this.notificationsService.createMany(
        destinatarios.map((userId) => ({
          userId,
          tipo: 'SORTEO_PUBLICADO' as const,
          mensaje: `Nuevo sorteo publicado: ${sorteo.titulo}.`,
          referenciaId: sorteoId,
        })),
      );
    }

    await this.announcementsService.create({
      titulo: `Nuevo sorteo: ${sorteo.titulo}`,
      contenido: `Se publicó el sorteo "${sorteo.titulo}". Consultá el listado de participantes y los premios en la sección de Sorteos.`,
      autorId,
      linkUrl: `/sorteos/${sorteoId}`,
    });
    await this.discordNotifierService.enviarGeneral(
      `Nuevo sorteo publicado: ${sorteo.titulo}.`,
    );

    return this.findOne(sorteoId);
  }

  /**
   * AZAR con `incluirTodosLosBarcos` y TICKETS/RANKING avisan a todos los
   * jugadores aprobados (cualquiera puede llegar a calificar); AZAR con
   * participantes explícitos solo avisa a los dueños de esos barcos.
   */
  private async obtenerDestinatariosPublicacion(sorteo: Sorteo) {
    if (sorteo.tipo === 'AZAR' && !sorteo.incluirTodosLosBarcos) {
      const participantes = await this.prisma.sorteoParticipante.findMany({
        where: { sorteoId: sorteo.id },
        include: { ship: true },
      });
      return [
        ...new Set(
          participantes.map((participante) => participante.ship.userId),
        ),
      ];
    }

    const usuariosAprobados = await this.prisma.user.findMany({
      where: { estado: 'APROBADO' },
      select: { id: true },
    });
    return usuariosAprobados.map((usuario) => usuario.id);
  }

  /**
   * Listado ordenado de participantes por sorteo (transparencia, punto 5 del
   * pedido original) — visible para cualquier usuario aprobado, no solo admin.
   */
  async getParticipantes(sorteoId: string) {
    const sorteo = await this.loadSorteoConConfig(sorteoId);

    if (sorteo.tipo === 'AZAR') {
      return {
        tipo: 'AZAR' as const,
        participantes: await this.participantesAzar(sorteo),
      };
    }

    if (sorteo.tipo === 'TICKETS') {
      return {
        tipo: 'TICKETS' as const,
        participantes: await this.participantesTickets(sorteo),
      };
    }

    return {
      tipo: 'RANKING' as const,
      participantes: await this.participantesRanking(sorteo),
    };
  }

  /**
   * Elige un ganador aleatorio ponderado por "chances" (1 para AZAR, cantidad
   * de tickets para TICKETS) y marca el sorteo EN_CURSO/FINALIZADO según
   * queden o no premios sin ganador vigente.
   */
  async sortear(sorteoId: string, premioId: string) {
    const sorteo = await this.prisma.sorteo.findUnique({
      where: { id: sorteoId },
      include: { premios: true },
    });
    if (!sorteo) {
      throw new NotFoundException('Sorteo no encontrado.');
    }
    if (sorteo.tipo === 'RANKING') {
      throw new BadRequestException(
        'Un sorteo por ranking se asigna con el endpoint de ranking, no por sorteo al azar.',
      );
    }
    if (!['PUBLICADO', 'EN_CURSO'].includes(sorteo.estado)) {
      throw new BadRequestException(
        'El sorteo debe estar publicado para poder sortear premios.',
      );
    }
    if (sorteo.fechaInicio > new Date()) {
      throw new BadRequestException(
        'Todavía no llegó la fecha de inicio del sorteo.',
      );
    }

    const premio = sorteo.premios.find((p) => p.id === premioId);
    if (!premio) {
      throw new NotFoundException('Premio no encontrado en este sorteo.');
    }

    const ganadorVigente = await this.prisma.sorteoGanador.findFirst({
      where: { premioId, estado: 'VALIDO' },
    });
    if (ganadorVigente) {
      throw new BadRequestException(
        'Este premio ya tiene un ganador vigente. Usá "tirar al agua" para volver a sortearlo.',
      );
    }

    const candidatos = await this.getChances(sorteoId);
    if (candidatos.length === 0) {
      throw new BadRequestException(
        'No hay participantes habilitados para sortear este premio.',
      );
    }

    const shipIdGanador = this.elegirGanadorPonderado(candidatos);

    return this.prisma.$transaction(async (tx) => {
      const nuevoGanador = await tx.sorteoGanador.create({
        data: { sorteoId, premioId, shipId: shipIdGanador, estado: 'VALIDO' },
      });

      await this.actualizarEstadoSorteo(tx, sorteoId);

      return nuevoGanador;
    });
  }

  /**
   * Anula el ganador vigente de un premio (no borra el historial) y deja el
   * premio disponible para sortear de nuevo.
   */
  async tirarAlAgua(sorteoId: string, premioId: string) {
    const premio = await this.prisma.sorteoPremio.findUnique({
      where: { id: premioId },
    });
    if (!premio || premio.sorteoId !== sorteoId) {
      throw new NotFoundException('Premio no encontrado en este sorteo.');
    }

    const ganadorVigente = await this.prisma.sorteoGanador.findFirst({
      where: { premioId, sorteoId, estado: 'VALIDO' },
    });
    if (!ganadorVigente) {
      throw new BadRequestException(
        'Este premio no tiene un ganador vigente para anular.',
      );
    }

    return this.prisma.$transaction(async (tx) => {
      await tx.sorteoGanador.update({
        where: { id: ganadorVigente.id },
        data: { estado: 'ANULADO' },
      });

      await this.actualizarEstadoSorteo(tx, sorteoId);

      return tx.sorteoGanador.findUnique({ where: { id: ganadorVigente.id } });
    });
  }

  /**
   * Asignación determinística por ranking: cada premio se asigna al barco
   * mejor ubicado que todavía no tenga un `SorteoGanador` en este sorteo
   * (VALIDO o ANULADO). Excluir también los anulados es lo que hace que
   * "tirar al agua" avance al siguiente puesto en vez de repetir el mismo
   * barco — reutiliza el `tirarAlAgua` genérico de [36.3], sin lógica propia.
   */
  async asignarPorRanking(sorteoId: string, premioId: string) {
    const sorteo = await this.prisma.sorteo.findUnique({
      where: { id: sorteoId },
      include: { premios: true },
    });
    if (!sorteo) {
      throw new NotFoundException('Sorteo no encontrado.');
    }
    if (sorteo.tipo !== 'RANKING') {
      throw new BadRequestException(
        'Este endpoint solo aplica a sorteos por ranking; los sorteos por azar/tickets usan "sortear".',
      );
    }
    if (!['PUBLICADO', 'EN_CURSO'].includes(sorteo.estado)) {
      throw new BadRequestException(
        'El sorteo debe estar publicado para poder asignar premios.',
      );
    }
    if (sorteo.fechaInicio > new Date()) {
      throw new BadRequestException(
        'Todavía no llegó la fecha de inicio del sorteo.',
      );
    }

    const premio = sorteo.premios.find((p) => p.id === premioId);
    if (!premio) {
      throw new NotFoundException('Premio no encontrado en este sorteo.');
    }

    const ganadorVigente = await this.prisma.sorteoGanador.findFirst({
      where: { premioId, estado: 'VALIDO' },
    });
    if (ganadorVigente) {
      throw new BadRequestException(
        'Este premio ya tiene un ganador vigente. Usá "tirar al agua" para volver a asignarlo.',
      );
    }

    const resultado = await this.getParticipantes(sorteoId);
    const ranking = resultado.tipo === 'RANKING' ? resultado.participantes : [];

    const historial = await this.prisma.sorteoGanador.findMany({
      where: { sorteoId },
      select: { shipId: true },
    });
    const shipIdsYaAsignados = new Set(historial.map((h) => h.shipId));

    const candidato = ranking.find(
      (participante) => !shipIdsYaAsignados.has(participante.shipId),
    );
    if (!candidato) {
      throw new BadRequestException(
        'No quedan más participantes en el ranking para asignar este premio.',
      );
    }

    return this.prisma.$transaction(async (tx) => {
      const nuevoGanador = await tx.sorteoGanador.create({
        data: {
          sorteoId,
          premioId,
          shipId: candidato.shipId,
          estado: 'VALIDO',
        },
      });

      await this.actualizarEstadoSorteo(tx, sorteoId);

      return nuevoGanador;
    });
  }

  private async getChances(sorteoId: string) {
    const resultado = await this.getParticipantes(sorteoId);
    if (resultado.tipo === 'AZAR') {
      return resultado.participantes.map((p) => ({
        shipId: p.shipId,
        chance: 1,
      }));
    }
    if (resultado.tipo === 'TICKETS') {
      return resultado.participantes.map((p) => ({
        shipId: p.shipId,
        chance: p.tickets,
      }));
    }
    return [];
  }

  private elegirGanadorPonderado(
    candidatos: { shipId: string; chance: number }[],
  ): string {
    const totalChances = candidatos.reduce(
      (total, candidato) => total + candidato.chance,
      0,
    );
    let punto = Math.random() * totalChances;
    for (const candidato of candidatos) {
      punto -= candidato.chance;
      if (punto < 0) {
        return candidato.shipId;
      }
    }
    return candidatos[candidatos.length - 1].shipId;
  }

  private async actualizarEstadoSorteo(
    tx: Prisma.TransactionClient,
    sorteoId: string,
  ) {
    const [premios, ganadoresValidos] = await Promise.all([
      tx.sorteoPremio.findMany({ where: { sorteoId } }),
      tx.sorteoGanador.findMany({ where: { sorteoId, estado: 'VALIDO' } }),
    ]);

    const premiosConGanador = new Set(
      ganadoresValidos.map((ganador) => ganador.premioId),
    );
    const todosAsignados = premios.every((premio) =>
      premiosConGanador.has(premio.id),
    );

    await tx.sorteo.update({
      where: { id: sorteoId },
      data: { estado: todosAsignados ? 'FINALIZADO' : 'EN_CURSO' },
    });
  }

  private async loadSorteoConConfig(id: string) {
    const sorteo = await this.prisma.sorteo.findUnique({
      where: { id },
      include: {
        participantes: { include: { ship: true } },
        reglasTicket: true,
        criteriosRanking: true,
      },
    });
    if (!sorteo) {
      throw new NotFoundException('Sorteo no encontrado.');
    }
    return sorteo;
  }

  private async participantesAzar(
    sorteo: Awaited<ReturnType<RafflesService['loadSorteoConConfig']>>,
  ) {
    const ships = sorteo.incluirTodosLosBarcos
      ? await this.findBarcosAprobados()
      : sorteo.participantes.map((participante) => participante.ship);

    return ships.map((ship) => ({
      shipId: ship.id,
      nombreBarco: ship.nombre,
      idCuenta: ship.idCuenta,
    }));
  }

  /**
   * Un barco suma tickets de todas las reglas que cumpla (ej. oro + perlas),
   * al mismo pozo — decisión de diseño ya cerrada con la usuaria. Aparecen
   * en el listado todos los barcos con cuenta activa, tengan tickets o no.
   */
  private async participantesTickets(
    sorteo: Awaited<ReturnType<RafflesService['loadSorteoConConfig']>>,
  ) {
    const ticketsPorBarco = new Map<string, number>();
    // shipId -> (reglaId -> total donado en el rango de la regla)
    const totalDonadoPorBarcoPorRegla = new Map<string, Map<string, number>>();

    const reglasTickets = sorteo.reglasTicket.filter(
      (regla) => regla.criterio !== 'ASISTENCIA_GUERRA',
    );

    for (const regla of reglasTickets) {
      const moneda = regla.criterio === 'DONACION_PERLAS' ? 'PERLAS' : 'ORO';
      const sumas = await this.prisma.donation.groupBy({
        by: ['shipId'],
        where: {
          estado: 'APROBADA',
          moneda,
          fecha: { gte: regla.fechaDesde, lte: regla.fechaHasta },
        },
        _sum: { monto: true },
      });

      for (const suma of sumas) {
        const totalDonado = Number(suma._sum.monto ?? 0);
        const ticketsGanados = Math.floor(
          totalDonado / Number(regla.montoPorTicket),
        );
        if (ticketsGanados > 0) {
          ticketsPorBarco.set(
            suma.shipId,
            (ticketsPorBarco.get(suma.shipId) ?? 0) + ticketsGanados,
          );
        }

        const porRegla =
          totalDonadoPorBarcoPorRegla.get(suma.shipId) ??
          new Map<string, number>();
        porRegla.set(regla.id, totalDonado);
        totalDonadoPorBarcoPorRegla.set(suma.shipId, porRegla);
      }
    }

    const ships = await this.findBarcosAprobados();

    return ships
      .map((ship) => {
        const totalDonadoPorRegla = totalDonadoPorBarcoPorRegla.get(ship.id);
        return {
          shipId: ship.id,
          nombreBarco: ship.nombre,
          idCuenta: ship.idCuenta,
          tickets: ticketsPorBarco.get(ship.id) ?? 0,
          faltanParaProximoTicket: reglasTickets.map((regla) => {
            const moneda =
              regla.criterio === 'DONACION_PERLAS' ? 'PERLAS' : 'ORO';
            const montoPorTicket = Number(regla.montoPorTicket);
            const totalDonado = totalDonadoPorRegla?.get(regla.id) ?? 0;
            const resto = totalDonado % montoPorTicket;
            const monto = resto === 0 ? montoPorTicket : montoPorTicket - resto;
            return { moneda, monto };
          }),
          progresoProximoTicket: reglasTickets.map((regla) => {
            const moneda =
              regla.criterio === 'DONACION_PERLAS' ? 'PERLAS' : 'ORO';
            const montoPorTicket = Number(regla.montoPorTicket);
            const totalDonado = totalDonadoPorRegla?.get(regla.id) ?? 0;
            const actual = totalDonado % montoPorTicket;
            return { moneda, actual, total: montoPorTicket };
          }),
        };
      })
      .sort((a, b) => {
        if (b.tickets !== a.tickets) {
          return b.tickets - a.tickets;
        }
        return (
          this.mayorProgresoPorcentaje(b.progresoProximoTicket) -
          this.mayorProgresoPorcentaje(a.progresoProximoTicket)
        );
      });
  }

  /**
   * Desempate de `participantesTickets` a igualdad de `tickets`: el mayor
   * porcentaje de avance entre las reglas aplicables (oro/perlas), no la
   * suma, para no penalizar a un barco que solo dona en una moneda.
   */
  private mayorProgresoPorcentaje(
    progreso: { actual: number; total: number }[],
  ) {
    return progreso.reduce(
      (max, regla) => Math.max(max, regla.actual / regla.total),
      0,
    );
  }

  private async participantesRanking(
    sorteo: Awaited<ReturnType<RafflesService['loadSorteoConConfig']>>,
  ) {
    const criterio = sorteo.criteriosRanking[0];
    if (!criterio || criterio.criterio === 'CANTIDAD_GUERRAS') {
      return [];
    }

    const moneda =
      criterio.criterio === 'CANTIDAD_DONACIONES_PERLAS' ? 'PERLAS' : 'ORO';

    const counts = await this.prisma.donation.groupBy({
      by: ['shipId'],
      where: {
        estado: 'APROBADA',
        moneda,
        fecha: { gte: criterio.fechaDesde, lte: criterio.fechaHasta },
      },
      _count: { _all: true },
    });

    const ships = await this.findBarcosAprobados();
    const countsPorBarco = new Map(
      counts.map((count) => [count.shipId, count._count._all]),
    );

    return ships
      .map((ship) => ({
        shipId: ship.id,
        nombreBarco: ship.nombre,
        idCuenta: ship.idCuenta,
        valor: countsPorBarco.get(ship.id) ?? 0,
      }))
      .sort((a, b) => b.valor - a.valor);
  }

  private async findBarcosAprobados() {
    return this.prisma.ship.findMany({
      where: { user: { estado: 'APROBADO' } },
    });
  }

  private buildSorteoData(input: CreateSorteoInput) {
    return {
      titulo: input.titulo.trim(),
      descripcion: input.descripcion.trim(),
      imagenUrl: input.imagenUrl,
      tipo: input.tipo,
      fechaInicio: new Date(input.fechaInicio),
      incluirTodosLosBarcos:
        input.tipo === 'AZAR' ? Boolean(input.incluirTodosLosBarcos) : false,
    };
  }

  private async crearConfigRelacionada(
    tx: Prisma.TransactionClient,
    sorteoId: string,
    input: CreateSorteoInput,
  ) {
    await tx.sorteoPremio.createMany({
      data: input.premios.map((premio) => ({
        sorteoId,
        nombre: premio.nombre.trim(),
        descripcion: premio.descripcion?.trim(),
        imagenUrl: premio.imagenUrl,
        orden: premio.orden,
        cantidadAlAgua: premio.cantidadAlAgua ?? 0,
      })),
    });

    if (input.tipo === 'AZAR' && !input.incluirTodosLosBarcos) {
      const shipIds = input.participantesShipIds ?? [];
      if (shipIds.length > 0) {
        await tx.sorteoParticipante.createMany({
          data: shipIds.map((shipId) => ({ sorteoId, shipId })),
        });
      }
    }

    if (input.tipo === 'TICKETS') {
      await tx.sorteoReglaTicket.createMany({
        data: (input.reglasTicket ?? []).map((regla) => ({
          sorteoId,
          criterio: regla.criterio,
          montoPorTicket: regla.montoPorTicket,
          fechaDesde: new Date(regla.fechaDesde),
          fechaHasta: new Date(regla.fechaHasta),
        })),
      });
    }

    if (input.tipo === 'RANKING' && input.criterioRanking) {
      await tx.sorteoCriterioRanking.create({
        data: {
          sorteoId,
          criterio: input.criterioRanking.criterio,
          fechaDesde: new Date(input.criterioRanking.fechaDesde),
          fechaHasta: new Date(input.criterioRanking.fechaHasta),
        },
      });
    }
  }

  private validate(input: CreateSorteoInput) {
    if (!input.titulo?.trim()) {
      throw new BadRequestException('El título es obligatorio.');
    }
    if (!input.descripcion?.trim()) {
      throw new BadRequestException(
        'La descripción (reglas del sorteo) es obligatoria.',
      );
    }
    if (!TIPOS_VALIDOS.includes(input.tipo)) {
      throw new BadRequestException('Tipo de sorteo inválido.');
    }
    if (
      !input.fechaInicio ||
      Number.isNaN(new Date(input.fechaInicio).getTime())
    ) {
      throw new BadRequestException(
        'La fecha de inicio es obligatoria y debe ser válida.',
      );
    }
    if (!Array.isArray(input.premios) || input.premios.length === 0) {
      throw new BadRequestException('El sorteo debe tener al menos un premio.');
    }
    for (const premio of input.premios) {
      if (!premio.nombre?.trim()) {
        throw new BadRequestException('Cada premio debe tener un nombre.');
      }
      if (typeof premio.orden !== 'number' || premio.orden < 0) {
        throw new BadRequestException(
          'Cada premio debe tener un orden válido.',
        );
      }
      if (
        premio.cantidadAlAgua !== undefined &&
        (!Number.isInteger(premio.cantidadAlAgua) || premio.cantidadAlAgua < 0)
      ) {
        throw new BadRequestException(
          'La cantidad a tirar al agua debe ser un número entero mayor o igual a 0.',
        );
      }
    }

    if (input.tipo === 'AZAR') {
      const sinParticipantes =
        !input.participantesShipIds || input.participantesShipIds.length === 0;
      if (!input.incluirTodosLosBarcos && sinParticipantes) {
        throw new BadRequestException(
          'Debe incluir todos los barcos o elegir al menos un participante.',
        );
      }
    }

    if (input.tipo === 'TICKETS') {
      if (!input.reglasTicket || input.reglasTicket.length === 0) {
        throw new BadRequestException(
          'Un sorteo por tickets debe tener al menos una regla de ticket.',
        );
      }
      for (const regla of input.reglasTicket) {
        if (!TICKET_CRITERIOS_VALIDOS.includes(regla.criterio)) {
          throw new BadRequestException('Criterio de ticket inválido.');
        }
        if (regla.criterio === 'ASISTENCIA_GUERRA') {
          throw new BadRequestException(
            'El criterio de asistencia a guerras todavía no está disponible.',
          );
        }
        if (
          typeof regla.montoPorTicket !== 'number' ||
          regla.montoPorTicket <= 0
        ) {
          throw new BadRequestException(
            'El monto por ticket debe ser mayor a 0.',
          );
        }
        this.validarRangoFechas(regla.fechaDesde, regla.fechaHasta);
      }
    }

    if (input.tipo === 'RANKING') {
      if (!input.criterioRanking) {
        throw new BadRequestException(
          'Un sorteo por ranking debe tener un criterio configurado.',
        );
      }
      if (!RANKING_CRITERIOS_VALIDOS.includes(input.criterioRanking.criterio)) {
        throw new BadRequestException('Criterio de ranking inválido.');
      }
      if (input.criterioRanking.criterio === 'CANTIDAD_GUERRAS') {
        throw new BadRequestException(
          'El criterio de cantidad de guerras todavía no está disponible.',
        );
      }
      this.validarRangoFechas(
        input.criterioRanking.fechaDesde,
        input.criterioRanking.fechaHasta,
      );
    }
  }

  private validarRangoFechas(desde: string | Date, hasta: string | Date) {
    const fechaDesde = new Date(desde);
    const fechaHasta = new Date(hasta);
    if (
      Number.isNaN(fechaDesde.getTime()) ||
      Number.isNaN(fechaHasta.getTime())
    ) {
      throw new BadRequestException('Rango de fechas inválido.');
    }
    if (fechaDesde >= fechaHasta) {
      throw new BadRequestException(
        'La fecha "desde" debe ser anterior a la fecha "hasta".',
      );
    }
  }
}
