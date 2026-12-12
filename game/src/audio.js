let context;
let muted = false;

export const isMuted = () => muted;
export const toggleMute = () => (muted = !muted);

export function sound(kind = 'card') {
  if (muted) return;
  try {
    context ||= new (window.AudioContext || window.webkitAudioContext)();
    if (context.state === 'suspended') context.resume();
    const notes = {
      card: [440, 660], hit: [160, 90], heal: [523, 659, 784],
      win: [523, 659, 784, 1047], lose: [330, 262, 196], select: [600],
    }[kind] || [440];
    notes.forEach((frequency, index) => {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      const start = context.currentTime + index * 0.075;
      oscillator.type = kind === 'hit' ? 'triangle' : 'sine';
      oscillator.frequency.setValueAtTime(frequency, start);
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(0.065, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.16);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start(start);
      oscillator.stop(start + 0.18);
    });
  } catch {}
}
