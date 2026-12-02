import { cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useWebSocket } from "./useWebSocket";

const queryClient = vi.hoisted(() => ({ invalidateQueries: vi.fn() }));
vi.mock("@tanstack/react-query", () => ({ useQueryClient: () => queryClient }));

class MockWebSocket {
  static instances: MockWebSocket[] = [];
  readonly url: string;
  onmessage: ((event: MessageEvent<string>) => void) | null = null;
  onopen: (() => void) | null = null;
  onclose: (() => void) | null = null;
  close = vi.fn();

  constructor(url: string) {
    this.url = url;
    MockWebSocket.instances.push(this);
  }

  receive(data: string) {
    this.onmessage?.(new MessageEvent("message", { data }));
  }
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("WebSocket", MockWebSocket);
  vi.stubEnv("VITE_API_URL", "");
  vi.stubEnv("VITE_WS_URL", "");
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.useRealTimers();
  queryClient.invalidateQueries.mockClear();
  MockWebSocket.instances.length = 0;
});

describe("useWebSocket", () => {
  it("uses the same origin and invalidates booking queries for valid messages", () => {
    renderHook(useWebSocket);
    vi.runOnlyPendingTimers();
    const [socket] = MockWebSocket.instances;
    expect(socket.url).toBe(`ws://${window.location.host}/api/v1/ws`);

    socket.receive("invalid JSON");
    socket.receive("null");
    expect(queryClient.invalidateQueries).not.toHaveBeenCalled();

    socket.receive(JSON.stringify({ type: "booking.created" }));
    expect(queryClient.invalidateQueries).toHaveBeenCalledTimes(3);
    for (const key of ["my-bookings", "room-bookings", "rooms"]) {
      expect(queryClient.invalidateQueries).toHaveBeenCalledWith({ queryKey: [key] });
    }
  });

  it("honors the URL override, refreshes after reconnect and stops on unmount", () => {
    vi.stubEnv("VITE_WS_URL", "wss://example.test/socket");
    const { unmount } = renderHook(useWebSocket);
    vi.runOnlyPendingTimers();
    const [first] = MockWebSocket.instances;
    expect(first.url).toBe("wss://example.test/socket");

    first.onclose?.();
    vi.runOnlyPendingTimers();
    const second = MockWebSocket.instances[1];
    expect(second.url).toBe(first.url);
    second.onopen?.();
    expect(queryClient.invalidateQueries).toHaveBeenCalledWith();

    unmount();
    expect(second.close).toHaveBeenCalledOnce();
    expect(second.onclose).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("derives a secure WebSocket URL from an HTTPS API override", () => {
    vi.stubEnv("VITE_API_URL", "https://api.example.test/api/v1/");
    renderHook(useWebSocket);
    vi.runOnlyPendingTimers();
    expect(MockWebSocket.instances[0].url).toBe("wss://api.example.test/api/v1/ws");
  });
});
