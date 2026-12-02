import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { getWebSocketUrl } from "../api/config";

const RECONNECT_DELAY_MS = 2000;

export function useWebSocket() {
  const queryClient = useQueryClient();

  useEffect(() => {
    let socket: WebSocket | undefined;
    let refreshOnConnect = false;

    function handleMessage(event: MessageEvent) {
      if (typeof event.data !== "string") return;

      let message: unknown;
      try {
        message = JSON.parse(event.data);
      } catch {
        return;
      }
      if (!message || typeof message !== "object" || !("type" in message)) return;

      switch (message.type) {
        case "booking.created":
        case "booking.cancelled":
          void queryClient.invalidateQueries({ queryKey: ["my-bookings"] });
          void queryClient.invalidateQueries({ queryKey: ["room-bookings"] });
          void queryClient.invalidateQueries({ queryKey: ["rooms"] });
          break;
        case "room.availability_changed":
          void queryClient.invalidateQueries({ queryKey: ["rooms"] });
          break;
        case "data.reset":
          void queryClient.invalidateQueries();
          break;
      }
    }

    function connect() {
      try {
        socket = new WebSocket(getWebSocketUrl());
      } catch (error) {
        console.warn("Invalid WebSocket URL", error);
        return;
      }

      socket.onmessage = handleMessage;
      socket.onopen = () => {
        if (refreshOnConnect) void queryClient.invalidateQueries();
      };
      socket.onclose = () => {
        refreshOnConnect = true;
        timer = window.setTimeout(connect, RECONNECT_DELAY_MS);
      };
    }

    // Let React Strict Mode discard its first effect before opening a connection.
    let timer = window.setTimeout(connect, 0);

    return () => {
      window.clearTimeout(timer);
      if (!socket) return;

      socket.onclose = null;
      socket.onopen = null;
      socket.onmessage = null;
      socket.close();
    };
  }, [queryClient]);
}
