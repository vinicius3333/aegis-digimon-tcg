import { mkdir, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { gunzipSync, gzipSync } from "node:zlib";
import { createServer } from "vite";

const KIT = "trail-kit";
const FAR = "trail-far";
const CITY = "file-city";
const root = fileURLToPath(new URL("..", import.meta.url));
const STILL = "--still";
const isStill = process.argv.includes(STILL);
const detail = isStill ? 0.4 : 1;
const published = fileURLToPath(new URL("../public/career-trail/", import.meta.url));
const output = isStill ? fileURLToPath(new URL("../../../.local/career-stills/", import.meta.url)) : published;
const trail = "/src/career/journey/trail";
const requested = process.argv.slice(2).filter((entry) => entry !== STILL);

const server = await createServer({
  root,
  configFile: false,
  appType: "custom",
  logLevel: "error",
  optimizeDeps: { noDiscovery: true },
  resolve: { alias: { "@": fileURLToPath(new URL("../src", import.meta.url)) } },
  server: { middlewareMode: true, hmr: false, watch: null },
});

try {
  await mkdir(output, { recursive: true });
  const { packSplatCloud } = await server.ssrLoadModule(`${trail}/splat/packSplatCloud.ts`);
  const { unpackSplatCloud } = await server.ssrLoadModule(`${trail}/splat/unpackSplatCloud.ts`);
  const { bakeRegion } = await server.ssrLoadModule(`${trail}/bake/region/bakeRegion.ts`);
  const { regionPlans } = await server.ssrLoadModule(`${trail}/bake/region/regionPlans.ts`);
  const { buildTrailFar } = await server.ssrLoadModule(`${trail}/bake/region/buildTrailFar.ts`);
  const { buildTrailKit } = await server.ssrLoadModule(`${trail}/bake/scenery/buildTrailKit.ts`);
  const { bakeCity } = await server.ssrLoadModule("/src/career/city/bake/bakeCity.ts");
  const regionIds = Object.keys(regionPlans);

  async function bake(name, build) {
    const started = performance.now();
    const cloud = await build();
    const packed = packSplatCloud(cloud);
    const zipped = gzipSync(packed, { level: 9 });
    await writeFile(`${output}${name}.splat`, zipped);
    const seconds = ((performance.now() - started) / 1000).toFixed(1);
    console.log(
      `${name}: ${cloud.count} points, ${(cloud.faces.length / 3).toFixed(0)} faces, ${(packed.length / 1e6).toFixed(2)} MB raw, ${(zipped.length / 1e6).toFixed(2)} MB on disk, ${seconds} s`,
    );
  }

  if (requested.length === 0 || requested.includes(KIT)) {
    await bake(KIT, () => buildTrailKit({ detail }));
  }
  for (const id of regionIds) {
    if (requested.length === 0 || requested.includes(id)) {
      await bake(id, () => bakeRegion({ regionId: id, detail }));
    }
  }
  if (requested.length === 0 || requested.includes(CITY)) {
    await bake(CITY, () => bakeCity({ detail }));
  }
  if (!isStill && (requested.length === 0 || regionIds.some((id) => requested.includes(id)))) {
    await bake(FAR, async () => {
      const regions = [];
      for (const name of regionIds) {
        regions.push({ name, cloud: unpackSplatCloud(gunzipSync(await readFile(`${output}${name}.splat`))) });
      }
      return buildTrailFar(regions);
    });
  }
} finally {
  await server.close();
}
