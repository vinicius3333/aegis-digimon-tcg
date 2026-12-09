import { timingSafeEqual } from "node:crypto";
import type { Express, NextFunction, Request, Response } from "express";
import { captureCpuProfile } from "#api/processMetrics/captureCpuProfile";

const CPU_PROFILE_DEFAULT_SECONDS = 30;
const CPU_PROFILE_MAX_SECONDS = 60;

export type DeploymentSlot = "blue" | "red" | "green" | "legacy" | `g-${string}`;

export interface DeploymentRuntimeOptions {
  slot: DeploymentSlot;
  revision: string;
  adminToken: string;
  activeRooms: () => number;
  connectedClients: () => number;
  readiness: () => Promise<boolean>;
  acceptingNewRooms?: boolean;
  canAcceptNewRooms?: () => boolean;
  /**
   * Propagates drain/activate to the slot's other processes.
   *
   * A drain is a statement about the slot, but the admin call lands on whichever process the
   * proxy picked, so without this only that one process would stop accepting rooms while its
   * siblings kept taking new matches into a slot that is being retired. Absent in single-process
   * mode, where the process IS the slot.
   */
  broadcastAcceptingNewRooms?: (accepting: boolean) => void;
}

export interface DeploymentStatus {
  slot: DeploymentSlot;
  revision: string;
  acceptingNewRooms: boolean;
  activeRooms: number;
  connectedClients: number;
}

export interface DeploymentRuntime {
  /** Apply a drain/activate decision that another process of this slot made. */
  applyAcceptingNewRooms: (accepting: boolean) => void;
  health: () => Pick<DeploymentStatus, "slot" | "revision" | "acceptingNewRooms"> & { status: "ok" };
  status: () => DeploymentStatus;
  isAuthorized: (authorization: string | undefined) => boolean;
  isReady: () => Promise<boolean>;
  drain: () => DeploymentStatus;
  activate: () => DeploymentStatus;
  allowMatchmaking: (method: string) => boolean;
}

const DRAIN_ALLOWED_METHODS = new Set(["reconnect", "join", "joinbyid"]);

export function createDeploymentRuntime(options: DeploymentRuntimeOptions): DeploymentRuntime {
  let acceptingNewRooms = options.acceptingNewRooms ?? true;
  const isAccepting = () => acceptingNewRooms && (options.canAcceptNewRooms?.() ?? true);

  const status = (): DeploymentStatus => ({
    slot: options.slot,
    revision: options.revision,
    acceptingNewRooms: isAccepting(),
    activeRooms: options.activeRooms(),
    connectedClients: options.connectedClients(),
  });

  return {
    health: () => ({
      status: "ok",
      slot: options.slot,
      revision: options.revision,
      acceptingNewRooms: isAccepting(),
    }),
    status,
    isAuthorized: (authorization) => bearerMatches(authorization, options.adminToken),
    isReady: options.readiness,
    applyAcceptingNewRooms: (accepting) => {
      acceptingNewRooms = accepting;
    },
    drain: () => {
      acceptingNewRooms = false;
      options.broadcastAcceptingNewRooms?.(false);
      return status();
    },
    activate: () => {
      acceptingNewRooms = true;
      options.broadcastAcceptingNewRooms?.(true);
      return status();
    },
    allowMatchmaking: (method) => isAccepting() || DRAIN_ALLOWED_METHODS.has(method.toLocaleLowerCase()),
  };
}

export function installDeploymentRoutes({ app, runtime }: { app: Express; runtime: DeploymentRuntime }): void {
  app.get("/health", (_request, response) => {
    response.json(runtime.health());
  });

  app.get("/ready", async (_request, response) => {
    let ready = false;
    try {
      ready = await runtime.isReady();
    } catch {
      ready = false;
    }
    const health = runtime.health();
    response.status(ready ? 200 : 503).json({
      status: ready ? "ready" : "not_ready",
      slot: health.slot,
      revision: health.revision,
    });
  });

  app.get("/deployment/status", requireAdmin(runtime), (_request, response) => {
    response.json(runtime.status());
  });

  app.post("/deployment/drain", requireAdmin(runtime), (_request, response) => {
    response.json(runtime.drain());
  });

  app.post("/deployment/activate", requireAdmin(runtime), (_request, response) => {
    response.json(runtime.activate());
  });

  app.post("/deployment/cpu-profile", requireAdmin(runtime), async (request, response) => {
    const requestedSeconds = Number(request.query.seconds);
    const seconds = Number.isFinite(requestedSeconds)
      ? Math.min(CPU_PROFILE_MAX_SECONDS, Math.max(1, requestedSeconds))
      : CPU_PROFILE_DEFAULT_SECONDS;
    const profile = await captureCpuProfile(seconds * 1000);
    if (!profile) {
      response.status(409).json({ error: "A CPU profile is already being captured on this process." });
      return;
    }
    response.json(profile);
  });

  app.use("/matchmake", (request, response, next) => {
    const method = request.path.split("/").filter(Boolean)[0] ?? "";
    if (runtime.allowMatchmaking(method)) {
      next();
      return;
    }
    response.status(503).json({
      code: "AEGIS_DEPLOYMENT_DRAINING",
      error: "This game server is draining; retry on the active slot.",
    });
  });
}

function requireAdmin(runtime: DeploymentRuntime) {
  return (request: Request, response: Response, next: NextFunction): void => {
    if (runtime.isAuthorized(request.header("authorization"))) {
      next();
      return;
    }
    response.sendStatus(401);
  };
}

function bearerMatches(authorization: string | undefined, expectedToken: string): boolean {
  const prefix = "Bearer ";
  if (!authorization?.startsWith(prefix) || expectedToken.length === 0) return false;
  const provided = Buffer.from(authorization.slice(prefix.length));
  const expected = Buffer.from(expectedToken);
  return provided.length === expected.length && timingSafeEqual(provided, expected);
}
