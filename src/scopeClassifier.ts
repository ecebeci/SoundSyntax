/** A token as produced by a TextMate grammar. */
export interface IScopedToken {
  startIndex: number;
  endIndex: number;
  scopes: string[];
}

/** A token with the type name used by the `soundSyntax.tokens` setting. */
export interface IClassifiedToken {
  start: number;
  end: number;
  type: string;
}

// The first matching rule wins, so specific scopes come before general ones.
const scopeRules: [RegExp, string][] = [
  [/^comment\b/, "comment"],
  [/^punctuation\.definition\.comment\b/, "comment"],
  [/^punctuation\.definition\.string\b/, "string"],
  [/^string\b/, "string"],
  [/^constant\.character\b/, "string"],
  [/^constant\.numeric\b/, "number"],
  [/^constant\.language\.(boolean|bool|true|false)\b/, "boolean"],
  [/^constant\.language\b/, "keyword"],
  [/^keyword\.operator\b/, "operator"],
  [/^keyword\b/, "keyword"],
  [/^storage\b/, "keyword"],
  [/^variable\.language\b/, "keyword"],
  [/^variable\.parameter\b/, "parameter"],
  [/^variable\.other\.(property|object\.property)\b/, "property"],
  [/^entity\.name\.function\b/, "function"],
  [/^support\.function\b/, "function"],
  [/^entity\.name\.(type|class)\b/, "type"],
  [/^support\.(type|class)\b/, "type"],
  [/^variable\b/, "variable"],
  [/^(punctuation|meta\.brace)\b/, "punctuation"],
];

// Sounds for these are extra, and off unless `soundSyntax.syntaxTokens` is on.
// Language servers have variants of these names, such as "controlKeyword".
const syntaxTokenTypes =
  /comment|string|number|boolean|keyword|operator|punctuation/i;

export function isSyntaxTokenType(type: string): boolean {
  return syntaxTokenTypes.test(type);
}

// Code embedded in a string, such as `${name}`, is not part of the string.
const embeddedCodeScope =
  /^(meta\.(template\.expression|embedded|interpolation)|source\.)/;

export function classifyScopes(
  scopes: string[],
  text: string,
): string | undefined {
  // The last scope is the most specific one.
  for (let i = scopes.length - 1; i >= 0; i--) {
    const scope = scopes[i];
    if (embeddedCodeScope.test(scope)) {
      return undefined;
    }

    const type = scopeRules.find(([pattern]) => pattern.test(scope))?.[1];
    // Grammars put word operators such as "typeof" and "not" under operators.
    if (type === "operator" && /^\w+$/.test(text)) {
      return "keyword";
    }
    if (type) {
      return type;
    }
  }
  return undefined;
}

export function classifyLine(
  line: string,
  tokens: IScopedToken[],
): IClassifiedToken[] {
  const result: IClassifiedToken[] = [];

  for (const token of tokens) {
    const end = Math.min(token.endIndex, line.length);
    const text = line.slice(token.startIndex, end);
    const type = classifyScopes(token.scopes, text.trim());
    if (!type) {
      continue;
    }

    // Quotes, content and escapes are separate tokens but one string.
    const previous = result[result.length - 1];
    if (
      (type === "string" || type === "comment") &&
      previous?.type === type &&
      previous.end === token.startIndex
    ) {
      previous.end = end;
      continue;
    }

    if (text.trim()) {
      const start = token.startIndex + text.length - text.trimStart().length;
      result.push({ start, end, type });
    }
  }
  return result;
}
