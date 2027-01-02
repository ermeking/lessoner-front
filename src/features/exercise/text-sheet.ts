/**
 * The sheet of a text exercise (docs/CONTENT-FORMAT-SHARED.md, section 6): text with blanks.
 * `{}` is typed, `{:a|b}` is chosen, `<<phrase>>` is listened to. The answers live inside the blanks.
 */
export type SheetPart =
  | { type: "text"; text: string; bold?: boolean }
  | { type: "audio"; phrase: string }
  | {
      type: "blank";
      /** Position among all the blanks of the sheet: the same as of its test. */
      index: number;
      value: string;
      choices: string[] | null;
      /** After "→": the answer is a phrase, not a word. */
      wide: boolean;
    };

/** `**word**` is the only markup of a sheet. */
function parseText(text: string): SheetPart[] {
  return text
    .split("**")
    .map((piece, index): SheetPart =>
      index % 2 === 1
        ? { type: "text", text: piece, bold: true }
        : { type: "text", text: piece },
    )
    .filter((part) => part.type !== "text" || part.text !== "");
}

const PART = /\{([^{}\n]*)\}|<<([^\n]*?)>>/g;

export function parseSheet(sheet: string): SheetPart[][] {
  let index = 0;
  return sheet
    .replace(/\n+$/, "")
    .split("\n")
    .map((line) => {
      const parts: SheetPart[] = [];
      let end = 0;
      for (const match of line.matchAll(PART)) {
        const before = line.slice(end, match.index);
        const wide = match[2] === undefined && /→\s*$/.test(before);
        // The arrow only says that the field takes the whole line.
        const text = wide ? before.replace(/\s*→\s*$/, "") : before;
        parts.push(...parseText(text));
        end = match.index + match[0].length;
        if (match[2] !== undefined) {
          parts.push({ type: "audio", phrase: match[2] });
          continue;
        }
        const content = match[1];
        const colon = content.indexOf(":");
        const isChoice = content.includes("|");
        parts.push({
          type: "blank",
          index: index++,
          value: isChoice ? content.slice(0, colon) : content,
          choices: isChoice ? content.slice(colon + 1).split("|") : null,
          wide,
        });
      }
      parts.push(...parseText(line.slice(end)));
      return parts;
    });
}

/** Puts an answer into a blank. The signs of the sheet itself cannot be a part of an answer. */
export function fillBlank(sheet: string, target: number, answer: string) {
  let index = 0;
  return sheet.replace(/\{([^{}\n]*)\}/g, (blank, content: string) => {
    if (index++ !== target) return blank;
    const value = answer.replace(/[{}|\n]/g, "");
    if (!content.includes("|")) return `{${value}}`;
    return `{${value}:${content.slice(content.indexOf(":") + 1)}}`;
  });
}

/**
 * A saved sheet fits only the same exercise: the author may have changed it since then.
 * Otherwise the blanks would not match the tests.
 */
export function isSameSheet(sheet: string, starter: string) {
  const empty = (text: string) =>
    text
      .replace(/\{[^{}\n|]*\}/g, "{}")
      .replace(/\{[^{}\n|:]*:([^{}\n]*\|[^{}\n]*)\}/g, "{:$1}")
      .trimEnd();
  return empty(sheet) === empty(starter);
}
