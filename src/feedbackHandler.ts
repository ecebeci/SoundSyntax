import * as vscode from "vscode";
import path from "node:path";
import fs from "node:fs";
import type { ITokenConfiguration } from "./interfaces/ITokenConfiguration";
import { playSound } from "./audioPlayer";

const defaultSoundPath = path.resolve(__dirname, "../sounds/default.wav");

// Related token types share a sound, so there are fewer sounds to learn.
const sharedSounds: { [tokenType: string]: string } = {
  class: "type",
  interface: "type",
  enum: "type",
  enumMember: "number",
  boolean: "number",
  field: "property",
};

let hasReportedSoundError = false;

export async function handleTokenType(
  tokenType: string,
  isWanted: () => boolean = () => true,
) {
  const tokenConfig = getTokenConfiguration(tokenType);

  if (isNotificationMessagesAllowed() && tokenConfig?.enableInformation) {
    vscode.window.showInformationMessage(getTokenText(tokenType));
  }
  if (!tokenConfig || tokenConfig.enableSound) {
    await playTokenSound(tokenType, isWanted);
  }
}

/** The name of a token type, or the text that the user chose for it. */
export function getTokenText(tokenType: string): string {
  return getTokenConfiguration(tokenType)?.overrideInformationText || tokenType;
}

/** The token type whose sound a token type uses, if it has none of its own. */
export function getSharedSound(tokenType: string): string | undefined {
  return getTokenConfiguration(tokenType)?.audioFilePath
    ? undefined
    : sharedSounds[tokenType];
}

/** Plays the sound of a token type, even if the user turned that type off. */
export async function playTokenSound(
  tokenType: string,
  isWanted: () => boolean = () => true,
) {
  try {
    await playSound(resolveSoundPath(tokenType), isWanted);
    hasReportedSoundError = false;
  } catch (error: unknown) {
    // A screen reader speaks this message, so it must not come on every move.
    if (!hasReportedSoundError) {
      hasReportedSoundError = true;
      vscode.window.showWarningMessage(
        `Sound Syntax cannot play sounds. Check that a sound device is connected. ${error}`,
      );
    }
  }
}

function getTokenConfiguration(
  tokenType: string,
): ITokenConfiguration | undefined {
  const config = vscode.workspace.getConfiguration("soundSyntax");
  const tokens = config.get<ITokenConfiguration[]>("tokens");
  return tokens?.find((token) => token.tokenLabel === tokenType);
}

function isNotificationMessagesAllowed(): boolean {
  const config = vscode.workspace.getConfiguration("soundSyntax");
  return config.get<boolean>("notificationMessage", false);
}

function resolveSoundPath(tokenType: string): string {
  const audioFilePath = getTokenConfiguration(tokenType)?.audioFilePath;
  if (audioFilePath) {
    return audioFilePath;
  }

  const specificSoundPath = path.resolve(
    __dirname,
    `../sounds/${sharedSounds[tokenType] ?? tokenType}.wav`,
  );
  return fs.existsSync(specificSoundPath)
    ? specificSoundPath
    : defaultSoundPath;
}
