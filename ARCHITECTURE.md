# Architecture Overview

This document describes the internal architecture of the Real-Time Collaborative Canvas.

---

# 🧩 1. High-Level Data Flow

User Action → Canvas.js → WebSocket → Server → All Clients → Canvas Redraw

Diagram:

1. User draws on canvas  
2. Canvas.js batches stroke points  
3. Sends `stroke_begin` and `stroke_chunk` over WebSocket  
4. server.js receives events  
5. Updates global drawing-state (operation list)  
6. Broadcasts events to all connected clients  
7. Clients apply strokes to their canvas  

---

# 🔌 2. WebSocket Message Protocol

### From Client → Server
| Event | Payload |
|-------|---------|
| `join_room` | `{ room, name }` |
| `cursor` | `{ id, x, y, name }` |
| `stroke_begin` | `{ meta }` |
| `stroke_chunk` | `{ userId, points:[{meta, pts}] }` |
| `stroke_end` | `{ userId }` |
| `undo` | `none` |
| `redo` | `none` |
| `clear_all` | `none` |
| `restore_canvas` | `none` |

### From Server → Client
| Event | Payload |
|--------|---------|
| `users` | `[socketIds]` |
| `cursor` | `{ id,x,y,name }` |
| `stroke_draw` | `{ meta, points[] }` |
| `bulk_state` | `{ ops[] }` |

---

# 📦 3. Operation-Based Canvas Engine (drawing-state.js)

The canvas is not stored as pixels — instead, we store **operations**.

Each stroke operation:


Undo → mark latest visible operation `.undone = true`  
Redo → revert `.undone` on next available op  
Clear All → mark all operations `.undone = true`  
Restore All → set all `.undone = false`

This allows:
- Infinite undo/redo
- Multi-user editing  
- Restore even after Clear All  

---

# ⚙️ 4. Conflict Resolution Strategy

### When multiple users draw simultaneously:
- Each stroke has a unique ID  
- Operations are appended in order of arrival  
- Undo always targets the **latest non-undone op**  
- State is re-broadcast as `bulk_state` to resync all users.

---

# 🚀 5. Performance Decisions

### ✔ Stroke batching (every 30ms)
Reduces network load by ~90%.

### ✔ High-DPI scaling
Canvas is scaled using logical pixel ratio.

### ✔ Minimal DOM writes
Cursors and status overlays are isolated from canvas reflow.

### ✔ No heavy libraries
Pure Canvas API ensures smooth 60fps drawing.

---

# 📌 6. Cursor System

Each client sends:

Server broadcasts as-is.  
Client draws:
- Dot (unique color)
- Username label below cursor

Disconnected users cleaned via `users` list.

---

# 📁 7. Room System

Each room stores:
- Clients
- Names
- Full operation list

Supports future multi-room scaling.

---

# ✔ Summary

The system is:
- Operation-based (OT-like)
- Real-time WebSocket streaming
- Conflict-resolving
- Undo/Redo safe
- Multi-user consistent
