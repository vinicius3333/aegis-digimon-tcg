import { INTENT_RECEIPT_CHANNEL } from "@aegis/shared/protocol/intentReceipt";
import type { IntentType } from "@aegis/shared/protocol/intents";
import type { AegisRoom } from "@/net/client";

const RECEIPT_WARNING_MS = 2_000;
const RECEIPT_TIMEOUT_MS = 10_000;
const trackedIntents = new Set<IntentType>([
  "playCard",
  "attack",
  "digivolve",
  "dnaDigivolve",
  "appFusion",
  "linkCard",
  "activateEffect",
  "endPhase",
]);

type Params = {
  room: AegisRoom;
  onDelay: (delayed: boolean) => void;
  onUnconfirmed: () => void;
  onConfirmed?: () => void;
};

type TrackParams = {
  room: AegisRoom;
  type: IntentType;
};

export class IntentReceipts {
  private static readonly rooms = new WeakMap<AegisRoom, IntentReceipts>();
  private readonly pending = new Map<number, ReturnType<typeof setTimeout>>();
  private nextId = 1;
  private supported = false;
  private readonly params: Params;

  constructor(params: Params) {
    this.params = params;
    const { room } = params;
    IntentReceipts.rooms.set(room, this);
    room.onMessage<number>(INTENT_RECEIPT_CHANNEL, (id) => {
      if (this.pending.has(id)) {
        this.finish(id);
        params.onConfirmed?.();
      }
    });
    void room.request?.(INTENT_RECEIPT_CHANNEL).then(
      (supported) => {
        this.supported = supported === true;
      },
      () => {
        this.supported = false;
      },
    );
  }

  static isTracked(type: IntentType) {
    return trackedIntents.has(type);
  }

  static track({ room, type }: TrackParams): number | undefined {
    const receipts = this.rooms.get(room);
    if (!receipts?.supported || !this.isTracked(type)) {
      return undefined;
    }
    return receipts.start();
  }

  private start() {
    const id = this.nextId++;
    const timer = setTimeout(() => {
      this.params.onDelay(true);
      this.pending.set(
        id,
        setTimeout(() => {
          this.finish(id);
          this.params.onUnconfirmed();
        }, RECEIPT_TIMEOUT_MS - RECEIPT_WARNING_MS),
      );
    }, RECEIPT_WARNING_MS);
    this.pending.set(id, timer);
    return id;
  }

  private finish(id: number) {
    clearTimeout(this.pending.get(id));
    this.pending.delete(id);
    if (this.pending.size === 0) {
      this.params.onDelay(false);
    }
  }

  clear() {
    for (const timer of this.pending.values()) {
      clearTimeout(timer);
    }
    this.pending.clear();
    this.params.onDelay(false);
  }

  stop() {
    if (this.pending.size > 0) {
      this.params.onUnconfirmed();
    }
    IntentReceipts.rooms.delete(this.params.room);
    this.clear();
  }
}
