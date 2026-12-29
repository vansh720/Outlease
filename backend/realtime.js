let io = null;

export const setIo = (server) => {
  io = server;
};

export const userRoom = (userId) => `user:${userId}`;

// Reaches every open tab and device of the user; does nothing if they are offline
export const emitToUser = (userId, event, payload) => {
  io?.to(userRoom(userId)).emit(event, payload);
};
