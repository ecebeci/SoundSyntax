import * as assert from "node:assert";
import { isLineMovement } from "../lineMovement";

suite("lineMovement", () => {
  const move = (
    from: [number, number, string],
    to: [number, number, string],
  ): boolean =>
    isLineMovement(
      { line: from[0], character: from[1] },
      from[2],
      { line: to[0], character: to[1] },
      to[2],
    );

  test("up, down and longer jumps are moves to another line", () => {
    assert.ok(move([0, 0, "const a = 1;"], [1, 0, "  return a;"]));
    assert.ok(move([1, 0, "  return a;"], [0, 0, "const a = 1;"]));
    assert.ok(move([0, 4, "const a = 1;"], [1, 4, "  return a;"]));
    assert.ok(move([1, 0, ""], [2, 0, "run();"]));
    assert.ok(move([0, 12, "const a = 1;"], [30, 0, "run();"]));
  });

  test("moves along the text are not", () => {
    assert.ok(!move([0, 0, "const a = 1;"], [0, 6, "const a = 1;"]));
    // Right arrow and Ctrl+Right at the end of a line
    assert.ok(!move([0, 12, "const a = 1;"], [1, 0, "  return a;"]));
    assert.ok(!move([0, 12, "const a = 1;"], [1, 2, "  return a;"]));
    // Left arrow at the start of a line
    assert.ok(!move([1, 0, "  return a;"], [0, 12, "const a = 1;"]));
  });
});
