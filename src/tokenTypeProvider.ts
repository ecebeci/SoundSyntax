import * as vscode from "vscode";
import { isSyntaxTokenType } from "./scopeClassifier";
import { getTextMateTokens } from "./textMateTokenProvider";

interface ITokenRequest {
  version: number;
  tokens: Promise<vscode.SemanticTokens | undefined>;
}

// Holds running requests too, so that moving the cursor while the language
// server is still answering does not ask for the same tokens again.
const tokenRequests = new Map<string, ITokenRequest>();

export function getTokenTypeAtCursorStart(
  editor: vscode.TextEditor,
): Promise<string | undefined | null> {
  return getTokenTypeAtCursor(editor, true);
}

export function getTokenTypeAtCursorHover(
  editor: vscode.TextEditor,
): Promise<string | undefined | null> {
  return getTokenTypeAtCursor(editor, false);
}

/**
 * Returns the type of the first name on the line of the cursor. Moving by line
 * mostly ends on an indent, a bracket or a keyword, which have no sound.
 */
export async function getFirstNameTypeOnLine(
  editor: vscode.TextEditor,
): Promise<string | undefined> {
  const { document } = editor;
  const lineNumber = editor.selection.active.line;
  const tokens = (await requestSemanticTokens(document))?.data ?? [];

  if (tokens.length === 0) {
    const textMateTokens = await getTextMateTokens(document, lineNumber);
    return textMateTokens.find((token) => !isSyntaxTokenType(token.type))?.type;
  }

  const typesOnLine: number[] = [];
  let currentLine = 0;
  for (let i = 0; i < tokens.length && currentLine <= lineNumber; i += 5) {
    currentLine += tokens[i];
    if (currentLine === lineNumber) {
      typesOnLine.push(tokens[i + 3]);
    }
  }
  for (const type of typesOnLine) {
    const name = await getTokenTypeName(document.uri, type);
    if (name && !isSyntaxTokenType(name)) {
      return name;
    }
  }
  return undefined;
}

async function getTokenTypeAtCursor(
  editor: vscode.TextEditor,
  atBegin: boolean,
): Promise<string | undefined | null> {
  const position = editor.selection.active;
  const document = editor.document;

  if (!document) {
    return undefined;
  }
  const semanticTokens = await requestSemanticTokens(document);
  const tokens = semanticTokens?.data ?? [];
  let currentLine = 0;
  let currentStartCharacter = 0;
  for (let i = 0; i < tokens.length; i += 5) {
    const deltaLine = tokens[i];
    const deltaStartCharacter = tokens[i + 1];
    const length = tokens[i + 2];
    const tokenType = tokens[i + 3];
    // const tokenModifiers = tokens[i + 4];

    currentLine += deltaLine;
    currentStartCharacter =
      deltaLine === 0
        ? currentStartCharacter + deltaStartCharacter
        : deltaStartCharacter;

    const isAtCursor = atBegin
      ? position.line === currentLine &&
        position.character === currentStartCharacter
      : position.line === currentLine &&
        position.character >= currentStartCharacter &&
        position.character <= currentStartCharacter + length - 1;

    if (isAtCursor) {
      return getTokenTypeName(document.uri, tokenType);
    }
  }

  // Asking for the token at the cursor always answers. Moving the cursor only
  // does when the user wants the extra sounds, or when there are no semantic
  // tokens at all. TypeScript has none for files over 100,000 characters.
  const namesOnly = atBegin && !areSyntaxTokensEnabled();
  if (namesOnly && tokens.length > 0) {
    return null;
  }

  const textMateTokens = await getTextMateTokens(document, position.line);
  const textMateToken = textMateTokens.find((token) =>
    atBegin
      ? position.character === token.start
      : position.character >= token.start && position.character < token.end,
  );
  if (!textMateToken || (namesOnly && isSyntaxTokenType(textMateToken.type))) {
    return null;
  }
  return textMateToken.type;
}

/**
 * Asks for the tokens of a document before the cursor moves in it. The first
 * answer of a language server can take seconds.
 */
export async function preloadTokens(document: vscode.TextDocument) {
  await requestSemanticTokens(document);
  if (areSyntaxTokensEnabled()) {
    await getTextMateTokens(document, 0);
  }
}

function areSyntaxTokensEnabled(): boolean {
  const config = vscode.workspace.getConfiguration("soundSyntax");
  return config.get<boolean>("syntaxTokens", false);
}

async function getTokenTypeName(
  uri: vscode.Uri,
  tokenType: number,
): Promise<string | null> {
  const semanticTokensLegend = await vscode.commands.executeCommand<
    vscode.ProviderResult<vscode.SemanticTokensLegend>
  >("vscode.provideDocumentSemanticTokensLegend", uri);

  return semanticTokensLegend?.tokenTypes[tokenType] || "unknown";
}

function requestSemanticTokens(
  document: vscode.TextDocument,
): Promise<vscode.SemanticTokens | undefined> {
  const key = document.uri.toString();
  const current = tokenRequests.get(key);
  if (current?.version === document.version) {
    return current.tokens;
  }

  const request: ITokenRequest = {
    version: document.version,
    tokens: getSemanticTokens(document).then((tokens) => {
      // The result is empty while the language server is still starting.
      if (!tokens?.data.length && tokenRequests.get(key) === request) {
        tokenRequests.delete(key);
      }
      return tokens;
    }),
  };
  tokenRequests.set(key, request);
  return request.tokens;
}

async function getSemanticTokens(
  document: vscode.TextDocument,
): Promise<vscode.SemanticTokens | undefined> {
  let semanticTokens: vscode.SemanticTokens | null | undefined = null;
  try {
    const cancelToken = new vscode.CancellationTokenSource();
    semanticTokens = await vscode.commands.executeCommand<
      vscode.ProviderResult<vscode.SemanticTokens>
    >("vscode.provideDocumentSemanticTokens", document.uri, cancelToken);
  } catch (error: unknown) {
    vscode.window.showWarningMessage(
      `Error getting document semantic tokens. ${error}`,
    );
    return undefined;
  }

  if (!semanticTokens) {
    return undefined;
  }
  return semanticTokens;
}

export function clearTokenCache(uri: string) {
  tokenRequests.delete(uri);
}
