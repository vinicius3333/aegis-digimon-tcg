import { useCloudReplaySave } from "@/replays/cloud";
import { ReplaySavePrompt, type ReplaySaveProps } from "@/replays/ReplaySavePrompt";
import { useLocalReplay } from "@/replays/useLocalReplay";

export function ReplayKeeper(props: ReplaySaveProps) {
  const { replayFile } = props;
  useCloudReplaySave(replayFile);
  const isUnsaved = useLocalReplay(replayFile) === "unavailable" && replayFile !== undefined;
  return isUnsaved ? <ReplaySavePrompt {...props} /> : null;
}
