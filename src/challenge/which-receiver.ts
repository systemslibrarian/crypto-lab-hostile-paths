/**
 * Challenge game: say which receiver finds the message.
 *
 * Every game has eight messages. For each one the student sees t, the number of paths and what
 * happens on every path: honest, observe, modify or drop. The student predicts whether the naive
 * receiver, the Welch-Berlekamp decoder, both or neither find the sender's polynomial. Then the lab
 * hides fresh messages, sends them over these paths and lets both receivers work.
 */
import type { StudentGame } from "crypto-lab-hidden-bit/experiments";

import {
  PRIME,
  decodeWelchBerlekamp,
  encodeOneRound,
  interpolatePolynomial,
  mod,
  secureFieldRandom,
  type PathAction,
  type ReceivedPoint,
} from "../psmt";
import {
  createScenarioGame,
  pick,
  randomBelow,
  type Outcome,
  type ScenarioRules,
} from "./scenario-game";

export const ANSWERS = ["both", "naive", "decoder", "neither"] as const;
export type Answer = (typeof ANSWERS)[number];

export const CASES = 8;

/** How often each action is drawn, out of 20 paths. */
const ACTIONS: readonly PathAction[] = [
  ...Array.from<PathAction>({ length: 8 }).fill("honest"),
  ...Array.from<PathAction>({ length: 3 }).fill("observe"),
  ...Array.from<PathAction>({ length: 5 }).fill("modify"),
  ...Array.from<PathAction>({ length: 4 }).fill("drop"),
];

export interface Case {
  readonly t: number;
  readonly n: number;
  /** What happens on path 1, path 2 and so on. */
  readonly paths: readonly PathAction[];
}

const SHAPE = 'Each item is "both", "naive", "decoder" or "neither".';

const SAY: Record<Answer, string> = {
  both: "that both receivers recover the message",
  naive: "that only the naive receiver recovers the message",
  decoder: "that only the decoder recovers the message",
  neither: "that neither receiver recovers the message",
};

export const rules: ScenarioRules<Answer> = {
  exercise: "which-receiver",
  noun: "message",
  shape: SHAPE,
  read(item, place) {
    const answer = ANSWERS.find((one) => one === item);
    if (!answer) {
      throw new Error(
        `Item ${place} of your list is not one of the four words. ${SHAPE}`,
      );
    }
    return answer;
  },
  agrees: (prediction, answer) => prediction === answer,
  say: (prediction) => SAY[prediction],
  toWire: (value) => value,
};

function word(naive: boolean, decoder: boolean): Answer {
  if (naive) return decoder ? "both" : "naive";
  return decoder ? "decoder" : "neither";
}

const count = (paths: readonly PathAction[], action: PathAction): number =>
  paths.filter((one) => one === action).length;

export interface Reading {
  readonly right: Answer;
  readonly careless: {
    readonly dropCostsTwo: Answer;
    readonly dropIsFree: Answer;
    readonly watchingCounts: Answer;
    readonly onlyWithGuarantee: Answer;
    readonly naiveNeedsAllPaths: Answer;
    readonly naiveTakesDroppedPaths: Answer;
    readonly decoderNeverWorse: Answer;
  };
}

/** Think a case through on paper: the right answer, and seven careless ones. */
export function readCase({ t, n, paths }: Case): Reading {
  const changed = count(paths, "modify");
  const dropped = count(paths, "drop");
  const watched = count(paths, "observe");
  const arrived = paths.filter((action) => action !== "drop");
  const naive =
    arrived.length > t && !arrived.slice(0, t + 1).includes("modify");
  const room = n - (t + 1);
  const decoder = 2 * changed + dropped <= room;
  const first = paths.slice(0, t + 1);
  return {
    right: word(naive, decoder),
    careless: {
      dropCostsTwo: word(naive, 2 * (changed + dropped) <= room),
      dropIsFree: word(naive, 2 * changed <= room),
      watchingCounts: word(naive, 2 * (changed + watched) + dropped <= room),
      onlyWithGuarantee: word(
        naive,
        n >= 3 * t + 1 && changed + dropped + watched <= t,
      ),
      naiveNeedsAllPaths: word(changed === 0 && arrived.length > t, decoder),
      naiveTakesDroppedPaths: word(
        !first.includes("modify") && !first.includes("drop"),
        decoder,
      ),
      decoderNeverWorse: word(naive, decoder || naive),
    },
  };
}

function randomCase(): Case {
  const t = 1 + randomBelow(3);
  const n = 2 * t + 1 + randomBelow(t + 3); // from 2t + 1 to 3t + 3 paths
  return { t, n, paths: Array.from({ length: n }, () => pick(ACTIONS)) };
}

/** Draw the answers first, then cases that have them and in which every careless rule is wrong somewhere. */
export function drawCases(): Case[] {
  let answers: Answer[] = [];
  while (new Set(answers).size < ANSWERS.length) {
    answers = Array.from({ length: CASES }, () => pick(ANSWERS));
  }
  for (;;) {
    const cases = answers.map((answer) => {
      let one = randomCase();
      while (readCase(one).right !== answer) one = randomCase();
      return one;
    });
    const reading = cases.map(readCase);
    const names = Object.keys(
      reading[0]!.careless,
    ) as (keyof Reading["careless"])[];
    if (
      names.every((name) =>
        reading.some((one) => one.careless[name] !== one.right),
      )
    ) {
      return cases;
    }
  }
}

/* ---------- Running it ---------- */

/** Hide a fresh message, send it over these paths and let both receivers work. */
export function runCase({ t, n, paths }: Case): Outcome<Answer> {
  const { coefficients, shares } = encodeOneRound(
    randomBelow(256),
    t,
    n,
    secureFieldRandom,
  );
  const delivered: ReceivedPoint[] = [];
  paths.forEach((action, place) => {
    if (action === "drop") return;
    const sent = shares[place]!;
    // A changed value is always a different one, and every other value is equally likely.
    const y =
      action === "modify" ? mod(sent + 1 + randomBelow(PRIME - 1)) : sent;
    delivered.push({ x: place + 1, y });
  });

  // The naive receiver of the page: the first t + 1 delivered values.
  const used = delivered.slice(0, t + 1);
  const enough = used.length === t + 1;
  const naive = enough && isSent(interpolatePolynomial(used), coefficients);
  const decoded = decodeWelchBerlekamp(delivered, t);
  const decoder =
    decoded !== null && isSent(decoded.coefficients, coefficients);

  const answer = word(naive, decoder);
  return {
    answer,
    why: explain({ t, n, paths }, used, naive, decoder, decoded === null),
    evidence: {
      t,
      n,
      changed: count(paths, "modify"),
      dropped: count(paths, "drop"),
      decoder_refused: decoded === null,
    },
  };
}

/** The whole polynomial has to be right. The right message from a wrong polynomial would be luck. */
function isSent(found: readonly number[], sent: readonly number[]): boolean {
  return sent.every((number, power) => (found[power] ?? 0) === number);
}

function explain(
  { t, n, paths }: Case,
  used: readonly ReceivedPoint[],
  naive: boolean,
  decoder: boolean,
  refused: boolean,
): string {
  const changed = count(paths, "modify");
  const dropped = count(paths, "drop");
  if (used.length <= t) {
    return `Only ${n - dropped} of the ${n} values arrived, and ${t + 1} are needed, so both receivers had to give up.`;
  }
  const names = used.map((point) => `P${point.x}`).join(", ");
  const first = naive
    ? `The naive receiver used ${names}, and none of them was changed, so it found the message.`
    : `The naive receiver used ${names}, and at least one of them was changed, so it got a wrong polynomial.`;
  const bound = `2 x ${changed} + ${dropped} = ${2 * changed + dropped} and n - (t + 1) = ${n - (t + 1)}`;
  const verb = decoder
    ? "found the message"
    : refused
      ? "refused"
      : "found a wrong polynomial";
  return `${first} The decoder ${verb}, because ${bound}.`;
}

/** One fresh game for the browser Challenge. */
export function createWhichReceiverGame(
  cases: readonly Case[] = drawCases(),
): StudentGame<Answer[]> {
  return createScenarioGame(rules, {
    info: { cases: cases.map((one) => ({ ...one, paths: [...one.paths] })) },
    names: cases.map((_, place) => `message ${place + 1}`),
    run: () => cases.map(runCase),
  });
}
