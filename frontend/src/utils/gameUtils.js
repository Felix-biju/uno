const DRAW_VALUES = {
  draw2: 2,
  draw4: 4,
  wild_draw4: 4,
  wild_reverse_draw4: 4,
  wild_draw6: 6,
  wild_draw10: 10,
};

export function isCardPlayable(card, gameState) {
  if (!card || !gameState || gameState.status !== "playing") return false;
  const top = gameState.top_card;
  if (!top) return true;

  if (gameState.pending_draw > 0) {
    if (!gameState.rules?.stack_draw_cards) return false;
    const minVal = DRAW_VALUES[top.value] || 2;
    const cardDraw = DRAW_VALUES[card.value] || 0;
    return cardDraw >= minVal && cardDraw > 0;
  }

  if (card.color === "wild") return true;
  return card.color === gameState.active_color || card.value === top.value;
}
