import type { Perk } from "@aegis/shared/roguelike/Perk";
import type { ReactNode } from "react";
import { SymbolBadge } from "@/game/perks/symbols/SymbolBadge";
import { SymbolCard } from "@/game/perks/symbols/SymbolCard";
import { SymbolHead } from "@/game/perks/symbols/SymbolHead";
import { SymbolOver } from "@/game/perks/symbols/SymbolOver";
import { SymbolShield } from "@/game/perks/symbols/SymbolShield";
import { SymbolSword } from "@/game/perks/symbols/SymbolSword";

type Numbers = Readonly<Record<string, number>>;

export const perkSymbols: Record<Perk, (numbers: Numbers) => ReactNode> = {
  assault: () => (
    <SymbolOver behind={<SymbolCard x={31} y={33} turn={14} size={1.12} />}>
      <path data-solid d="M41 2 15 35H29L22 62 50 26H35Z" />
    </SymbolOver>
  ),
  fortress: () => (
    <SymbolShield size={1.08} isSolid>
      <path data-cut d="M10.3 3.8A11 11 0 1 1 5.5-9.5" />
      <path data-cut data-solid d="M12.4-5.5 2.8-4.4 8.2-14.3Z" />
    </SymbolShield>
  ),
  "fast-evolution": ({ cost }) => (
    <SymbolOver
      behind={
        <SymbolOver behind={<SymbolCard x={21} y={38} turn={-12} size={0.95} />}>
          <SymbolCard x={33} y={27} size={1.05} isSolid>
            <path data-cut d="M-7-3 0-10 7-3M-7 7 0 0 7 7" />
          </SymbolCard>
        </SymbolOver>
      }
    >
      <SymbolBadge>{`−${cost}`}</SymbolBadge>
    </SymbolOver>
  ),
  resources: ({ cards, memory }) => (
    <SymbolOver
      behind={
        <SymbolCard x={26} y={29} turn={-7} size={1.2}>
          <text y="3" fontSize="17">{`+${cards}`}</text>
        </SymbolCard>
      }
    >
      <SymbolBadge>{`+${memory}`}</SymbolBadge>
    </SymbolOver>
  ),
  recovery: ({ cards }) => (
    <SymbolOver
      behind={
        <SymbolOver behind={<SymbolCard x={39} y={27} turn={14} size={0.95} />}>
          <SymbolCard x={24} y={33} turn={-4} size={1.08} isSolid>
            <SymbolShield x={0} y={0} isCut isSolid size={0.4} />
          </SymbolCard>
        </SymbolOver>
      }
    >
      <SymbolBadge>{`+${cards}`}</SymbolBadge>
    </SymbolOver>
  ),
  "full-charge": ({ memory = 1 }) => (
    <>
      <circle
        className="perk-symbol__wall"
        cx="32"
        cy="32"
        r="26.5"
        pathLength="168"
        strokeDasharray={`${168 / memory - 12} 12`}
        transform={`rotate(${6 * (360 / 168) - 90} 32 32)`}
      />
      <circle data-solid cx="32" cy="32" r="15" />
      <text data-cut x="32" y="40.5" fontSize="24">
        {memory}
      </text>
    </>
  ),
  "double-strike": ({ checks }) => (
    <>
      <path data-solid d="M24 3C44 8 58 22 60 46 50 29 39 17 24 3Z" />
      <path data-solid d="M5 9C28 17 42 34 42 61 32 41 20 25 5 9Z" />
      <SymbolBadge x={15} y={48}>{`+${checks}`}</SymbolBadge>
    </>
  ),
  power: () => (
    <SymbolOver behind={<path data-solid d="M27 3 51 29H36V60H18V29H3Z" />}>
      <SymbolBadge x={49}>DP</SymbolBadge>
    </SymbolOver>
  ),
  swarm: () => (
    <SymbolOver
      behind={
        <>
          <SymbolHead x={14} y={20} size={0.66} />
          <SymbolHead x={50} y={20} size={0.66} />
        </>
      }
    >
      <SymbolHead y={43} size={0.86} />
    </SymbolOver>
  ),
  tactics: ({ cost }) => (
    <SymbolOver
      behind={
        <>
          <path data-solid d="M13 47C13 37 25 34 25 25L15 30C10 32 5 27 8 23L18 11V3L26 8C40 9 47 22 44 47Z" />
          <path data-cut d="M22 16 25 18" />
          <path data-solid d="M9 55H48V60H9Z" />
        </>
      }
    >
      <SymbolBadge x={50}>{`−${cost}`}</SymbolBadge>
    </SymbolOver>
  ),
  rebirth: () => (
    <>
      {[undefined, "matrix(-1 0 0 1 64 0)"].map((mirror) => (
        <path
          key={mirror ?? "left"}
          data-solid
          transform={mirror}
          d="M30 43C14 42 4 28 4 7 9 13 13 16 18 17 17 13 17 10 18 6 21 16 25 22 30 26Z"
        />
      ))}
      <path data-solid d="M32 5C37 8 37 14 35 19V44C39 50 38 56 32 61 26 56 25 50 29 44V19C27 14 27 8 32 5Z" />
      <path d="M22 48C22 53 19 56 15 58M42 48C42 53 45 56 49 58" />
    </>
  ),
  impact: () => (
    <SymbolOver behind={<path data-solid d="M22 4H35V60H22Z" />}>
      <path data-solid d="M3 26H38V14L61 32 38 50V38H3Z" />
      <path className="perk-symbol__wall" d="M46 8V8M56 15V15M46 56V56M56 49V49" />
    </SymbolOver>
  ),
  "de-digivolve": ({ levels }) => (
    <>
      <path data-solid d="M4 60V12H19V27H36V43H53V60Z" />
      <text data-cut x="20" y="55" fontSize="20">{`−${levels}`}</text>
      <path d="M31 5 56 30M57 15V31H41" />
    </>
  ),
  "all-out": ({ memory }) => (
    <>
      <path className="perk-symbol__wall" d="M10 5V60" />
      <path data-solid d="M19 7C32 0 42 15 59 7V37C42 45 32 30 19 37Z" />
      <text data-cut x="39" y="30" fontSize="21">{`+${memory}`}</text>
      <path d="M39 61V48M31 55 39 47 47 55" />
    </>
  ),
  rescue: ({ level }) => (
    <SymbolOver
      behind={
        <SymbolCard x={32} y={23} turn={-7} size={1.05} isSolid>
          <text data-cut y="1" fontSize="18">{`≤${level}`}</text>
        </SymbolCard>
      }
    >
      <path data-solid d="M8 36H56L51 61H13Z" />
      <path data-cut d="M32 56V43M24 49 32 42 40 49" />
    </SymbolOver>
  ),
  "full-hand": ({ cards }) => (
    <SymbolOver
      behind={[-39, -13, 13, 39].reduce<ReactNode>(
        (behind, turn) => (
          <SymbolOver behind={behind}>
            <g transform={`rotate(${turn} 32 56)`}>
              <SymbolCard y={26} size={0.78} isSolid />
            </g>
          </SymbolOver>
        ),
        null,
      )}
    >
      <SymbolBadge x={32}>{`+${cards}`}</SymbolBadge>
    </SymbolOver>
  ),
  shockwave: ({ level }) => (
    <>
      <path d="M4 22A14 14 0 0 1 4 42M12 13A25 25 0 0 1 12 51M20 5A36 36 0 0 1 20 59" />
      <SymbolCard x={47} y={31} turn={14} size={0.95} isSolid>
        <text data-cut y="6" fontSize="17">{`≤${level}`}</text>
      </SymbolCard>
    </>
  ),
  "little-giants": () => (
    <SymbolOver behind={<SymbolHead y={32} size={1.42} isOutline />}>
      <SymbolHead y={45} size={0.8} />
    </SymbolOver>
  ),
  "final-form": ({ level }) => (
    <>
      <path data-solid d="M5 15 19 27 32 6 45 27 59 15 54 58H10Z" />
      <text data-cut x="32" y="50" fontSize="22">{`${level}+`}</text>
    </>
  ),
  "long-turn": ({ memory }) => (
    <SymbolOver
      behind={
        <>
          <path className="perk-symbol__wall" d="M8 5H46M8 59H46" />
          <path data-solid d="M13 8H41C41 23 31 26 31 32 31 38 41 41 41 56H13C13 41 23 38 23 32 23 26 13 23 13 8Z" />
          <path data-cut data-solid d="M20 13H34C33 17 31 19 27 23 23 19 21 17 20 13Z" />
        </>
      }
    >
      <SymbolBadge x={49} y={40}>{`${memory}`}</SymbolBadge>
    </SymbolOver>
  ),
  "surprise-box": () => (
    <>
      <path
        className="perk-symbol__wall"
        d="M32 17C20 18 13 14 15 8 18 2 29 6 32 17ZM32 17C44 18 51 14 49 8 46 2 35 6 32 17Z"
      />
      <path data-solid d="M5 21H59V31H5Z" />
      <path data-solid d="M10 37H54V60H10Z" />
      <text data-cut x="32" y="57.5" fontSize="25">
        ?
      </text>
    </>
  ),
  roulette: () => (
    <SymbolOver
      behind={
        <>
          <circle data-solid cx="32" cy="36" r="25.5" />
          {[45, 135, 225, 315].map((turn) => (
            <path
              key={turn}
              data-cut
              data-solid
              transform={`rotate(${turn} 32 36)`}
              d="M29.7 28.3L24.8 17.3A20 20 0 0 1 39.2 17.3L34.3 28.3Z"
            />
          ))}
        </>
      }
    >
      <path data-solid d="M24 1H40L32 18Z" />
    </SymbolOver>
  ),
  "giant-wave": () => (
    <>
      <path
        data-solid
        d="M3 47C7 21 20 5 39 5 53 5 62 15 61 28 57 21 50 18 44 21 35 26 36 39 47 44 52 46 57 46 61 44V47Z"
      />
      <path className="perk-symbol__wall" d="M4 58C11 53 18 53 25 58 32 63 39 63 46 58 51 54 56 54 60 56" />
    </>
  ),
  "giants-hour": ({ cost }) => (
    <>
      <SymbolOver
        behind={
          <>
            <path data-solid d="M14 2H36V22C50 23 61 31 61 44V53H3V42C3 34 12 30 14 22Z" />
            <path data-cut d="M22 52V41M42 52V41" />
            <path data-cut data-solid d="M8 53 12.5 46 17 53ZM27.5 53 32 46 36.5 53ZM47 53 51.5 46 56 53Z" />
          </>
        }
      >
        <SymbolBadge x={49} y={14}>{`−${cost}`}</SymbolBadge>
      </SymbolOver>
      <path d="M12 60 7 63M32 60V63M52 60 57 63" />
    </>
  ),
  brawl: () => (
    <SymbolOver behind={<SymbolSword turn={-45} />}>
      <SymbolSword turn={45} />
    </SymbolOver>
  ),
};
