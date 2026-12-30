interface IPosition {
  line: number;
  character: number;
}

/**
 * Tells a move to another line, such as with the down arrow, from a move along
 * the text that runs over the end or start of a line, such as with Ctrl+Right.
 */
export function isLineMovement(
  from: IPosition,
  fromText: string,
  to: IPosition,
  toText: string,
): boolean {
  if (from.line === to.line) {
    return false;
  }
  const isLineStart = (position: IPosition, text: string) =>
    position.character === 0 ||
    position.character === text.length - text.trimStart().length;

  const ranOverEnd =
    to.line === from.line + 1 &&
    fromText.length > 0 &&
    from.character === fromText.length &&
    isLineStart(to, toText);
  const ranOverStart =
    to.line === from.line - 1 &&
    toText.length > 0 &&
    to.character === toText.length &&
    isLineStart(from, fromText);
  return !ranOverEnd && !ranOverStart;
}
