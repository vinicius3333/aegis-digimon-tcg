import type { CareerDeckSnapshot } from "@aegis/shared/career/CareerContracts";
import { drawPerkOffer } from "@aegis/shared/roguelike/drawPerkOffer";
import { MatchStake } from "@aegis/shared/roguelike/MatchStake";
import type { Perk } from "@aegis/shared/roguelike/Perk";
import type { Seat } from "@aegis/shared/schema/enums";
import type { GameState } from "@aegis/shared/schema/GameState";
import type { AccountStore } from "#api/accounts/AccountStore";
import { getCareerFoeDeck } from "#api/career/decks/getCareerFoeDeck";
import { drawCareerRandom } from "#api/career/drawCareerRandom";
import { CareerFriendStore } from "#api/career/players/CareerFriendStore";
import { drawRoguelikeBot } from "#api/roguelike/drawRoguelikeBot";
import { RoguelikeStore, type RoguelikeSeat } from "#api/roguelike/RoguelikeStore";

type Params = { state: GameState; accounts: () => AccountStore };

type AdmitParams = { sessionId: string; accountId: string; deckId: unknown };

type RecordParams = {
  matchId: string;
  winnerSeat: Seat | undefined;
  turnCount: number;
  winnerSecurityCount: number;
};

type SeatedRun = RoguelikeSeat & { accountId: string };

export class RoguelikeRoom {
  private readonly runs = new Map<string, SeatedRun>();
  private readonly state: GameState;
  private readonly accounts: () => AccountStore;

  constructor({ state, accounts }: Params) {
    this.state = state;
    this.accounts = accounts;
  }

  async admit({ sessionId, accountId, deckId }: AdmitParams): Promise<CareerDeckSnapshot | undefined> {
    const seat = await this.store().prepareSeat({ accountId });
    const deck = await new CareerFriendStore(this.accounts()).prepareDeck({ accountId, deckId });
    if (!seat || !deck) {
      return undefined;
    }
    this.runs.set(sessionId, { ...seat, accountId });
    return deck;
  }

  getPerks(sessionId: string): readonly Perk[] | undefined {
    return this.runs.get(sessionId)?.perks;
  }

  async refreshStake(): Promise<void> {
    const [first, second] = this.listSeated();
    if (!first || !second) {
      return;
    }
    this.showStake(await this.store().getStake([first.accountId, second.accountId]));
  }

  createBotSeat() {
    const [rival] = this.listSeated();
    const { foeId, botDifficulty } = drawRoguelikeBot({ victories: rival?.victories ?? [], random: drawCareerRandom });
    this.showStake(MatchStake.BOT.value);
    return {
      botDifficulty,
      deck: getCareerFoeDeck({ foeId }),
      perks: drawPerkOffer({ excluded: [], random: drawCareerRandom }).slice(0, rival?.perks.length ?? 0),
    };
  }

  async recordMatch({ matchId, winnerSeat, turnCount, winnerSecurityCount }: RecordParams): Promise<void> {
    const [first, second] = this.listSeated();
    if (!first) {
      return;
    }
    const winner = winnerSeat === undefined ? undefined : this.state.players[winnerSeat];
    await this.store().recordMatch({
      matchId,
      players: second ? [first, second] : [first],
      winnerAccountId: (winner && this.runs.get(winner.sessionId)?.accountId) ?? null,
      isDraw: winnerSeat === undefined,
      stake: this.state.perks?.stake ?? MatchStake.NONE.value,
      turnCount,
      winnerSecurityCount,
    });
  }

  private listSeated(): SeatedRun[] {
    return [...this.state.players].flatMap((player) => this.runs.get(player?.sessionId ?? "") ?? []);
  }

  private showStake(stake: MatchStake): void {
    if (this.state.perks) {
      this.state.perks.stake = stake;
    }
  }

  private store(): RoguelikeStore {
    return new RoguelikeStore({ accounts: this.accounts() });
  }
}
