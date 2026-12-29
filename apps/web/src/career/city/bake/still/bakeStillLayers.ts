import { type PerspectiveCamera, Vector3 } from "three";
import type { CityGlow } from "@/career/city/backdrop/CityGlow";
import type { CityLayers, CityLight } from "@/career/city/backdrop/CityLayers";
import type { CityMotion } from "@/career/city/backdrop/CityMotion";
import { cityBackdropGrades } from "@/career/city/bake/still/cityBackdropGrades";
import { clearStillSky } from "@/career/city/bake/still/clearStillSky";
import { type CutLayer, cutStillLayer, type StillPixels } from "@/career/city/bake/still/cutStillLayer";
import { lightBackdropPixels } from "@/career/city/bake/still/lightBackdropPixels";
import { packStillSheet } from "@/career/city/bake/still/packStillSheet";
import type { StillBox } from "@/career/city/bake/still/StillBox";
import type { StillShot } from "@/career/city/bake/still/StillShot";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";
import type { TrailMood } from "@/career/journey/trail/TrailMood";
import { TrailSceneTheme } from "@/career/journey/trail/TrailSceneTheme";

const MOST_TREES = 5;
const SMALLEST_LAYER = 2400;
const SMALLEST_LIGHT = 16;
const MOST_LIGHTS = 12;
const LARGEST_SHARE = 0.16;
const QUALITY = { picture: 0.8, sheet: 0.82, sky: 0.7 } as const;
const SKY_SCALE = 0.5;
const SKY_BLEND = 0.2;
const themes = [TrailSceneTheme.DAY, TrailSceneTheme.DUSK] as const;

export type StillCandidate = { motion: CityMotion; box: StillBox; isTree?: boolean; isLeftOut?: boolean };

export type StillGlow = { glow: CityGlow; centre: TrailVector; radius: number };

type Params = {
  show: (shot: StillShot) => void;
  getCandidates: (camera: PerspectiveCamera) => readonly StillCandidate[];
  glows: readonly StillGlow[];
};

type Shot = { pixels: StillPixels; camera: PerspectiveCamera };

type ShotParams = Pick<StillShot, "theme" | "changeMood" | "isPainted" | "isSkyOnly"> & {
  hidden?: readonly StillBox[];
};

type ThemeFiles = { picture: string; sheet?: string; sky?: string };

export type BakedStillLayers = { layers: CityLayers; files: readonly ThemeFiles[] };

function createCanvas(width: number, height: number): CanvasRenderingContext2D {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas.getContext("2d", { willReadFrequently: true })!;
}

function paint({ data, width, height }: StillPixels): CanvasRenderingContext2D {
  const brush = createCanvas(width, height);
  brush.putImageData(new ImageData(new Uint8ClampedArray(data), width, height), 0, 0);
  return brush;
}

function clearSky(mood: TrailMood): TrailMood {
  return { ...mood, cloudAmount: 0, dataAmount: 0, aurora: 0 };
}

function stopRain(mood: TrailMood): TrailMood {
  return { ...mood, dataAmount: 0 };
}

function createFlatSky(color: string): (mood: TrailMood) => TrailMood {
  return (mood) => ({ ...clearSky(mood), skyTop: color, skyHorizon: color });
}

function buildSky({ data, width, height }: StillPixels): string {
  const drawn = paint({ data, width, height }).canvas;
  const blend = Math.round(width * SKY_BLEND);
  const tile = width - blend;
  const brush = createCanvas(Math.round(tile * SKY_SCALE), Math.round(height * SKY_SCALE));
  const end = createCanvas(blend, height);
  end.drawImage(drawn, -tile, 0);
  end.globalCompositeOperation = "destination-in";
  const fade = end.createLinearGradient(0, 0, blend, 0);
  fade.addColorStop(0, "#000");
  fade.addColorStop(1, "#0000");
  end.fillStyle = fade;
  end.fillRect(0, 0, blend, height);
  brush.scale(SKY_SCALE, SKY_SCALE);
  brush.drawImage(drawn, 0, 0);
  brush.drawImage(end.canvas, 0, 0);
  return brush.canvas.toDataURL("image/webp", QUALITY.sky);
}

export async function bakeStillLayers({ show, getCandidates, glows }: Params): Promise<BakedStillLayers> {
  function take({ theme, changeMood, hidden = [], isPainted, isSkyOnly }: ShotParams): Promise<Shot> {
    return new Promise((resolve) => {
      show({
        theme,
        changeMood,
        hidden,
        isPainted,
        isSkyOnly,
        onTaken: ({ canvas, camera }) => {
          const { width, height } = canvas;
          const brush = createCanvas(width, height);
          brush.drawImage(canvas, 0, 0);
          resolve({ pixels: brush.getImageData(0, 0, width, height), camera });
        },
      });
    });
  }

  const first = await take({ theme: TrailSceneTheme.DAY, changeMood: clearSky });
  const { width, height } = first.pixels;
  const { camera } = first;
  const largest = width * height * LARGEST_SHARE;
  const candidates = [...getCandidates(camera)].sort(
    (a, b) =>
      new Vector3(...b.box.origin).distanceTo(camera.position) -
      new Vector3(...a.box.origin).distanceTo(camera.position),
  );
  const kept: (StillCandidate & { area: number })[] = [];
  for (const candidate of candidates) {
    const painted = await take({
      theme: TrailSceneTheme.DAY,
      changeMood: clearSky,
      hidden: [candidate.box],
      isPainted: true,
    });
    const layer = cutStillLayer({ whole: first.pixels, painted: painted.pixels });
    if (!layer || layer.y + layer.height >= height) {
      continue;
    }
    const area = layer.width * layer.height;
    if (area > SMALLEST_LAYER && area < largest) {
      kept.push({ ...candidate, area });
    }
  }
  const bigTrees = kept
    .filter(({ isTree }) => isTree)
    .sort((a, b) => b.area - a.area)
    .slice(0, MOST_TREES);
  const chosen = kept.filter((entry) => !entry.isTree || bigTrees.includes(entry));
  const hidden = chosen.map(({ box }) => box);

  const lights: CityLight[] = [];
  for (const light of glows) {
    const centre = new Vector3(...light.centre);
    const edge = centre.clone().add(new Vector3(light.radius, 0, 0).applyQuaternion(camera.quaternion));
    const from = centre.clone().project(camera);
    const to = edge.project(camera);
    if (from.z > 1 || Math.abs(from.x) > 1 || Math.abs(from.y) > 1) {
      continue;
    }
    const size = Math.round(Math.hypot((to.x - from.x) * width, (to.y - from.y) * height));
    if (size < SMALLEST_LIGHT) {
      continue;
    }
    const reach = light.radius * 1.15;
    const box: StillBox = {
      origin: [centre.x, centre.y, centre.z],
      turn: 0,
      low: [-reach, -reach, -reach],
      high: [reach, reach, reach],
    };
    const painted = await take({ theme: TrailSceneTheme.DAY, changeMood: clearSky, hidden: [box], isPainted: true });
    const layer = cutStillLayer({ whole: first.pixels, painted: painted.pixels });
    if (!layer || layer.width * layer.height < size * size * 0.3) {
      continue;
    }
    lights.push({
      glow: light.glow,
      x: Math.round((from.x * 0.5 + 0.5) * width),
      y: Math.round((0.5 - from.y * 0.5) * height),
      size,
    });
  }

  let skyHeight = 0;
  const taken: { picture: string; sky: StillPixels; layers: (CutLayer | undefined)[] }[] = [];
  for (const theme of themes) {
    const grade = cityBackdropGrades[theme.value];
    const whole = (await take({ theme, changeMood: clearSky })).pixels;
    lightBackdropPixels({ pixels: whole.data, width, grade });
    const layers: (CutLayer | undefined)[] = [];
    for (const { box } of chosen) {
      const painted = (await take({ theme, changeMood: clearSky, hidden: [box], isPainted: true })).pixels;
      lightBackdropPixels({ pixels: painted.data, width, grade });
      layers.push(cutStillLayer({ whole, painted }));
    }
    const plate = (await take({ theme, changeMood: clearSky, hidden })).pixels;
    const [onGreen, onPink] = [
      (await take({ theme, changeMood: createFlatSky("#00ff00"), hidden })).pixels,
      (await take({ theme, changeMood: createFlatSky("#ff00ff"), hidden })).pixels,
    ];
    skyHeight = Math.max(skyHeight, clearStillSky({ picture: plate, onGreen, onPink }));
    lightBackdropPixels({ pixels: plate.data, width, grade });
    const sky = (await take({ theme, changeMood: stopRain, isSkyOnly: true })).pixels;
    lightBackdropPixels({ pixels: sky.data, width, grade: { ...grade, shade: grade.sun } });
    taken.push({ picture: paint(plate).canvas.toDataURL("image/webp", QUALITY.picture), sky, layers });
  }

  const rooms = chosen.map((_, index) => {
    const cuts = taken.flatMap(({ layers }) => layers[index] ?? []);
    const x = Math.min(...cuts.map((cut) => cut.x));
    const y = Math.min(...cuts.map((cut) => cut.y));
    return {
      x,
      y,
      width: Math.max(...cuts.map((cut) => cut.x + cut.width)) - x,
      height: Math.max(...cuts.map((cut) => cut.y + cut.height)) - y,
    };
  });
  const packed = packStillSheet(rooms);
  const files = taken.map(({ picture, sky, layers }): ThemeFiles => {
    const sheet = createCanvas(packed.width, packed.height);
    layers.forEach((layer, index) => {
      if (layer) {
        const spot = packed.spots[index]!;
        const room = rooms[index]!;
        sheet.drawImage(paint(layer).canvas, spot.x + layer.x - room.x, spot.y + layer.y - room.y);
      }
    });
    const skyPart = { data: sky.data.slice(0, width * skyHeight * 4), width, height: skyHeight };
    return {
      picture,
      sheet: layers.length > 0 ? sheet.canvas.toDataURL("image/webp", QUALITY.sheet) : undefined,
      sky: skyHeight > 0 ? buildSky(skyPart) : undefined,
    };
  });
  return {
    layers: {
      picture: [width, height],
      sheet: [packed.width, packed.height],
      skyHeight,
      layers: chosen.flatMap(({ motion, isLeftOut }, index) =>
        isLeftOut ? [] : { motion, ...rooms[index]!, sheetX: packed.spots[index]!.x, sheetY: packed.spots[index]!.y },
      ),
      lights: lights.sort((a, b) => b.size - a.size).slice(0, MOST_LIGHTS),
    },
    files,
  };
}
