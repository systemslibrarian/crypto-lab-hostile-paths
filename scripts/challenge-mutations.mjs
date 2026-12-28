/**
 * One deliberate mistake per entry, in the code that decides who wins the Challenge.
 * check-challenge-mutations.mjs applies them one at a time and requires the named test to fail.
 */
export const sourceFile = "src/challenge/which-receiver.ts";
export const testFile = "src/challenge";

const frame = "src/challenge/scenario-game.ts";
const byHand =
  "reproduces every message that was worked out by hand, with the real receivers";

export const mutations = [
  // The win and lose check.
  {
    name: "a game with a wrong prediction is won",
    owner: "is won only when every prediction is right",
    file: frame,
    before: "won: right === cases.length",
    after: "won: right >= cases.length - 1",
  },
  {
    name: "a wrong prediction counts as right",
    owner:
      "is won in fresh games by the right count, and never by counting a drop as a change",
    before: "prediction === answer,",
    after: "prediction !== answer,",
  },
  // The lab's own outcome.
  {
    name: "a dropped path costs as much as a changed one",
    owner: byHand,
    before: "const decoder = 2 * changed + dropped <= room;",
    after: "const decoder = 2 * (changed + dropped) <= room;",
  },
  {
    name: "the naive receiver takes one value too few",
    owner: byHand,
    before: "const used = delivered.slice(0, t + 1);",
    after: "const used = delivered.slice(0, t);",
  },
  {
    name: "the decoder gets only the values of the naive receiver",
    owner: byHand,
    before: "const decoded = decodeWelchBerlekamp(delivered, t);",
    after: "const decoded = decodeWelchBerlekamp(used, t);",
  },
];
