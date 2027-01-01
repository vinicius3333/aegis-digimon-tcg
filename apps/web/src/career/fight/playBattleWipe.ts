import { getCareerCharmPath } from "@/career/standee/getCareerCharmPath";
import { motionPreference } from "@/design/motion/motionPreference";
import { playSound } from "@/design/sound";

const IMPACT_MS = 190;
const LENGTH_MS = 720;

type Params = { rivalName: string; rivalColor: string; playerCard?: Element | null };

export function playBattleWipe({ rivalName, rivalColor, playerCard }: Params): void {
  playSound("attackDeclare");
  if (motionPreference.isReduced()) {
    return;
  }
  const wipe = document.createElement("div");
  wipe.className = "career-battle-wipe";
  wipe.setAttribute("aria-hidden", "true");
  wipe.style.setProperty("--rival-color", rivalColor);
  const player = document.createElement("i");
  if (playerCard) {
    player.append(playerCard.cloneNode(true));
  }
  const rival = document.createElement("i");
  const charm = document.createElement("img");
  charm.src = getCareerCharmPath(rivalName);
  charm.alt = "";
  rival.append(charm);
  const versus = document.createElement("b");
  versus.textContent = "VS";
  wipe.append(player, rival, versus);
  document.body.append(wipe);
  window.setTimeout(() => playSound("impact"), IMPACT_MS);
  window.setTimeout(() => wipe.remove(), LENGTH_MS);
}
