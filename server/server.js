// server.js - express + socket.io
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const createRooms = require('./rooms');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

app.use(express.static(path.join(__dirname, '..', 'client')));

const rooms = createRooms(io);

io.on('connection', (socket) => {
  console.log('connect', socket.id);

  // Join room with username
  socket.on('join_room', ({ room, name }) => {
    socket.join(room);
    rooms.ensureRoom(room);
    rooms.addClient(room, socket, name);

    // Send full drawing state to new user
    socket.emit('bulk_state', { ops: rooms.getState(room).ops });

    // Send list of online user IDs (important!)
    io.to(room).emit(
      'users',
      rooms.getClients(room).map(u => u.id)
    );
  });

  // Start of stroke
  socket.on('stroke_begin', (data) => {
    const room = rooms.findRoomOfSocket(socket);
    if (!room) return;

    rooms.pushOp(room, {
      type: 'stroke',
      meta: data.meta,
      points: [],
      undone: false
    });

    socket.to(room).emit('stroke_draw', {
      meta: data.meta,
      points: []
    });
  });

  // Stroke chunks
  socket.on('stroke_chunk', (chunk) => {
  const room = rooms.findRoomOfSocket(socket);
  if (!room) return;

  rooms.appendPointsToLastOp(room, chunk);

  const flat = [];
  for (const b of chunk.points) {
    if (b.pts) flat.push(...b.pts);
    else if (Array.isArray(b)) flat.push(...b);
  }

  socket.to(room).emit('stroke_draw', {
    meta: chunk.points[0].meta,  // <-- FIXED
    points: flat
  });
});


  socket.on('stroke_end', () => {});

  // Cursor with name (full forward)
  socket.on('cursor', (c) => {
    const room = rooms.findRoomOfSocket(socket);
    if (!room) return;

    socket.to(room).emit('cursor', c);
  });

  // Undo last stroke
  socket.on('undo', () => {
    const room = rooms.findRoomOfSocket(socket);
    if (!room) return;

    rooms.undo(room, socket.id);
    io.to(room).emit('bulk_state', {
      ops: rooms.getState(room).ops
    });
  });

  // Redo hidden stroke
  socket.on('redo', () => {
    const room = rooms.findRoomOfSocket(socket);
    if (!room) return;

    rooms.redo(room);
    io.to(room).emit('bulk_state', {
      ops: rooms.getState(room).ops
    });
  });

  // Clear but keep history (hide ops)
  socket.on('clear_all', () => {
    const room = rooms.findRoomOfSocket(socket);
    if (!room) return;

    rooms.hideAll(room);
    io.to(room).emit('bulk_state', {
      ops: rooms.getState(room).ops
    });
  });

  // Restore previous drawing
  socket.on('restore_canvas', () => {
    const room = rooms.findRoomOfSocket(socket);
    if (!room) return;

    rooms.restoreAll(room);
    io.to(room).emit('bulk_state', {
      ops: rooms.getState(room).ops
    });
  });

  // Disconnect cleanup
  socket.on('disconnect', () => {
    const room = rooms.findRoomOfSocket(socket);
    if (room) {
      rooms.removeClient(room, socket);

      io.to(room).emit(
        'users',
        rooms.getClients(room).map(u => u.id)
      );
    }
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log('listening', PORT));
