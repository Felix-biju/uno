import random
from collections import Counter
from game_engine import COLORS, DRAW_VALUES, is_valid_move


def choose_best_color(hand: list[dict]) -> str:
    """Pick whichever non-wild color the bot holds the most of."""
    color_counts = Counter(c["color"] for c in hand if c["color"] in COLORS)
    if color_counts:
        return color_counts.most_common(1)[0][0]
    return random.choice(COLORS)


def choose_swap_target(room: dict, bot_id: str) -> str | None:
    """For 7's Swap, target the active opponent with the fewest cards."""
    opponents = [
        p for p in room["players"]
        if p["id"] != bot_id and not p["eliminated"]
    ]
    if not opponents:
        return None
    target = min(opponents, key=lambda p: len(room["hands"].get(p["id"], [])))
    return target["id"]


def choose_move(room: dict, bot_id: str) -> dict:
    """
    Returns an action dict compatible with the WebSocket handler:
      - {"action": "play_card", "card_id": ..., "chosen_color": ..., "swap_target_id": ...}
      - {"action": "draw_card"}
    """
    hand = room["hands"].get(bot_id, [])
    valid_cards = [c for c in hand if is_valid_move(c, room)]

    if not valid_cards:
        return {"action": "draw_card"}

    # If facing a draw penalty, prioritize stacking with the lowest valid draw card
    if room["pending_draw"] > 0:
        valid_cards.sort(key=lambda c: DRAW_VALUES.get(c["value"], 99))
        card = valid_cards[0]
    else:
        # Prefer non-wild cards first to save wilds for emergencies
        non_wilds = [c for c in valid_cards if c["color"] != "wild"]
        pool = non_wilds if non_wilds else valid_cards

        # Slight preference for action/draw/discard_all cards
        priority = [
            c for c in pool
            if c["value"] in ("discard_all", "skip", "reverse", "draw2", "draw4")
        ]
        card = random.choice(priority) if priority else random.choice(pool)

    chosen_color = choose_best_color(hand) if card["color"] == "wild" else None
    swap_target_id = (
        choose_swap_target(room, bot_id)
        if card["value"] == "7" and room["rules"].get("seven_swap")
        else None
    )

    return {
        "action": "play_card",
        "card_id": card["id"],
        "chosen_color": chosen_color,
        "swap_target_id": swap_target_id,
    }
