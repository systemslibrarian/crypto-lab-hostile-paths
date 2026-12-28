"""Checks for the take-home kit. Run from the kit's folder: python3 -m unittest discover -s tests"""

import json
import unittest
from collections import Counter

from kit_checks import ROOT, FrameChecks, oracle, run_game

MESSAGES = json.loads((ROOT / "fixtures" / "messages.json").read_text(encoding="utf-8"))["cases"]


class HostilePathsTests(FrameChecks, unittest.TestCase):
    EXERCISE = "which-receiver"
    SOLUTION = STARTER = "which_receiver.py"
    # This program lets a dropped path cost as much as a changed one.
    CONTROL = ("2 * changed + dropped <= ", "2 * (changed + dropped) <= ")
    WRONG_ITEMS = ("Both", True, None, 1, ["both"])

    def wrong(self, answer):
        return "neither" if answer != "neither" else "both"

    def test_messages_worked_out_by_hand_are_reproduced(self):
        for one in MESSAGES:
            with self.subTest(one["why"]):
                self.assertEqual(len(one["case"]["paths"]), one["case"]["n"])
                self.assertEqual(oracle.read_case(one["case"])[0], one["answer"])
                game = oracle.create_game(self.EXERCISE, [one["case"]])
                self.assertEqual(self.program()(run_game.open_oracle(game)[0]), [one["answer"]])
                for _ in range(10):  # fresh numbers every time, always the same outcome
                    self.assertEqual(oracle.replay([one["case"]])[0].answer, one["answer"])

    def test_every_game_has_all_four_answers_and_catches_each_careless_rule(self):
        places = [Counter() for _ in range(oracle.CASES)]
        for _ in range(2000):
            cases = oracle.draw_cases()
            for case in cases:
                self.assertTrue(1 <= case["t"] <= 3 and 2 * case["t"] + 1 <= case["n"] <= 3 * case["t"] + 3)
                self.assertEqual(len(case["paths"]), case["n"])
                self.assertLessEqual(set(case["paths"]), {"honest", "observe", "modify", "drop"})
            reading = [oracle.read_case(case) for case in cases]
            self.assertEqual({right for right, _ in reading}, set(oracle.ANSWERS))
            for name in reading[0][1]:
                self.assertTrue(any(careless[name] != right for right, careless in reading), name)
            for place, (right, _) in zip(places, reading):
                place[right] += 1
        # Every word is right at every place in about 500 of 2,000 games. One deviation is 19.
        self.assertTrue(all(380 < count < 620 for place in places for count in place.values()))

    def test_the_paper_rule_agrees_with_the_receivers_in_every_kind_of_case(self):
        for _ in range(400):
            case = oracle.random_case()
            self.assertEqual(oracle.replay([case])[0].answer, oracle.read_case(case)[0], case)

    def test_the_two_receivers_on_numbers_worked_out_by_hand(self):
        # f(x) = 10 + 20x gives 30, 50, 70, 90. The page's counterexample changes path 3 to 68.
        self.assertEqual([oracle.value_at([(1, 30), (2, 50)], x) for x in (0, 3, 4)], [10, 70, 90])
        self.assertIsNone(oracle.nearest([(1, 30), (2, 50), (3, 68)], 1))
        self.assertEqual(oracle.value_at(oracle.nearest([(1, 30), (2, 50), (3, 68), (4, 90)], 1), 0), 10)
        # Arithmetic goes around at 257: f(x) = 250 + 10x gives 3, 13.
        self.assertEqual(oracle.value_at([(1, 3), (2, 13)], 0), 250)


if __name__ == "__main__":
    unittest.main()
