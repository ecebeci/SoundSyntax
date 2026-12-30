import * as vscode from "vscode";
import * as fs from "node:fs";
import { AudioContext } from "node-web-audio-api";

// Opened with the first sound. Without an audio device this throws, and at the
// top of the file that would stop every command of the extension from working.
let audioContext: AudioContext | undefined;

function getAudioContext(): AudioContext {
  audioContext ??= new AudioContext();
  return audioContext;
}

// Stopping a sound at once makes a click, so it is faded out.
const fadeOutSeconds = 0.01;
let stopCurrentSound: (() => void) | undefined;

/**
 * Plays a sound file. Loading it takes a moment, so `isWanted` is asked again
 * right before the sound starts.
 *
 * Only one sound plays at a time. When the cursor moves quickly, the newest
 * sound matters most, because it tells where the cursor is now.
 */
export async function playSound(
  filePath: string,
  isWanted: () => boolean,
): Promise<void> {
  if (!fs.existsSync(filePath)) {
    throw new Error(`Sound file not found: ${filePath}`);
  }

  try {
    const audioContext = getAudioContext();
    const audioBuffer = await loadAudioBuffer(filePath, audioContext);
    if (!isWanted()) {
      return;
    }
    const source = audioContext.createBufferSource();
    const gainNode = audioContext.createGain();
    gainNode.gain.value = getVolume() / 100;
    gainNode.connect(audioContext.destination);
    source.connect(gainNode);
    source.buffer = audioBuffer;
    stopCurrentSound?.();
    source.start(0);
    stopCurrentSound = () => {
      const now = audioContext.currentTime;
      gainNode.gain.setValueAtTime(gainNode.gain.value, now);
      gainNode.gain.linearRampToValueAtTime(0, now + fadeOutSeconds);
      source.stop(now + fadeOutSeconds);
    };
  } catch (error: unknown) {
    throw new Error(`AudioPlayer: ${error}`);
  }
}

async function loadAudioBuffer(
  filePath: string,
  audioContext: AudioContext,
): Promise<AudioBuffer> {
  const fileBuffer = fs.readFileSync(filePath);
  const audioDecode = (await import("audio-decode")).default;
  // Small files share one memory block with other files in Node.js 24, so
  // fileBuffer.buffer can start with another sound. Copy the bytes of this one.
  const decoded = await audioDecode(new Uint8Array(fileBuffer).buffer);
  const audioBuffer = audioContext.createBuffer(
    decoded.numberOfChannels,
    decoded.length,
    decoded.sampleRate,
  );

  for (let channel = 0; channel < decoded.numberOfChannels; channel++) {
    audioBuffer.copyToChannel(decoded.getChannelData(channel), channel);
  }
  return audioBuffer;
}

export function getVolume(): number {
  const config = vscode.workspace.getConfiguration("soundSyntax");
  // Versions up to 0.3.2 saved any text that was typed as the volume.
  const volume = Number(config.get("volume"));
  return volume >= 1 && volume <= 100 ? volume : 100;
}
