# Real-Time Collaborative Drawing Canvas

A multi-user, real-time shared drawing board built with:
- Vanilla JavaScript
- HTML5 Canvas
- Node.js
- Socket.io

This project supports:
✔ Live collaborative drawing  
✔ Live color, width, and tool sync  
✔ User cursors with names  
✔ Global undo/redo  
✔ Clear all + Restore full canvas  
✔ Cross-browser support (Chrome, Firefox, Edge)  
✔ Smooth high-frequency stroke streaming  

---

## 🚀 Setup Instructions

### 1. Clone the repo

### 2. Install dependencies

### 3. Start server

### 4. Open in browser
Go to: http://localhost:3000


Open multiple tabs or browsers to see real-time collaboration.

---

## 🧪 Features

### Drawing Tools
- Brush
- Eraser  
- Color picker  
- Adjustable stroke width  

### Real-Time Synchronization
- High-frequency stroke batching
- Smooth bezier-like stroke rendering
- Cursors with usernames  
- Live drawing status (“Pavana is drawing…”)

### Global Operations
- Undo  
- Redo  
- Clear All (without deleting history)
- Restore All (recover full drawing)

### User Management
- Auto username prompt
- User list syncing
- Cursor per-user color coding

---

## 🧱 Technical Stack
**Frontend:**  
- Vanilla JS  
- HTML5 Canvas  
- Socket.io client

**Backend:**  
- Node.js  
- Socket.io  
- Custom in-memory canvas operation engine

---

## 🔧 Running Multi-User Test
1. Start server  
2. Open:  
   - `http://localhost:3000` in **Chrome**  
   - `http://localhost:3000` in **Edge**  
   - OR open multiple tabs  

3. Draw simultaneously  
4. You will see all updates live across screens.

---

## ⚠ Known Limitations
- Canvas state is in-memory (resets on server restart)  
- Not optimized for 1000+ users  
- No persistence layer (database optional)

---

## ⏱ Time Spent
**~2-3days**  
(including debugging, architecture, and polishing UI)

---

## 👩‍💻 Author
Pavana Shree  


