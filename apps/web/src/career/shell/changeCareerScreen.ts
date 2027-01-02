import { flushSync } from "react-dom";
import { waitForCareerPicture } from "@/career/shell/waitForCareerPicture";
import { motionPreference } from "@/design/motion/motionPreference";

export async function changeCareerScreen(update: () => void): Promise<void> {
  if (!document.startViewTransition || motionPreference.isReduced()) {
    update();
    return;
  }
  const transition = document.startViewTransition(async () => {
    flushSync(update);
    await waitForCareerPicture();
  });
  transition.ready.catch(() => undefined);
  await transition.updateCallbackDone;
}
