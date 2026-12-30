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

export async function handleTokenType(
  tokenType: string,
  isWanted: () => boolean = () => true,
) {
  const tokenConfig = getTokenConfiguration(tokenType);
  const notificationMessagesAllowed = isNotificationMessagesAllowed();

  if (!tokenConfig) {
    await playSound(defaultSoundPath, isWanted).catch((error: Error) => {
      vscode.window.showWarningMessage(
        `Error playing default sound: ${error.message}`,
      );
    });
    return;
  }

  if (notificationMessagesAllowed && tokenConfig.enableInformation) {
    const message = tokenConfig.overrideInformationText || tokenType;
    vscode.window.showInformationMessage(message);
  }

  if (tokenConfig.enableSound) {
    const soundPath = resolveSoundPath(tokenConfig, tokenType);
    if (soundPath) {
      await playSound(soundPath, isWanted).catch((error: Error) => {
        vscode.window.showWarningMessage(
          `Error playing sound: ${error.message}`,
        );
      });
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

function resolveSoundPath(
  tokenConfig: ITokenConfiguration,
  tokenType: string,
): string | null {
  if (tokenConfig.audioFilePath) {
    return tokenConfig.audioFilePath;
  }

  const specificSoundPath = path.resolve(
    __dirname,
    `../sounds/${sharedSounds[tokenType] ?? tokenType}.wav`,
  );
  if (fs.existsSync(specificSoundPath)) {
    return specificSoundPath;
  }

  return defaultSoundPath;
}
