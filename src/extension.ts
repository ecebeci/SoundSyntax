/* 
Sound Syntax - A Visual Studio Code extension that reads out the syntax of the code at the cursor start position.
Copyright (C) 2024 - Emre Cebeci

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License as published by
the Free Software Foundation, either version 3 of the License, or
(at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
GNU General Public License for more details.

You should have received a copy of the GNU General Public License
along with this program.  If not, see <https://www.gnu.org/licenses/>. 
*/
import * as vscode from "vscode";
import { getVolume } from "./audioPlayer";
import {
  getTokenText,
  handleTokenType,
  playTokenSound,
} from "./feedbackHandler";
import { showLearnSounds } from "./learnSounds";
import { isLineMovement } from "./lineMovement";
import {
  getFirstNameTypeOnLine,
  getTokenTypeAtCursorHover,
  getTokenTypeAtCursorStart,
  clearTokenCache,
  preloadTokens,
} from "./tokenTypeProvider";
import {
  clearTextMateCache,
  invalidateTextMateLines,
  resetTextMateGrammars,
} from "./textMateTokenProvider";
import type { ITokenConfiguration } from "./interfaces/ITokenConfiguration";

export function activate(context: vscode.ExtensionContext) {
  let isSoundSyntaxEnabled = vscode.workspace
    .getConfiguration()
    .get("soundSyntax.enable", false);

  // Where the cursor was before, to tell a move to another line.
  const lastCursors = new WeakMap<
    vscode.TextEditor,
    { position: vscode.Position; version: number }
  >();
  const rememberCursor = (editor: vscode.TextEditor) => {
    const last = lastCursors.get(editor);
    lastCursors.set(editor, {
      position: editor.selection.active,
      version: editor.document.version,
    });
    return last;
  };

  vscode.window.onDidChangeTextEditorSelection(async (event) => {
    const last = rememberCursor(event.textEditor);
    if (!isSoundSyntaxEnabled) {
      return;
    }

    const editor = event.textEditor;
    const activeEditor = vscode.window.activeTextEditor;
    const position = editor.selection.active;
    // The answer can take seconds. A sound for a place that the cursor has
    // left would be mistaken for the token at the cursor now.
    const isCursorStillThere = () =>
      vscode.window.activeTextEditor === activeEditor &&
      editor.selection.active.isEqual(position);
    const { document } = editor;
    // Typing, clicking and selecting text are not moving by line.
    const movedByLine =
      last !== undefined &&
      last.version === document.version &&
      editor.selection.isEmpty &&
      event.kind !== vscode.TextEditorSelectionChangeKind.Mouse &&
      isLineMovement(
        last.position,
        document.lineAt(last.position.line).text,
        position,
        document.lineAt(position.line).text,
      );

    // A screen reader reads the line after a key such as the down arrow, but
    // does not tell the column. The sound must not depend on it either.
    // Other jumps, such as to a definition, go to an exact place.
    const usedKeyboard =
      event.kind === vscode.TextEditorSelectionChangeKind.Keyboard;
    const lookups =
      movedByLine && areLineSoundsEnabled()
        ? usedKeyboard
          ? [getFirstNameTypeOnLine, getTokenTypeAtCursorStart]
          : [getTokenTypeAtCursorStart, getFirstNameTypeOnLine]
        : [getTokenTypeAtCursorStart];

    let tokenType: string | undefined | null;
    for (const lookup of lookups) {
      tokenType = await lookup(editor);
      if (tokenType || !isCursorStillThere()) {
        break;
      }
    }
    if (tokenType && isCursorStillThere()) {
      handleTokenType(tokenType, isCursorStillThere);
    }
  });

  const prepareActiveEditor = (editor: vscode.TextEditor | undefined) => {
    if (!editor) {
      return;
    }
    rememberCursor(editor);
    if (isSoundSyntaxEnabled) {
      preloadTokens(editor.document);
    }
  };
  vscode.window.onDidChangeActiveTextEditor(prepareActiveEditor);
  prepareActiveEditor(vscode.window.activeTextEditor);

  vscode.commands.registerCommand("soundSyntax.currentTokenType", async () => {
    const editor = vscode.window.activeTextEditor;
    if (!editor) {
      return;
    }

    const tokenType = await getTokenTypeAtCursorHover(editor);
    // The user asked, so answer in words too. A screen reader speaks it.
    showMessage(tokenType ? getTokenText(tokenType) : "No token at the cursor");
    if (tokenType) {
      playTokenSound(tokenType);
    }
  });

  vscode.workspace.onDidChangeConfiguration((event) => {
    if (event.affectsConfiguration("soundSyntax.enable")) {
      const updatedConfig = vscode.workspace.getConfiguration();
      isSoundSyntaxEnabled = updatedConfig.get("soundSyntax.enable", false);
    }
  });

  vscode.workspace.onDidChangeTextDocument((event) => {
    const documentUri = event.document.uri.toString();
    clearTokenCache(documentUri);
    for (const change of event.contentChanges) {
      invalidateTextMateLines(documentUri, change.range.start.line);
    }
  });

  vscode.extensions.onDidChange(resetTextMateGrammars);

  vscode.workspace.onDidCloseTextDocument((document) => {
    const documentUri = document.uri.toString();
    clearTokenCache(documentUri);
    clearTextMateCache(documentUri);
  });

  const setEnabled = async (enabled: boolean) => {
    // Both commands are always listed. With only one of them, typing "turn
    // sounds on" while they are on would find "Turn Sounds Off" instead.
    const already = enabled === isSoundSyntaxEnabled ? "already " : "";
    isSoundSyntaxEnabled = enabled;
    await vscode.workspace
      .getConfiguration("soundSyntax")
      .update("enable", enabled, vscode.ConfigurationTarget.Global);
    showMessage(`Sound Syntax sounds are ${already}${enabled ? "on" : "off"}`);
  };
  vscode.commands.registerCommand("soundSyntax.turnOn", () => setEnabled(true));
  vscode.commands.registerCommand("soundSyntax.turnOff", () =>
    setEnabled(false),
  );
  vscode.commands.registerCommand("soundSyntax.toggle", () =>
    setEnabled(!isSoundSyntaxEnabled),
  );

  vscode.commands.registerCommand("soundSyntax.learnSounds", showLearnSounds);

  vscode.commands.registerCommand(
    "soundSyntax.toggleNotification",
    async () => {
      const config = vscode.workspace.getConfiguration("soundSyntax");
      const notificationMessage = config.get("notificationMessage", false);
      await config.update(
        "notificationMessage",
        !notificationMessage,
        vscode.ConfigurationTarget.Global,
      );

      vscode.window.showInformationMessage(
        `Notification message ${
          !notificationMessage ? "enabled" : "disabled"
        }!`,
      );
    },
  );

  vscode.commands.registerCommand(
    "soundSyntax.toggleSyntaxTokens",
    async () => {
      const config = vscode.workspace.getConfiguration("soundSyntax");
      const enabled = !config.get("syntaxTokens", false);
      await config.update(
        "syntaxTokens",
        enabled,
        vscode.ConfigurationTarget.Global,
      );

      vscode.window.showInformationMessage(
        `Keyword, string, number and punctuation sounds ${
          enabled ? "enabled" : "disabled"
        }!`,
      );
    },
  );

  vscode.commands.registerCommand("soundSyntax.setVolume", async () => {
    const volume = await askVolume();
    if (volume === undefined) {
      return;
    }

    await vscode.workspace
      .getConfiguration("soundSyntax")
      .update("volume", volume, vscode.ConfigurationTarget.Global);
    showMessage(`Volume is ${volume}`);
    playTokenSound("function");
  });

  vscode.commands.registerCommand("soundSyntax.tokenSettings", async () => {
    const config = vscode.workspace.getConfiguration("soundSyntax");
    const tokens = config.get("tokens") as ITokenConfiguration[];
    const tokenLabels = tokens.map((token) => token.tokenLabel);

    const selectedOption = await vscode.window.showQuickPick(
      [...tokenLabels, "Create new token..."],
      { placeHolder: "Select an existing token or create a new one" },
    );

    if (selectedOption === "Create new token...") {
      await createNewToken(tokens);
    } else if (selectedOption) {
      const token = tokens.find((t) => t.tokenLabel === selectedOption);
      if (token) {
        await configureExistingToken(token, tokens);
      } else {
        showMessage("Token not found");
      }
    }
  });
}

function areLineSoundsEnabled(): boolean {
  return vscode.workspace
    .getConfiguration("soundSyntax")
    .get<boolean>("lineSounds", true);
}

function askVolume(): Promise<number | undefined> {
  const isVolume = (text: string) => {
    const volume = Number(text);
    return Number.isInteger(volume) && volume >= 1 && volume <= 100;
  };

  return new Promise((resolve) => {
    const input = vscode.window.createInputBox();
    input.placeholder = "Volume from 1 to 100";
    input.value = String(getVolume());
    input.valueSelection = [0, input.value.length];
    input.onDidChangeValue((text) => {
      input.validationMessage = isVolume(text)
        ? undefined
        : "Type a whole number from 1 to 100";
    });
    input.onDidAccept(() => {
      if (isVolume(input.value)) {
        resolve(Number(input.value));
        input.hide();
      } else {
        // A screen reader speaks the error again only if its text is different.
        input.validationMessage = `Not saved. "${input.value}" is not a whole number from 1 to 100`;
      }
    });
    input.onDidHide(() => {
      resolve(undefined);
      input.dispose();
    });
    input.show();
  });
}

async function updateTokensConfig(tokens: ITokenConfiguration[]) {
  const config = vscode.workspace.getConfiguration("soundSyntax");
  await config.update("tokens", tokens, vscode.ConfigurationTarget.Global);
}

function showMessage(message: string) {
  vscode.window.showInformationMessage(message);
}

async function createNewToken(tokens: ITokenConfiguration[]): Promise<void> {
  const newTokenLabel = await vscode.window.showInputBox({
    placeHolder: "Enter new token name",
  });

  if (newTokenLabel) {
    let token = tokens.find((t) => t.tokenLabel === newTokenLabel);
    if (token) {
      return showMessage(`Token "${newTokenLabel}" already exists`);
    }
    token = {
      tokenLabel: newTokenLabel,
      enableSound: true,
      enableInformation: true,
    };
    tokens.push(token);
    await updateTokensConfig(tokens);
    showMessage(`New token "${newTokenLabel}" created`);
  }
}

async function configureExistingToken(
  token: ITokenConfiguration,
  tokens: ITokenConfiguration[],
) {
  const tokenConfigOption = await vscode.window.showQuickPick(
    [
      { label: `Turn sound ${token.enableSound ? "off" : "on"}` },
      { label: `Turn information ${token.enableInformation ? "off" : "on"}` },
      {
        label: "Edit token sound path",
        description: "Edit token sound configuration",
      },
      {
        label: "Edit token information text",
        description: "Edit token information notification text",
      },
    ],
    {
      placeHolder: `Settings for ${token.tokenLabel}`,
    },
  );

  if (tokenConfigOption) {
    switch (tokenConfigOption.label) {
      case "Turn sound off":
      case "Turn sound on": {
        token.enableSound = !token.enableSound;
        showMessage(
          `${token.tokenLabel} sound is ${token.enableSound ? "on" : "off"}`,
        );
        break;
      }
      case "Turn information off":
      case "Turn information on": {
        token.enableInformation = !token.enableInformation;
        showMessage(
          `${token.tokenLabel} information is ${token.enableInformation ? "on" : "off"}`,
        );
        break;
      }
      case "Edit token sound path": {
        const audioFilePath = await vscode.window.showInputBox({
          placeHolder: "Enter audio file path",
        });
        if (audioFilePath === undefined) {
          return;
        }
        token.audioFilePath = audioFilePath || undefined;
        showMessage(`${token.tokenLabel} sound path has been updated`);
        break;
      }
      case "Edit token information text": {
        const overrideInformationText = await vscode.window.showInputBox({
          placeHolder: "Enter override information notification text",
        });
        if (overrideInformationText === undefined) {
          return;
        }
        token.overrideInformationText = overrideInformationText || undefined;
        showMessage(
          `${token.tokenLabel} information notification text has been updated`,
        );
        break;
      }
    }

    await updateTokensConfig(tokens);
  }
}

export function deactivate() {}
