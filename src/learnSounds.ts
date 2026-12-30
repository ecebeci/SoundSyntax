import * as vscode from "vscode";
import type { ITokenConfiguration } from "./interfaces/ITokenConfiguration";
import { getSharedSound, playTokenSound } from "./feedbackHandler";

// These let a screen reader finish first, so the sound is not hidden under the
// speech. Measured with NVDA: a name takes up to 1.2 seconds at a slow rate. When
// the list opens, NVDA also reads the editor, the hint and the first item.
const soundDelayMs = 1200;
const descriptionDelayMs = 600;
const firstSoundDelayMs = 2500;

/**
 * Shows a list of the token types and plays the sound of the selected one.
 * Moving with the arrow keys is enough, and Enter plays the sound again.
 */
export function showLearnSounds() {
  const tokens = vscode.workspace
    .getConfiguration("soundSyntax")
    .get<ITokenConfiguration[]>("tokens", []);

  const quickPick = vscode.window.createQuickPick();
  quickPick.title = "Sound Syntax: Learn Sounds";
  quickPick.placeholder = "Arrows play, Enter repeats";
  quickPick.items = tokens.map(({ tokenLabel, enableSound }) => ({
    label: tokenLabel,
    description: describe(tokenLabel, enableSound),
  }));

  let timer: NodeJS.Timeout | undefined;
  let isOpen = true;
  const play = (item: vscode.QuickPickItem | undefined, delay: number) => {
    clearTimeout(timer);
    if (item) {
      const isStillSelected = () =>
        isOpen && quickPick.activeItems[0]?.label === item.label;
      timer = setTimeout(
        () => playTokenSound(item.label, isStillSelected),
        delay,
      );
    }
  };
  let isFirst = true;
  quickPick.onDidChangeActive(([item]) => {
    const delay = soundDelayMs + (item?.description ? descriptionDelayMs : 0);
    play(item, isFirst ? firstSoundDelayMs : delay);
    isFirst = false;
  });
  quickPick.onDidAccept(() => play(quickPick.activeItems[0], 0));
  quickPick.onDidHide(() => {
    isOpen = false;
    clearTimeout(timer);
    quickPick.dispose();
  });
  quickPick.show();
}

function describe(tokenType: string, enableSound: boolean): string | undefined {
  const sharedSound = getSharedSound(tokenType);
  const parts = [
    ...(sharedSound ? [`same sound as ${sharedSound}`] : []),
    ...(enableSound ? [] : ["turned off"]),
  ];
  return parts.join(", ") || undefined;
}
