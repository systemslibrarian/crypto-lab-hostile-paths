def predict(scenario) -> list[str]:
    answers = []
    for case in scenario.info()["cases"]:
        t, n, paths = case["t"], case["n"], case["paths"]

        # The naive receiver takes the first t + 1 values that arrive and trusts them all.
        arrived = [action for action in paths if action != "drop"]
        naive = len(arrived) >= t + 1 and "modify" not in arrived[:t + 1]

        # The decoder needs spare values. It does not know where a change is, so a change costs two
        # of them. A dropped path is known to be missing and costs one. Watching costs nothing.
        changed, dropped = paths.count("modify"), paths.count("drop")
        decoder = 2 * changed + dropped <= n - (t + 1)

        if naive and decoder:
            answers.append("both")
        elif naive:
            answers.append("naive")
        elif decoder:
            answers.append("decoder")
        else:
            answers.append("neither")
    return answers
