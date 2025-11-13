module.exports = function() {
  const ops = []; // { type: 'stroke', meta, points: [], undone: false }
  const undoStack = [];
  const redoStack = [];

  function pushOp(op) {
    ops.push(op);
    undoStack.push({ action: 'push', opIndex: ops.length - 1 });
    // clear redo
    redoStack.length = 0;
  }

  function appendPoints(chunk) {
    if (ops.length === 0) return;
    const last = ops[ops.length - 1];
    for (const block of chunk.points) {
      if (Array.isArray(block)) last.points.push(...block);
      else if (block.pts) last.points.push(...block.pts);
    }
  }

  function undo() {
    for (let i = ops.length - 1; i >= 0; i--) {
      if (!ops[i].undone) {
        ops[i].undone = true;
        // record for undo stack (optional)
        undoStack.push({ action: 'undo', opIndex: i });
        redoStack.length = 0;
        return;
      }
    }
  }

  function redo() {
    for (let i = 0; i < ops.length; i++) {
      if (ops[i].undone) {
        ops[i].undone = false;
        return;
      }
    }
  }

  // Hide all ops without deleting them (so they can be restored)
  function hideAll() {
    for (let i = 0; i < ops.length; i++) {
      ops[i].undone = true;
    }
  }

  // Restore all previously hidden ops
  function restoreAll() {
    for (let i = 0; i < ops.length; i++) {
      ops[i].undone = false;
    }
  }

  function getState() {
    return { ops };
  }

  return { ops, pushOp, appendPoints, undo, redo, hideAll, restoreAll, getState };
};
