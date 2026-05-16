import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { getPatients, getSessionsWithPhotos, updateClinicSettings } from '../services/db';
import { CloudinaryService } from '../services/cloudinary';
import { db } from '../firebase';
import { doc, getDoc, updateDoc, increment } from 'firebase/firestore';
import { useQuota } from '../hooks/useQuota';
import { ChevronRight, ChevronLeft, Download, Share2, Settings2, Check, Loader2, Upload, Sparkles, Image as ImageIcon } from 'lucide-react';

const TEMPLATES = [
  { id: 'side', label: 'Lado a Lado', desc: '◧◨' },
  { id: 'diagonal', label: 'Diagonal', desc: '◩◧' },
  { id: 'stacked', label: 'Empilhado', desc: '⬒' },
];
const FORMATS = [
  { id: 'square', label: 'Feed Quadrado (1:1)', w: 1080, h: 1080 },
  { id: 'portrait', label: 'Feed Retrato (4:5)', w: 1080, h: 1350 },
  { id: 'stories', label: 'Stories / Reels / TikTok (9:16)', w: 1080, h: 1920 },
];

function covered(ctx, img, x, y, w, h, zoom = 1, offsetX = 0, offsetY = 0) {
  if (!img) return;
  const s = Math.max(w / img.width, h / img.height) * zoom;
  const iw = img.width * s;
  const ih = img.height * s;
  const ix = x + (w - iw) / 2 + offsetX;
  const iy = y + (h - ih) / 2 + offsetY;
  ctx.drawImage(img, ix, iy, iw, ih);
}

function wrapText(ctx, text, x, y, maxW, lh) {
  const words = (text || '').split(' ');
  let line = '';
  for (const w of words) {
    const t = line + w + ' ';
    if (ctx.measureText(t).width > maxW && line) { ctx.fillText(line, x, y); line = w + ' '; y += lh; }
    else line = t;
  }
  ctx.fillText(line, x, y);
  return y + lh;
}

function renderCanvas(canvas, { template, format, bImg, aImg, color, name, logo, title, caption, tags, zoomB = 1, zoomA = 1, offB = {x:0,y:0}, offA = {x:0,y:0}, blurZonesB = [], blurZonesA = [], isExport = false }) {
  if (!canvas || !bImg || !aImg) return;
  const fmt = FORMATS.find(f => f.id === format) || FORMATS[0];
  canvas.width = fmt.w; canvas.height = fmt.h;
  const ctx = canvas.getContext('2d');
  const W = fmt.w, H = fmt.h;

  // Background Slate Deep (Sofisticado)
  ctx.fillStyle = '#020617'; ctx.fillRect(0, 0, W, H);

  // Proporção da Foto (Ajustada para 70% para dar mais espaço ao texto inferior)
  const photoH = Math.round(H * 0.70);
  const infoY = photoH;

  // Helper para badges
  const drawBadge = (lbl, x, y) => {
    const bw = 150, bh = 50;
    const angle = -6 * (Math.PI / 180); 
    ctx.save();
    ctx.translate(x + bw/2, y + bh/2);
    ctx.rotate(angle);
    ctx.shadowColor = 'rgba(0,0,0,0.5)';
    ctx.shadowBlur = 20;
    ctx.shadowOffsetY = 10;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(-bw/2, -bh/2, bw, bh, 12);
    else ctx.rect(-bw/2, -bh/2, bw, bh); 
    ctx.fillStyle = color; ctx.fill();
    ctx.globalAlpha = 0.4;
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#fff';
    ctx.font = '900 22px sans-serif';
    ctx.textAlign = 'center';
    ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    ctx.fillText(lbl, 0, 10);
    ctx.restore();
  };

  const drawDivider = (x1, y1, x2, y2) => {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 4;
    ctx.shadowColor = color;
    ctx.shadowBlur = 15;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.restore();
  };

  if (template === 'side') {
    const half = Math.round(W / 2);
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, half, photoH); ctx.clip(); 
    covered(ctx, bImg, 0, 0, half, photoH, zoomB, offB.x, offB.y); ctx.restore();
    ctx.save(); ctx.beginPath(); ctx.rect(half, 0, half, photoH); ctx.clip(); 
    covered(ctx, aImg, half, 0, half, photoH, zoomA, offA.x, offA.y); ctx.restore();
    drawDivider(half, 0, half, photoH);
    drawBadge('ANTES', 30, 30);
    drawBadge('DEPOIS', W - 180, 30);
  } else if (template === 'diagonal') {
    ctx.save(); ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(W*0.55,0); ctx.lineTo(W*0.45,photoH); ctx.lineTo(0,photoH); ctx.closePath(); ctx.clip(); 
    covered(ctx, bImg, 0, 0, W*0.55, photoH, zoomB, offB.x, offB.y); ctx.restore();
    ctx.save(); ctx.beginPath(); ctx.moveTo(W*0.55,0); ctx.lineTo(W,0); ctx.lineTo(W,photoH); ctx.lineTo(W*0.45,photoH); ctx.closePath(); ctx.clip(); 
    covered(ctx, aImg, W*0.45, 0, W*0.55, photoH, zoomA, offA.x, offA.y); ctx.restore();
    drawDivider(W*0.55, 0, W*0.45, photoH);
    drawBadge('ANTES', 30, 30);
    drawBadge('DEPOIS', W - 180, 30);
  } else {
    const hH = Math.round(photoH / 2);
    ctx.save(); ctx.beginPath(); ctx.rect(0,0,W,hH); ctx.clip(); 
    covered(ctx,bImg,0,0,W,hH, zoomB, offB.x, offB.y); ctx.restore();
    ctx.save(); ctx.beginPath(); ctx.rect(0,hH,W,hH); ctx.clip(); 
    covered(ctx,aImg,0,hH,W,hH, zoomA, offA.x, offA.y); ctx.restore();
    drawDivider(0, hH, W, hH);
    drawBadge('ANTES', 30, 30);
    drawBadge('DEPOIS', 30, hH + 30);
  }

  // Rodapé Estilo "Card" Moderno
  const margin = 30;
  const cardY = infoY + 20;
  const cardH = H - cardY - margin;
  const pad = 40;

  ctx.save();
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(margin, cardY, W - margin*2, cardH, 24);
  else ctx.rect(margin, cardY, W - margin*2, cardH);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.05)';
  ctx.stroke();
  ctx.restore();

  let y = cardY + 60;
  ctx.fillStyle = color; 
  ctx.font = 'bold 20px sans-serif'; 
  ctx.textAlign = 'left';
  ctx.letterSpacing = '2px';
  ctx.fillText((name || '').toUpperCase(), margin + pad, y); 
  ctx.letterSpacing = '0px'; y += 50;
  
  // Título (Ajuste dinâmico se for muito longo)
  ctx.fillStyle = '#fff'; 
  const titleSize = title.length > 25 ? 40 : 48;
  ctx.font = `bold ${titleSize}px sans-serif`; 
  y = wrapText(ctx, title, margin + pad, y, W - margin*2 - pad*2 - (logo ? 160 : 0), titleSize + 10) + 12;
  
  // Legenda (Ajuste para garantir que apareça)
  if (caption) { 
    ctx.fillStyle = '#94a3b8'; 
    ctx.font = '28px sans-serif'; // Fonte levemente menor para garantir encaixe
    const maxLines = title.length > 20 ? 1 : 2; // Limita linhas se o título for muito grande
    wrapText(ctx, caption, margin + pad, y, W - margin*2 - pad*2, 38); 
  }
  
  // Hashtags (Sempre na base)
  if (tags) { 
    ctx.fillStyle = color; 
    ctx.globalAlpha = 0.8;
    ctx.font = 'bold 26px sans-serif'; 
    wrapText(ctx, tags, margin + pad, H - margin - 40, W - margin*2 - pad*2, 36); 
    ctx.globalAlpha = 1;
  }

  // Logo
  if (logo) {
    const ls = 130; 
    const lx = W - margin - pad - ls;
    const ly = cardY + 50;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.3)';
    ctx.shadowBlur = 15;
    ctx.beginPath();
    ctx.arc(lx + ls/2, ly + ls/2, ls/2, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = '#fff';
    ctx.fill();
    const aspect = logo.width / logo.height;
    let lw = ls; let lh = ls / aspect;
    if (lh > ls) { lh = ls; lw = ls * aspect; }
    ctx.drawImage(logo, lx + (ls - lw)/2, ly + (ls - lh)/2, lw, lh);
    ctx.restore();
    ctx.strokeStyle = color; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(lx + ls/2, ly + ls/2, ls/2, 0, Math.PI * 2); ctx.stroke();
    // Desenhar Blur Zones (Se houver)
    const drawBlurs = (zones, baseX, baseY, baseW, baseH) => {
      if (!zones || zones.length === 0) return;
      ctx.save();
      zones.forEach(z => {
        const bx = baseX + z.x;
        const by = baseY + z.y;
        // Técnica de Blur em área específica: capturar a área, aplicar filtro e redesenhar
        const tempCanvas = document.createElement('canvas');
        tempCanvas.width = z.w; tempCanvas.height = z.h;
        const tctx = tempCanvas.getContext('2d');
        tctx.drawImage(canvas, bx, by, z.w, z.h, 0, 0, z.w, z.h);
        
        ctx.save();
        ctx.filter = 'blur(20px)';
        ctx.drawImage(tempCanvas, bx, by);
        ctx.restore();
        
        // Borda sutil para indicar área protegida
        ctx.strokeStyle = 'rgba(255,255,255,0.2)';
        ctx.lineWidth = 1;
        ctx.strokeRect(bx, by, z.w, z.h);
      });
      ctx.restore();
    };

    if (template === 'side') {
      const half = Math.round(W / 2);
      drawBlurs(blurZonesB, 0, 0, half, photoH);
      drawBlurs(blurZonesA, half, 0, half, photoH);
    } else if (template === 'diagonal') {
      drawBlurs(blurZonesB, 0, 0, W, photoH);
      drawBlurs(blurZonesA, 0, 0, W, photoH);
    } else {
      const hH = Math.round(photoH / 2);
      drawBlurs(blurZonesB, 0, 0, W, hH);
      drawBlurs(blurZonesA, 0, hH, W, hH);
    }
  }

  // Marca d'água "MODELO" (Apenas se NÃO for exportação)
  if (!isExport) {
    ctx.save();
    ctx.font = 'bold 120px sans-serif';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.translate(W / 2, photoH / 2);
    ctx.rotate(-Math.PI / 4);
    
    // Padrão repetido
    for (let i = -2; i <= 2; i++) {
      for (let j = -2; j <= 2; j++) {
        ctx.fillText('MODELO', i * 500, j * 300);
      }
    }
    ctx.restore();
  }
}

function loadMedia(url) {
  return new Promise((res) => {
    if (!url) return res(null);
    const isVid = url.match(/\.(mp4|webm|mov|avi)($|\?)/i);
    if (isVid) {
      const vid = document.createElement('video');
      vid.crossOrigin = 'anonymous'; vid.muted = true; vid.loop = true; vid.playsInline = true;
      vid.oncanplaythrough = () => res({ type: 'video', el: vid });
      vid.onerror = () => res(null);
      vid.src = url; vid.load();
    } else {
      const img = new Image(); img.crossOrigin = 'anonymous';
      img.onload = () => res({ type: 'image', el: img });
      img.onerror = () => res(null);
      img.src = url;
    }
  });
}

export default function MarketingStudio() {
  const { tenantId } = useAuth();
  const { quotaData, hasQuota, refresh: refreshQuota } = useQuota();
  const { clinicName, activeTheme, logoUrl: globalLogoUrl } = useTheme();
  const canvasRef = useRef(null);
  const fileRef = useRef(null);

  const [step, setStep] = useState(1);
  const [patients, setPatients] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [selPatient, setSelPatient] = useState('');
  const [before, setBefore] = useState(null);
  const [after, setAfter] = useState(null);
  const [template, setTemplate] = useState('side');
  const [format, setFormat] = useState('square');
  const [title, setTitle] = useState('Transformação Incrível! ✨');
  const [caption, setCaption] = useState('');
  const [tags, setTags] = useState('#estetica #beleza #resultado');
  const [logoUrl, setLogoUrl] = useState(globalLogoUrl || '');
  const [logoFile, setLogoFile] = useState(null);
  const [rendering, setRendering] = useState(false);
  const [showConfig, setShowConfig] = useState(false);
  const [savingConfig, setSavingConfig] = useState(false);
  const [configLoaded, setConfigLoaded] = useState(false);
  
  // Estados para Ajuste Fino das Fotos
  const [zoomB, setZoomB] = useState(1);
  const [zoomA, setZoomA] = useState(1);
  const [offB, setOffB] = useState({ x: 0, y: 0 });
  const [offA, setOffA] = useState({ x: 0, y: 0 });

  // Interatividade do Canvas
  const [isDragging, setIsDragging] = useState(false);
  const [dragTarget, setDragTarget] = useState(null); // 'before' ou 'after'
  const [lastPos, setLastPos] = useState({ x: 0, y: 0 });
  const [lastDist, setLastDist] = useState(0); // Para pinch zoom

  const getCanvasPos = (e) => {
    const rect = canvasRef.current.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return {
      x: (clientX - rect.left) * (canvasRef.current.width / rect.width),
      y: (clientY - rect.top) * (canvasRef.current.height / rect.height)
    };
  };

  const handleStart = (e) => {
    const pos = getCanvasPos(e);
    const photoH = canvasRef.current.height * 0.75;
    if (pos.y > photoH) return; // Fora da área da foto

    // Detectar clique em Blur Zone existente
    const checkBlurClick = (pos, zones, target) => {
      const idx = zones.findIndex(z => pos.x >= z.x && pos.x <= z.x + z.w && pos.y >= z.y && pos.y <= z.y + z.h);
      if (idx !== -1) {
        setActiveBlur({ target, index: idx });
        return true;
      }
      return false;
    };

    if (checkBlurClick(pos, blurZonesB, 'before')) return;
    if (checkBlurClick(pos, blurZonesA, 'after')) return;

    setIsDragging(true);
    setLastPos(pos);
    
    // Identificar alvo (antes/depois) com base no template
    if (template === 'side' || template === 'diagonal') {
      setDragTarget(pos.x < canvasRef.current.width / 2 ? 'before' : 'after');
    } else {
      setDragTarget(pos.y < photoH / 2 ? 'before' : 'after');
    }

    if (e.touches && e.touches.length === 2) {
      const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
      setLastDist(d);
    }
  };

  const handleMove = (e) => {
    if (!isDragging) return;
    e.preventDefault();

    if (e.touches && e.touches.length === 2) {
      // Pinch Zoom
      const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
      if (lastDist > 0) {
        const delta = (d - lastDist) / 100;
        if (dragTarget === 'before') setZoomB(z => Math.max(0.5, Math.min(4, z + delta)));
        else setZoomA(z => Math.max(0.5, Math.min(4, z + delta)));
      }
      setLastDist(d);
      return;
    }

    const pos = getCanvasPos(e);
    const dx = pos.x - lastPos.x;
    const dy = pos.y - lastPos.y;

    if (activeBlur) {
      // Mover Zona de Blur
      if (activeBlur.target === 'before') {
        setBlurZonesB(prev => prev.map((z, i) => i === activeBlur.index ? { ...z, x: z.x + dx, y: z.y + dy } : z));
      } else {
        setBlurZonesA(prev => prev.map((z, i) => i === activeBlur.index ? { ...z, x: z.x + dx, y: z.y + dy } : z));
      }
    } else {
      // Mover Foto/Vídeo
      if (dragTarget === 'before') setOffB(prev => ({ x: prev.x + dx, y: prev.y + dy }));
      else setOffA(prev => ({ x: prev.x + dx, y: prev.y + dy }));
    }

    setLastPos(pos);
  };

  const handleEnd = () => {
    setIsDragging(false);
    setDragTarget(null);
    setActiveBlur(null);
    setLastDist(0);
  };

  const primaryColor = activeTheme?.palette?.[600] || activeTheme?.baseColor || '#7c3aed';

  // Load clinic config + patients
  useEffect(() => {
    if (!tenantId) return;
    getPatients(tenantId).then(setPatients);
    getDoc(doc(db, 'clinicas', tenantId)).then(snap => {
      if (snap.exists()) {
        const d = snap.data();
        if (d.marketing) {
          setTags(d.marketing.hashtags || tags);
          setCaption(d.marketing.caption || '');
          setTitle(d.marketing.title || title);
          // Prioriza a logo de marketing se existir, senão usa a global
          setLogoUrl(d.marketing.logoUrl || globalLogoUrl || '');
        } else {
          setLogoUrl(globalLogoUrl || '');
        }
      }
      setConfigLoaded(true);
    });
  }, [tenantId, globalLogoUrl]);

  // Load sessions for selected patient
  useEffect(() => {
    if (!tenantId || !selPatient) { setSessions([]); return; }
    getSessionsWithPhotos(tenantId).then(all => {
      setSessions(all.filter(s => s.patientId === selPatient));
    });
  }, [selPatient, tenantId]);

  const [mediaB, setMediaB] = useState(null);
  const [mediaA, setMediaA] = useState(null);
  const [logoMedia, setLogoMedia] = useState(null);
  const [isRecording, setIsRecording] = useState(false);
  const [blurZonesB, setBlurZonesB] = useState([]);
  const [blurZonesA, setBlurZonesA] = useState([]);
  const [activeBlur, setActiveBlur] = useState(null); // { target: 'before'|'after', index }

  // Collect all media from sessions
  const allMedia = sessions.flatMap(s => {
    const urls = s.imageUrls?.length ? s.imageUrls : (s.imageUrl ? [s.imageUrl] : []);
    return urls.map(url => ({ 
      url, 
      sessionId: s.id, 
      date: s.date,
      isVideo: url.match(/\.(mp4|webm|mov|avi)($|\?)/i)
    }));
  });

  // Loop de renderização para vídeos
  useEffect(() => {
    if (step !== 4 || !canvasRef.current) return;
    let animId;
    const loop = () => {
      renderCanvas(canvasRef.current, { 
        template, format, 
        bImg: mediaB?.el, aImg: mediaA?.el, 
        color: primaryColor, name: clinicName, logo: logoMedia?.el, 
        title, caption, tags,
        zoomB, zoomA, offB, offA,
        blurZonesB, blurZonesA,
        isExport: false // No preview sempre mostra watermark
      });
      animId = requestAnimationFrame(loop);
    };
    
    // Iniciar vídeos
    if (mediaB?.type === 'video') mediaB.el.play();
    if (mediaA?.type === 'video') mediaA.el.play();
    
    animId = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(animId);
      if (mediaB?.type === 'video') mediaB.el.pause();
      if (mediaA?.type === 'video') mediaA.el.pause();
    };
  }, [step, mediaB, mediaA, logoMedia, template, format, primaryColor, clinicName, title, caption, tags, zoomB, zoomA, offB, offA]);

  const prepareMedia = useCallback(async () => {
    if (!before || !after) return;
    setRendering(true);
    const [b, a, l] = await Promise.all([loadMedia(before), loadMedia(after), loadMedia(logoUrl)]);
    setMediaB(b); setMediaA(a); setLogoMedia(l);
    setRendering(false);
  }, [before, after, logoUrl]);

  useEffect(() => { if (step === 4) prepareMedia(); }, [step, prepareMedia]);

  const handleLogoUpload = async (e) => {
    const file = e.target.files[0]; if (!file) return;
    setLogoFile(file);
    setLogoUrl(URL.createObjectURL(file));
  };

  const saveConfig = async () => {
    setSavingConfig(true);
    try {
      let finalLogoUrl = logoUrl;
      if (logoFile && !logoUrl.startsWith('http')) {
        finalLogoUrl = await CloudinaryService.uploadImagem(logoFile, tenantId);
        setLogoUrl(finalLogoUrl);
        setLogoFile(null);
      }
      await updateClinicSettings(tenantId, { marketing: { hashtags: tags, caption, title, logoUrl: finalLogoUrl } });
      alert('✅ Configurações salvas!');
      setShowConfig(false);
    } catch (e) { alert('Erro: ' + e.message); }
    setSavingConfig(false);
  };

  const [isExporting, setIsExporting] = useState(false);

  const handleDownload = async () => {
    const canvas = canvasRef.current; if (!canvas) return;
    
    if (!hasQuota('marketing')) {
      return alert("⚠️ Limite de exportações atingido para o seu plano. Faça um upgrade para continuar.");
    }

    setIsExporting(true);
    try {
      // Criar canvas offscreen para evitar conflito com o loop de renderização do preview
      const offCanvas = document.createElement('canvas');
      renderCanvas(offCanvas, { 
        template, format, 
        bImg: mediaB?.el, aImg: mediaA?.el, 
        color: primaryColor, name: clinicName, logo: logoMedia?.el, 
        title, caption, tags,
        zoomB, zoomA, offB, offA,
        blurZonesB, blurZonesA,
        isExport: true 
      });

      const a = document.createElement('a'); 
      a.download = `arte-${selPatient}-${Date.now()}.png`; 
      a.href = offCanvas.toDataURL('image/png'); 
      a.click();

      // Consumir cota
      await updateDoc(doc(db, 'clinicas', tenantId), {
        'contadores.marketing': increment(1)
      });
      refreshQuota();
    } catch (e) {
      console.error("Erro no download:", e);
      alert("Erro ao processar download: " + e.message);
    } finally {
      setIsExporting(false);
    }
  };

  const handleShare = async () => {
    const canvas = canvasRef.current; if (!canvas) return;
    if (!hasQuota('marketing')) {
      return alert("⚠️ Limite de exportações atingido para o seu plano. Faça um upgrade para continuar.");
    }
    
    setIsExporting(true);
    try {
      const offCanvas = document.createElement('canvas');
      renderCanvas(offCanvas, { 
        template, format, 
        bImg: mediaB?.el, aImg: mediaA?.el, 
        color: primaryColor, name: clinicName, logo: logoMedia?.el, 
        title, caption, tags,
        zoomB, zoomA, offB, offA,
        blurZonesB, blurZonesA,
        isExport: true 
      });

      const blob = await new Promise(res => offCanvas.toBlob(res, 'image/png'));
      const file = new File([blob], `antes-depois-${Date.now()}.png`, { type: 'image/png' });

      if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: title,
          text: `${title}\n\n${caption}\n\n${tags}`
        });
        
        await updateDoc(doc(db, 'clinicas', tenantId), {
          'contadores.marketing': increment(1)
        });
        refreshQuota();
      } else {
        const a = document.createElement('a');
        a.download = file.name;
        const url = URL.createObjectURL(blob);
        a.href = url;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        alert("O compartilhamento direto não é suportado neste dispositivo. O arquivo foi baixado para que você possa postar manualmente.");
      }
    } catch (e) {
      if (e.name !== 'AbortError') {
        console.error("Erro ao compartilhar:", e);
        alert("Erro ao compartilhar: " + e.message);
      }
    } finally {
      setIsExporting(false);
    }
  };

  const handleRecord = async () => {
    const canvas = canvasRef.current; if (!canvas) return;

    if (!hasQuota('marketing')) {
      return alert("⚠️ Limite de exportações atingido para o seu plano. Faça um upgrade para continuar.");
    }

    setIsRecording(true);
    
    const stream = canvas.captureStream(30);
    const recorder = new MediaRecorder(stream, { mimeType: 'video/webm;codecs=vp9' });
    const chunks = [];
    recorder.ondataavailable = e => chunks.push(e.data);
    recorder.onstop = async () => {
      const blob = new Blob(chunks, { type: 'video/webm' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a'); 
      a.download = `video-${selPatient}-${Date.now()}.webm`; 
      a.href = url; 
      a.click();
      
      // Consumir cota
      await updateDoc(doc(db, 'clinicas', tenantId), {
        'contadores.marketing': increment(1)
      });
      refreshQuota();
      setIsRecording(false);
    };
    recorder.start();
    setTimeout(() => recorder.stop(), 5000);
  };

  const canGoToStep = (target) => {
    if (target === 1) return true;
    if (target === 2) return selPatient && before && after;
    if (target === 3) return selPatient && before && after;
    if (target === 4) return selPatient && before && after;
    return false;
  };

  const steps = ['Fotos', 'Template', 'Texto', 'Publicar'];

  return (
    <div className="max-w-2xl mx-auto pb-24 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-2"><Sparkles className="text-primary-600" size={24} /> Marketing Studio</h2>
          <p className="text-slate-500 text-sm">Crie artes de antes & depois em segundos.</p>
        </div>
        <button onClick={() => setShowConfig(!showConfig)} className="p-2 text-slate-500 hover:text-primary-600 hover:bg-primary-50 rounded-xl transition-colors">
          <Settings2 size={22} />
        </button>
      </div>

      {/* Config Panel */}
      {showConfig && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 shadow-sm">
          <h3 className="font-bold text-slate-700">⚙️ Pré-configurações Padrão</h3>
          <div>
            <label className="text-sm font-medium text-slate-600">Logo da Clínica</label>
            <div className="flex items-center gap-3 mt-1">
              {logoUrl && <img src={logoUrl} alt="logo" className="w-14 h-14 rounded-full object-cover border border-slate-200" />}
              <button onClick={() => fileRef.current?.click()} className="flex items-center gap-2 px-4 py-2 border border-slate-200 rounded-xl text-sm hover:bg-slate-50">
                <Upload size={16} /> {logoUrl ? 'Trocar Logo' : 'Enviar Logo'}
              </button>
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleLogoUpload} />
            </div>
          </div>
          <div><label className="text-sm font-medium text-slate-600">Título Padrão</label>
            <input value={title} onChange={e => setTitle(e.target.value)} className="mt-1 w-full p-2 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-primary-500" /></div>
          <div><label className="text-sm font-medium text-slate-600">Legenda Padrão</label>
            <input value={caption} onChange={e => setCaption(e.target.value)} className="mt-1 w-full p-2 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-primary-500" /></div>
          <div><label className="text-sm font-medium text-slate-600">Hashtags Padrão</label>
            <input value={tags} onChange={e => setTags(e.target.value)} className="mt-1 w-full p-2 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-primary-500" /></div>
          <button onClick={saveConfig} disabled={savingConfig} className="w-full py-3 bg-primary-600 text-white rounded-xl font-bold hover:bg-primary-700 transition-colors disabled:opacity-50">
            {savingConfig ? 'Salvando...' : '💾 Salvar Configurações'}
          </button>
        </div>
      )}

      {/* Progress Steps */}
      <div className="flex items-center gap-1 bg-white rounded-2xl border border-slate-200 p-3">
        {steps.map((s, i) => (
          <React.Fragment key={s}>
            <button 
              onClick={() => {
                if (canGoToStep(i + 1)) setStep(i + 1);
              }} 
              className={`flex-1 py-2 rounded-xl text-sm font-semibold transition-colors ${step === i+1 ? 'bg-primary-600 text-white' : canGoToStep(i + 1) ? 'text-primary-600 hover:bg-primary-50 cursor-pointer' : 'text-slate-400 cursor-default'}`}
            >
              {i+1 < step ? <Check size={14} className="inline mr-1" /> : null}{s}
            </button>
            {i < 3 && <ChevronRight size={14} className="text-slate-300 shrink-0" />}
          </React.Fragment>
        ))}
      </div>

      {/* STEP 1: Fotos */}
      {step === 1 && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-5">
            <label className="block text-sm font-bold text-slate-700 mb-2">1. Selecione o Paciente</label>
            <select value={selPatient} onChange={e => { setSelPatient(e.target.value); setBefore(null); setAfter(null); }}
              className="w-full p-3 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-primary-500">
              <option value="">Escolha um paciente...</option>
              {patients.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>

          {selPatient && (
            <div className="bg-white rounded-2xl border border-slate-200 p-5">
              <label className="block text-sm font-bold text-slate-700 mb-1">2. Marque as fotos</label>
              <p className="text-xs text-slate-400 mb-3">Toque em uma foto para marcá-la como ANTES ou DEPOIS.</p>
              {allMedia.length === 0 ? (
                <div className="text-center py-10 text-slate-400"><ImageIcon size={40} className="mx-auto mb-2 opacity-30" /><p>Nenhuma mídia encontrada neste paciente.</p></div>
              ) : (
                <div className="grid grid-cols-3 gap-2">
                  {allMedia.map((p, i) => {
                    const isBefore = before === p.url;
                    const isAfter = after === p.url;
                    return (
                      <div key={i} className="relative aspect-square rounded-xl overflow-hidden border-2 cursor-pointer transition-all"
                        style={{ borderColor: isBefore ? '#ef4444' : isAfter ? '#22c55e' : 'transparent' }}
                        onClick={() => {
                          if (!before || (before && after && !isBefore && !isAfter)) setBefore(p.url);
                          else if (before && !after && !isBefore) setAfter(p.url);
                          else if (isBefore) { setBefore(null); }
                          else if (isAfter) { setAfter(null); }
                        }}>
                        {p.isVideo ? (
                          <video src={p.url} className="w-full h-full object-cover" />
                        ) : (
                          <img src={p.url} alt="" className="w-full h-full object-cover" />
                        )}
                        <span className="absolute top-1 left-1 bg-black/60 text-white text-[9px] font-bold px-1.5 py-0.5 rounded shadow-sm">
                          {(() => {
                            if (!p.date) return 'Sem data';
                            if (p.date.toDate) return p.date.toDate().toLocaleDateString('pt-BR');
                            if (typeof p.date === 'string' && p.date.includes('/')) return p.date;
                            try {
                              const d = new Date(p.date + 'T12:00:00');
                              if (!isNaN(d.getTime())) return d.toLocaleDateString('pt-BR');
                              const d2 = new Date(p.date);
                              if (!isNaN(d2.getTime())) return d2.toLocaleDateString('pt-BR');
                            } catch (e) {}
                            return 'Sem data';
                          })()}
                        </span>
                        {p.isVideo && <span className="absolute top-1 right-1 bg-black/50 text-white p-1 rounded-full"><Sparkles size={10} /></span>}
                        {isBefore && <span className="absolute bottom-1 left-1 bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded">ANTES</span>}
                        {isAfter && <span className="absolute bottom-1 left-1 bg-green-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded">DEPOIS</span>}
                      </div>
                    );
                  })}
                </div>
              )}
              {(before || after) && (
                <div className="mt-3 flex gap-2 text-xs">
                  {before && <span className="px-2 py-1 bg-red-50 text-red-600 rounded-lg font-medium">✓ ANTES selecionado</span>}
                  {after && <span className="px-2 py-1 bg-green-50 text-green-600 rounded-lg font-medium">✓ DEPOIS selecionado</span>}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* STEP 2: Template */}
      {step === 2 && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-5">
            <label className="block text-sm font-bold text-slate-700 mb-3">Formato</label>
            <div className="grid grid-cols-2 gap-3">
              {FORMATS.map(f => (
                <button key={f.id} onClick={() => setFormat(f.id)}
                  className={`py-4 px-3 rounded-xl border-2 font-semibold transition-all ${format===f.id ? 'border-primary-500 bg-primary-50 text-primary-700' : 'border-slate-200 text-slate-600 hover:border-primary-200'}`}>
                  <div className={`mx-auto mb-2 bg-slate-200 rounded shadow-inner ${f.id==='square' ? 'w-10 h-10' : f.id==='portrait' ? 'w-10 h-12' : 'w-7 h-14'}`} 
                    style={{backgroundColor: format===f.id ? primaryColor : undefined, opacity: format===f.id ? 1 : 0.4}} />
                  <span className="text-[11px] leading-tight block">{f.label}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-5">
            <label className="block text-sm font-bold text-slate-700 mb-3">Template</label>
            <div className="grid grid-cols-3 gap-3">
              {TEMPLATES.map(t => (
                <button key={t.id} onClick={() => setTemplate(t.id)}
                  className={`py-5 rounded-xl border-2 font-semibold transition-all flex flex-col items-center gap-1 ${template===t.id ? 'border-primary-500 bg-primary-50 text-primary-700' : 'border-slate-200 text-slate-600 hover:border-primary-200'}`}>
                  <span className="text-3xl">{t.desc}</span>
                  <span className="text-xs">{t.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* STEP 3: Texto */}
      {step === 3 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <p className="text-sm text-slate-500">Campos pré-preenchidos com suas configurações. Edite se quiser personalizar esta arte.</p>
          <div><label className="block text-sm font-bold text-slate-700 mb-1">Título Principal</label>
            <input value={title} onChange={e => setTitle(e.target.value)} className="w-full p-3 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-primary-500" /></div>
          <div><label className="block text-sm font-bold text-slate-700 mb-1">Legenda / Procedimento</label>
            <textarea rows={2} value={caption} onChange={e => setCaption(e.target.value)} className="w-full p-3 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 resize-none" /></div>
          <div><label className="block text-sm font-bold text-slate-700 mb-1">Hashtags</label>
            <input value={tags} onChange={e => setTags(e.target.value)} className="w-full p-3 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-primary-500" /></div>
          <div className="p-3 bg-slate-50 rounded-xl text-xs text-slate-500 flex items-start gap-2">
            <span>💡</span><span>A cor da clínica (<strong>{primaryColor}</strong>) e o nome (<strong>{clinicName}</strong>) são aplicados automaticamente do seu tema.</span>
          </div>
        </div>
      )}

      {/* STEP 4: Preview & Interação */}
      {step === 4 && (
        <div className="space-y-4">
          <div className="bg-slate-900 rounded-2xl overflow-hidden flex flex-col items-center p-0 relative">
            
            {rendering && <div className="absolute inset-0 flex items-center justify-center bg-slate-900 z-20"><Loader2 size={32} className="text-white animate-spin" /></div>}
            
            <canvas 
              ref={canvasRef} 
              onMouseDown={handleStart}
              onMouseMove={handleMove}
              onMouseUp={handleEnd}
              onMouseLeave={handleEnd}
              onTouchStart={handleStart}
              onTouchMove={handleMove}
              onTouchEnd={handleEnd}
              className="max-w-full h-auto cursor-move touch-none" 
              style={{ display: rendering ? 'none' : 'block' }} 
            />
          </div>

          {/* Controles de Ajuste Fino unificados no Preview */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-4 shadow-sm">
             <div className="flex items-center justify-between border-b border-slate-100 pb-2 mb-2">
                <div className="flex items-center gap-2 text-primary-600 font-bold">
                   <Settings2 size={18} /> Ajuste Fino
                </div>
                <button onClick={() => { setZoomB(1); setZoomA(1); setOffB({x:0,y:0}); setOffA({x:0,y:0}); }} className="text-[10px] uppercase font-bold text-slate-400 hover:text-primary-600">
                   Resetar Posição
                </button>
             </div>

             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-3 p-3 bg-slate-50 rounded-xl">
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Foto Antes</span>
                    <div className="flex gap-2">
                      <button onClick={() => setBlurZonesB([...blurZonesB, { x: 50, y: 50, w: 150, h: 100 }])} className="text-[10px] bg-slate-200 px-2 py-1 rounded hover:bg-primary-100 text-slate-600">
                        + Blur
                      </button>
                      <button onClick={() => setBlurZonesB([])} className="text-[10px] bg-red-50 px-2 py-1 rounded hover:bg-red-100 text-red-600">
                        Limpar
                      </button>
                      <span className="text-xs font-bold text-primary-600">{Math.round(zoomB * 100)}%</span>
                    </div>
                  </div>
                  <input type="range" min="0.5" max="4" step="0.05" value={zoomB} onChange={e => setZoomB(parseFloat(e.target.value))} className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-primary-600" />
                </div>

                <div className="space-y-3 p-3 bg-slate-50 rounded-xl">
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Foto Depois</span>
                    <div className="flex gap-2">
                      <button onClick={() => setBlurZonesA([...blurZonesA, { x: 50, y: 50, w: 150, h: 100 }])} className="text-[10px] bg-slate-200 px-2 py-1 rounded hover:bg-primary-100 text-slate-600">
                        + Blur
                      </button>
                      <button onClick={() => setBlurZonesA([])} className="text-[10px] bg-red-50 px-2 py-1 rounded hover:bg-red-100 text-red-600">
                        Limpar
                      </button>
                      <span className="text-xs font-bold text-primary-600">{Math.round(zoomA * 100)}%</span>
                    </div>
                  </div>
                  <input type="range" min="0.5" max="4" step="0.05" value={zoomA} onChange={e => setZoomA(parseFloat(e.target.value))} className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-primary-600" />
                </div>
             </div>
          </div>

          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <button 
                onClick={handleDownload} 
                disabled={isExporting}
                className="py-4 bg-slate-800 text-white rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-slate-700 transition-colors shadow-lg shadow-slate-200 disabled:opacity-50"
              >
                {isExporting ? <Loader2 className="animate-spin" /> : <Download size={20} />}
                {isExporting ? '...' : 'PNG'}
              </button>
              <button 
                onClick={handleRecord} 
                disabled={isRecording}
                className={`py-4 rounded-2xl font-bold flex items-center justify-center gap-2 transition-all shadow-lg ${isRecording ? 'bg-red-100 text-red-600 animate-pulse' : 'bg-slate-800 text-white hover:bg-slate-700 shadow-slate-200'}`}
              >
                {isRecording ? <Loader2 className="animate-spin" /> : <Sparkles size={20} />}
                {isRecording ? '...' : 'Vídeo (5s)'}
              </button>
            </div>
            
            <button 
              onClick={handleShare}
              disabled={isExporting || isRecording}
              className="w-full py-4 bg-primary-600 text-white rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-primary-700 transition-all shadow-xl shadow-primary-500/20 disabled:opacity-50"
            >
              <Share2 size={20} /> Compartilhar nas Redes Sociais
            </button>
          </div>
        </div>
      )}

      {/* Navigation */}
      <div className="flex gap-3">
        {step > 1 && (
          <button onClick={() => setStep(s => s - 1)} className="flex items-center gap-2 px-5 py-3 border border-slate-200 text-slate-600 rounded-xl hover:bg-slate-50 font-medium transition-colors">
            <ChevronLeft size={18} /> Voltar
          </button>
        )}
        {step < 4 && (
          <button onClick={() => setStep(s => s + 1)} disabled={!canGoToStep(step + 1)}
            className="flex-1 flex items-center justify-center gap-2 py-3 bg-primary-600 text-white rounded-xl font-bold hover:bg-primary-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed">
            {step === 3 ? 'Finalizar e Publicar' : 'Próximo'} <ChevronRight size={18} />
          </button>
        )}
      </div>
    </div>
  );
}
