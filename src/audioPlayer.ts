import * as vscode from "vscode";
import * as fs from "node:fs";
import { AudioContext } from "node-web-audio-api";

const audioContext: AudioContext = new AudioContext();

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
    const audioBuffer = await loadAudioBuffer(filePath);
    if (!isWanted()) {
      return;
    }
    const source = audioContext.createBufferSource();
    const gainNode = audioContext.createGain();
    const volume = getVolume();
    gainNode.gain.value = volume ? volume / 100 : 1;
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

async function loadAudioBuffer(filePath: string): Promise<AudioBuffer> {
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

function getVolume(): number {
  const config = vscode.workspace.getConfiguration("soundSyntax");
  return config.get<number>("volume") || 100;
}
