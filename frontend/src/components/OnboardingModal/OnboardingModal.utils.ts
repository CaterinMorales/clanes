export interface OnboardingStep {
  title: string;
  description: string;
}

const BASE_STEPS: OnboardingStep[] = [
  {
    title: '¡Bienvenido al clan!',
    description: 'Te contamos rápido qué podés hacer en el sitio.',
  },
  {
    title: 'Inicio',
    description:
      'Ahí vas a ver los anuncios del clan y la cuenta regresiva de los próximos eventos y sorteos.',
  },
  {
    title: 'Donaciones',
    description:
      'Registrá tus aportes de oro/perlas y llevá un historial de lo donado.',
  },
  {
    title: 'Eventos y diseños',
    description:
      'Consultá los eventos activos y anotate en la cola de turnos de los diseños que te interesen.',
  },
];

const ADMIN_STEP: OnboardingStep = {
  title: 'Como administrador',
  description:
    'Además vas a poder revisar solicitudes de ingreso, aprobar donaciones y configurar reglas y multas.',
};

const FINAL_STEP: OnboardingStep = {
  title: 'Empecemos por lo más importante',
  description:
    'Declará tus barcos para poder donar, participar de sorteos y aparecer en el listado de jugadores.',
};

export function buildOnboardingSteps(isAdmin: boolean): OnboardingStep[] {
  const steps = isAdmin ? [...BASE_STEPS, ADMIN_STEP] : [...BASE_STEPS];
  steps.push(FINAL_STEP);
  return steps;
}
