import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Pen,
  Eraser,
  Undo2,
  Redo2,
  Trash2,
  Download,
  X,
} from 'lucide-react';

const PRESET_COLORS = [
  '#10b981',
  '#ffffff',
  '#38bdf8',
  '#f59e0b',
  '#ef4444',
  '#94a3b8',
  '#06b6d4',
];

const CANVAS_BG = '#0B111E';

function drawStrokeSegment(ctx, stroke, width, height) {
  if (!stroke || !stroke.points || stroke.points.length === 0) return;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = stroke.tool === 'eraser' ? stroke.size * 2.2 : stroke.size;
  ctx.strokeStyle = stroke.tool === 'eraser' ? CANVAS_BG : stroke.color || '#3b82f6';

  ctx.beginPath();
  const first = stroke.points[0];
  ctx.moveTo(first.x * width, first.y * height);

  if (stroke.points.length === 1) {
    ctx.lineTo(first.x * width + 0.01, first.y * height + 0.01);
  } else {
    for (let i = 1; i < stroke.points.length; i += 1) {
      const pt = stroke.points[i];
      ctx.lineTo(pt.x * width, pt.y * height);
    }
  }
  ctx.stroke();
  ctx.restore();
}

export default function WhiteboardPanel({
  socket,
  userId,
  initialStrokes = [],
  onClose,
}) {
  const canvasRef = useRef(null);
  const containerRef = useRef(null);

  const [tool, setTool] = useState('pen');
  const [color, setColor] = useState('#10b981');
  const [brushSize, setBrushSize] = useState(4);
  const [strokes, setStrokes] = useState(initialStrokes);
  const [redoStack, setRedoStack] = useState([]);

  const strokesRef = useRef(initialStrokes);
  const activeStrokeRef = useRef(null);
  const batchQueueRef = useRef([]);
  const batchTimerRef = useRef(null);
  const isDrawingRef = useRef(false);

  const redrawAll = useCallback((list) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = CANVAS_BG;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    for (const s of list) {
      drawStrokeSegment(ctx, s, canvas.width, canvas.height);
    }
  }, []);

  // Sync initial strokes when joining room
  useEffect(() => {
    strokesRef.current = initialStrokes;
    setStrokes(initialStrokes);
    redrawAll(initialStrokes);
  }, [initialStrokes, redrawAll]);

  // Responsive canvas sizing
  useEffect(() => {
    const resizeCanvas = () => {
      const container = containerRef.current;
      const canvas = canvasRef.current;
      if (!container || !canvas) return;
      const rect = container.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      canvas.width = Math.floor(rect.width);
      canvas.height = Math.floor(rect.height);
      redrawAll(strokesRef.current);
    };

    resizeCanvas();
    const observer = new ResizeObserver(resizeCanvas);
    if (containerRef.current) observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, [redrawAll]);

  // Listen to remote whiteboard events
  useEffect(() => {
    if (!socket) return;

    const handleRemoteDrawBatch = (batch) => {
      const canvas = canvasRef.current;
      if (!canvas || !batch?.points?.length) return;
      const ctx = canvas.getContext('2d');
      drawStrokeSegment(ctx, batch, canvas.width, canvas.height);
    };

    const handleRemoteStroke = (stroke) => {
      const next = [...strokesRef.current];
      const idx = next.findIndex((s) => s.id === stroke.id);
      if (idx >= 0) next[idx] = stroke;
      else next.push(stroke);
      strokesRef.current = next;
      setStrokes(next);
      redrawAll(next);
    };

    const handleSync = ({ strokes: serverStrokes }) => {
      const list = serverStrokes || [];
      strokesRef.current = list;
      setStrokes(list);
      redrawAll(list);
    };

    const handleClear = () => {
      strokesRef.current = [];
      setStrokes([]);
      setRedoStack([]);
      redrawAll([]);
    };

    socket.on('whiteboard-draw-batch', handleRemoteDrawBatch);
    socket.on('whiteboard-stroke', handleRemoteStroke);
    socket.on('whiteboard-sync', handleSync);
    socket.on('whiteboard-clear', handleClear);

    return () => {
      socket.off('whiteboard-draw-batch', handleRemoteDrawBatch);
      socket.off('whiteboard-stroke', handleRemoteStroke);
      socket.off('whiteboard-sync', handleSync);
      socket.off('whiteboard-clear', handleClear);
    };
  }, [redrawAll, socket]);

  const getNormalizedCoords = (e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return {
      x: Math.max(0, Math.min(1, (clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (clientY - rect.top) / rect.height)),
    };
  };

  const flushBatch = useCallback(() => {
    if (!socket || batchQueueRef.current.length === 0 || !activeStrokeRef.current) return;
    const stroke = activeStrokeRef.current;
    socket.emit('whiteboard-draw-batch', {
      strokeId: stroke.id,
      tool: stroke.tool,
      color: stroke.color,
      size: stroke.size,
      points: batchQueueRef.current,
    });
    // Keep overlap of last point so remote lines connect seamlessly
    const lastPoint = batchQueueRef.current[batchQueueRef.current.length - 1];
    batchQueueRef.current = lastPoint ? [lastPoint] : [];
  }, [socket]);

  const startDrawing = (e) => {
    e.preventDefault();
    const point = getNormalizedCoords(e);
    const strokeId = `${userId || 'u'}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

    const newStroke = {
      id: strokeId,
      userId,
      tool,
      color,
      size: brushSize,
      points: [point],
    };

    isDrawingRef.current = true;
    activeStrokeRef.current = newStroke;
    batchQueueRef.current = [point];
    setRedoStack([]);

    const canvas = canvasRef.current;
    if (canvas) {
      drawStrokeSegment(canvas.getContext('2d'), newStroke, canvas.width, canvas.height);
    }

    batchTimerRef.current = setInterval(flushBatch, 40);
  };

  const moveDrawing = (e) => {
    if (!isDrawingRef.current || !activeStrokeRef.current) return;
    e.preventDefault();
    const point = getNormalizedCoords(e);
    const stroke = activeStrokeRef.current;
    const prevPoint = stroke.points[stroke.points.length - 1];

    stroke.points.push(point);
    batchQueueRef.current.push(point);

    const canvas = canvasRef.current;
    if (canvas && prevPoint) {
      drawStrokeSegment(
        canvas.getContext('2d'),
        { ...stroke, points: [prevPoint, point] },
        canvas.width,
        canvas.height
      );
    }
  };

  const finishDrawing = () => {
    if (!isDrawingRef.current || !activeStrokeRef.current) return;
    isDrawingRef.current = false;

    if (batchTimerRef.current) {
      clearInterval(batchTimerRef.current);
      batchTimerRef.current = null;
    }

    flushBatch();
    batchQueueRef.current = [];

    const completed = activeStrokeRef.current;
    activeStrokeRef.current = null;

    const next = [...strokesRef.current, completed];
    strokesRef.current = next;
    setStrokes(next);
    socket?.emit('whiteboard-stroke', completed);
  };

  const handleUndo = () => {
    const myLastIndex = [...strokesRef.current]
      .reverse()
      .findIndex((s) => s.userId === userId);
    const targetIdx =
      myLastIndex !== -1
        ? strokesRef.current.length - 1 - myLastIndex
        : strokesRef.current.length - 1;

    if (targetIdx < 0) return;

    const removed = strokesRef.current[targetIdx];
    const next = strokesRef.current.filter((_, i) => i !== targetIdx);
    strokesRef.current = next;
    setStrokes(next);
    setRedoStack((prev) => [...prev, removed]);
    redrawAll(next);
    socket?.emit('whiteboard-undo', { strokeId: removed.id });
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const restored = redoStack[redoStack.length - 1];
    setRedoStack((prev) => prev.slice(0, -1));
    const next = [...strokesRef.current, restored];
    strokesRef.current = next;
    setStrokes(next);
    redrawAll(next);
    socket?.emit('whiteboard-stroke', restored);
  };

  const handleClear = () => {
    strokesRef.current = [];
    setStrokes([]);
    setRedoStack([]);
    redrawAll([]);
    socket?.emit('whiteboard-clear');
  };

  const handleExportPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `nexmeet-whiteboard-${Date.now()}.png`;
    a.click();
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-[#FAF9F6] dark:bg-[#060911] p-3 sm:p-4 gap-3">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl bg-white dark:bg-[#0D1424] border border-stone-200 dark:border-white/10">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setTool('pen')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
              tool === 'pen'
                ? 'bg-slate-900 dark:bg-emerald-400 text-white dark:text-slate-950'
                : 'bg-stone-100 dark:bg-white/[0.06] text-slate-700 dark:text-slate-300 hover:bg-stone-200 dark:hover:bg-white/10'
            }`}
          >
            <Pen className="w-3.5 h-3.5" />
            Pen
          </button>

          <button
            type="button"
            onClick={() => setTool('eraser')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
              tool === 'eraser'
                ? 'bg-slate-900 dark:bg-emerald-400 text-white dark:text-slate-950'
                : 'bg-stone-100 dark:bg-white/[0.06] text-slate-700 dark:text-slate-300 hover:bg-stone-200 dark:hover:bg-white/10'
            }`}
          >
            <Eraser className="w-3.5 h-3.5" />
            Eraser
          </button>

          <div className="h-5 w-px bg-stone-200 dark:bg-white/10 mx-1" />

          {/* Colors */}
          <div className="flex items-center gap-1.5">
            {PRESET_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => {
                  setColor(c);
                  setTool('pen');
                }}
                className={`w-6 h-6 rounded-full border-2 transition-transform ${
                  color === c && tool === 'pen'
                    ? 'border-slate-900 dark:border-white scale-110'
                    : 'border-stone-300 dark:border-white/15 hover:scale-105'
                }`}
                style={{ backgroundColor: c }}
                aria-label={`Color ${c}`}
              />
            ))}
            <input
              type="color"
              value={color}
              onChange={(e) => {
                setColor(e.target.value);
                setTool('pen');
              }}
              className="w-7 h-7 rounded-lg bg-transparent cursor-pointer border-0"
              title="Custom color"
            />
          </div>

          <div className="h-5 w-px bg-stone-200 dark:bg-white/10 mx-1" />

          {/* Brush Size */}
          <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
            <span>Size</span>
            <input
              type="range"
              min="2"
              max="20"
              value={brushSize}
              onChange={(e) => setBrushSize(Number(e.target.value))}
              className="w-20 accent-emerald-600 cursor-pointer"
            />
            <span className="w-5 text-center font-mono">{brushSize}</span>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleUndo}
            disabled={strokes.length === 0}
            className="p-2 rounded-xl bg-stone-100 dark:bg-white/[0.06] hover:bg-stone-200 dark:hover:bg-white/10 disabled:opacity-40 text-slate-700 dark:text-slate-200 transition-colors"
            title="Undo"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleRedo}
            disabled={redoStack.length === 0}
            className="p-2 rounded-xl bg-stone-100 dark:bg-white/[0.06] hover:bg-stone-200 dark:hover:bg-white/10 disabled:opacity-40 text-slate-700 dark:text-slate-200 transition-colors"
            title="Redo"
          >
            <Redo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleClear}
            className="p-2 rounded-xl bg-stone-100 dark:bg-white/[0.06] hover:bg-rose-600 text-slate-700 dark:text-slate-200 hover:text-white transition-colors"
            title="Clear whiteboard"
          >
            <Trash2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleExportPng}
            className="p-2 rounded-xl bg-stone-100 dark:bg-white/[0.06] hover:bg-emerald-600 text-slate-700 dark:text-slate-200 hover:text-white transition-colors"
            title="Download whiteboard PNG"
          >
            <Download className="w-4 h-4" />
          </button>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-stone-100 dark:bg-white/[0.06] hover:bg-stone-200 dark:hover:bg-white/10 text-xs font-semibold text-slate-800 dark:text-slate-200 ml-1"
            >
              <X className="w-3.5 h-3.5" />
              Back to Video
            </button>
          )}
        </div>
      </div>

      {/* Canvas Container */}
      <div
        ref={containerRef}
        className="flex-1 rounded-2xl overflow-hidden border border-stone-200 dark:border-white/10 shadow-inner relative touch-none"
      >
        <canvas
          ref={canvasRef}
          onMouseDown={startDrawing}
          onMouseMove={moveDrawing}
          onMouseUp={finishDrawing}
          onMouseLeave={finishDrawing}
          onTouchStart={startDrawing}
          onTouchMove={moveDrawing}
          onTouchEnd={finishDrawing}
          className="w-full h-full block cursor-crosshair"
        />
      </div>
    </div>
  );
}
