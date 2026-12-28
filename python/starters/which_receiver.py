def predict(scenario) -> list[str]:
    answers = []
    for number, case in enumerate(scenario.info()["cases"], 1):
        t = case["t"]          # the sender's polynomial has degree t, so t + 1 right values fix it
        n = case["n"]          # the number of paths
        paths = case["paths"]  # what happens on path 1, path 2 and so on, in this order
        print("message", number, "- t is", t, "- n is", n, "-", paths)
        # TODO: does the naive receiver find the message? Does the decoder?
        # "both", "naive" (only the naive receiver), "decoder" (only the decoder) or "neither".
        # For now this says that both always find it.
        answers.append("both")

    return answers  # one word for each message, in the same order
