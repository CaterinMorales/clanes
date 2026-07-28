interface AudioContextConstructor {
  new (): AudioContext;
}

interface WindowWithWebkitAudio {
  AudioContext?: AudioContextConstructor;
  webkitAudioContext?: AudioContextConstructor;
}

let audioContext: AudioContext | null = null;
let oscillator: OscillatorNode | null = null;
let gainNode: GainNode | null = null;

function getAudioContextConstructor(): AudioContextConstructor | undefined {
  const win = window as unknown as WindowWithWebkitAudio;
  return win.AudioContext ?? win.webkitAudioContext;
}

/**
 * Sonido de ruleta girando sintetizado con Web Audio API — no depende de
 * ningún archivo de audio externo. Sin `AudioContext` disponible (jsdom en
 * tests, navegadores muy viejos), no hace nada en vez de romper.
 */
export function startSpinSound() {
  const Ctx = getAudioContextConstructor();
  if (!Ctx) {
    return;
  }

  audioContext = new Ctx();
  oscillator = audioContext.createOscillator();
  gainNode = audioContext.createGain();

  oscillator.type = 'sawtooth';
  oscillator.frequency.setValueAtTime(90, audioContext.currentTime);
  oscillator.frequency.linearRampToValueAtTime(240, audioContext.currentTime + 1.5);
  gainNode.gain.setValueAtTime(0.04, audioContext.currentTime);

  oscillator.connect(gainNode);
  gainNode.connect(audioContext.destination);
  oscillator.start();
}

export function stopSpinSound() {
  try {
    oscillator?.stop();
  } catch {
    // ya detenido — ignorar
  }
  oscillator?.disconnect();
  gainNode?.disconnect();
  void audioContext?.close();
  oscillator = null;
  gainNode = null;
  audioContext = null;
}
