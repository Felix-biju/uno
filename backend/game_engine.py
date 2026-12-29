import random
import time
import uuid

COLORS = ["red", "blue", "green", "yellow"]
UNO_TIMER_SECONDS = 5.0
DRAW_VALUES = {
    "draw2": 2,
    "draw4": 4,
    "wild_draw4": 4,
    "wild_reverse_draw4": 4,
    "wild_draw6": 6,
    "wild_draw10": 10,
}

NORMAL_RULES = {
    "stack_draw_cards": False,
    "seven_swap": False,
    "zero_pass": False,
    "mercy_limit": 0,
}

NO_MERCY_RULES = {
    "stack_draw_cards": True,
    "seven_swap": True,
    "zero_pass": True,
    "mercy_limit": 25,  # 0 disables elimination
}

DEFAULT_RULES = NO_MERCY_RULES

CARD_NAMES = {
    "skip": "Skip",
    "reverse": "Reverse",
    "draw2": "+2",
    "draw4": "+4",
    "discard_all": "Discard All",
    "wild": "Wild",
    "wild_draw4": "Wild +4",
    "wild_draw6": "Wild +6",
    "wild_draw10": "Wild +10",
    "wild_reverse_draw4": "Reverse +4",
    "wild_color_roulette": "Color Roulette",
}


def make_card(color: str, value: str) -> dict:
    return {"id": uuid.uuid4().hex[:8], "color": color, "value": value}


def format_card(card: dict) -> str:
    label = CARD_NAMES.get(card["value"], str(card["value"]).upper())
    if card["color"] == "wild":
        return label
    return f"{card['color'].capitalize()} {label}"


def push_event(room: dict, text: str, kind: str = "info"):
    """Record a short live caption event for the table feed."""
    room["event_seq"] = room.get("event_seq", 0) + 1
    events = room.setdefault("events", [])
    events.append({
        "id": room["event_seq"],
        "text": text,
        "kind": kind,
    })
    if len(events) > 15:
        del events[:-15]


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


def create_room(
    room_code: str,
    mode: str = "human_only",
    rules: dict | None = None,
    variant: str = "no_mercy",
    max_players: int = 6,
) -> dict:
    clean_variant = "normal" if variant == "normal" else "no_mercy"
    effective_rules = (
        dict(NORMAL_RULES)
        if clean_variant == "normal"
        else {**NO_MERCY_RULES, **(rules or {})}
    )
    clamped_max = max(2, min(10, int(max_players or 6)))
    return {
        "room_code": room_code,
        "mode": mode,  # "human_only" | "vs_bot" | "mixed"
        "variant": clean_variant,  # "normal" | "no_mercy"
        "max_players": clamped_max,
        "host_id": None,
        "rules": effective_rules,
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
        "event_seq": 0,
        "events": [],
        "chat_history": [],  # last 50 {"sender": str, "text": str} messages
        "uno_windows": {},  # player_id -> {"token": str, "deadline": float}
        "uno_called": set(),  # players who safely called UNO while at 1 card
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
    # Drop anyone who disconnected/left during the previous match
    room["players"] = [p for p in room["players"] if not p.get("left")]
    if len(room["players"]) < 2:
        raise ValueError("Need at least 2 players to start.")

    include_nm = room.get("variant", "no_mercy") == "no_mercy"
    room["deck"] = create_deck(include_no_mercy=include_nm)
    room["discard_pile"] = []
    room["hands"] = {}
    room["turn_index"] = 0
    room["direction"] = 1
    room["pending_draw"] = 0
    room["pending_draw_min_value"] = 0
    room["winner"] = None
    room["events"] = []
    room["uno_windows"] = {}
    room["uno_called"] = set()
    room["status"] = "playing"

    for p in room["players"]:
        p["eliminated"] = False
        p["left"] = False
        room["hands"][p["id"]] = draw_from_deck(room, 7)

    # Flip first non-wild card to start
    first_card = room["deck"].pop()
    while first_card["color"] == "wild":
        room["deck"].insert(0, first_card)
        first_card = room["deck"].pop()

    room["discard_pile"].append(first_card)
    room["active_color"] = first_card["color"]

    mode_label = "No Mercy" if include_nm else "Normal"
    push_event(
        room,
        f"{mode_label} match started! {format_card(first_card)} flips first",
        kind="start",
    )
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


def eliminate_leaving_player(room: dict, player_id: str) -> bool:
    """
    Handle a player leaving or disconnecting.
    - In the waiting lobby: remove their seat completely.
    - During an active match: mark them eliminated/failed (`left=True`, `eliminated=True`),
      return their cards to the deck, advance turn if needed, and declare a winner if only
      one active player remains.
    - After a match finishes: mark them `left=True` so they won't be dealt into Play Again.
    Returns True if room state changed.
    """
    player = next((p for p in room["players"] if p["id"] == player_id), None)
    if not player:
        return False

    room.get("uno_windows", {}).pop(player_id, None)
    room.get("uno_called", set()).discard(player_id)

    if room["status"] == "waiting":
        room["players"] = [p for p in room["players"] if p["id"] != player_id]
        room["hands"].pop(player_id, None)
        return True

    if player.get("left"):
        return False

    player["left"] = True
    player["eliminated"] = True

    if room["status"] == "finished":
        room["hands"][player_id] = []
        return True

    # Active match: recycle their hand back into the deck
    left_hand = room["hands"].get(player_id, [])
    if left_hand:
        room["deck"].extend(left_hand)
        random.shuffle(room["deck"])
    room["hands"][player_id] = []

    was_their_turn = (
        bool(room["players"])
        and 0 <= room["turn_index"] < len(room["players"])
        and room["players"][room["turn_index"]]["id"] == player_id
    )
    if was_their_turn and room["pending_draw"] > 0:
        room["pending_draw"] = 0
        room["pending_draw_min_value"] = 0

    push_event(room, f"{player['name']} left — eliminated!", kind="out")

    active = [p for p in room["players"] if not p["eliminated"]]
    if len(active) == 1:
        room["status"] = "finished"
        room["winner"] = active[0]["name"]
        room["pending_draw"] = 0
        room["pending_draw_min_value"] = 0
        push_event(room, f"{active[0]['name']} wins — last player standing!", kind="win")
    elif len(active) == 0:
        room["status"] = "finished"
        room["winner"] = None
        room["pending_draw"] = 0
        room["pending_draw_min_value"] = 0
    elif was_their_turn:
        room["turn_index"] = next_active_index(room, 1)

    _sync_uno_windows(room)
    return True


def check_mercy_elimination(room: dict, player_id: str) -> bool:
    limit = room["rules"]["mercy_limit"]
    if limit > 0 and len(room["hands"][player_id]) >= limit:
        eliminated_name = player_id
        for p in room["players"]:
            if p["id"] == player_id:
                p["eliminated"] = True
                eliminated_name = p["name"]
                break
        push_event(room, f"{eliminated_name} is OUT! ({limit}+ cards)", kind="out")
        active = [p for p in room["players"] if not p["eliminated"]]
        if len(active) == 1:
            room["status"] = "finished"
            room["winner"] = active[0]["name"]
            push_event(room, f"{active[0]['name']} wins by knockout!", kind="win")
        return True
    return False


def _player_name(room: dict, player_id: str) -> str:
    for p in room["players"]:
        if p["id"] == player_id:
            return p["name"]
    return "Player"


def _sync_uno_windows(room: dict) -> list[dict]:
    """
    Open a timed UNO window for any active player who just hit 1 card
    (and clear windows/safe flags for anyone no longer at 1 card).
    Returns newly opened windows: [{"player_id": str, "token": str}].
    """
    windows = room.setdefault("uno_windows", {})
    called = room.setdefault("uno_called", set())
    newly_opened = []
    now = time.time()

    for p in room["players"]:
        pid = p["id"]
        count = len(room["hands"].get(pid, []))
        if p["eliminated"] or count != 1 or room["status"] != "playing":
            windows.pop(pid, None)
            called.discard(pid)
            continue

        if pid not in windows and pid not in called:
            token = uuid.uuid4().hex[:8]
            windows[pid] = {
                "token": token,
                "deadline": now + UNO_TIMER_SECONDS,
            }
            newly_opened.append({"player_id": pid, "token": token})

    return newly_opened


def call_uno(room: dict, player_id: str) -> dict:
    if room["status"] != "playing":
        raise ValueError("Game is not active.")
    hand = room["hands"].get(player_id)
    if hand is None:
        raise ValueError("Player not in game.")
    if len(hand) != 1:
        raise ValueError("You can only call UNO when you have 1 card.")

    windows = room.setdefault("uno_windows", {})
    called = room.setdefault("uno_called", set())
    if player_id in called:
        return room

    windows.pop(player_id, None)
    called.add(player_id)
    push_event(room, f"{_player_name(room, player_id)} called UNO!", kind="uno")
    return room


def apply_uno_penalty(room: dict, player_id: str, token: str) -> bool:
    """
    Penalize a player who failed to call UNO before their timer expired.
    Returns True if penalty was applied, False if cancelled/already called.
    """
    if room.get("status") != "playing":
        return False
    windows = room.get("uno_windows", {})
    win = windows.get(player_id)
    if not win or win.get("token") != token:
        return False

    hand = room["hands"].get(player_id, [])
    player = next((p for p in room["players"] if p["id"] == player_id), None)
    if not player or player["eliminated"] or len(hand) != 1:
        windows.pop(player_id, None)
        return False

    windows.pop(player_id, None)
    room.setdefault("uno_called", set()).discard(player_id)
    drawn = draw_from_deck(room, 2)
    hand.extend(drawn)
    push_event(
        room,
        f"{player['name']} forgot UNO! +{len(drawn)} penalty cards!",
        kind="draw",
    )
    check_mercy_elimination(room, player_id)
    return True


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

    actor = current_player["name"]
    prev_pending = room["pending_draw"]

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
    caption = None
    caption_kind = "info"

    # Discard All: drop all other cards of the same color
    if val == "discard_all":
        before = len(hand)
        room["hands"][player_id] = [c for c in hand if c["color"] != card["color"]]
        dropped = before - len(room["hands"][player_id]) + 1
        caption = f"{actor} discarded {dropped} {card['color'].capitalize()} cards!"
        caption_kind = "discard"

    # Win check
    if len(room["hands"][player_id]) == 0:
        room["status"] = "finished"
        room["winner"] = actor
        push_event(room, f"{actor} played {format_card(card)} and WON!", kind="win")
        return room

    # Special card effects
    if val == "skip":
        steps = 2
        skipped = room["players"][next_active_index(room, 1)]["name"]
        caption = f"{actor} skipped {skipped}!"
        caption_kind = "skip"
    elif val == "reverse":
        active_count = sum(1 for p in room["players"] if not p["eliminated"])
        if active_count == 2:
            steps = 2  # Reverse acts as Skip in 2-player games
            skipped = room["players"][next_active_index(room, 1)]["name"]
            caption = f"{actor} reversed & skipped {skipped}!"
            caption_kind = "reverse"
        else:
            room["direction"] *= -1
            caption = f"{actor} changed direction!"
            caption_kind = "reverse"
    elif val in DRAW_VALUES:
        draw_amt = DRAW_VALUES[val]
        room["pending_draw"] += draw_amt
        room["pending_draw_min_value"] = draw_amt
        if val == "wild_reverse_draw4":
            room["direction"] *= -1
            caption = (
                f"{actor} reversed & stacked +{draw_amt} (now +{room['pending_draw']})!"
                if prev_pending > 0
                else f"{actor} reversed & dealt +{room['pending_draw']} ({chosen_color.capitalize()})!"
            )
        elif prev_pending > 0:
            caption = f"{actor} stacked +{draw_amt} → now +{room['pending_draw']}!"
        elif card["color"] == "wild":
            caption = f"{actor} dealt +{room['pending_draw']} & picked {chosen_color.capitalize()}!"
        else:
            caption = f"{actor} dealt +{room['pending_draw']}!"
        caption_kind = "draw"
    elif val == "7" and room["rules"]["seven_swap"] and swap_target_id:
        target = next((p for p in room["players"] if p["id"] == swap_target_id), None)
        if swap_target_id in room["hands"] and swap_target_id != player_id and target and not target["eliminated"]:
            target_name = _player_name(room, swap_target_id)
            room["hands"][player_id], room["hands"][swap_target_id] = (
                room["hands"][swap_target_id],
                room["hands"][player_id],
            )
            caption = f"{actor} exchanged hands with {target_name}!"
            caption_kind = "swap"
    elif val == "0" and room["rules"]["zero_pass"]:
        active_ids = [p["id"] for p in room["players"] if not p["eliminated"]]
        n = len(active_ids)
        old_hands = {pid: room["hands"][pid] for pid in active_ids}
        for i, pid in enumerate(active_ids):
            prev_idx = (i - room["direction"]) % n
            room["hands"][pid] = old_hands[active_ids[prev_idx]]
        caption = f"{actor} played 0 — everyone passed hands!"
        caption_kind = "swap"
    elif card["color"] == "wild":
        caption = f"{actor} played {format_card(card)} → {chosen_color.capitalize()}"
        caption_kind = "wild"

    if caption:
        push_event(room, caption, kind=caption_kind)

    # Open UNO call timers for any active player now at 1 card
    _sync_uno_windows(room)

    room["turn_index"] = next_active_index(room, steps)
    return room


def draw_card(room: dict, player_id: str) -> dict:
    if room["status"] != "playing":
        raise ValueError("Game is not active.")
    current_player = room["players"][room["turn_index"]]
    if current_player["id"] != player_id:
        raise ValueError("Not your turn.")

    actor = current_player["name"]
    if room["pending_draw"] > 0:
        amount = room["pending_draw"]
        drawn = draw_from_deck(room, amount)
        room["hands"][player_id].extend(drawn)
        room["pending_draw"] = 0
        room["pending_draw_min_value"] = 0
        push_event(room, f"{actor} drew {len(drawn)} penalty cards!", kind="draw")
    else:
        drawn = draw_from_deck(room, 1)
        room["hands"][player_id].extend(drawn)
        push_event(room, f"{actor} drew a card", kind="info")

    check_mercy_elimination(room, player_id)
    _sync_uno_windows(room)
    if room["status"] == "playing":
        room["turn_index"] = next_active_index(room, 1)
    return room


def get_player_view(room: dict, player_id: str) -> dict:
    """Personalized state so opponents' cards remain hidden."""
    now = time.time()
    windows = room.get("uno_windows", {})
    called = room.get("uno_called", set())
    my_win = windows.get(player_id)
    uno_window = None
    if my_win and room["status"] == "playing":
        uno_window = {
            "token": my_win["token"],
            "remaining_ms": max(0, int((my_win["deadline"] - now) * 1000)),
            "total_ms": int(UNO_TIMER_SECONDS * 1000),
        }

    return {
        "room_code": room["room_code"],
        "mode": room["mode"],
        "variant": room.get("variant", "no_mercy"),
        "max_players": room.get("max_players", 6),
        "host_id": room.get("host_id"),
        "status": room["status"],
        "winner": room["winner"],
        "rules": room["rules"],
        "active_color": room["active_color"],
        "top_card": room["discard_pile"][-1] if room["discard_pile"] else None,
        "pending_draw": room["pending_draw"],
        "direction": room["direction"],
        "events": room.get("events", [])[-5:],
        "uno_window": uno_window,
        "you_called_uno": player_id in called,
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
                "left": bool(p.get("left", False)),
                "card_count": len(room["hands"].get(p["id"], [])),
                "uno_safe": p["id"] in called,
                "uno_urgent": p["id"] in windows,
            }
            for p in room["players"]
        ],
    }
