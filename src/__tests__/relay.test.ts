import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { connectRelays } from "../relay";
import type { NostrEvent } from "../types";

class MockWebSocket {
  static readonly CONNECTING = 0;
  static readonly OPEN = 1;
  static readonly CLOSING = 2;
  static readonly CLOSED = 3;
  static instances: MockWebSocket[] = [];

  readonly url: string;
  readyState = MockWebSocket.CONNECTING;
  sent: string[] = [];
  onopen: (() => void) | null = null;
  onmessage: ((event: MessageEvent) => void) | null = null;
  onerror: ((event: Event) => void) | null = null;
  onclose: (() => void) | null = null;

  constructor(url: string) {
    this.url = url;
    MockWebSocket.instances.push(this);
  }

  send(payload: string) {
    if (this.readyState !== MockWebSocket.OPEN) throw new Error("socket is not open");
    this.sent.push(payload);
  }

  open() {
    this.readyState = MockWebSocket.OPEN;
    this.onopen?.();
  }

  disconnect() {
    this.readyState = MockWebSocket.CLOSED;
    this.onclose?.();
  }

  close() {
    this.disconnect();
  }
}

const event: NostrEvent = {
  id: "1".repeat(64),
  pubkey: "2".repeat(64),
  created_at: 1,
  kind: 1,
  tags: [],
  content: "queued publication",
  sig: "3".repeat(128),
};

describe("relay connection reliability", () => {
  beforeEach(() => {
    MockWebSocket.instances = [];
    vi.useFakeTimers();
    vi.stubGlobal("WebSocket", MockWebSocket);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("queues a publication until the socket opens", () => {
    const relays = connectRelays([], vi.fn(), undefined, undefined, ["wss://relay.test"]);
    const socket = MockWebSocket.instances[0];

    relays.publish(event);
    expect(socket.sent).toHaveLength(0);

    socket.open();
    expect(socket.sent.map(JSON.parse)).toContainEqual(["EVENT", event]);
    relays.close();
  });

  it("reconnects after an unexpected close and flushes offline publications", () => {
    const relays = connectRelays([], vi.fn(), undefined, undefined, ["wss://relay.test"]);
    const first = MockWebSocket.instances[0];
    first.open();
    first.disconnect();

    relays.publish(event);
    vi.advanceTimersByTime(1000);
    const second = MockWebSocket.instances[1];
    expect(second).toBeDefined();

    second.open();
    expect(second.sent.map(JSON.parse)).toContainEqual(["EVENT", event]);
    relays.close();
  });

  it("does not reconnect after an explicit close", () => {
    const relays = connectRelays([], vi.fn(), undefined, undefined, ["wss://relay.test"]);
    MockWebSocket.instances[0].open();

    relays.close();
    vi.advanceTimersByTime(60000);

    expect(MockWebSocket.instances).toHaveLength(1);
  });
});
