// main.js - handles user setup, toolbar, and socket connection
import { socket } from './websocket.js';
import { setTool, setColor, setWidth } from './canvas.js';

// --- Ask user name (with localStorage memory) ---
let userName = localStorage.getItem('username');
if (!userName) {
  userName = prompt("Enter your name to join the canvas:") || "Anonymous";
  localStorage.setItem('username', userName);
}

// --- Join room once connected ---
socket.on('connect', () => {
  socket.emit('join_room', { room: 'main', name: userName });
});

// --- Toolbar references ---
const colorInput = document.getElementById('color');
const widthInput = document.getElementById('width');
const brushBtn = document.getElementById('brush');
const eraserBtn = document.getElementById('eraser');
const undoBtn = document.getElementById('undo');
const redoBtn = document.getElementById('redo');
const clearBtn = document.getElementById('clear');
const restoreBtn = document.getElementById('restore');

// --- Toolbar actions ---
colorInput.addEventListener('change', (e) => setColor(e.target.value));
widthInput.addEventListener('input', (e) => setWidth(+e.target.value));
brushBtn.addEventListener('click', () => setTool('brush'));
eraserBtn.addEventListener('click', () => setTool('eraser'));

undoBtn.addEventListener('click', () => socket.emit('undo'));
redoBtn.addEventListener('click', () => socket.emit('redo'));

clearBtn.addEventListener('click', () => socket.emit('clear_all'));
restoreBtn.addEventListener('click', () => socket.emit('restore_canvas'));
