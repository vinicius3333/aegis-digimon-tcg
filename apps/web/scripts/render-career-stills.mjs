import { execFileSync } from "node:child_process";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import { createServer } from "vite";

const FRAMES = {
  wide: { viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 },
  tallCity: { viewport: { width: 540, height: 1200 }, deviceScaleFactor: 2 },
  tallRegion: { viewport: { width: 432, height: 960 }, deviceScaleFactor: 2.5 },
  tileRegion: { viewport: { width: 600, height: 150 }, deviceScaleFactor: 2 },
  backdropWide: { viewport: { width: 1728, height: 972 }, deviceScaleFactor: 2 },
  backdropTall: { viewport: { width: 720, height: 1440 }, deviceScaleFactor: 2 },
  backdropRegion: { viewport: { width: 1280, height: 720 }, deviceScaleFactor: 2 },
  tileCity: { viewport: { width: 320, height: 120 }, deviceScaleFactor: 2 },
};
const QUALITY = 0.8;
const CITY = "city";
const REGIONS = "regions";
const BACKDROP = "backdrop";
const COVERING = ["arena", "ranked", "standings"];
const CALM = `${BACKDROP}/calm`;
const CALM_SOURCE = "lab";
const CALM_SIZE = { width: 960, height: 540 };
const CALM_QUALITY = 0.96;
const TALL = "tall";
const TILES = "tiles";
const NIGHT = "night";
const SINGLE_LOOK = "back-dimension";
const SINGLE_LOOK_QUALITY = 0.64;
const SETTLE_MS = { region: 600, city: 1800 };
const PAGE = "/career-trail-still";
const CLOUD = /^\/career-trail\/([a-z-]+\.splat)$/;

function getFrame(path, regionIds) {
  if (path.includes(`${TILES}/`)) {
    return path.includes(`${CITY}/`) ? FRAMES.tileCity : FRAMES.tileRegion;
  }
  if (path.includes(`${BACKDROP}/`) && regionIds.includes(path.split("/").pop())) {
    return path.includes(`${TALL}/`) ? FRAMES.tallRegion : FRAMES.backdropRegion;
  }
  if (path.includes(`${BACKDROP}/`) && !(path.includes(`${TALL}/`) && COVERING.includes(path.split("/").pop()))) {
    return path.includes(`${TALL}/`) ? FRAMES.backdropTall : FRAMES.backdropWide;
  }
  if (!path.includes(`${TALL}/`)) {
    return FRAMES.wide;
  }
  return path.includes(`${REGIONS}/`) ? FRAMES.tallRegion : FRAMES.tallCity;
}

const root = fileURLToPath(new URL("..", import.meta.url));
const output = fileURLToPath(new URL("../public/career-trail/", import.meta.url));
const clouds = fileURLToPath(new URL("../../../.local/career-stills/", import.meta.url));
const manifestFile = fileURLToPath(new URL("../src/career/city/backdrop/cityLayers.json", import.meta.url));
const markup = `<!doctype html><style>body{margin:0}#scene{width:100vw;height:100vh}</style><div id="scene"></div>
<script type="module">
import { renderTrailStill } from "/src/career/journey/trail/bake/still/renderTrailStill.tsx";
import { renderCityStill } from "/src/career/city/bake/still/renderCityStill.tsx";
import { bakeRegionLayers } from "/src/career/journey/trail/bake/still/bakeRegionLayers.ts";
import { bakeCityLayers } from "/src/career/city/bake/still/bakeCityLayers.ts";
import { cityBackdropGrades } from "/src/career/city/bake/still/cityBackdropGrades.ts";
import { cityBackdropViews } from "/src/career/city/bake/still/cityBackdropViews.ts";
import { lightBackdropPixels } from "/src/career/city/bake/still/lightBackdropPixels.ts";
import { TrailStillKind } from "/src/career/journey/trail/bake/still/TrailStillKind.ts";
import { TrailSceneTheme } from "/src/career/journey/trail/TrailSceneTheme.ts";
const container = document.getElementById("scene");
const search = new URLSearchParams(location.search);
const folders = search.get("still").split("/");
const file = folders.pop();
const name = file === "calm" ? "${CALM_SOURCE}" : file;
const theme = folders.includes("${NIGHT}") ? TrailSceneTheme.DUSK : TrailSceneTheme.DAY;
const { value: kind } =
  TrailStillKind[folders.includes("${TILES}") ? "TILE" : folders.includes("${TALL}") ? "TALL" : "WIDE"];
if (folders.includes("${BACKDROP}")) {
  window.lightBackdrop = ({ pixels, width }) =>
    lightBackdropPixels({ pixels, width, grade: cityBackdropGrades[theme.value] });
  if (file === "calm") {
    renderCityStill({ container, name, kind, theme, views: cityBackdropViews[name] });
  } else {
    window.bakeLayers = () =>
      name in cityBackdropViews
        ? bakeCityLayers({ container, name, kind })
        : bakeRegionLayers({ container, regionId: name, kind });
    document.documentElement.dataset.ready = "";
  }
} else if (folders.includes("${CITY}")) {
  renderCityStill({ container, name, kind, theme });
} else {
  renderTrailStill({ container, regionId: name, kind, theme });
}
</script>`;

const server = await createServer({
  root,
  logLevel: "error",
  server: { host: "localhost", port: 5298, hmr: false, watch: null },
  plugins: [
    {
      name: "career-trail-still",
      configureServer({ middlewares, transformIndexHtml }) {
        middlewares.use(PAGE, async (_, response) => {
          response.setHeader("Content-Type", "text/html");
          response.end(await transformIndexHtml(PAGE, markup));
        });
        middlewares.use(async (request, response, next) => {
          const file = request.url.match(CLOUD)?.[1];
          if (!file) {
            next();
            return;
          }
          try {
            response.end(await readFile(`${clouds}${file}`));
          } catch {
            console.warn(`${file}: no dense cloud, so the live one is used`);
            next();
          }
        });
      },
    },
  ],
});
let browser;

try {
  await server.listen();
  const { careerRegions } = await server.ssrLoadModule("@aegis/shared/career/careerRegions");
  const { cityLots } = await server.ssrLoadModule("/src/career/city/places/cityLots.ts");
  const { cityStillViews } = await server.ssrLoadModule("/src/career/city/bake/still/cityStillViews.ts");
  const { cityBackdropViews } = await server.ssrLoadModule("/src/career/city/bake/still/cityBackdropViews.ts");
  const { cityStages } = await server.ssrLoadModule("/src/career/city/stills/cityStages.ts");
  const regionIds = [...careerRegions.map(({ id }) => id), SINGLE_LOOK];
  const days = [
    ...regionIds.flatMap((id) => [`${REGIONS}/${id}`, `${REGIONS}/${TALL}/${id}`, `${TILES}/${REGIONS}/${id}`]),
    ...cityStages.map(({ name }) => `${CITY}/${name}`),
    ...cityLots.filter(({ id }) => !(id in cityStillViews)).map(({ id }) => `${CITY}/${id}`),
    `${CITY}/${TALL}/shop`,
    ...Object.entries(cityStillViews).flatMap(([name, { tile }]) => [
      `${CITY}/${name}`,
      `${CITY}/${TALL}/${name}`,
      ...(tile ? [`${TILES}/${CITY}/${name}`] : []),
    ]),
    CALM,
  ];
  const layered = [...Object.keys(cityBackdropViews), ...regionIds].flatMap((name) => [
    `${BACKDROP}/${name}`,
    `${BACKDROP}/${TALL}/${name}`,
  ]);
  const stills = [...days, ...days.filter((path) => !path.endsWith(SINGLE_LOOK)).map((path) => `${NIGHT}/${path}`)];
  browser = await chromium.launch({
    args: [
      "--use-angle=metal",
      "--enable-gpu",
      "--ignore-gpu-blocklist",
      "--renderer-process-limit=1",
      "--num-raster-threads=1",
    ],
  });
  async function openStillPage(path) {
    const page = await browser.newPage(getFrame(path, regionIds));
    page.on("pageerror", (error) => console.error(error.message));
    await page.goto(new URL(`${PAGE}?still=${path}`, server.resolvedUrls.local[0]).href);
    await page.locator("html[data-ready]").waitFor({ timeout: 40000 });
    return page;
  }
  async function openStill(path) {
    const page = await openStillPage(path);
    await page.waitForTimeout(path.includes(`${REGIONS}/`) ? SETTLE_MS.region : SETTLE_MS.city);
    return { page, picture: (await page.screenshot()).toString("base64") };
  }
  const requested = process.argv.slice(2);
  const isRequested = (path) => requested.length === 0 || requested.some((entry) => path.startsWith(entry));
  async function save(path, encoded) {
    const bytes = Buffer.from(encoded.split(",")[1], "base64");
    await mkdir(dirname(`${output}${path}`), { recursive: true });
    await writeFile(`${output}${path}.webp`, bytes);
    console.log(`${path}: ${(bytes.length / 1000).toFixed(0)} kB`);
  }
  for (const path of layered.filter(isRequested)) {
    const page = await openStillPage(path);
    const { layers, files } = await page.evaluate(() => window.bakeLayers());
    await page.close();
    for (const [index, { picture, sheet, sky }] of files
      .slice(0, path.endsWith(SINGLE_LOOK) ? 1 : undefined)
      .entries()) {
      const place = index === 0 ? path : `${NIGHT}/${path}`;
      await save(place, picture);
      if (sheet) {
        await save(`${place}-moving`, sheet);
      }
      if (sky) {
        await save(`${place}-sky`, sky);
      }
    }
    const manifest = JSON.parse(await readFile(manifestFile, "utf8"));
    const [name, isTall] = [path.split("/").pop(), path.includes(`${TALL}/`)];
    manifest[name] = { ...manifest[name], [isTall ? "tall" : "wide"]: layers };
    await writeFile(manifestFile, `${JSON.stringify(manifest)}\n`);
    execFileSync("pnpm", ["exec", "oxfmt", manifestFile]);
  }
  for (const path of stills) {
    if (!isRequested(path)) {
      continue;
    }
    const { page, picture } = await openStill(path);
    const still = await page.evaluate(
      async ({ source, quality, isBackdrop, calmSize }) => {
        async function draw(data, size) {
          const image = new Image();
          image.src = data.startsWith("data:") ? data : `data:image/png;base64,${data}`;
          await image.decode();
          const canvas = document.createElement("canvas");
          canvas.width = size?.width ?? image.width;
          canvas.height = size?.height ?? image.height;
          const brush = canvas.getContext("2d");
          brush.filter = size ? `blur(${canvas.width / 80}px)` : "none";
          const bleed = size ? canvas.width / 16 : 0;
          brush.drawImage(image, -bleed, -bleed, canvas.width + bleed * 2, canvas.height + bleed * 2);
          return { canvas, brush };
        }
        let { canvas, brush } = await draw(source);
        if (isBackdrop) {
          const { width, height } = canvas;
          const scene = brush.getImageData(0, 0, width, height);
          window.lightBackdrop({ pixels: scene.data, width });
          brush.putImageData(scene, 0, 0);
        }
        if (calmSize) {
          ({ canvas, brush } = await draw(canvas.toDataURL(), calmSize));
        }
        return canvas.toDataURL("image/webp", quality);
      },
      {
        source: picture,
        quality: path.endsWith(CALM) ? CALM_QUALITY : path.endsWith(SINGLE_LOOK) ? SINGLE_LOOK_QUALITY : QUALITY,
        isBackdrop: path.includes(`${BACKDROP}/`),
        calmSize: path.endsWith(CALM) ? CALM_SIZE : undefined,
      },
    );
    await page.close();
    await save(path, still);
  }
} finally {
  await browser?.close();
  await server.close();
}
