import starter from "../python/starters/which_receiver.py?raw";
import solution from "../python/solutions/which_receiver.py?raw";
import { mountScenarioPanel } from "./challenge/panel";
import { createWhichReceiverGame } from "./challenge/which-receiver";

export function mountHostilePathsChallenge(panel: HTMLElement): void {
  mountScenarioPanel(panel, {
    lab: "hostile-paths",
    level: "Advanced",
    goal: "Predict which of two receivers finds the message when an attacker watches, changes or drops what some paths carry.",
    intro:
      "In the exhibit above, the naive receiver and the Welch-Berlekamp decoder worked on the same delivered values. There, the changed paths always came first. A real attacker can sit on any path, and the position makes a difference. You write the rule that says which receiver finds the message, and then the lab sends every message with fresh numbers and lets both receivers work.",
    rules:
      "Every game has 8 new messages, and each of the four words is right for at least one of them. There are 40824 possible lists of answers and all are equally likely, so guessing wins about 1 game in 40824. You win a game when all 8 predictions are right. An exception, a wrong return type or a timeout stops the run as an error, and an error is never counted as a win.",
    exercise: {
      id: "which-receiver",
      label: "Judge two receivers on eight messages",
      description:
        "A sender hides each message in a polynomial of degree t and sends one value over each of n paths. You see what happens on every path. The naive receiver draws the polynomial through the first t + 1 values that arrive. The decoder looks for the one polynomial that differs from only a few of the delivered values. Your program must say for each message which receiver finds the sender’s polynomial.",
      inputHint:
        'Return a list of 8 words, in the order of "cases": "both", "naive" if only the naive receiver finds the message, "decoder" if only the decoder does, or "neither".',
      apiHint:
        'def predict(scenario) -> list[str]. Call scenario.info() with nothing between the parentheses. It returns a dictionary with "cases", a list of 8 messages. Each message is a dictionary with "t", the degree of the polynomial, with "n", the number of paths, and with "paths", a list with one word for path 1, path 2 and so on. "honest" means that the attacker does not control the path. "observe" means that it only reads the value. "modify" means that it replaces the value by another one, and the receivers are not told. "drop" means that the value does not arrive, and the receivers see that it is missing.',
      explanation:
        "The success rate is the percentage of fresh games for which all your predictions were right. It shows that your rule describes these two receivers for the actions that you were shown. It is not a proof for every attack. The guarantee of the construction needs at least 3t + 1 paths and at most t hostile ones.",
      card: {
        construction:
          "The message is the value of the polynomial at 0. The other t coefficients are random, and all numbers are counted modulo 257. Any t + 1 right values fix the polynomial. All values beyond that are spare, and the decoder uses them to find mistakes.",
        game: "The sender planned for t hostile paths, but in this game the attacker may control more than that. A changed value is always a different number. A receiver counts as right only when it finds the whole polynomial. A right number from a wrong polynomial would only be luck, and it does not count.",
        budget:
          "Reading the facts is free, and you may do it up to 8 times. You get one list of answers per game.",
        predict:
          "Suppose that t is 1 and there are three paths, and only the value on path 3 is changed. Before you run anything, decide what each of the two receivers does.",
        notes: [
          "The page above assigns the actions in a fixed order. Here every path can have any action.",
          "In every game, each of the four answers is right at least once.",
          "A path that only watches can still cost the sender its secrecy. This game asks only about the message.",
        ],
        links: [
          {
            href: "https://doi.org/10.1145/358746.358762",
            label:
              "McEliece and Sarwate: on sharing secrets and Reed-Solomon codes",
          },
          {
            href: "https://doi.org/10.1007/978-3-540-70936-7_17",
            label:
              "Fitzi, Franklin, Garay and Harsha Vardhan: the one-round construction, section 3",
          },
        ],
      },
      starter,
      solution,
      solutionTitle: "Count the spare values, and look at who comes first.",
      prediction: "Every fresh game is won: 100% success.",
      solutionExplanation:
        "The naive receiver uses only the first t + 1 values that arrive. It is right exactly when none of these was changed. The decoder uses all values. It has n minus (t + 1) spare ones. A dropped path costs one spare value, because the receiver knows where the gap is. A changed value costs two, because the receiver must also find out where it is. A path that only watches costs nothing. So the decoder finds the message when two times the changed paths plus the dropped paths is at most the number of spare values. The two rules are independent. When many late values are changed, the naive receiver can be right while the decoder refuses. That is luck about the position and no reason to trust it. A program that lets a dropped path cost two is wrong in every game.",
      createGame: () => createWhichReceiverGame(),
    },
    returnShape:
      'In this lab, <code>predict(scenario)</code> returns a list of 8 words, for example <code>return ["both", "naive", "decoder", "neither", "both", "both", "decoder", "neither"]</code>.',
    classroom: {
      steps: [
        "Run the starter without changing it. For one message, underline the values that the naive receiver uses.",
        "Write down your eight answers before you change the program.",
        "Finish the program and compare your measured success with your prediction.",
        "Find a message in which the naive receiver is right and the decoder is not. Say why you would still not want the naive receiver.",
        "The sender uses n = 3t + 1 paths and the attacker controls at most t of them. Show that the decoder then always finds the message, whatever the attacker does on its paths.",
      ],
      handIn:
        "Hand in your program, the exported results and your answers to the last two steps.",
    },
  });
}
