import * as assert from "node:assert";
import {
  classifyLine,
  classifyScopes,
  isSyntaxTokenType,
} from "../scopeClassifier";

suite("scopeClassifier", () => {
  test("maps grammar scopes to token types", () => {
    const cases: [string, string, string][] = [
      ["keyword.control.conditional.ts", "if", "keyword"],
      ["storage.type.ts", "const", "keyword"],
      ["constant.numeric.decimal.ts", "42", "number"],
      ["constant.language.boolean.true.ts", "true", "boolean"],
      ["keyword.operator.arithmetic.ts", "+", "operator"],
      ["keyword.operator.expression.typeof.ts", "typeof", "keyword"],
      ["punctuation.terminator.statement.ts", ";", "punctuation"],
      ["meta.brace.round.ts", "(", "punctuation"],
      ["entity.name.function.ts", "run", "function"],
    ];
    for (const [scope, text, expected] of cases) {
      assert.strictEqual(classifyScopes(["source.ts", scope], text), expected);
    }
  });

  test("treats quotes, content and escapes as one string", () => {
    const string = ["source.ts", "string.quoted.double.ts"];
    const tokens = classifyLine('  "a\\n";', [
      { startIndex: 0, endIndex: 2, scopes: ["source.ts"] },
      {
        startIndex: 2,
        endIndex: 3,
        scopes: [...string, "punctuation.definition.string.begin.ts"],
      },
      { startIndex: 3, endIndex: 4, scopes: string },
      {
        startIndex: 4,
        endIndex: 6,
        scopes: [...string, "constant.character.escape.ts"],
      },
      {
        startIndex: 6,
        endIndex: 7,
        scopes: [...string, "punctuation.definition.string.end.ts"],
      },
      {
        startIndex: 7,
        endIndex: 8,
        scopes: ["source.ts", "punctuation.terminator.statement.ts"],
      },
    ]);
    assert.deepStrictEqual(tokens, [
      { start: 2, end: 7, type: "string" },
      { start: 7, end: 8, type: "punctuation" },
    ]);
  });

  test("does not treat code inside a template string as a string", () => {
    const scopes = [
      "source.ts",
      "string.template.ts",
      "meta.template.expression.ts",
    ];
    assert.strictEqual(classifyScopes(scopes, "x"), undefined);
  });

  test("tells names from the extra sounds", () => {
    for (const type of ["function", "variable", "type", "property"]) {
      assert.strictEqual(isSyntaxTokenType(type), false);
    }
    for (const type of ["keyword", "string", "number", "punctuation"]) {
      assert.strictEqual(isSyntaxTokenType(type), true);
    }
  });
});
