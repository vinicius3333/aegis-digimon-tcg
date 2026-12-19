import { afterEach, expect, it, vi } from "vitest";

const registered = vi.hoisted(() => [] as { name: string; body: (context: { skip: () => never }) => unknown }[]);
const allocatePool = vi.hoisted(() => vi.fn());

vi.mock("pg", () => ({ Pool: allocatePool }));
function prepareRegistration() {
  vi.doMock("vitest", async (original) => ({
    ...(await original<typeof import("vitest")>()),
    it: (name: string, body: (context: { skip: () => never }) => unknown) => registered.push({ name, body }),
  }));
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
  registered.length = 0;
  allocatePool.mockClear();
});

it("registers the unconditional migration registry check without a database URL", async () => {
  prepareRegistration();
  vi.stubEnv("SEALED_TEST_DATABASE_URL", undefined);
  await expect(import("#api/rooms/sealed/sealedMigrationCoexistence.test")).resolves.toBeDefined();
  const registry = registered.find(
    ({ name }) => name === "appends canonical sealed migrations after the complete upstream registry",
  );
  expect(registry).toBeDefined();
  await registry!.body({
    skip: () => {
      throw new Error("Registry must not skip");
    },
  });
  expect(allocatePool).not.toHaveBeenCalled();
});

it("skips every database migration body before allocating a pool when its URL is absent", async () => {
  prepareRegistration();
  vi.stubEnv("SEALED_TEST_DATABASE_URL", undefined);
  await expect(import("#api/rooms/sealed/sealedMigrationCoexistence.test")).resolves.toBeDefined();
  const database = registered.filter(({ name }) => name.startsWith("applies canonical sealed migrations on "));
  expect(database.map(({ name }) => name)).toEqual([
    "applies canonical sealed migrations on a fresh installation",
    "applies canonical sealed migrations on an upstream 056 upgrade",
    "applies canonical sealed migrations on an upstream 057 upgrade",
    "applies canonical sealed migrations on an upstream 060 upgrade",
    "applies canonical sealed migrations on an upstream 063 upgrade",
    "applies canonical sealed migrations on an upstream 066 upgrade",
    "applies canonical sealed migrations on an upstream 073 upgrade",
  ]);
  const skipped = new Error("Skipped before allocation");
  for (const test of database) {
    await expect(
      test.body({
        skip: () => {
          throw skipped;
        },
      }),
    ).rejects.toBe(skipped);
  }
  expect(allocatePool).not.toHaveBeenCalled();
});

it.each(["postgres://postgres@production:5432/aegis", "postgres://postgres@127.0.0.1:55439/another_database", ""])(
  "rejects the provided unsafe migration URL %j before database allocation",
  async (url) => {
    prepareRegistration();
    vi.stubEnv("SEALED_TEST_DATABASE_URL", url);
    await expect(import("#api/rooms/sealed/sealedMigrationCoexistence.test")).rejects.toThrow(
      "Sealed migration tests require isolated loopback Postgres 55439",
    );
    expect(allocatePool).not.toHaveBeenCalled();
  },
);
