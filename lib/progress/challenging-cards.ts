export function rankChallengingCards<T extends { total: number; wrong: number; latestAt: number; latestId: string }>(cards: readonly T[]) {
  return cards
    .filter((card) => card.total >= 2 && card.wrong > 0)
    .sort((a, b) => b.wrong - a.wrong || b.total - a.total || b.latestAt - a.latestAt || b.latestId.localeCompare(a.latestId))
    .slice(0, 2);
}
