import * as vscode from "vscode";
import type { ITokenConfiguration } from "./interfaces/ITokenConfiguration";
import { playTokenSound } from "./feedbackHandler";

// Lets a screen reader say the name first, so the sound is not hidden under it.
const soundDelayMs = 700;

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
  quickPick.placeholder =
    "Up and down arrows play each sound, Enter plays it again, Escape closes";
  quickPick.items = tokens.map(({ tokenLabel, enableSound }) => ({
    label: tokenLabel,
    description: enableSound ? undefined : "turned off",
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
  quickPick.onDidChangeActive(([item]) => play(item, soundDelayMs));
  quickPick.onDidAccept(() => play(quickPick.activeItems[0], 0));
  quickPick.onDidHide(() => {
    isOpen = false;
    clearTimeout(timer);
    quickPick.dispose();
  });
  quickPick.show();
}
