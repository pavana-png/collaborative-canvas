// websocket.js - thin wrapper for socket.io comms
export const socket = io();

export function sendEvent(type, payload) {
  socket.emit(type, payload);
}
