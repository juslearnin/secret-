"""Constraint-aware Secret Santa matching.

The implementation uses a randomized augmenting-path algorithm to find a
perfect matching in a bipartite graph of givers and eligible receivers.
It has no AWS or third-party dependencies and is suitable for local tests
and later use from an AWS Lambda handler.
"""

from __future__ import annotations

import random
from collections.abc import Iterable, Mapping


class MatchingError(Exception):
    """Base exception for matching failures."""


class InvalidMatchingInput(MatchingError, ValueError):
    """Raised when participant or restriction data is malformed."""


class NoValidMatching(MatchingError):
    """Raised when no complete assignment satisfies the constraints."""


def _normalise_input(
    participants: Iterable[str],
    restrictions: Mapping[str, Iterable[str]] | None,
) -> tuple[list[str], dict[str, set[str]]]:
    people = list(participants)

    if any(not isinstance(person, str) or not person.strip() for person in people):
        raise InvalidMatchingInput("Every participant ID must be a non-empty string.")
    if len(set(people)) != len(people):
        raise InvalidMatchingInput("Participant IDs must be unique.")
    if len(people) < 2:
        raise InvalidMatchingInput("At least 2 active participants are required.")

    participant_set = set(people)
    supplied = restrictions or {}
    unknown_givers = set(supplied) - participant_set
    if unknown_givers:
        raise InvalidMatchingInput(
            f"Restrictions contain unknown participants: {sorted(unknown_givers)}"
        )

    blocked: dict[str, set[str]] = {person: set() for person in people}
    for giver, restricted_people in supplied.items():
        try:
            restricted_set = set(restricted_people)
        except TypeError as exc:
            raise InvalidMatchingInput(
                f"Restrictions for {giver!r} must be an iterable of participant IDs."
            ) from exc

        unknown_receivers = restricted_set - participant_set
        if unknown_receivers:
            raise InvalidMatchingInput(
                f"Restrictions for {giver!r} contain unknown participants: "
                f"{sorted(unknown_receivers)}"
            )
        blocked[giver].update(restricted_set)

    return people, blocked


def validate_assignment(
    participants: Iterable[str],
    assignments: Mapping[str, str],
    restrictions: Mapping[str, Iterable[str]] | None = None,
) -> bool:
    """Return True only if assignments form a valid complete Secret Santa draw.

    A restriction is treated as a pair-level restriction: if either person
    lists the other, neither direction is allowed.
    """
    people, blocked = _normalise_input(participants, restrictions)
    expected = set(people)

    if set(assignments) != expected:
        return False
    receivers = list(assignments.values())
    if len(receivers) != len(people) or set(receivers) != expected:
        return False

    for giver, receiver in assignments.items():
        if giver == receiver:
            return False
        if receiver in blocked[giver] or giver in blocked[receiver]:
            return False
    return True


def generate_assignments(
    participants: Iterable[str],
    restrictions: Mapping[str, Iterable[str]] | None = None,
    *,
    seed: int | None = None,
) -> dict[str, str]:
    """Generate a complete valid mapping of giver_id -> receiver_id.

    Candidate receiver order is randomized. The augmenting-path algorithm
    finds a perfect matching when one exists; otherwise NoValidMatching is
    raised and no partial result is returned.

    `seed` is intended for reproducible tests, not production randomness.
    """
    people, blocked = _normalise_input(participants, restrictions)
    rng = random.Random(seed)

    graph: dict[str, list[str]] = {}
    for giver in people:
        candidates = [
            receiver
            for receiver in people
            if receiver != giver
            and receiver not in blocked[giver]
            and giver not in blocked[receiver]
        ]
        rng.shuffle(candidates)
        graph[giver] = candidates

    receiver_to_giver: dict[str, str] = {}

    def augment(giver: str, visited_receivers: set[str]) -> bool:
        for receiver in graph[giver]:
            if receiver in visited_receivers:
                continue
            visited_receivers.add(receiver)

            previous_giver = receiver_to_giver.get(receiver)
            if previous_giver is None or augment(previous_giver, visited_receivers):
                receiver_to_giver[receiver] = giver
                return True
        return False

    giver_order = sorted(people, key=lambda person: len(graph[person]))
    rng.shuffle(giver_order)
    giver_order.sort(key=lambda person: len(graph[person]))

    for giver in giver_order:
        if not augment(giver, set()):
            raise NoValidMatching(
                "No valid Secret Santa draw exists for the current participants "
                "and restrictions. Review the restricted pairs and try again."
            )

    assignments = {giver: receiver for receiver, giver in receiver_to_giver.items()}
    if not validate_assignment(people, assignments, restrictions):
        raise MatchingError("The matching algorithm produced an invalid assignment.")

    return assignments
