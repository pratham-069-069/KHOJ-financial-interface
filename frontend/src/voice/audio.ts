// Plays one piece of speech at a time. Starting new speech stops the old one.
let current: HTMLAudioElement | null = null;

export function stopAudio() {
  if (current) {
    current.pause();
    current = null;
  }
}

/** Plays base64 audio. Resolves false if the browser refuses to play it. */
export async function playBase64(audio: string, mime: string): Promise<boolean> {
  stopAudio();
  const el = new Audio(`data:${mime};base64,${audio}`);
  current = el;
  try {
    await el.play();
    return true;
  } catch {
    return false;
  }
}
