// canvas.js - drawing logic + network integration
import { socket, sendEvent } from "./websocket.js";

// --- Username fallback ---
let userName = localStorage.getItem("username");
if (!userName) {
  userName = prompt("Enter your name to join the canvas:") || "Anonymous";
  localStorage.setItem("username", userName);
}

// --- Canvas setup ---
const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");

// --- "User is drawing..." popup ---
let currentlyDrawing = document.createElement("div");
currentlyDrawing.id = "drawingStatus";
Object.assign(currentlyDrawing.style, {
  position: "fixed",
  bottom: "20px",
  left: "20px",
  background: "rgba(0,0,0,0.7)",
  color: "white",
  padding: "6px 12px",
  borderRadius: "8px",
  fontSize: "0.9rem",
  fontFamily: "sans-serif",
  display: "none",
});
document.body.appendChild(currentlyDrawing);

// --- Resize canvas ---
function resize() {
  const ratio = window.devicePixelRatio || 1;
  const toolbarHeight =
    document.getElementById("toolbar").offsetHeight || 0;

  canvas.style.width = window.innerWidth + "px";
  canvas.style.height = window.innerHeight - toolbarHeight + "px";

  canvas.width = window.innerWidth * ratio;
  canvas.height = (window.innerHeight - toolbarHeight) * ratio;

  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
}
window.addEventListener("resize", resize);
window.addEventListener("load", resize);

// --- Drawing state ---
let tool = "brush";
let color = "#000";
let width = 4;
let drawing = false;
let currentPath = [];
let userId = null;

// --- Batching ---
let sendInterval = 30;
let batchedPoints = [];
let batchingTimer = null;

function startBatching() {
  if (batchingTimer) return;
  batchingTimer = setInterval(() => {
    if (batchedPoints.length) {
      sendEvent("stroke_chunk", {
        userId,
        points: batchedPoints,
      });
      batchedPoints = [];
    }
  }, sendInterval);
}

function stopBatching() {
  if (batchingTimer) {
    clearInterval(batchingTimer);
    batchingTimer = null;
  }
}

// --- Begin stroke ---
function beginStroke(x, y) {
  drawing = true;
  currentPath = [{ x, y }];

  const strokeMeta = {
    id: generateId(),
    userId,
    color: tool === "eraser" ? "#ffffff" : color,
    width,
    tool,
  };

  sendEvent("stroke_begin", { meta: strokeMeta });
  socket.emit("drawing_status", { user: userName });

  batchedPoints.push({
    meta: strokeMeta,
    pts: [{ x, y }],
  });

  startBatching();
}

// --- Extend stroke ---
function extendStroke(x, y) {
  if (!drawing) return;
  currentPath.push({ x, y });

  batchedPoints.push({
    meta: {
      color: tool === "eraser" ? "#ffffff" : color,
      width,
      tool,
      userId
    },
    pts: [{ x, y }]
  });

  drawSegment(
    currentPath[currentPath.length - 2],
    currentPath[currentPath.length - 1],
    tool === "eraser"
  );
}

function endStroke() {
  if (!drawing) return;
  drawing = false;
  sendEvent("stroke_end", { userId });
  stopBatching();
}

// --- Local drawing ---
function drawSegment(a, b, eraser) {
  if (!a || !b) return;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.lineWidth = width;
  ctx.strokeStyle = eraser ? "#ffffff" : color;
  ctx.stroke();
}

// --- Pointer events ---
function getPointer(ev) {
  const rect = canvas.getBoundingClientRect();
  const p = ev.touches ? ev.touches[0] : ev;
  return { x: p.clientX - rect.left, y: p.clientY - rect.top };
}

canvas.addEventListener("pointerdown", (e) => {
  canvas.setPointerCapture(e.pointerId);
  const p = getPointer(e);
  beginStroke(p.x, p.y);
});

canvas.addEventListener("pointermove", (e) => {
  const p = getPointer(e);
  extendStroke(p.x, p.y);

  sendEvent("cursor", {
    id: userId,
    x: p.x,
    y: p.y,
    name: userName,
  });
});

canvas.addEventListener("pointerup", endStroke);
canvas.addEventListener("pointercancel", endStroke);

// --- Network events ---
socket.on("connect", () => {
  userId = socket.id;
});

socket.on("stroke_draw", (stroke) => applyStroke(stroke));

socket.on("bulk_state", (state) => {
  redrawFromState(state.ops);
  if (state.ops.length === 0) {
    canvas.classList.add("cleared");
    setTimeout(() => canvas.classList.remove("cleared"), 300);
  }
});

socket.on("users", (onlineIDs) => {
  document.getElementById("users").textContent = `Online: ${onlineIDs.length}`;

  for (const id in cursors) {
    if (!onlineIDs.includes(id)) {
      cursors[id].el.remove();
      delete cursors[id];
    }
  }
});

// --- Live drawing status ---
socket.on("drawing_status", (data) => {
  if (data && data.user && data.user !== userName) {
    currentlyDrawing.textContent = `${data.user} is drawing...`;
    currentlyDrawing.style.display = "block";
    clearTimeout(currentlyDrawing.timer);
    currentlyDrawing.timer = setTimeout(() => {
      currentlyDrawing.style.display = "none";
    }, 1200);
  }
});

// --- Apply strokes ---
function applyStroke(stroke) {
  const { meta, points } = stroke;
  if (!points || points.length === 0) return;

  for (let i = 1; i < points.length; i++) {
    ctx.lineWidth = meta.width;
    ctx.strokeStyle = meta.tool === "eraser" ? "#ffffff" : meta.color;
    ctx.beginPath();
    ctx.moveTo(points[i - 1].x, points[i - 1].y);
    ctx.lineTo(points[i].x, points[i].y);
    ctx.stroke();
  }
}

function redrawFromState(ops) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  for (const op of ops) {
    if (op.type === "stroke" && !op.undone) {
      applyStroke(op);
    }
  }
}

function generateId() {
  return Math.random().toString(36).slice(2, 9);
}

// --- Export tools ---
export function setTool(t) {
  tool = t;
}
export function setColor(c) {
  color = c;
}
export function setWidth(wd) {
  width = wd;
}

// --- Cursor indicator ---
const cursors = {};
const colors = [
  "#e91e63",
  "#9c27b0",
  "#3f51b5",
  "#2196f3",
  "#009688",
  "#4caf50",
  "#ff9800",
  "#f44336",
];

socket.on("cursor", (c) => {
  if (!c.id) return;

  let cursor = cursors[c.id];
  if (!cursor) {
    const wrapper = document.createElement("div");
    wrapper.style.position = "absolute";
    wrapper.style.pointerEvents = "none";
    wrapper.style.transform = "translate(-50%, -50%)";
    wrapper.style.zIndex = "1000";

    const dot = document.createElement("div");
    dot.className = "cursor-dot";
    const color = colors[Object.keys(cursors).length % colors.length];
    dot.style.background = color;

    const label = document.createElement("div");
    label.style.position = "absolute";
    label.style.top = "16px";
    label.style.left = "50%";
    label.style.transform = "translateX(-50%)";
    label.style.background = "rgba(0,0,0,0.7)";
    label.style.color = "white";
    label.style.padding = "2px 6px";
    label.style.borderRadius = "4px";
    label.style.fontSize = "12px";
    label.style.whiteSpace = "nowrap";
    label.innerText = c.name || "User";

    wrapper.appendChild(dot);
    wrapper.appendChild(label);
    document.body.appendChild(wrapper);

    cursors[c.id] = { el: wrapper };
    cursor = cursors[c.id];
  }

  cursor.el.style.left = c.x + "px";
  cursor.el.style.top =
    c.y + document.getElementById("toolbar").offsetHeight + "px";
});
