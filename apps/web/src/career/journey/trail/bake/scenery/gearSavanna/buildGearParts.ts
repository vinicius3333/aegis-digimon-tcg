import { createGearShape } from "@/career/journey/trail/bake/scenery/gearSavanna/createGearShape";
import { gearWidths } from "@/career/journey/trail/bake/scenery/gearSavanna/gearWidths";
import { savannaPalette } from "@/career/journey/trail/bake/scenery/gearSavanna/savannaPalette";
import { createSdfSphere } from "@/career/journey/trail/bake/sdf/createSdfSphere";
import type { SdfWheel } from "@/career/journey/trail/bake/sdf/createSdfWheel";
import { joinSdfShapes } from "@/career/journey/trail/bake/sdf/joinSdfShapes";
import { shiftSdfShape } from "@/career/journey/trail/bake/sdf/shiftSdfShape";
import type { SplatPart } from "@/career/journey/trail/bake/SplatPart";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

const LIP = 0.03;

type Params = { wheel: SdfWheel; centre: TrailVector; bone: number; spacing: number };

function getZone(across: number, { radius, rim, hub }: SdfWheel): keyof typeof gearWidths {
  if (across > radius + LIP) {
    return "tooth";
  }
  if (across > radius - rim - LIP) {
    return "ring";
  }
  return across < hub + LIP ? "hub" : "web";
}

export function buildGearParts({ wheel, centre, bone, spacing }: Params): SplatPart[] {
  const { radius, rim, hub, spokes, width } = wheel;
  const face = centre[2] + width / 2;
  const middle = radius - rim / 2;
  const rivets = Array.from({ length: spokes * 2 }, (_, index) => {
    const turn = (index / (spokes * 2)) * Math.PI * 2;
    return createSdfSphere({
      centre: [centre[0] + Math.cos(turn) * middle, centre[1] + Math.sin(turn) * middle, face],
      radius: rim * 0.13,
    });
  });
  const [body, shade, light, deep] = savannaPalette.bronze;
  return [
    {
      shape: shiftSdfShape({ shape: createGearShape(wheel), by: centre }),
      paint: ({ position: [x, y, z] }) => {
        const across = Math.hypot(x - centre[0], y - centre[1]);
        const zone = getZone(across, wheel);
        if (z - centre[2] < (width / 2) * gearWidths[zone] - LIP) {
          return zone === "tooth" ? shade : deep;
        }
        if (Math.abs(Math.abs(across - middle) - rim * 0.32) < rim * 0.035) {
          return deep;
        }
        if (zone === "hub" && across > hub * 0.78) {
          return savannaPalette.verdigris;
        }
        return { tooth: light, ring: body, web: shade, hub: body }[zone];
      },
      spacing,
      bone,
      isTurningThroughGround: true,
    },
    {
      shape: joinSdfShapes([...rivets, createSdfSphere({ centre: [centre[0], centre[1], face], radius: hub * 0.42 })]),
      paint: light,
      spacing: spacing * 0.8,
      bone,
      isTurningThroughGround: true,
    },
  ];
}
