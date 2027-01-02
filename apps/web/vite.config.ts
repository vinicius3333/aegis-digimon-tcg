import { readFile } from "node:fs/promises";
import { availableParallelism } from "node:os";
import { fileURLToPath } from "node:url";
import { defineConfig, type Plugin } from "vite";
import { configDefaults } from "vitest/config";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { motionReferenceAssets } from "./dev/motionReferenceAssets";
import { motionPreferenceSelectors } from "./dev/motionPreferenceSelectors";
import { MOTION_ATTRIBUTE } from "./src/design/motion/motionAttribute";
import { MotionMode } from "./src/design/motion/MotionMode";

const defaultTestMaxThreads = Math.max(4, Math.min(8, Math.floor(availableParallelism() * 0.6)));
const requestedTestMaxThreads = Number(process.env.TEST_MAX_THREADS ?? defaultTestMaxThreads);
const testMaxThreads =
  Number.isInteger(requestedTestMaxThreads) && requestedTestMaxThreads > 0
    ? requestedTestMaxThreads
    : defaultTestMaxThreads;

const jsdomTests = [
  "src/App.deckDeletion.test.tsx",
  "src/achievements/**/*.test.tsx",
  "src/bot/personas/**/*.test.tsx",
  "src/bugs/ReportedTournamentsPanel.test.tsx",
  "src/career/**/*.test.tsx",
  "src/clientErrors/**/*.test.tsx",
  "src/customCards/**/*.test.tsx",
  "src/customCards/face/exportCustomCardFace.test.ts",
  "src/customCards/face/normalizeCustomArtImage.test.ts",
  "src/deckProviders/**/*.test.tsx",
  "src/design/motion/**/*.test.ts",
  "src/design/tokenArt/**/*.test.tsx",
  "src/game/arenaInspectorSources.test.tsx",
  "src/game/career/**/*.test.tsx",
  "src/game/cardConfirmation/**/*.test.ts",
  "src/game/input/**/*.test.tsx",
  "src/game/log/**/*.test.tsx",
  "src/game/noticeSize/**/*.test.tsx",
  "src/game/overlay/choice/optionalActivationCancellation.test.tsx",
  "src/game/overlay/viewer/trashEffectSourceMarks.test.tsx",
  "src/game/perks/**/*.test.tsx",
  "src/game/piece/PermanentDpDeltaHint.test.tsx",
  "src/game/piece/handEffectSourceMarks.test.tsx",
  "src/game/screen/hooks/useBoardMeasurements.test.tsx",
  "src/game/screen/layout/GuestApprovalPanel.test.tsx",
  "src/game/tutorial/**/*.test.tsx",
  "src/home/HomeCareerCard.test.tsx",
  "src/home/useHomeCareer.test.tsx",
  "src/i18n/useCardTranslationState.test.tsx",
  "src/ranked/**/*.test.tsx",
  "src/replays/ReplayPlayer.test.tsx",
  "src/replays/analysis/**/*.test.tsx",
  "src/replays/annotations/**/*.test.tsx",
  "src/replays/comments/**/*.test.tsx",
  "src/screens/LobbyCareerCard.test.tsx",
  "src/screens/cardLanguage/**/*.test.tsx",
  "src/screens/community/**/*.test.tsx",
  "src/screens/deckSimulation/**/*.test.tsx",
  "src/sealed/**/*.test.tsx",
  "src/social/**/*.test.tsx",
  "src/story/**/*.test.tsx",
  "src/tournaments/TournamentLeaderboard.test.tsx",
  "src/tournaments/TournamentReportButton.test.tsx",
];

/** Match the gateway's directory-index behavior for generated public guide pages. */
function strategyGuideDirectories(): Plugin {
  return {
    name: "strategy-guide-directories",
    configureServer(server) {
      server.middlewares.use((request, _response, next) => {
        request.url = request.url?.replace(/^(\/strategy-guides\/(?:[a-z0-9-]+\/)?)(?=\?|$)/, "$1index.html");
        next();
      });
    },
  };
}

function serveLocalCardImages(): Plugin {
  return {
    name: "local-card-images",
    apply: "serve",
    configureServer(server) {
      if (process.env.AEGIS_CARD_IMAGE_ORIGIN) {
        return;
      }
      server.middlewares.use("/assets/card-images", async (request, response, next) => {
        const match = /^\/([\w-]+?)(-Sample)?\.webp(?:\?.*)?$/.exec(request.url ?? "");
        if (!match || (request.method !== "GET" && request.method !== "HEAD")) {
          next();
          return;
        }
        const folder = match[2] ? "" : "clean/";
        const file = new URL(`../../data/card-images/${folder}${match[1]}.webp`, import.meta.url);
        try {
          const image = await readFile(file);
          response.setHeader("Content-Type", "image/webp");
          response.setHeader("Content-Length", image.length);
          response.end(request.method === "HEAD" ? undefined : image);
        } catch (error) {
          if (error instanceof Error && "code" in error && error.code === "ENOENT") {
            next();
            return;
          }
          next(error);
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    strategyGuideDirectories(),
    serveLocalCardImages(),
    motionReferenceAssets(fileURLToPath(new URL("./.motion-reference", import.meta.url)), ["MuhkUzGAeHA"]),
  ],
  resolve: {
    alias: {
      // Scenario tests (test/) render the real client against the real
      // AegisRoom, imported straight from apps/api source — see
      // the scenario test harness. Not reachable from
      // product code, so it never affects the shipped bundle.
      "@aegis-api": fileURLToPath(new URL("../api/src", import.meta.url)),
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  test: {
    projects: [
      { extends: true, test: { name: "jsdom", include: jsdomTests, environment: "jsdom" } },
      { extends: true, test: { name: "default", exclude: [...configDefaults.exclude, "e2e/**", ...jsdomTests] } },
    ],
    exclude: [...configDefaults.exclude, "e2e/**"],
    setupFiles: [
      "./test/scenarioHarness/setupJsdomPolyfills.ts",
      "./test/setupGateExpiry.ts",
      "./test/setupLazyModules.ts",
    ],
    // The scenario harness boots a real in-process websocket server; vitest's
    // default forked-process pool serializes console/log traffic across an IPC
    // boundary and chokes on the non-plain objects Colyseus logs there. Threads
    // share memory instead, sidestepping that boundary entirely.
    pool: "threads",
    // Each scenario file boots its own websocket server + Colyseus room + React
    // render tree and drives it through several seconds of real async traffic.
    // With vitest's default worker count (= CPU count), a full-suite run packs
    // that many of these onto the machine at once; under the resulting CPU
    // contention, already-generous 10s findByRole/waitFor timeouts in the
    // heaviest files (attackPermanent, evade, mobileCore, ...) occasionally get
    // starved past their deadline — flaky only in the full run, never in
    // isolation. Capping concurrency gives each scenario server enough CPU
    // headroom to finish inside its timeout. Keep low-memory gates on the thread
    // pool: forcing `forks` makes Colyseus's non-plain log payloads cross IPC and
    // crash Vitest's serializer. Override only the thread count when RAM is constrained.
    maxWorkers: testMaxThreads,
    fsModuleCache: true,
    server: { deps: { external: [/\/packages\/shared\/(?:dist|src)\//, /\/apps\/api\/src\//] } },
    globalSetup: ["../api/test-support/global-setup.mjs"],
    execArgv: [`--import=${new URL("../api/test-support/ts-loader.mjs", import.meta.url).href}`],
    testTimeout: 20_000,
  },
  server: {
    port: 5173,
    host: true,
    proxy: {
      "/assets/card-images": {
        target: process.env.AEGIS_CARD_IMAGE_ORIGIN ?? "https://aegis-digi.online/assets/card-images",
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/assets\/card-images/, ""),
      },
    },
  },
  css: {
    postcss: {
      plugins: [
        motionPreferenceSelectors({
          attribute: MOTION_ATTRIBUTE,
          reducedValue: MotionMode.REDUCED.value,
          fullValue: MotionMode.FULL.value,
        }),
      ],
    },
    // Lightning CSS adds the vendor prefixes older iOS still needs
    // (-webkit-user-select, -webkit-backdrop-filter). Versions are encoded as
    // major << 16 | minor << 8, matching the browsers color-mix() requires.
    lightningcss: {
      targets: {
        safari: (16 << 16) | (4 << 8),
        ios_saf: (16 << 16) | (4 << 8),
        chrome: 111 << 16,
        android: 111 << 16,
        firefox: 115 << 16,
        samsung: 22 << 16,
      },
    },
  },
  json: {
    stringify: true,
  },
  build: {
    target: "es2022",
    cssMinify: "lightningcss",
    sourcemap: "hidden",
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (
            /node_modules\/(three|@react-three|postprocessing|react-reconciler|react-use-measure|its-fine)\//.test(id)
          ) {
            return "three-vendor";
          }
          if (
            id.includes("node_modules/react") ||
            id.includes("node_modules/react-dom") ||
            id.includes("node_modules/scheduler") ||
            id.includes("node_modules/use-sync-external-store")
          ) {
            return "react-vendor";
          }
          if (id.includes("node_modules/@colyseus/schema")) {
            return "colyseus-schema";
          }
          if (
            id.includes("node_modules/colyseus") ||
            id.includes("node_modules/@colyseus") ||
            id.includes("node_modules/msgpackr")
          ) {
            return "colyseus-sdk";
          }
          if (id.includes("cards.json")) {
            return "cards-data";
          }
          if (id.includes("effects.json")) {
            return "effects-data";
          }
        },
      },
    },
  },
});
