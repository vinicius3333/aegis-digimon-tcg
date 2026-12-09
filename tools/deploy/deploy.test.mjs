import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { FIXED_SLOTS, assertEmptySlot, validateManifest } from "./shared.mjs";
import { assertOverflowCapacity, buildSlotCompose, fixedSlotRotation, restoreComposeEnvironment } from "./deploy.mjs";

const HEALTHY_CAPACITY = { cpuUsage: 0.2, cores: 4, load5: 2, diskFreeBytes: 32 * 1024 ** 3 };

function invokeDeployment(node, args, options) {
  const value = (name) => args[args.indexOf(`--${name}`) + 1];
  const state = value("state");
  const meminfoPath = args.includes("--meminfo") ? value("meminfo") : `${state}/test-meminfo`;
  if (!args.includes("--meminfo")) writeFileSync(meminfoPath, "MemAvailable: 14000000 kB\n");
  const parameters = {
    action: args[1],
    source: value("source"),
    envFile: value("env-file"),
    state,
    revision: value("revision"),
    meminfoPath,
  };
  const samples = JSON.parse(options.env.TEST_CAPACITY_SEQUENCE ?? JSON.stringify([HEALTHY_CAPACITY]));
  const program = `import { controller } from ${JSON.stringify(new URL("./deploy.mjs", import.meta.url).href)}; const samples=${JSON.stringify(samples)}; let index=0; await controller({...${JSON.stringify(parameters)},capacitySampler:async()=>samples[Math.min(index++,samples.length-1)]});`;
  return spawnSync(node, ["--input-type=module", "-e", program], options);
}

test("additional generation capacity requires verifiable host memory and build headroom", () => {
  assert.doesNotThrow(() => assertOverflowCapacity("MemAvailable: 7098368 kB\n"));
  assert.throws(() => assertOverflowCapacity("MemAvailable: 7098367 kB\n"), /requires at least 6932 MiB/);
  assert.doesNotThrow(() => assertOverflowCapacity("MemAvailable: 2097152 kB\n", 2048 * 1024));
  assert.throws(() => assertOverflowCapacity("MemAvailable: 2097151 kB\n", 2048 * 1024), /requires at least 2048 MiB/);
  for (const input of [
    "MemFree: 14000000 kB\n",
    "MemAvailable: -1 kB\n",
    "MemAvailable: 14000000 MB\n",
    "MemAvailable: 99999999999999999999 kB\n",
  ]) {
    assert.throws(() => assertOverflowCapacity(input), /unverifiable/);
  }
});

test("deployer image copies every local runtime module imported by deploy.mjs", () => {
  const deploySource = readFileSync(new URL("./deploy.mjs", import.meta.url), "utf8");
  const dockerfile = readFileSync(new URL("../../docker/Deployer.Dockerfile", import.meta.url), "utf8");
  const localImports = [...deploySource.matchAll(/from\s+["'](\.\/[^"']+)["']/g)].map((match) => match[1]);
  const copiedFiles = new Set(
    [...dockerfile.matchAll(/^COPY\s+(.+?)\s+\.\/$/gm)].flatMap((match) => match[1].split(/\s+/)),
  );

  for (const importPath of localImports) {
    const moduleName = importPath.slice(2);
    assert.ok(
      copiedFiles.has(`tools/deploy/${moduleName}`),
      `Deployer.Dockerfile must copy tools/deploy/${moduleName}`,
    );
  }
});

test("fixed slot infrastructure isolates Redis and advertises exact owning process routes", () => {
  const blue = buildSlotCompose({
    slot: "blue",
    revision: "1111111111111111111111111111111111111111",
    apiEnvironment: restoreComposeEnvironment({
      DATABASE_URL: "unchanged-database",
      DISCORD_CLIENT_SECRET: "literal$$dollar$${variable}",
    }),
    network: "aegis_default",
    state: "/opt/aegis-rollout",
  });
  const red = buildSlotCompose({
    slot: "red",
    revision: "2222222222222222222222222222222222222222",
    apiEnvironment: {},
    network: "aegis_default",
    state: "/opt/aegis-rollout",
  });
  assert.equal(blue.services.api2.environment.AEGIS_PROCESS_PATH, "api/blue/p2");
  assert.notEqual(blue.services.api1.environment.AEGIS_REDIS_URL, red.services.api1.environment.AEGIS_REDIS_URL);
  assert.equal(blue.services.api1.environment.DATABASE_URL, "unchanged-database");
  assert.equal(blue.services.api1.environment.DISCORD_CLIENT_SECRET, "literal$$dollar$${variable}");
  assert.equal(blue.services.api1.environment.AEGIS_LOG_DIR, "/logs");
  assert.equal(blue.services.api1.environment.AEGIS_LOG_MAX_BYTES, "268435456");
  assert.match(blue.services.api1.environment.NODE_OPTIONS, /--max-old-space-size=1100 --max-semi-space-size=32/);
  assert.equal(blue.services.api1.cpus, 3);
  assert.equal(blue.services.api1.cpu_shares, 2048);
  assert.equal(blue.services.redis.cpu_shares, 2048);
  assert.deepEqual(blue.services.api1.volumes, [
    "/opt/aegis-rollout/routing:/deployment:ro",
    "/opt/aegis-rollout/logs:/logs",
  ]);
});

test("the Google API key for public replays reaches every slot API process and Garage is gone", () => {
  const compose = readFileSync(new URL("../../docker-compose.prod.yml", import.meta.url), "utf8");
  assert.match(compose, /^ {4}AEGIS_GOOGLE_API_KEY: \$\{AEGIS_GOOGLE_API_KEY:-\}$/m);
  assert.doesNotMatch(compose, /AEGIS_REPLAY_S3_/);
  const slot = buildSlotCompose({
    slot: "blue",
    revision: "1111111111111111111111111111111111111111",
    apiEnvironment: restoreComposeEnvironment({ AEGIS_GOOGLE_API_KEY: "google-key" }),
    network: "aegis_default",
    state: "/opt/aegis-rollout",
  });
  for (const name of ["api1", "api2", "api3"])
    assert.equal(slot.services[name].environment.AEGIS_GOOGLE_API_KEY, "google-key");
});

test("fixed deployment slots rotate after the active slot and accept transitional g manifests", () => {
  assert.deepEqual(FIXED_SLOTS, ["blue", "red", "green"]);
  assert.deepEqual(fixedSlotRotation("blue"), ["red", "green", "blue"]);
  assert.deepEqual(fixedSlotRotation("red"), ["green", "blue", "red"]);
  assert.deepEqual(fixedSlotRotation("green"), ["blue", "red", "green"]);
  assert.deepEqual(fixedSlotRotation("g-abcdef012345"), FIXED_SLOTS);
  assert.doesNotThrow(() =>
    validateManifest({
      version: 1,
      active: { slot: "g-abcdef012345", revision: "api-sha" },
      draining: [{ slot: "green", revision: "legacy-sha" }],
    }),
  );
});

test("one empty process or unverifiable count cannot authorize stopping a slot", () => {
  const empty = { slot: "blue", acceptingNewRooms: false, activeRooms: 0, connectedClients: 0 };
  assert.throws(() => assertEmptySlot([empty], "blue"));
  assert.throws(() => assertEmptySlot([empty, { ...empty, activeRooms: 1 }, empty], "blue"));
  assert.throws(() => assertEmptySlot([empty, { ...empty, activeRooms: undefined }, empty], "blue"));
  assert.throws(() => assertEmptySlot([empty, { ...empty, acceptingNewRooms: true }, empty], "blue"));
  assert.doesNotThrow(() => assertEmptySlot([empty, empty, empty], "blue"));
  assert.doesNotThrow(() =>
    validateManifest({
      version: 1,
      webRevision: "web-sha",
      active: { slot: "g-abcdef012345", revision: "api-sha" },
      draining: [
        { slot: "green", revision: "legacy-sha" },
        { slot: "g-123456789abc", revision: "older-sha" },
      ],
    }),
  );
  assert.throws(() =>
    validateManifest({ version: 1, active: { slot: "g-../secret", revision: "safe" }, draining: [] }),
  );
  assert.throws(() => validateManifest({ version: 1, active: { slot: "blue", revision: "../secret" }, draining: [] }));
});

test("cleanup command leaves a busy retiring process and manifest intact, and removes only a proven-empty slot", (t) => {
  const root = mkdtempSync(`${tmpdir()}/aegis-controller-`);
  t.after(() => rmSync(root, { recursive: true }));
  mkdirSync(`${root}/bin`);
  mkdirSync(`${root}/state/routing`, { recursive: true });
  mkdirSync(`${root}/state/slots/blue`, { recursive: true });
  mkdirSync(`${root}/state/slots/g-123456789abc`, { recursive: true });
  writeFileSync(`${root}/state/admin-token`, "test-private-token-at-least-32-characters");
  writeFileSync(`${root}/state/slots/blue/compose.json`, "{}");
  writeFileSync(`${root}/state/slots/g-123456789abc/compose.json`, "{}");
  const manifest = {
    version: 1,
    active: { slot: "green", revision: "v2" },
    draining: [
      { slot: "blue", revision: "v1" },
      { slot: "g-123456789abc", revision: "v0" },
    ],
  };
  writeFileSync(`${root}/state/routing/manifest.json`, JSON.stringify(manifest));
  writeFileSync(
    `${root}/bin/docker`,
    `#!/usr/bin/env node\nconst fs=require('node:fs');const args=process.argv.slice(2);fs.appendFileSync(process.env.TEST_DOCKER_LOG,JSON.stringify(args)+'\\n');const dynamic=args.includes('aegis-g-123456789abc');if(args.includes('exec')) console.log(JSON.stringify({slot:dynamic?'g-123456789abc':'blue',revision:dynamic?'v0':'v1',acceptingNewRooms:false,activeRooms:!dynamic&&args.includes('api2')?Number(process.env.TEST_ROOMS):0,connectedClients:0}));\n`,
    { mode: 0o755 },
  );
  const invoke = (rooms) =>
    spawnSync(
      process.execPath,
      [fileURLToPath(new URL("./deploy.mjs", import.meta.url)), "cleanup", "--state", `${root}/state`],
      {
        env: {
          ...process.env,
          PATH: `${root}/bin:${process.env.PATH}`,
          TEST_DOCKER_LOG: `${root}/calls.jsonl`,
          TEST_ROOMS: String(rooms),
        },
        encoding: "utf8",
      },
    );
  const busy = invoke(1);
  assert.equal(busy.status, 1);
  assert.match(busy.stderr, /Cleanup pending.*blue.*leaving it running/);
  const busyCalls = readFileSync(`${root}/calls.jsonl`, "utf8")
    .split("\n")
    .filter(Boolean)
    .map((line) => JSON.parse(line));
  assert.equal(busyCalls.filter((args) => args.includes("down")).length, 1);
  assert.ok(busyCalls.find((args) => args.includes("down")).includes("aegis-g-123456789abc"));
  assert.deepEqual(JSON.parse(readFileSync(`${root}/state/routing/manifest.json`, "utf8")).draining, [
    manifest.draining[0],
  ]);
  const empty = invoke(0);
  assert.equal(empty.status, 0, empty.stderr);
  const calls = readFileSync(`${root}/calls.jsonl`, "utf8")
    .split("\n")
    .filter(Boolean)
    .map((line) => JSON.parse(line));
  assert.equal(calls.filter((args) => args.includes("down")).length, 2);
  assert.ok(calls.some((args) => args.includes("down") && args.includes("aegis-blue")));
  assert.deepEqual(JSON.parse(readFileSync(`${root}/state/routing/manifest.json`, "utf8")).draining, []);
});

test("maintenance preserves busy generations, removes empty ones and respects dry-run and deployment locks", (t) => {
  const root = mkdtempSync(`${tmpdir()}/aegis-maintenance-`);
  t.after(() => rmSync(root, { recursive: true }));
  for (const directory of ["bin", "state/routing", "state/assets"])
    mkdirSync(`${root}/${directory}`, { recursive: true });
  writeFileSync(`${root}/state/admin-token`, "test-private-token-at-least-32-characters");
  const manifest = {
    version: 1,
    active: { slot: "green", revision: "live" },
    draining: [
      { slot: "blue", revision: "busy" },
      { slot: "red", revision: "empty" },
    ],
  };
  for (const { slot, revision } of [manifest.active, ...manifest.draining]) {
    mkdirSync(`${root}/state/slots/${slot}`, { recursive: true });
    mkdirSync(`${root}/state/releases/${revision}/web/assets`, { recursive: true });
    writeFileSync(
      `${root}/state/slots/${slot}/compose.json`,
      JSON.stringify({
        services: Object.fromEntries(
          [1, 2, 3].map((index) => [`api${index}`, { environment: { AEGIS_REVISION: revision } }]),
        ),
      }),
    );
  }
  writeFileSync(`${root}/state/routing/manifest.json`, JSON.stringify(manifest));
  writeFileSync(
    `${root}/bin/docker`,
    `#!/usr/bin/env node
const fs=require('node:fs');const args=process.argv.slice(2);fs.appendFileSync(process.env.TEST_DOCKER_LOG,JSON.stringify(args)+'\\n');
if(args.includes('exec')){const slot=args.includes('aegis-blue')?'blue':'red';console.log(JSON.stringify({slot,acceptingNewRooms:false,activeRooms:slot==='blue'?1:0,connectedClients:0}));}
`,
    { mode: 0o755 },
  );
  const invoke = (...extra) =>
    spawnSync(
      process.execPath,
      [fileURLToPath(new URL("./deploy.mjs", import.meta.url)), "maintenance", "--state", `${root}/state`, ...extra],
      {
        env: { ...process.env, PATH: `${root}/bin:${process.env.PATH}`, TEST_DOCKER_LOG: `${root}/calls.jsonl` },
        encoding: "utf8",
      },
    );
  const preview = invoke("--dry-run");
  assert.equal(preview.status, 0, preview.stderr);
  assert.match(preview.stdout, /would remove verified-empty/);
  assert.deepEqual(JSON.parse(readFileSync(`${root}/state/routing/manifest.json`, "utf8")), manifest);
  assert.equal(readFileSync(`${root}/calls.jsonl`, "utf8").includes('"down"'), false);
  const actual = invoke();
  assert.equal(actual.status, 0, actual.stderr);
  assert.match(actual.stdout, /Maintenance retained.*blue/);
  assert.equal(existsSync(`${root}/state/slots/red`), false);
  assert.ok(existsSync(`${root}/state/slots/blue`));
  assert.deepEqual(JSON.parse(readFileSync(`${root}/state/routing/manifest.json`, "utf8")).draining, [
    manifest.draining[0],
  ]);
  mkdirSync(`${root}/state/deploy.lock`);
  writeFileSync(`${root}/state/deploy.lock/owner.json`, "owner");
  const calls = readFileSync(`${root}/calls.jsonl`, "utf8");
  const locked = invoke();
  assert.equal(locked.status, 0, locked.stderr);
  assert.match(locked.stdout, /Maintenance skipped/);
  assert.equal(readFileSync(`${root}/calls.jsonl`, "utf8"), calls);
  assert.equal(readFileSync(`${root}/state/deploy.lock/owner.json`, "utf8"), "owner");
});

test("status inspects orphans read-only and cleanup recovers only verifiable empty partial slots", (t) => {
  const root = mkdtempSync(`${tmpdir()}/aegis-orphan-cleanup-`);
  t.after(() => rmSync(root, { recursive: true }));
  mkdirSync(`${root}/bin`);
  mkdirSync(`${root}/state/routing`, { recursive: true });
  for (const slot of ["blue", "red", "green", "g-aaaaaaaaaaaa", "g-bbbbbbbbbbbb"])
    mkdirSync(`${root}/state/slots/${slot}`, { recursive: true });
  writeFileSync(`${root}/state/admin-token`, "test-private-token-at-least-32-characters");
  for (const slot of ["blue", "red", "green", "g-bbbbbbbbbbbb"])
    writeFileSync(`${root}/state/slots/${slot}/compose.json`, "{}");
  const manifest = { version: 1, active: { slot: "blue", revision: "active" }, draining: [] };
  writeFileSync(`${root}/state/routing/manifest.json`, JSON.stringify(manifest));
  writeFileSync(
    `${root}/bin/docker`,
    `#!/usr/bin/env node
const fs=require('node:fs');const args=process.argv.slice(2);fs.appendFileSync(process.env.TEST_DOCKER_LOG,JSON.stringify(args)+'\\n');
const project=args[args.indexOf('-p')+1]||'';const slot=project.slice('aegis-'.length);
if(args.includes('ps')){const rows=slot==='red'?[{Service:'api1',State:'running'}]:slot==='green'?[{Service:'api1',State:'running'},{Service:'api2',State:'exited'}]:slot==='g-bbbbbbbbbbbb'?[{Service:'api1',State:'restarting'}]:slot==='blue'?[{Service:'api1',State:'running'},{Service:'api2',State:'running'},{Service:'api3',State:'running'}]:[];console.log(JSON.stringify(rows));}
if(args.includes('exec')){const service=args[args.indexOf('exec')+2];const script=args[args.indexOf('-e')+1]||'';const accepting=script.includes('/deployment/activate');console.log(JSON.stringify({slot,revision:'test',acceptingNewRooms:accepting,activeRooms:slot==='red'?1:0,connectedClients:0}));}
`,
    { mode: 0o755 },
  );
  const invoke = (action) =>
    spawnSync(
      process.execPath,
      [fileURLToPath(new URL("./deploy.mjs", import.meta.url)), action, "--state", `${root}/state`],
      {
        env: {
          ...process.env,
          PATH: `${root}/bin:${process.env.PATH}`,
          TEST_DOCKER_LOG: `${root}/calls.jsonl`,
        },
        encoding: "utf8",
      },
    );

  const status = invoke("status");
  assert.equal(status.status, 0, status.stderr);
  const report = JSON.parse(status.stdout);
  assert.deepEqual(
    report.orphans.map(({ slot, state }) => [slot, state]),
    [
      ["g-aaaaaaaaaaaa", "unverifiable"],
      ["g-bbbbbbbbbbbb", "not-proven-empty"],
      ["green", "verified-empty"],
      ["red", "not-proven-empty"],
    ],
  );
  const statusCalls = readFileSync(`${root}/calls.jsonl`, "utf8")
    .split("\n")
    .filter(Boolean)
    .map((line) => JSON.parse(line));
  assert.equal(
    statusCalls.some((args) => args.includes("down") || args.some((arg) => String(arg).includes("/drain"))),
    false,
  );
  assert.deepEqual(JSON.parse(readFileSync(`${root}/state/routing/manifest.json`, "utf8")), manifest);

  const cleanup = invoke("cleanup");
  assert.equal(cleanup.status, 1);
  assert.match(cleanup.stderr, /Cleanup pending.*g-aaaaaaaaaaaa.*g-bbbbbbbbbbbb.*red/);
  assert.equal(existsSync(`${root}/state/slots/blue`), true);
  assert.equal(existsSync(`${root}/state/slots/red`), true);
  assert.equal(existsSync(`${root}/state/slots/green`), false);
  assert.equal(existsSync(`${root}/state/slots/g-aaaaaaaaaaaa`), true);
  assert.equal(existsSync(`${root}/state/slots/g-bbbbbbbbbbbb`), true);
  const allCalls = readFileSync(`${root}/calls.jsonl`, "utf8")
    .split("\n")
    .filter(Boolean)
    .map((line) => JSON.parse(line));
  const downCalls = allCalls.filter((args) => args.includes("down"));
  assert.equal(downCalls.length, 1);
  assert.ok(downCalls[0].includes("aegis-green"));
  assert.ok(
    allCalls.some(
      (args) =>
        args.includes("aegis-green") &&
        args.includes("-e") &&
        args[args.indexOf("-e") + 1].includes("/deployment/drain"),
    ),
  );
  assert.equal(
    allCalls.some((args) => args.includes("down") && args.includes("aegis-blue")),
    false,
  );
  assert.deepEqual(JSON.parse(readFileSync(`${root}/state/routing/manifest.json`, "utf8")), manifest);
});

test("deploy migrates a legacy generation into a fixed slot and retains its live owner", (t) => {
  const root = mkdtempSync(`${tmpdir()}/aegis-fixed-migration-`);
  t.after(() => rmSync(root, { recursive: true }));
  mkdirSync(`${root}/bin`);
  mkdirSync(`${root}/source`, { recursive: true });
  writeFileSync(`${root}/source/.env`, "");
  mkdirSync(`${root}/state/routing`, { recursive: true });
  mkdirSync(`${root}/state/slots/g-123456789abc`, { recursive: true });
  mkdirSync(`${root}/state/slots/blue`, { recursive: true });
  writeFileSync(`${root}/state/admin-token`, "test-private-token-at-least-32-characters");
  writeFileSync(`${root}/state/slots/g-123456789abc/compose.json`, "{}");
  writeFileSync(`${root}/state/slots/blue/compose.json`, "{}");
  writeFileSync(
    `${root}/state/routing/manifest.json`,
    JSON.stringify({
      version: 1,
      capabilities: { liveRoomHandoff: true },
      active: { slot: "g-123456789abc", revision: "old-api" },
      draining: [{ slot: "blue", revision: "retiring-blue" }],
    }),
  );
  writeFileSync(
    `${root}/bin/docker`,
    `#!/usr/bin/env node
const fs=require('node:fs');const args=process.argv.slice(2);fs.appendFileSync(process.env.TEST_DOCKER_LOG,JSON.stringify(args)+'\\n');
if(args.includes('config')) console.log(JSON.stringify({services:{api:{environment:{AEGIS_API_URL:'https://aegis.test'}}},networks:{default:{name:'aegis_default'}}}));
if(args[0]==='create') console.log('web-extractor');
if(args[0]==='cp'){const destination=args.at(-1);fs.mkdirSync(destination+'/assets',{recursive:true});fs.writeFileSync(destination+'/index.html','new web');fs.writeFileSync(destination+'/assets/app.js','asset');}
if(args.includes('exec')){const script=args[args.indexOf('-e')+1]||'';if(script.includes('/deployment/status')||script.includes('/deployment/activate')||script.includes('/deployment/drain')){const slot=args[args.indexOf('-p')+1].slice('aegis-'.length);const manifest=JSON.parse(fs.readFileSync(process.env.TEST_STATE+'/routing/manifest.json','utf8'));const accepting=script.includes('/deployment/activate')?true:script.includes('/deployment/drain')?false:manifest.active.slot===slot;const legacy=slot.startsWith('g-');const busy=legacy||slot==='blue';const slotRevision=legacy?'old-api':slot==='blue'?'retiring-blue':'4444444444444444444444444444444444444444';console.log(JSON.stringify({slot,revision:slotRevision,acceptingNewRooms:accepting,activeRooms:busy?1:0,connectedClients:busy?2:0}));}}
`,
    { mode: 0o755 },
  );

  const revision = "4444444444444444444444444444444444444444";
  const result = invokeDeployment(
    process.execPath,
    [
      fileURLToPath(new URL("./deploy.mjs", import.meta.url)),
      "deploy",
      "--source",
      `${root}/source`,
      "--env-file",
      `${root}/source/.env`,
      "--state",
      `${root}/state`,
      "--revision",
      revision,
    ],
    {
      env: {
        ...process.env,
        PATH: `${root}/bin:${process.env.PATH}`,
        TEST_DOCKER_LOG: `${root}/calls.jsonl`,
        TEST_STATE: `${root}/state`,
      },
      encoding: "utf8",
    },
  );

  assert.equal(result.status, 0, result.stderr);
  const manifest = JSON.parse(readFileSync(`${root}/state/routing/manifest.json`, "utf8"));
  assert.deepEqual(manifest, {
    version: 1,
    webRevision: revision,
    active: { slot: "red", revision },
    draining: [
      { slot: "g-123456789abc", revision: "old-api" },
      { slot: "blue", revision: "retiring-blue" },
    ],
  });
  assert.equal(readFileSync(`${root}/state/slots/g-123456789abc/compose.json`, "utf8"), "{}");
  assert.equal(readFileSync(`${root}/state/slots/blue/compose.json`, "utf8"), "{}");
  const calls = readFileSync(`${root}/calls.jsonl`, "utf8")
    .split("\n")
    .filter(Boolean)
    .map((line) => JSON.parse(line));
  assert.equal(
    calls.some((args) => args.includes("down")),
    false,
  );
});

test("deploy-web atomically publishes static content without touching API slots", (t) => {
  const root = mkdtempSync(`${tmpdir()}/aegis-web-controller-`);
  t.after(() => rmSync(root, { recursive: true }));
  mkdirSync(`${root}/bin`);
  mkdirSync(`${root}/source`, { recursive: true });
  writeFileSync(`${root}/source/.env`, "");
  mkdirSync(`${root}/state/routing`, { recursive: true });
  writeFileSync(
    `${root}/state/routing/manifest.json`,
    JSON.stringify({
      version: 1,
      capabilities: { liveRoomHandoff: true },
      active: { slot: "blue", revision: "old-api" },
      draining: [],
    }),
  );
  writeFileSync(
    `${root}/bin/docker`,
    `#!/usr/bin/env node
const fs=require('node:fs');const args=process.argv.slice(2);fs.appendFileSync(process.env.TEST_DOCKER_LOG,JSON.stringify(args)+'\\n');
if(args.includes('config')) console.log(JSON.stringify({services:{api:{environment:{AEGIS_API_URL:'https://aegis.test'}}}}));
if(args[0]==='create') console.log('static-extractor');
if(args[0]==='cp'){const destination=args.at(-1);fs.mkdirSync(destination+'/assets',{recursive:true});fs.writeFileSync(destination+'/index.html','new web');fs.writeFileSync(destination+'/assets/index.js','asset');fs.writeFileSync(destination+'/assets/index.js.map','map');}
`,
    { mode: 0o755 },
  );
  const revision = "3333333333333333333333333333333333333333";
  const result = invokeDeployment(
    process.execPath,
    [
      fileURLToPath(new URL("./deploy.mjs", import.meta.url)),
      "deploy-web",
      "--source",
      `${root}/source`,
      "--env-file",
      `${root}/source/.env`,
      "--state",
      `${root}/state`,
      "--revision",
      revision,
    ],
    {
      env: { ...process.env, PATH: `${root}/bin:${process.env.PATH}`, TEST_DOCKER_LOG: `${root}/calls.jsonl` },
      encoding: "utf8",
    },
  );
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(readFileSync(`${root}/state/routing/manifest.json`, "utf8")), {
    version: 1,
    webRevision: revision,
    active: { slot: "blue", revision: "old-api" },
    draining: [],
  });
  assert.equal(readFileSync(`${root}/state/releases/${revision}/web/index.html`, "utf8"), "new web");
  assert.equal(readFileSync(`${root}/state/sourcemaps/${revision}/assets/index.js.map`, "utf8"), "map");
  assert.equal(existsSync(`${root}/state/releases/${revision}/web/assets/index.js.map`), false);
  assert.equal(existsSync(`${root}/state/assets/index.js.map`), false);
  assert.equal(readFileSync(`${root}/state/assets/index.js`, "utf8"), "asset");
  const calls = readFileSync(`${root}/calls.jsonl`, "utf8")
    .trim()
    .split("\n")
    .map((line) => JSON.parse(line));
  assert.equal(
    calls.some((args) => args.includes("up") || args.includes("down") || args.includes("exec")),
    false,
  );
});

test("deploy adds an isolated generation when every fixed slot owns rooms", (t) => {
  const root = mkdtempSync(`${tmpdir()}/aegis-overflow-`);
  t.after(() => rmSync(root, { recursive: true }));
  mkdirSync(`${root}/bin`);
  mkdirSync(`${root}/source`);
  writeFileSync(`${root}/source/.env`, "");
  mkdirSync(`${root}/state/routing`, { recursive: true });
  writeFileSync(`${root}/state/admin-token`, "test-private-token-at-least-32-characters");
  const before = {
    version: 1,
    webRevision: "old-blue",
    active: { slot: "blue", revision: "old-blue" },
    draining: [
      { slot: "red", revision: "old-red" },
      { slot: "green", revision: "old-green" },
    ],
  };
  writeFileSync(`${root}/state/routing/manifest.json`, JSON.stringify(before));
  for (const slot of FIXED_SLOTS) {
    mkdirSync(`${root}/state/slots/${slot}`, { recursive: true });
    writeFileSync(`${root}/state/slots/${slot}/compose.json`, "{}");
  }
  writeFileSync(`${root}/meminfo`, "MemAvailable: 14000000 kB\n");
  writeFileSync(
    `${root}/bin/docker`,
    `#!/usr/bin/env node
const fs=require('node:fs');const args=process.argv.slice(2);fs.appendFileSync(process.env.TEST_DOCKER_LOG,JSON.stringify(args)+'\\n');
if(args.includes('config'))console.log(JSON.stringify({services:{api:{environment:{AEGIS_API_URL:'https://aegis.test'}}},networks:{default:{name:'aegis_default'}}}));
if(args[0]==='create')console.log('web-extractor');
if(args[0]==='cp'){const dest=args.at(-1);fs.mkdirSync(dest+'/assets',{recursive:true});fs.writeFileSync(dest+'/index.html','new web');}
if(args.includes('exec')){const script=args[args.indexOf('-e')+1]||'';if(script.includes('/deployment/')){const slot=args[args.indexOf('-p')+1].slice(6);const manifest=JSON.parse(fs.readFileSync(process.env.TEST_STATE+'/routing/manifest.json','utf8'));const old=['blue','red','green'].includes(slot);const accepting=script.includes('/deployment/activate')?true:script.includes('/deployment/drain')?false:manifest.active.slot===slot;console.log(JSON.stringify({slot,revision:old?'old-'+slot:'new-revision',acceptingNewRooms:accepting,activeRooms:old?1:0,connectedClients:old?1:0}));}}
`,
    { mode: 0o755 },
  );
  const invoke = (capacities = [HEALTHY_CAPACITY]) =>
    invokeDeployment(
      process.execPath,
      [
        fileURLToPath(new URL("./deploy.mjs", import.meta.url)),
        "deploy",
        "--source",
        `${root}/source`,
        "--env-file",
        `${root}/source/.env`,
        "--state",
        `${root}/state`,
        "--revision",
        "new-revision",
        "--meminfo",
        `${root}/meminfo`,
      ],
      {
        env: {
          ...process.env,
          PATH: `${root}/bin:${process.env.PATH}`,
          TEST_STATE: `${root}/state`,
          TEST_CAPACITY_SEQUENCE: JSON.stringify(capacities),
          TEST_DOCKER_LOG: `${root}/calls.jsonl`,
        },
        encoding: "utf8",
      },
    );
  for (const meminfo of ["MemAvailable: 1000 kB\n", "MemFree: 14000000 kB\n"]) {
    writeFileSync(`${root}/meminfo`, meminfo);
    const rejected = invoke();
    assert.equal(rejected.status, 1);
    assert.match(rejected.stderr, /requires at least|unverifiable/);
    assert.deepEqual(JSON.parse(readFileSync(`${root}/state/routing/manifest.json`, "utf8")), before);
    const rejectedCalls = readFileSync(`${root}/calls.jsonl`, "utf8").trim().split("\n").map(JSON.parse);
    assert.equal(
      rejectedCalls.some((args) => args.includes("build") || args.includes("up") || args.includes("down")),
      false,
    );
  }
  writeFileSync(`${root}/meminfo`, "MemAvailable: 14000000 kB\n");
  for (const capacity of [
    { ...HEALTHY_CAPACITY, cpuUsage: 0.9 },
    { ...HEALTHY_CAPACITY, diskFreeBytes: 14 * 1024 ** 3 },
  ]) {
    const rejected = invoke([capacity]);
    assert.equal(rejected.status, 1);
    assert.match(rejected.stderr, /CPU is busy|free disk/);
    assert.deepEqual(JSON.parse(readFileSync(`${root}/state/routing/manifest.json`, "utf8")), before);
  }
  const changedCapacity = invoke([HEALTHY_CAPACITY, { ...HEALTHY_CAPACITY, diskFreeBytes: 9 * 1024 ** 3 }]);
  assert.equal(changedCapacity.status, 1);
  assert.match(changedCapacity.stderr, /free disk before-start/);
  assert.deepEqual(JSON.parse(readFileSync(`${root}/state/routing/manifest.json`, "utf8")), before);
  assert.equal(
    readFileSync(`${root}/calls.jsonl`, "utf8")
      .trim()
      .split("\n")
      .map(JSON.parse)
      .some((args) => args.includes("up")),
    false,
  );
  const result = invoke([
    { ...HEALTHY_CAPACITY, cpuUsage: 0.95, load5: 13.95 },
    { ...HEALTHY_CAPACITY, cpuUsage: 0.65, load5: 13.95 },
    HEALTHY_CAPACITY,
  ]);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /resampling \(1\/6\)/);
  const after = JSON.parse(readFileSync(`${root}/state/routing/manifest.json`, "utf8"));
  assert.match(after.active.slot, /^g-[a-f0-9]{12}$/);
  assert.equal(after.active.revision, "new-revision");
  assert.equal(after.webRevision, "new-revision");
  assert.deepEqual(after.draining, [before.active, ...before.draining]);
  const generation = JSON.parse(readFileSync(`${root}/state/slots/${after.active.slot}/compose.json`, "utf8"));
  assert.equal(generation.services.api1.environment.AEGIS_PROCESS_PATH, `api/${after.active.slot}/p1`);
  assert.equal(generation.services.api1.environment.AEGIS_REDIS_URL, `redis://aegis-${after.active.slot}-redis:6379`);
  for (const slot of FIXED_SLOTS) assert.equal(readFileSync(`${root}/state/slots/${slot}/compose.json`, "utf8"), "{}");
  const calls = () => readFileSync(`${root}/calls.jsonl`, "utf8").trim().split("\n").map(JSON.parse);
  assert.equal(
    calls().some((args) => args.includes("down")),
    false,
  );
  assert.equal(calls().filter((args) => args.includes("up")).length, 1);
  assert.equal(invoke().status, 0);
  assert.equal(
    calls().filter((args) => args.includes("up")).length,
    1,
    "same active revision must not create another generation",
  );
  assert.equal(
    calls().some((args) => args.includes("aegis-gateway")),
    false,
  );
});
