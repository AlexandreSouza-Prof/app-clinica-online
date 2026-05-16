import React, { useRef, useEffect, useState, useCallback } from 'react';
import { X, Check, Maximize2, RotateCcw } from 'lucide-react';

export default function ImageEditor({ src, onConfirm, onCancel }) {
  const canvasRef = useRef(null);
  const imgRef = useRef(null);
  const dragRef = useRef(null);
  // Guarda os pixels com blur aplicado (sem o overlay do retângulo)
  const committedDataRef = useRef(null);

  const [canvasSize, setCanvasSize] = useState({ w: 0, h: 0 });
  const [blurRect, setBlurRect] = useState(null);
  const [blurApplied, setBlurApplied] = useState(false);
  const [status, setStatus] = useState('');

  // 1. Carrega imagem e define tamanho do canvas
  useEffect(() => {
    const img = new Image();
    img.onload = () => {
      imgRef.current = img;
      const maxW = Math.min(window.innerWidth - 48, 680);
      const maxH = window.innerHeight * 0.55;
      const s = Math.min(maxW / img.width, maxH / img.height, 1);
      const w = Math.round(img.width * s);
      const h = Math.round(img.height * s);
      setCanvasSize({ w, h });
      setBlurRect({
        x: Math.round(w * 0.20),
        y: Math.round(h * 0.05),
        w: Math.round(w * 0.60),
        h: Math.round(h * 0.50),
      });
    };
    // Correção 1: fecha o editor com feedback se a imagem não puder ser decodificada
    img.onerror = () => {
      alert('Não foi possível carregar a imagem. O arquivo pode estar corrompido ou o dispositivo sem memória suficiente. Tente novamente.');
      onCancel();
    };
    img.src = src;
  }, [src, onCancel]);

  // 2. Função que desenha o canvas:
  //    - Parte do estado "commitado" (com blur) ou da imagem original
  //    - Desenha o overlay (retângulo) POR CIMA sem afetar os dados de pixel
  const draw = useCallback((rect) => {
    const canvas = canvasRef.current;
    if (!canvas || !imgRef.current) return;
    const ctx = canvas.getContext('2d');

    // Restaura estado base (com blur se aplicado, ou original)
    if (committedDataRef.current) {
      ctx.putImageData(committedDataRef.current, 0, 0);
    } else {
      ctx.drawImage(imgRef.current, 0, 0, canvas.width, canvas.height);
    }

    // Overlay do retângulo (puramente visual, não altera pixels)
    if (rect) {
      ctx.fillStyle = 'rgba(0,0,0,0.30)';
      ctx.fillRect(rect.x, rect.y, rect.w, rect.h);

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.setLineDash([7, 3]);
      ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);
      ctx.setLineDash([]);

      // Handle redimensionar (canto inf. direito)
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(rect.x + rect.w - 16, rect.y + rect.h - 16, 16, 16);
      ctx.fillStyle = '#111';
      ctx.font = 'bold 12px sans-serif';
      ctx.fillText('↘', rect.x + rect.w - 13, rect.y + rect.h - 2);

      // Instrução
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.fillRect(rect.x, rect.y, 200, 20);
      ctx.fillStyle = '#333';
      ctx.font = '11px sans-serif';
      ctx.fillText('← mover │ canto ↘ redimensionar', rect.x + 4, rect.y + 14);
    }
  }, []);

  // Redesenha quando blurRect muda
  useEffect(() => {
    if (canvasSize.w) draw(blurRect);
  }, [canvasSize, blurRect, draw]);

  // 3. Aplica pixelização e salva o resultado como estado commitado
  const applyBlur = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || !blurRect) return;
    const ctx = canvas.getContext('2d');

    // Restaura base antes de aplicar
    if (committedDataRef.current) {
      ctx.putImageData(committedDataRef.current, 0, 0);
    } else {
      ctx.drawImage(imgRef.current, 0, 0, canvas.width, canvas.height);
    }

    const { x, y, w, h } = blurRect;
    const cx = Math.max(0, Math.round(x));
    const cy = Math.max(0, Math.round(y));
    const cw = Math.min(canvas.width - cx, Math.round(w));
    const ch = Math.min(canvas.height - cy, Math.round(h));

    const PIXEL = 20;
    const imgData = ctx.getImageData(cx, cy, cw, ch);
    const d = imgData.data;

    for (let py = 0; py < ch; py += PIXEL) {
      for (let px = 0; px < cw; px += PIXEL) {
        let r = 0, g = 0, b = 0, cnt = 0;
        for (let dy = 0; dy < PIXEL && py + dy < ch; dy++) {
          for (let dx = 0; dx < PIXEL && px + dx < cw; dx++) {
            const i = ((py + dy) * cw + (px + dx)) * 4;
            r += d[i]; g += d[i+1]; b += d[i+2]; cnt++;
          }
        }
        r = Math.round(r/cnt); g = Math.round(g/cnt); b = Math.round(b/cnt);
        for (let dy = 0; dy < PIXEL && py + dy < ch; dy++) {
          for (let dx = 0; dx < PIXEL && px + dx < cw; dx++) {
            const i = ((py + dy) * cw + (px + dx)) * 4;
            d[i] = r; d[i+1] = g; d[i+2] = b;
          }
        }
      }
    }
    ctx.putImageData(imgData, cx, cy);

    // Salva o estado COM blur e SEM overlay
    committedDataRef.current = ctx.getImageData(0, 0, canvas.width, canvas.height);

    setBlurApplied(true);
    setBlurRect(null); // remove o overlay
    setStatus('✅ Área de privacidade aplicada! Confirme ou adicione mais áreas.');
  }, [blurRect]);

  // 4. Adicionar nova área de blur após já ter aplicado uma
  const addMoreBlur = () => {
    const w = canvasSize.w, h = canvasSize.h;
    setBlurRect({ x: Math.round(w * 0.20), y: Math.round(h * 0.55), w: Math.round(w * 0.60), h: Math.round(h * 0.30) });
    setStatus('');
  };

  // 5. Resetar tudo
  const resetBlur = () => {
    committedDataRef.current = null;
    const canvas = canvasRef.current;
    if (canvas && imgRef.current) {
      const ctx = canvas.getContext('2d');
      ctx.drawImage(imgRef.current, 0, 0, canvas.width, canvas.height);
    }
    const w = canvasSize.w, h = canvasSize.h;
    setBlurRect({ x: Math.round(w * 0.20), y: Math.round(h * 0.05), w: Math.round(w * 0.60), h: Math.round(h * 0.50) });
    setBlurApplied(false);
    setStatus('');
  };

  // 6. Confirmar: exporta o estado commitado (com blur) ou a imagem original — SEM overlay
  const handleConfirm = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    // Garante que o canvas tem o estado limpo (sem overlay do retângulo)
    if (committedDataRef.current) {
      ctx.putImageData(committedDataRef.current, 0, 0);
    } else {
      ctx.drawImage(imgRef.current, 0, 0, canvas.width, canvas.height);
    }

    canvas.toBlob(blob => {
      const file = new File([blob], 'foto-sessao.jpg', { type: 'image/jpeg' });
      onConfirm(file, URL.createObjectURL(blob));
    }, 'image/jpeg', 0.92);
  };

  // 7. Drag & resize
  const getPos = (e, canvas) => {
    const rect = canvas.getBoundingClientRect();
    const cx = e.touches ? e.touches[0].clientX : e.clientX;
    const cy = e.touches ? e.touches[0].clientY : e.clientY;
    return {
      x: (cx - rect.left) * (canvas.width / rect.width),
      y: (cy - rect.top) * (canvas.height / rect.height),
    };
  };

  const onDown = (e) => {
    if (!blurRect || !canvasRef.current) return;
    const pos = getPos(e, canvasRef.current);
    const r = blurRect;
    const inHandle = pos.x >= r.x + r.w - 20 && pos.y >= r.y + r.h - 20;
    const inRect = pos.x >= r.x && pos.x <= r.x + r.w && pos.y >= r.y && pos.y <= r.y + r.h;
    if (inHandle) dragRef.current = { type: 'resize', sx: pos.x, sy: pos.y, sr: { ...r } };
    else if (inRect) dragRef.current = { type: 'move', sx: pos.x, sy: pos.y, sr: { ...r } };
    e.preventDefault();
  };

  const onMove = (e) => {
    if (!dragRef.current || !canvasRef.current) return;
    const pos = getPos(e, canvasRef.current);
    const { type, sx, sy, sr } = dragRef.current;
    const dx = pos.x - sx, dy = pos.y - sy;
    const cw = canvasSize.w, ch = canvasSize.h;
    if (type === 'move') {
      setBlurRect({ ...sr, x: Math.max(0, Math.min(cw - sr.w, sr.x + dx)), y: Math.max(0, Math.min(ch - sr.h, sr.y + dy)) });
    } else {
      setBlurRect({ ...sr, w: Math.max(40, Math.min(cw - sr.x, sr.w + dx)), h: Math.max(40, Math.min(ch - sr.y, sr.h + dy)) });
    }
    e.preventDefault();
  };

  const onUp = () => { dragRef.current = null; };

  return (
    <div className="fixed inset-0 bg-black/80 z-[100] flex items-center justify-center p-3">
      <div className="bg-white rounded-2xl w-full max-w-2xl flex flex-col overflow-hidden max-h-[95vh]">

        {/* Header */}
        <div className="p-4 border-b border-slate-100 flex items-start justify-between gap-3 shrink-0">
          <div>
            <h3 className="font-bold text-slate-800 text-lg">🔒 Editor de Privacidade</h3>
            <p className="text-sm text-slate-500 mt-0.5">
              Ajuste o quadro sobre o rosto e clique em <strong>Aplicar Privacidade</strong>.
            </p>
          </div>
          <button onClick={onCancel} className="p-2 text-slate-400 hover:text-slate-700 shrink-0">
            <X size={22} />
          </button>
        </div>

        {/* Canvas */}
        <div className="flex-1 overflow-auto bg-slate-800 flex items-center justify-center p-3">
          {canvasSize.w > 0 ? (
            <canvas
              ref={canvasRef}
              width={canvasSize.w}
              height={canvasSize.h}
              className="rounded-lg"
              style={{ maxWidth: '100%', cursor: blurRect ? 'move' : 'default', touchAction: 'none' }}
              onMouseDown={onDown}
              onMouseMove={onMove}
              onMouseUp={onUp}
              onMouseLeave={onUp}
              onTouchStart={onDown}
              onTouchMove={onMove}
              onTouchEnd={onUp}
            />
          ) : (
            <div className="text-white animate-pulse py-20">Carregando imagem...</div>
          )}
        </div>

        {/* Status */}
        {status && (
          <p className="px-4 py-2 text-sm text-emerald-700 bg-emerald-50 border-t border-emerald-100 shrink-0">
            {status}
          </p>
        )}

        {/* Botões */}
        <div className="p-4 border-t border-slate-100 flex flex-col sm:flex-row flex-wrap gap-2 shrink-0">
          {blurRect && (
            <button
              onClick={applyBlur}
              className="flex-1 py-3 bg-primary-600 text-white rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-primary-700 transition-colors"
            >
              <Maximize2 size={18} /> Aplicar Privacidade
            </button>
          )}

          {blurApplied && !blurRect && (
            <button
              onClick={addMoreBlur}
              className="py-3 px-4 border border-slate-300 text-slate-700 rounded-xl hover:bg-slate-50 flex items-center justify-center gap-1 transition-colors font-medium"
            >
              + Outra Área
            </button>
          )}

          {(blurApplied || blurRect) && (
            <button
              onClick={resetBlur}
              className="py-3 px-4 border border-slate-200 text-slate-500 rounded-xl hover:bg-slate-50 flex items-center justify-center gap-1 transition-colors"
            >
              <RotateCcw size={15} /> Refazer
            </button>
          )}

          <button
            onClick={handleConfirm}
            className={`flex-1 py-3 rounded-xl font-bold flex items-center justify-center gap-2 transition-colors ${
              blurApplied
                ? 'bg-primary-600 text-white hover:bg-primary-700'
                : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
            }`}
          >
            <Check size={18} /> {blurApplied ? 'Confirmar Foto' : 'Usar Sem Blur'}
          </button>
        </div>
      </div>
    </div>
  );
}
