import random
import uuid

COLORS = ["red", "blue", "green", "yellow"]
DRAW_VALUES = {
    "draw2": 2,
    "draw4": 4,
    "wild_draw4": 4,
    "wild_reverse_draw4": 4,
    "wild_draw6": 6,
    "wild_draw10": 10,
}

DEFAULT_RULES = {
    "stack_draw_cards": True,
    "seven_swap": True,
    "zero_pass": True,
    "mercy_limit": 25,  # 0 disables elimination
}


def make_card(color: str, value: str) -> dict:
    return {"id": uuid.uuid4().hex[:8], "color": color, "value": value}


def create_deck(include_no_mercy: bool = True) -> list[dict]:
    deck = []
    for color in COLORS:
        deck.append(make_card(color, "0"))
        for num in range(1, 10):
            deck.extend([make_card(color, str(num)), make_card(color, str(num))])
        for action in ["skip", "reverse", "draw2"]:
            deck.extend([make_card(color, action), make_card(color, action)])
        if include_no_mercy:
            deck.extend([make_card(color, "draw4"), make_card(color, "discard_all")])

    # Wild cards
    for _ in range(4):
        deck.append(make_card("wild", "wild"))
        deck.append(make_card("wild", "wild_draw4"))
    if include_no_mercy:
        for _ in range(2):
            deck.append(make_card("wild", "wild_draw6"))
            deck.append(make_card("wild", "wild_draw10"))
            deck.append(make_card("wild", "wild_reverse_draw4"))
            deck.append(make_card("wild", "wild_color_roulette"))

    random.shuffle(deck)
    return deck


def create_room(room_code: str, mode: str = "human_only", rules: dict | None = None) -> dict:
    return {
        "room_code": room_code,
        "mode": mode,  # "human_only" | "vs_bot" | "mixed"
        "rules": {**DEFAULT_RULES, **(rules or {})},
        "players": [],  # [{"id": str, "name": str, "is_bot": bool, "eliminated": bool}]
        "hands": {},
        "deck": [],
        "discard_pile": [],
        "turn_index": 0,
        "direction": 1,  # 1 = clockwise, -1 = counter-clockwise
        "active_color": None,
        "pending_draw": 0,
        "pending_draw_min_value": 0,  # For equal-or-higher stacking
        "status": "waiting",  # "waiting" | "playing" | "finished"
        "winner": None,
    }


def draw_from_deck(room: dict, count: int) -> list[dict]:
    drawn = []
    for _ in range(count):
        if not room["deck"]:
            # Reshuffle discard pile except top card
            if len(room["discard_pile"]) <= 1:
                break
            top = room["discard_pile"].pop()
            room["deck"] = room["discard_pile"]
            room["discard_pile"] = [top]
            random.shuffle(room["deck"])
        drawn.append(room["deck"].pop())
    return drawn


def start_game(room: dict) -> dict:
    if len(room["players"]) < 2:
        raise ValueError("Need at least 2 players to start.")

    include_nm = any([
        room["rules"]["stack_draw_cards"],
        room["rules"]["seven_swap"],
        room["rules"]["zero_pass"],
        room["rules"]["mercy_limit"] > 0,
    ])
    room["deck"] = create_deck(include_no_mercy=include_nm)
    room["discard_pile"] = []
    room["hands"] = {}
    room["turn_index"] = 0
    room["direction"] = 1
    room["pending_draw"] = 0
    room["pending_draw_min_value"] = 0
    room["winner"] = None
    room["status"] = "playing"

    for p in room["players"]:
        p["eliminated"] = False
        room["hands"][p["id"]] = draw_from_deck(room, 7)

    # Flip first non-wild card to start
    first_card = room["deck"].pop()
    while first_card["color"] == "wild":
        room["deck"].insert(0, first_card)
        first_card = room["deck"].pop()

    room["discard_pile"].append(first_card)
    room["active_color"] = first_card["color"]
    return room


def next_active_index(room: dict, steps: int = 1) -> int:
    n = len(room["players"])
    idx = room["turn_index"]
    moved = 0
    while moved < steps:
        idx = (idx + room["direction"]) % n
        if not room["players"][idx]["eliminated"]:
            moved += 1
    return idx


def is_valid_move(card: dict, room: dict) -> bool:
    top = room["discard_pile"][-1]
    rules = room["rules"]

    # If there's an active draw penalty, only allow stacking equal/higher draw cards
    if room["pending_draw"] > 0:
        if not rules["stack_draw_cards"]:
            return False
        card_draw = DRAW_VALUES.get(card["value"], 0)
        return card_draw >= room["pending_draw_min_value"] and card_draw > 0

    if card["color"] == "wild":
        return True
    return card["color"] == room["active_color"] or card["value"] == top["value"]


def check_mercy_elimination(room: dict, player_id: str):
    limit = room["rules"]["mercy_limit"]
    if limit > 0 and len(room["hands"][player_id]) >= limit:
        for p in room["players"]:
            if p["id"] == player_id:
                p["eliminated"] = True
                break
        active = [p for p in room["players"] if not p["eliminated"]]
        if len(active) == 1:
            room["status"] = "finished"
            room["winner"] = active[0]["name"]


def play_card(
    room: dict,
    player_id: str,
    card_id: str,
    chosen_color: str | None = None,
    swap_target_id: str | None = None,
) -> dict:
    if room["status"] != "playing":
        raise ValueError("Game is not active.")
    current_player = room["players"][room["turn_index"]]
    if current_player["id"] != player_id:
        raise ValueError("Not your turn.")

    hand = room["hands"][player_id]
    card = next((c for c in hand if c["id"] == card_id), None)
    if not card:
        raise ValueError("Card not in hand.")
    if not is_valid_move(card, room):
        raise ValueError("Invalid move.")

    # Play card
    hand.remove(card)
    room["discard_pile"].append(card)
    if card["color"] == "wild":
        if chosen_color not in COLORS:
            raise ValueError("Must choose a valid color for Wild card.")
        room["active_color"] = chosen_color
    else:
        room["active_color"] = card["color"]

    val = card["value"]
    steps = 1

    # Discard All: drop all other cards of the same color
    if val == "discard_all":
        room["hands"][player_id] = [c for c in hand if c["color"] != card["color"]]

    # Win check
    if len(room["hands"][player_id]) == 0:
        room["status"] = "finished"
        room["winner"] = current_player["name"]
        return room

    # Special card effects
    if val == "skip":
        steps = 2
    elif val == "reverse":
        if sum(1 for p in room["players"] if not p["eliminated"]) == 2:
            steps = 2  # Reverse acts as Skip in 2-player games
        else:
            room["direction"] *= -1
    elif val in DRAW_VALUES:
        draw_amt = DRAW_VALUES[val]
        room["pending_draw"] += draw_amt
        room["pending_draw_min_value"] = draw_amt
        if val == "wild_reverse_draw4":
            room["direction"] *= -1
    elif val == "7" and room["rules"]["seven_swap"] and swap_target_id:
        if swap_target_id in room["hands"] and swap_target_id != player_id:
            room["hands"][player_id], room["hands"][swap_target_id] = (
                room["hands"][swap_target_id],
                room["hands"][player_id],
            )
    elif val == "0" and room["rules"]["zero_pass"]:
        active_ids = [p["id"] for p in room["players"] if not p["eliminated"]]
        n = len(active_ids)
        old_hands = {pid: room["hands"][pid] for pid in active_ids}
        for i, pid in enumerate(active_ids):
            prev_idx = (i - room["direction"]) % n
            room["hands"][pid] = old_hands[active_ids[prev_idx]]

    room["turn_index"] = next_active_index(room, steps)
    return room


def draw_card(room: dict, player_id: str) -> dict:
    if room["status"] != "playing":
        raise ValueError("Game is not active.")
    current_player = room["players"][room["turn_index"]]
    if current_player["id"] != player_id:
        raise ValueError("Not your turn.")

    if room["pending_draw"] > 0:
        room["hands"][player_id].extend(draw_from_deck(room, room["pending_draw"]))
        room["pending_draw"] = 0
        room["pending_draw_min_value"] = 0
    else:
        room["hands"][player_id].extend(draw_from_deck(room, 1))

    check_mercy_elimination(room, player_id)
    if room["status"] == "playing":
        room["turn_index"] = next_active_index(room, 1)
    return room


def get_player_view(room: dict, player_id: str) -> dict:
    """Personalized state so opponents' cards remain hidden."""
    return {
        "room_code": room["room_code"],
        "mode": room["mode"],
        "status": room["status"],
        "winner": room["winner"],
        "rules": room["rules"],
        "active_color": room["active_color"],
        "top_card": room["discard_pile"][-1] if room["discard_pile"] else None,
        "pending_draw": room["pending_draw"],
        "direction": room["direction"],
        "current_turn": (
            room["players"][room["turn_index"]]["id"]
            if room["players"] and room["status"] == "playing"
            else None
        ),
        "your_hand": room["hands"].get(player_id, []),
        "players": [
            {
                "id": p["id"],
                "name": p["name"],
                "is_bot": p["is_bot"],
                "eliminated": p["eliminated"],
                "card_count": len(room["hands"].get(p["id"], [])),
            }
            for p in room["players"]
        ],
    }
