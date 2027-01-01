import type { PadPulse } from "@/career/gamepad/PadPulse";
import type { SoundDetails, SoundKind } from "@/design/audioRecipes";

export type ResultCue = { at: number; kind: SoundKind; details?: SoundDetails; pulse?: PadPulse };
