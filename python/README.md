# Hostile Paths Python kit

This kit plays the same game as the
[Challenge on the page](https://systemslibrarian.github.io/crypto-lab-hostile-paths/#challenge),
on your own computer. You need Python 3.10 or newer. There is nothing to install.

## Start here

1. Open `starters/which_receiver.py` and read it. It prints the eight messages of each game.
2. Run it. It says that both receivers always find the message, so it wins no games yet.

   ```sh
   python3 run_game.py starters/which_receiver.py
   ```

3. Replace the TODO by your own rule.

On Windows, type `py` instead of `python3`.

## The exercise

A sender hides one message in a polynomial of degree `t` and sends one value of it over each of `n`
paths. An attacker controls some of the paths. Two receivers get the same delivered values:

- The naive receiver takes the first `t + 1` values that arrive and draws the polynomial through them.
- The decoder looks for the one polynomial that differs from only a few of the delivered values.

Which of them finds the sender's polynomial, and with it the message?

`scenario.info()` returns a dictionary with `cases`, a list of eight messages:

| Name | Value |
| --- | --- |
| `t` | the degree of the polynomial, from 1 to 3 |
| `n` | the number of paths, from 2t + 1 to 3t + 3 |
| `paths` | what happens on path 1, path 2 and so on, in this order |

Each path is one of these:

| Word | Meaning |
| --- | --- |
| `"honest"` | the attacker does not control this path |
| `"observe"` | the attacker reads the value and lets it pass |
| `"modify"` | the attacker replaces the value by another one; the receivers are not told |
| `"drop"` | the value does not arrive; the receivers see that it is missing |

`predict(scenario)` must return a list of eight words, in the order of the messages: `"both"`,
`"naive"` (only the naive receiver), `"decoder"` (only the decoder) or `"neither"`. You win a game when
all eight are right. In every game each of the four words is right at least once. There are 40824 such
lists of answers and all are equally likely, so guessing wins about 1 game in 40824.

A receiver counts as right when it finds the sender's whole polynomial. A receiver that gets the right
number from a wrong polynomial was only lucky, and that does not count. Because of this, luck plays no
part in the game.

You may call `scenario.info()` up to 8 times per game. `run_game.py` prints what happened in each
game, then your success rate with a 95% interval. Add `--trials 20` to play more games.

As on the page, your program runs in its own Python process and gets only the methods of the scenario.
The messages are sent only after your answer is in. Your program may use 4 seconds for each game. An
error, a broken rule or more time than that ends the whole run, and the stopped game is not a win and
not a loss.

## One difference from the page

The page uses the Welch-Berlekamp decoder, which solves a system of equations. This kit tries every
group of `t + 1` delivered values and keeps the polynomial that differs from few enough of the others.
Both look for the same polynomial, so the answers are the same. This way is easier to read, but it gets
slow when there are many paths. The numbers modulo 257 are the same as on the page.

## What is in the kit

- `starters/`: the program for you to finish.
- `solutions/`: a worked answer. Try it yourself first.
- `oracle.py`: the drawing of the game, the paths and the two receivers.
- `run_game.py`: plays the games and counts the wins.
- `labkit/`: the frame of the game, the separate process and small helper functions. You do not need
  to read it.
- `tests/` and `fixtures/`: checks for the kit itself. Run them with
  `python3 -m unittest discover -s tests`.

This is a teaching model of paths, not a network program. Do not use it to protect real messages.
