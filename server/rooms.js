// rooms.js - simple room + drawing-state wrapper
const drawingStateFactory = require('./drawing-state');

module.exports = function(io){
  const rooms = new Map();
  const socketToRoom = new Map();

  function ensureRoom(name){
    if(!rooms.has(name)) rooms.set(name, { state: drawingStateFactory(), clients: new Set() });
  }
  function addClient(roomName, socket, name) {
  ensureRoom(roomName);
  const room = rooms.get(roomName);
  room.clients.add(socket.id);
  room.names = room.names || {};
  room.names[socket.id] = name || "Anonymous";
  socketToRoom.set(socket.id, roomName);
}


  function removeClient(roomName, socket){
    if(!rooms.has(roomName)) return;
    rooms.get(roomName).clients.delete(socket.id);
    socketToRoom.delete(socket.id);
    delete rooms.get(roomName).names[socket.id];

  }
  function findRoomOfSocket(socket){ return socketToRoom.get(socket.id); }
  function getClients(room) {
  const roomObj = rooms.get(room);
  return Object.entries(roomObj.names || {}).map(([id, name]) => ({ id, name }));
}
  function getState(room){ return rooms.get(room).state; }
  function pushOp(room, op){ rooms.get(room).state.pushOp(op); }
  function appendPointsToLastOp(room, chunk){ rooms.get(room).state.appendPoints(chunk); }
  function undo(room, socketId){ rooms.get(room).state.undo(socketId); }
  function redo(room){ rooms.get(room).state.redo(); }
  function clear(room) { rooms.get(room).state.clear(); }
  function hideAll(room) {
  rooms.get(room).state.hideAll();
}
function restoreAll(room) {
  rooms.get(room).state.restoreAll();
}
  
  return { ensureRoom, addClient, removeClient, findRoomOfSocket, getClients, getState, pushOp, appendPointsToLastOp, undo, redo, clear, hideAll, restoreAll };

};
