import { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";

const SOCKET_URL =
  import.meta.env.VITE_SOCKET_URL || "https://smart-backend-d003.onrender.com";

export function useSocket({ token, onEvent }) {
  const socketRef = useRef(null);
  const onEventRef = useRef(onEvent);
  const [connected, setConnected] = useState(false);

  // Keep callback fresh without reconnecting
  useEffect(() => {
    onEventRef.current = onEvent;
  }, [onEvent]);

  useEffect(() => {
    if (!token) return;

    const socket = io(SOCKET_URL, {
      path: "/socket.io",
      transports: ["websocket", "polling"],
      auth: { token: `Bearer ${token}` },
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 2000,
    });

    socketRef.current = socket;

    socket.on("connect", () => setConnected(true));
    socket.on("disconnect", () => setConnected(false));
    socket.on("connect_error", () => setConnected(false));

    // Contract §12 events — forwarded to handler
    const EVENTS = [
      "notification:new",
      "payment:new",
      "payment:approved",
      "promotion:submitted",
      "announcement:new",
      "report:new",
    ];

    EVENTS.forEach((ev) => {
      socket.on(ev, (payload) => {
        onEventRef.current?.(ev, payload);
      });
    });

    return () => {
      socket.off();
      socket.disconnect();
      socketRef.current = null;
    };
  }, [token]);

  return { socket: socketRef.current, connected };
}