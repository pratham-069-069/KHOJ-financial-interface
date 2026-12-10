// Push-to-talk recording with the browser's MediaRecorder. The microphone is only open
// between the user's two taps (never always-listening), and audio is never stored on the phone.
// Note: browsers only allow the microphone on https:// or http://localhost.

const MAX_RECORDING_MS = 15000;

export class MicBlockedError extends Error {}

function pickMimeType(): string | undefined {
  const options = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"];
  return options.find((t) => typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(t));
}

export interface Recording {
  /** Stops recording and resolves with the audio. */
  stop: () => Promise<Blob>;
  /** Stops and throws the audio away. */
  cancel: () => void;
}

/** Starts recording. `onAutoStop` fires if the user forgets to tap again. */
export async function startRecording(onAutoStop: () => void): Promise<Recording> {
  if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
    throw new MicBlockedError("Recording not supported here");
  }
  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
  } catch {
    throw new MicBlockedError("Microphone permission denied");
  }

  const mimeType = pickMimeType();
  const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
  const chunks: Blob[] = [];
  recorder.ondataavailable = (e) => e.data.size > 0 && chunks.push(e.data);
  recorder.start();

  const release = () => stream.getTracks().forEach((t) => t.stop());
  const timer = setTimeout(onAutoStop, MAX_RECORDING_MS);

  return {
    stop: () =>
      new Promise<Blob>((resolve) => {
        clearTimeout(timer);
        recorder.onstop = () => {
          release();
          resolve(new Blob(chunks, { type: recorder.mimeType || mimeType || "audio/webm" }));
        };
        if (recorder.state !== "inactive") recorder.stop();
        else recorder.onstop(new Event("stop"));
      }),
    cancel: () => {
      clearTimeout(timer);
      if (recorder.state !== "inactive") recorder.stop();
      release();
    },
  };
}
