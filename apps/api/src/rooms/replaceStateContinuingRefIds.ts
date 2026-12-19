import { $refId, Encoder, Root, TypeContext, type Schema } from "@colyseus/schema";

type StateRoom<State extends Schema> = { setState(state: State): void };

function encoderRoot(room: object): Root | undefined {
  return (Reflect.get(room, "_serializer") as { encoder?: Encoder } | undefined)?.encoder?.root;
}

export function replaceStateContinuingRefIds<State extends Schema>({
  room,
  state,
}: {
  room: StateRoom<State>;
  state: State;
}): void {
  const previousRoot = encoderRoot(room);
  if (!previousRoot) {
    room.setState(state);
    return;
  }
  Object.defineProperty(state, $refId, { value: 0, enumerable: false, writable: true });
  const continued = new Encoder(
    state,
    new Root(
      TypeContext.cache(state.constructor as typeof Schema),
      Reflect.get(previousRoot, "nextUniqueId") as number,
    ),
  );
  continued.discardChanges();
  room.setState(state);
  const nextRoot = encoderRoot(room);
  if (nextRoot) Reflect.set(nextRoot, "nextUniqueId", Reflect.get(continued.root, "nextUniqueId"));
}
