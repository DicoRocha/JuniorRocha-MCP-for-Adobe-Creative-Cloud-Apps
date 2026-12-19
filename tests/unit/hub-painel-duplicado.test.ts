import { describe, it, expect, afterEach } from "vitest";
import { WebSocket } from "ws";
import { WsHub, DISCONNECT_GRACE_MS } from "../../src/core/ws-hub.js";

/**
 * 16/12/2026: in After Effects the visible panel and its background copy both connected as "cep"; each hello
 * replaced the other, the link flapped every 2.5 s and save/open lost their answers (115 s timeouts).
 */
describe("Hub: a second copy of a panel does not kick out the working one", () => {
  const hubs: WsHub[] = [];
  const sockets: WebSocket[] = [];
  afterEach(async () => {
    for (const s of sockets.splice(0)) s.terminate();
    for (const h of hubs.splice(0)) await h.stop();
  });

  type Conn = { ws: WebSocket; messages: Array<Record<string, unknown>>; closeCode: Promise<number>; acked: Promise<boolean> };

  /** A panel that answers each command after `delayMs` (never, with -1). autoPong false = a dead incumbent. */
  function panel(port: number, app: string, delayMs: number, opts: { autoPong?: boolean } = {}): Conn {
    const ws = new WebSocket(`ws://127.0.0.1:${port}/plugin`, { autoPong: opts.autoPong ?? true });
    sockets.push(ws);
    const messages: Array<Record<string, unknown>> = [];
    let ackResolve: (v: boolean) => void = () => undefined;
    const acked = new Promise<boolean>((r) => (ackResolve = r));
    const closeCode = new Promise<number>((r) => ws.on("close", (code) => r(code)));
    ws.on("open", () => ws.send(JSON.stringify({ type: "hello", app, bridgeType: "cep", appVersion: "27.0", pluginVersion: "1.4.29", capabilities: [] })));
    ws.on("message", (raw) => {
      const msg = JSON.parse(raw.toString());
      messages.push(msg);
      if (msg.type === "hello_ack") ackResolve(true);
      if (msg.type === "duplicate") ackResolve(false);
      if (msg.type === "command" && delayMs >= 0) {
        setTimeout(() => ws.send(JSON.stringify({ type: "response", id: msg.id, app, bridgeType: "cep", ok: true, data: { by: "first" } })), delayMs);
      }
    });
    return { ws, messages, closeCode, acked };
  }

  const cmd = (id: string, action = "ae.project.manage") => ({ type: "command" as const, id, app: "after-effects" as never, action, params: {}, options: {} });

  it("keeps the live connection and asks the newcomer to wait (code 4009)", async () => {
    const hub = new WsHub({ port: 0 });
    hubs.push(hub);
    await hub.start();
    const first = panel(hub.getPort(), "after-effects", 10);
    expect(await first.acked).toBe(true);
    const second = panel(hub.getPort(), "after-effects", 10);
    expect(await second.acked).toBe(false);
    expect(await second.closeCode).toBe(4009);
    expect(first.ws.readyState).toBe(WebSocket.OPEN);
    const res = await hub.sendCommand(cmd("c1"), 3000);
    expect(res.ok).toBe(true);
    const rej = hub.getDuplicateRejections();
    expect(rej[0]).toMatchObject({ app: "after-effects", bridgeType: "cep", count: 1 });
  });

  it("does not interrupt a command in flight on the working connection", async () => {
    const hub = new WsHub({ port: 0 });
    hubs.push(hub);
    await hub.start();
    const first = panel(hub.getPort(), "after-effects", 400);
    await first.acked;
    const running = hub.sendCommand(cmd("save1"), 5000);
    await new Promise((r) => setTimeout(r, 50));
    const second = panel(hub.getPort(), "after-effects", 10);
    expect(await second.acked).toBe(false);
    expect((await running).ok).toBe(true);
  });

  it("replaces a connection that no longer answers pings (app restarted, socket left behind)", async () => {
    const hub = new WsHub({ port: 0 });
    hubs.push(hub);
    await hub.start();
    const dead = panel(hub.getPort(), "after-effects", -1, { autoPong: false });
    await dead.acked;
    const fresh = panel(hub.getPort(), "after-effects", 10);
    expect(await fresh.acked).toBe(true);
    const res = await hub.sendCommand(cmd("c2"), 3000);
    expect(res.ok).toBe(true);
  });

  it("fails a command soon after its connection drops instead of waiting out the whole timeout", async () => {
    const hub = new WsHub({ port: 0 });
    hubs.push(hub);
    await hub.start();
    const first = panel(hub.getPort(), "after-effects", -1);
    await first.acked;
    const t0 = Date.now();
    const p = hub.sendCommand(cmd("lost1"), 120000).then(
      () => "ok",
      (e: { code?: string }) => e.code
    );
    await new Promise((r) => setTimeout(r, 100));
    first.ws.terminate();
    expect(await p).toBe("BRIDGE_DISCONNECTED");
    const took = Date.now() - t0;
    expect(took).toBeGreaterThanOrEqual(DISCONNECT_GRACE_MS - 500);
    expect(took).toBeLessThan(DISCONNECT_GRACE_MS + 5000);
  }, 30000);

  it("accepts the answer when it arrives on the panel's new connection", async () => {
    const hub = new WsHub({ port: 0 });
    hubs.push(hub);
    await hub.start();
    const first = panel(hub.getPort(), "after-effects", -1);
    await first.acked;
    const p = hub.sendCommand(cmd("late1"), 60000);
    await new Promise((r) => setTimeout(r, 100));
    first.ws.terminate();
    await new Promise((r) => setTimeout(r, 200));
    const again = panel(hub.getPort(), "after-effects", -1);
    await again.acked;
    again.ws.send(JSON.stringify({ type: "response", id: "late1", app: "after-effects", bridgeType: "cep", ok: true, data: { saved: true } }));
    const res = await p;
    expect(res.ok).toBe(true);
  });
});
