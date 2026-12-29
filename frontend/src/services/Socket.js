import { io } from "socket.io-client";

// AppContext connects this after login, because the server needs the login token
export const socket = io(import.meta.env.VITE_BASE_URL, {
  autoConnect: false,
  auth: (callback) => callback({ token: localStorage.getItem("token") }),
});
