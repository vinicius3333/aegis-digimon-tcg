import type { EffectContext } from "#api/engine/effects/EffectContext";

export function getDeletedStackIds({ source, trigger }: EffectContext): string[] {
  const { deletedWasStackInstanceIds = [], deletedHostInstanceByInstanceId: hosts } = trigger;
  const hostId = hosts?.[source.instanceId] ?? source.instanceId;
  return deletedWasStackInstanceIds.filter((instanceId) => (hosts?.[instanceId] ?? hostId) === hostId);
}
