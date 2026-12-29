import { useEffect } from "react";
import { socket } from "../services/Socket";

// `handler` should be stable (useCallback), or it is attached again on every render
export const useSocketEvent = (event, handler) => {
  useEffect(() => {
    socket.on(event, handler);
    return () => socket.off(event, handler);
  }, [event, handler]);
};
