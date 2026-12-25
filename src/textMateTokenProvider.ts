import * as fs from "node:fs";
import * as path from "node:path";
import * as vscode from "vscode";
import * as oniguruma from "vscode-oniguruma";
import {
  INITIAL,
  Registry,
  parseRawGrammar,
  type IGrammar,
  type StateStack,
} from "vscode-textmate";
import { classifyLine, type IClassifiedToken } from "./scopeClassifier";

interface IGrammarContribution {
  language?: string;
  scopeName: string;
  path: string;
}

const maxLineLength = 20000;
const lineTimeLimitMs = 500;

// Grammar state at the start of each line, so that moving the cursor does not
// tokenize the document from the beginning every time.
const lineStates = new Map<string, StateStack[]>();
let registry: Registry | undefined;

/**
 * Returns the token types of a line using the grammar that VS Code colors the
 * language with. Needed because many languages, such as TypeScript, have
 * semantic tokens only for names and not for keywords, strings or numbers.
 */
export async function getTextMateTokens(
  document: vscode.TextDocument,
  lineNumber: number,
): Promise<IClassifiedToken[]> {
  if (lineNumber >= document.lineCount) {
    return [];
  }
  const version = document.version;
  const grammar = await loadGrammar(document.languageId);
  // The document may have changed while the grammar was loading.
  if (!grammar || document.version !== version) {
    return [];
  }

  const key = document.uri.toString();
  let states = lineStates.get(key);
  if (!states) {
    states = [INITIAL];
    lineStates.set(key, states);
  }

  for (let line = states.length - 1; line < lineNumber; line++) {
    const text = document.lineAt(line).text;
    states.push(
      text.length > maxLineLength
        ? states[line]
        : grammar.tokenizeLine(text, states[line], lineTimeLimitMs).ruleStack,
    );
  }

  const text = document.lineAt(lineNumber).text;
  if (text.length > maxLineLength) {
    return [];
  }
  const { tokens } = grammar.tokenizeLine(
    text,
    states[lineNumber],
    lineTimeLimitMs,
  );
  return classifyLine(text, tokens);
}

/** Forgets the state of every line after the given one. */
export function invalidateTextMateLines(uri: string, firstChangedLine: number) {
  const states = lineStates.get(uri);
  if (states) {
    states.length = Math.min(states.length, firstChangedLine + 1);
  }
}

export function clearTextMateCache(uri: string) {
  lineStates.delete(uri);
}

/** Grammars come from extensions, so they are reloaded when those change. */
export function resetTextMateGrammars() {
  registry?.dispose();
  registry = undefined;
  lineStates.clear();
}

async function loadGrammar(languageId: string): Promise<IGrammar | null> {
  const scopeName = findGrammar((g) => g.language === languageId)?.scopeName;
  if (!scopeName) {
    return null;
  }
  registry ??= new Registry({
    onigLib: loadOniguruma(),
    loadGrammar: async (scope) => {
      const grammar = findGrammar((g) => g.scopeName === scope);
      if (!grammar) {
        return null;
      }
      const content = await fs.promises.readFile(grammar.path, "utf8");
      return parseRawGrammar(content, grammar.path);
    },
  });
  return registry.loadGrammar(scopeName);
}

function findGrammar(
  matches: (grammar: IGrammarContribution) => boolean,
): IGrammarContribution | undefined {
  for (const extension of vscode.extensions.all) {
    const grammars: IGrammarContribution[] =
      extension.packageJSON?.contributes?.grammars ?? [];
    const grammar = grammars.find(matches);
    if (grammar) {
      return {
        ...grammar,
        path: path.join(extension.extensionPath, grammar.path),
      };
    }
  }
  return undefined;
}

let onigurumaLoader: Promise<void> | undefined;

async function loadOniguruma() {
  onigurumaLoader ??= fs.promises
    .readFile(
      path.join(path.dirname(require.resolve("vscode-oniguruma")), "onig.wasm"),
    )
    .then((wasm) => oniguruma.loadWASM(wasm));
  await onigurumaLoader;
  return {
    createOnigScanner: (sources: string[]) =>
      new oniguruma.OnigScanner(sources),
    createOnigString: (text: string) => new oniguruma.OnigString(text),
  };
}
