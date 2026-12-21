"""Change choose() and run python -m examples.courier in the repository root."""

from zhibirdtown.challenge import Challenge, Turn, equal_mix, summary


def choose(turn: Turn) -> str:
    if turn.ledger:
        return equal_mix(turn)
    if turn.seen >= 4 and turn.lights < 4:
        return turn.order[0].upper()
    # Don't repeat a direct delivery. If the list is visible, skip all known holders.
    held = turn.readers or tuple(i for i in turn.route if i.islower())
    return next((i for i in turn.order if i not in held), turn.order[0])


if __name__ == "__main__":
    game = Challenge()
    for arm in ("counts", "names"):
        results = game.play(choose, arm=arm)
        print(arm, summary(results))
        missed = next((r for r in results if not r.win), None)
        if missed:
            print("Inspect a miss:", missed.url)
