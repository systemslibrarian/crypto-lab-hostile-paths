"""The Hostile Paths game: eight messages over paths that watch, change or drop what they carry.

Your job is to say which of two receivers finds the sender's polynomial, and with it the message.

This file is a separate Python version of the game on the page. The naive receiver works as on the
page. The second receiver finds the same polynomial as the page's Welch-Berlekamp decoder in a
simpler and slower way: it tries every group of t + 1 delivered values.
"""

import secrets
from itertools import combinations

from labkit.scenario import Game, Outcome, Round, Rules

EXERCISES = ("which-receiver",)
ANSWERS = ("both", "naive", "decoder", "neither")
CASES = 8
PRIME = 257
ACTIONS = ("honest",) * 8 + ("observe",) * 3 + ("modify",) * 5 + ("drop",) * 4  # how often each one is drawn
SHAPE = 'Each item is "both", "naive", "decoder" or "neither".'


# ---------- The rules ----------

def read(item, place):
    if not isinstance(item, str) or item not in ANSWERS:
        raise TypeError(f"Item {place} of your list is not one of the four words. {SHAPE}")
    return item


SAY = {"both": "that both receivers recover the message", "naive": "that only the naive receiver recovers the message",
       "decoder": "that only the decoder recovers the message", "neither": "that neither receiver recovers the message"}
RULES = Rules("message", SHAPE, read, lambda prediction, answer: prediction == answer, SAY.get)


def word(naive, decoder):
    return ("both" if decoder else "naive") if naive else ("decoder" if decoder else "neither")


# ---------- Drawing the cases ----------

def read_case(case):
    """Think a case through on paper: the right answer, and seven careless ones."""
    t, n, paths = case["t"], case["n"], case["paths"]
    changed, dropped, watched = (paths.count(action) for action in ("modify", "drop", "observe"))
    used = [action for action in paths if action != "drop"][:t + 1]
    naive = len(used) == t + 1 and "modify" not in used
    room = n - (t + 1)
    decoder = 2 * changed + dropped <= room
    return word(naive, decoder), {
        "a dropped path costs as much as a changed one": word(naive, 2 * (changed + dropped) <= room),
        "dropped paths cost nothing": word(naive, 2 * changed <= room),
        "a path that only watches counts as changed": word(naive, 2 * (changed + watched) + dropped <= room),
        "the decoder works exactly when the guarantee holds": word(naive, n >= 3 * t + 1 and changed + dropped + watched <= t),
        "the naive receiver needs every path to be unchanged": word(changed == 0 and n - dropped > t, decoder),
        "the naive receiver takes the first paths, also dropped ones": word(not {"modify", "drop"} & set(paths[:t + 1]), decoder),
        "the decoder is never worse than the naive receiver": word(naive, decoder or naive),
    }


def random_case():
    t = 1 + secrets.randbelow(3)
    n = 2 * t + 1 + secrets.randbelow(t + 3)  # from 2t + 1 to 3t + 3 paths
    return {"t": t, "n": n, "paths": [secrets.choice(ACTIONS) for _ in range(n)]}


def draw_cases():
    """Draw the answers first, then cases that have them and in which every careless rule is wrong somewhere."""
    while True:
        answers = [secrets.choice(ANSWERS) for _ in range(CASES)]
        if set(answers) == set(ANSWERS):
            break
    while True:
        cases = []
        for answer in answers:
            case = random_case()
            while read_case(case)[0] != answer:
                case = random_case()
            cases.append(case)
        reading = [read_case(case) for case in cases]
        if all(any(careless[name] != right for right, careless in reading) for name in reading[0][1]):
            return cases


# ---------- Sending one message ----------

def value_at(points, x):
    """The value at x of the only polynomial of degree len(points) - 1 through these points."""
    total = 0
    for place, (left, value) in enumerate(points):
        above, below = value, 1
        for other, (right, _) in enumerate(points):
            if other != place:
                above, below = above * (x - right) % PRIME, below * (left - right) % PRIME
        total += above * pow(below, -1, PRIME)
    return total % PRIME


def nearest(points, t):
    """The one polynomial that differs from so few delivered values that no second one can. Or None."""
    allowed = (len(points) - (t + 1)) // 2
    for group in combinations(points, t + 1):
        if sum(value_at(group, x) != value for x, value in points if (x, value) not in group) <= allowed:
            return group
    return None


def send(case):
    """Hide a fresh message in a polynomial, send it over the paths, and let both receivers work."""
    t, n, paths = case["t"], case["n"], case["paths"]
    polynomial = [secrets.randbelow(256)] + [secrets.randbelow(PRIME) for _ in range(t)]

    def f(x):
        return sum(number * x**power for power, number in enumerate(polynomial)) % PRIME

    delivered = []
    for x, action in enumerate(paths, 1):
        if action == "modify":
            delivered.append((x, (f(x) + 1 + secrets.randbelow(PRIME - 1)) % PRIME))  # always another value
        elif action != "drop":
            delivered.append((x, f(x)))

    def found(points):
        # Two polynomials of degree t are the same exactly when they agree at t + 1 places.
        return points is not None and all(value_at(points, x) == f(x) for x in range(t + 1))

    naive = delivered[:t + 1] if len(delivered) > t else None
    decoded = nearest(delivered, t) if len(delivered) > t else None
    return found(naive), found(decoded), decoded is None


def explain(case, naive, decoder, refused):
    t, n, paths = case["t"], case["n"], case["paths"]
    changed, dropped = paths.count("modify"), paths.count("drop")
    used = [f"P{x}" for x, action in enumerate(paths, 1) if action != "drop"][:t + 1]
    if n - dropped <= t:
        return f"Only {n - dropped} of the {n} values arrived, and {t + 1} are needed, so both receivers had to give up."
    first = f"The naive receiver used {', '.join(used)}, " + (
        "and none of them was changed, so it found the message." if naive else "and at least one of them was changed, so it got a wrong polynomial.")
    count, room = 2 * changed + dropped, n - (t + 1)
    bound = f"2 x {changed} + {dropped} = {count} and n - (t + 1) = {room}"
    second = (f"The decoder found the message, because {bound}." if decoder else
              f"The decoder {'refused' if refused else 'found a wrong polynomial'}, because {bound}.")
    return f"{first} {second}"


def replay(cases):
    outcomes = []
    for case in cases:
        naive, decoder, refused = send(case)
        outcomes.append(Outcome(word(naive, decoder), explain(case, naive, decoder, refused)))
    return outcomes


def create_game(exercise, dealt=None):
    if exercise not in EXERCISES:
        raise ValueError(f"choose one of: {', '.join(EXERCISES)}")
    cases = dealt or draw_cases()
    names = [f"message {number}" for number in range(1, len(cases) + 1)]
    return Game(RULES, Round({"cases": cases}, names, lambda: replay(cases)))
