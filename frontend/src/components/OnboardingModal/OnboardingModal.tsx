import { useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useCurrentUser } from '../../hooks/useCurrentUser';
import { markOnboardingVisto } from '../../features/users/api';
import { isAdminOrAbove } from '../../lib/roles';
import { buildOnboardingSteps } from './OnboardingModal.utils';
import styles from './OnboardingModal.module.scss';

export function OnboardingModal() {
  const { data: user } = useCurrentUser();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [stepIndex, setStepIndex] = useState(0);

  const mutation = useMutation({
    mutationFn: markOnboardingVisto,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['me'] });
    },
  });

  if (!user || user.estado !== 'APROBADO' || user.onboardingVisto) {
    return null;
  }

  const steps = buildOnboardingSteps(isAdminOrAbove(user.rol));
  const step = steps[stepIndex];
  const isLastStep = stepIndex === steps.length - 1;

  function finish() {
    mutation.mutate();
  }

  function goToShips() {
    finish();
    navigate('/barcos');
  }

  return (
    <Dialog.Root open>
      <Dialog.Portal>
        <Dialog.Overlay className={styles.overlay} />
        <Dialog.Content
          className={styles.content}
          onPointerDownOutside={(event) => event.preventDefault()}
          onEscapeKeyDown={(event) => event.preventDefault()}
        >
          <Dialog.Title className={styles.title}>{step.title}</Dialog.Title>
          <Dialog.Description className={styles.description}>
            {step.description}
          </Dialog.Description>

          <p className={styles.progress}>
            Paso {stepIndex + 1} de {steps.length}
          </p>

          <div className={styles.actions}>
            <button type="button" className="btn-secondary" onClick={finish}>
              Omitir
            </button>
            <div className={styles.navActions}>
              {stepIndex > 0 && (
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setStepIndex((current) => current - 1)}
                >
                  Anterior
                </button>
              )}
              {isLastStep ? (
                <button
                  type="button"
                  className="btn-primary"
                  onClick={goToShips}
                >
                  Declarar mis barcos
                </button>
              ) : (
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => setStepIndex((current) => current + 1)}
                >
                  Siguiente
                </button>
              )}
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
