import React, { useState, useRef, useEffect } from 'react';
import { EyeOff, Edit3, Trash2, Move, Maximize2 } from 'lucide-react';

export default function ImageProcessor({ src, onDelete }) {
  const [isProcessing, setIsProcessing] = useState(true);
  const [mode, setMode] = useState('auto'); // 'auto' | 'manual'
  
  // Blur box state (percentages relative to image)
  const [box, setBox] = useState({ x: 20, y: 25, w: 60, h: 20 });
  
  const [dragAction, setDragAction] = useState(null); // 'move' | 'resize' | null
  const containerRef = useRef(null);

  useEffect(() => {
    setIsProcessing(true);
    setTimeout(() => setIsProcessing(false), 800);
  }, [src]);

  const handleStart = (e, action) => {
    e.stopPropagation();
    if (mode !== 'manual') return;
    setDragAction(action);
  };

  const handleMove = (e) => {
    if (!dragAction || mode !== 'manual' || !containerRef.current) return;
    
    // Prevent scrolling while interacting
    if (e.cancelable) e.preventDefault();
    
    const rect = containerRef.current.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    
    if (dragAction === 'move') {
      const x = ((clientX - rect.left) / rect.width) * 100 - (box.w / 2);
      const y = ((clientY - rect.top) / rect.height) * 100 - (box.h / 2);
      setBox(prev => ({ 
        ...prev, 
        x: Math.max(0, Math.min(x, 100 - prev.w)), 
        y: Math.max(0, Math.min(y, 100 - prev.h)) 
      }));
    } else if (dragAction === 'resize') {
      const newW = ((clientX - rect.left) / rect.width) * 100 - box.x;
      const newH = ((clientY - rect.top) / rect.height) * 100 - box.y;
      setBox(prev => ({ 
        ...prev, 
        w: Math.max(15, Math.min(newW, 100 - prev.x)), 
        h: Math.max(15, Math.min(newH, 100 - prev.y)) 
      }));
    }
  };

  const handleEnd = () => setDragAction(null);

  return (
    <div className="relative border border-slate-200 rounded-xl overflow-hidden bg-white shadow-sm">
      <div 
        ref={containerRef}
        className="relative w-full h-72 bg-contain bg-center bg-no-repeat bg-slate-900 touch-none"
        style={{ backgroundImage: `url(${src})` }}
        onMouseMove={handleMove}
        onMouseUp={handleEnd}
        onMouseLeave={handleEnd}
        onTouchMove={handleMove}
        onTouchEnd={handleEnd}
      >
        {/* Blur Box */}
        {!isProcessing && (
          <div 
            className={`absolute backdrop-blur-[12px] bg-white/5 shadow-inner ${mode === 'manual' ? 'border-2 border-primary-500 rounded-lg' : 'border border-white/10 rounded-2xl'}`}
            style={{
              left: `${box.x}%`,
              top: `${box.y}%`,
              width: `${box.w}%`,
              height: `${box.h}%`,
              transition: dragAction ? 'none' : 'all 0.2s ease-out',
              touchAction: 'none'
            }}
            onMouseDown={(e) => handleStart(e, 'move')}
            onTouchStart={(e) => handleStart(e, 'move')}
          >
            {mode === 'manual' && (
              <>
                <div className="absolute inset-0 flex items-center justify-center text-white/70 cursor-move">
                   <Move size={24} />
                </div>
                {/* Resize Handle */}
                <div 
                  className="absolute -bottom-3 -right-3 bg-white text-primary-600 rounded-full p-1.5 shadow-lg border border-primary-100 cursor-se-resize flex items-center justify-center z-10"
                  onMouseDown={(e) => handleStart(e, 'resize')}
                  onTouchStart={(e) => handleStart(e, 'resize')}
                >
                  <Maximize2 size={16} />
                </div>
              </>
            )}
          </div>
        )}

        {isProcessing && (
          <div className="absolute inset-0 bg-white/10 flex items-center justify-center backdrop-blur-sm pointer-events-none">
            <div className="bg-white px-5 py-3 rounded-full text-sm font-semibold text-slate-800 flex items-center gap-2 animate-pulse shadow-lg">
              <EyeOff size={18} className="text-primary-600" />
              IA detectando rosto...
            </div>
          </div>
        )}
      </div>

      <div className="p-3 flex justify-between items-center bg-white border-t border-slate-100">
        <button 
          onClick={onDelete}
          className="text-red-500 hover:bg-red-50 p-2 rounded-lg transition-colors flex items-center gap-1 text-sm font-medium"
        >
          <Trash2 size={18} /> Excluir
        </button>
        
        <button 
          onClick={() => setMode(mode === 'auto' ? 'manual' : 'auto')}
          className={`text-sm px-4 py-2 rounded-lg flex items-center gap-2 border transition-colors font-medium ${mode === 'manual' ? 'bg-primary-50 text-primary-700 border-primary-200 shadow-sm' : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'}`}
        >
          {mode === 'auto' ? <Edit3 size={16} className="text-primary-600" /> : <EyeOff size={16} className="text-primary-600" />}
          {mode === 'auto' ? 'Ajustar Tarja' : 'Travar Tarja'}
        </button>
      </div>
    </div>
  );
}
