import { describe, expect, it } from "vitest";

import fixture from "../../python/fixtures/messages.json";
import {
  ANSWERS,
  createWhichReceiverGame,
  drawCases,
  readCase,
  runCase,
  type Answer,
  type Case,
} from "./which-receiver";

/** Messages with answers worked out by hand. The Python kit reproduces the same file. */
const byHand = fixture.cases.map((one) => ({
  why: one.why,
  case: one.case as Case,
  answer: one.answer as Answer,
}));

/** A student's program, written again here from the rules of the game. */
const judge = ({ t, n, paths }: Case, dropCosts = 1): Answer => {
  const arrived = paths.filter((action) => action !== "drop");
  const head = arrived.slice(0, t + 1);
  const naive = head.length === t + 1 && !head.includes("modify");
  const spent = paths.reduce(
    (sum, action) =>
      sum + (action === "modify" ? 2 : action === "drop" ? dropCosts : 0),
    0,
  );
  const decoder = spent + t + 1 <= n;
  if (naive && decoder) return "both";
  if (naive) return "naive";
  return decoder ? "decoder" : "neither";
};

describe("Which receiver Challenge", () => {
  it("reproduces every message that was worked out by hand, with the real receivers", () => {
    expect(byHand).toHaveLength(10);
    for (const { why, case: one, answer } of byHand) {
      // The changed values are drawn fresh each time. The answer must not depend on them.
      for (let again = 0; again < 10; again += 1) {
        expect(runCase(one).answer, why).toBe(answer);
      }
      expect(readCase(one).right, why).toBe(answer);
      expect(judge(one), why).toBe(answer);
    }
  });

  it("gives the program t, n and the paths, and nothing about the outcome", async () => {
    const cases = byHand.slice(0, 8).map((one) => one.case);
    expect(await createWhichReceiverGame(cases).oracles.info!(null)).toEqual({
      cases,
    });
  });

  it("is won in fresh games by the right count, and never by counting a drop as a change", async () => {
    for (let trial = 0; trial < 50; trial += 1) {
      const cases = drawCases();
      const game = createWhichReceiverGame(cases);
      const right = cases.map((one) => judge(one));
      expect(await game.finish(game.parseResult(right))).toMatchObject({
        won: true,
        title: "All 8 predictions are right",
      });
      const careless = createWhichReceiverGame(cases);
      const wrong = cases.map((one) => judge(one, 2));
      const lost = await careless.finish(careless.parseResult(wrong));
      expect(lost.won).toBe(false);
      expect(lost.detail).toMatch(
        /^Your program predicted that (only the naive|neither) receiver recovers the message\. .*The decoder found the message, because 2 x \d+ \+ \d+ = \d+ and n - \(t \+ 1\) = \d+\./,
      );
    }
  });

  it("draws every word at least once, and all seven careless rules fail every time", () => {
    const lists = new Set<string>();
    for (let draw = 0; draw < 3000; draw += 1) {
      const cases = drawCases();
      const readings = cases.map(readCase);
      const right = readings.map((one) => one.right);
      expect(cases.map((one) => judge(one))).toEqual(right);
      expect(new Set(right).size).toBe(ANSWERS.length);
      const careless = Object.keys(
        readings[0]!.careless,
      ) as (keyof (typeof readings)[0]["careless"])[];
      expect(careless).toHaveLength(7);
      for (const rule of careless) {
        expect(
          readings.map((one) => one.careless[rule]),
          rule,
        ).not.toEqual(right);
      }
      lists.add(right.join());
    }
    // 3,000 fair draws from 40,824 lists repeat a list about 110 times.
    expect(lists.size).toBeGreaterThan(2830);
  }, 30_000);

  it("says what each receiver used and why the decoder worked or not", () => {
    const why = (t: number, paths: Case["paths"]): string =>
      runCase({ t, n: paths.length, paths }).why;
    expect(why(1, ["modify", "honest", "honest", "honest"])).toBe(
      "The naive receiver used P1, P2, and at least one of them was changed, so it got a wrong polynomial. The decoder found the message, because 2 x 1 + 0 = 2 and n - (t + 1) = 2.",
    );
    expect(why(1, ["drop", "honest", "observe", "modify"])).toMatch(
      /^The naive receiver used P2, P3, and none of them was changed, so it found the message\. The decoder (refused|found a wrong polynomial), because 2 x 1 \+ 1 = 3 and n - \(t \+ 1\) = 2\.$/,
    );
    expect(why(1, ["drop", "honest", "drop"])).toBe(
      "Only 1 of the 3 values arrived, and 2 are needed, so both receivers had to give up.",
    );
  });
});
