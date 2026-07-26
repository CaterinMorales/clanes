import { z } from 'zod';

export const eventFormSchema = z
  .object({
    nombre: z.string().trim().min(1, 'Ingresá el nombre del evento.'),
    fechaInicio: z.string().min(1, 'Ingresá la fecha de inicio.'),
    horaInicio: z.string().min(1, 'Ingresá la hora de inicio.'),
    zonaHoraria: z.string().min(1, 'Elegí la zona horaria.'),
    fechaFin: z.string(),
    horaFin: z.string(),
  })
  .refine((data) => !data.fechaFin || !!data.horaFin, {
    message: 'Ingresá también la hora de fin.',
    path: ['horaFin'],
  })
  .refine((data) => !data.horaFin || !!data.fechaFin, {
    message: 'Ingresá también la fecha de fin.',
    path: ['fechaFin'],
  })
  .refine(
    (data) => {
      if (!data.fechaFin || !data.horaFin) {
        return true;
      }
      const inicio = `${data.fechaInicio}T${data.horaInicio}:00Z`;
      const fin = `${data.fechaFin}T${data.horaFin}:00Z`;
      return fin >= inicio;
    },
    {
      message: 'La fecha/hora de fin no puede ser anterior a la de inicio.',
      path: ['fechaFin'],
    },
  );

export type EventFormValues = z.infer<typeof eventFormSchema>;
