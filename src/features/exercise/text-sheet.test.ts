import { describe, expect, it } from "vitest";
import { fillBlank, isSameSheet, parseSheet } from "./text-sheet";

const STARTER = "I {} here.\nShe {:am|is} at {}\n<<See you.>> → {}\n";

describe("parseSheet", () => {
  it("splits lines into text, blanks and phrases", () => {
    expect(parseSheet(STARTER)).toEqual([
      [
        { type: "text", text: "I " },
        { type: "blank", index: 0, value: "", choices: null, wide: false },
        { type: "text", text: " here." },
      ],
      [
        { type: "text", text: "She " },
        {
          type: "blank",
          index: 1,
          value: "",
          choices: ["am", "is"],
          wide: false,
        },
        { type: "text", text: " at " },
        { type: "blank", index: 2, value: "", choices: null, wide: false },
      ],
      [
        { type: "audio", phrase: "See you." },
        { type: "blank", index: 3, value: "", choices: null, wide: true },
      ],
    ]);
  });
});

it("parseSheet: bold is the only markup", () => {
  expect(parseSheet("He **refused** to go")).toEqual([
    [
      { type: "text", text: "He " },
      { type: "text", text: "refused", bold: true },
      { type: "text", text: " to go" },
    ],
  ]);
});

describe("fillBlank", () => {
  it("changes only its own blank", () => {
    const filled = fillBlank(fillBlank(STARTER, 1, "is"), 2, "3:15");
    expect(filled).toBe(
      "I {} here.\nShe {is:am|is} at {3:15}\n<<See you.>> → {}\n",
    );
    expect(fillBlank(filled, 1, "")).toBe(
      "I {} here.\nShe {:am|is} at {3:15}\n<<See you.>> → {}\n",
    );
  });

  it("an answer cannot break the sheet", () => {
    expect(fillBlank("{}", 0, "a{b}|\nc")).toBe("{abc}");
  });
});

it("isSameSheet: answers do not matter, a change of the exercise does", () => {
  const filled = fillBlank(fillBlank(STARTER, 1, "is"), 2, "3:15");
  expect(isSameSheet(filled, STARTER)).toBe(true);
  expect(isSameSheet(filled, STARTER.replace("She", "He"))).toBe(false);
  expect(isSameSheet(filled, STARTER.replace("am|is", "am|are"))).toBe(false);
});
