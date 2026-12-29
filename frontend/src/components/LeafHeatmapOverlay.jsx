import React, { useEffect, useRef, useState } from 'react';
import { Flame, Eye, EyeOff } from 'lucide-react';

/**
 * Client-side pixel lesion heatmap overlay for scanned plant leaf images.
 * Identifies brownish/dark necrotic spots, rust-orange lesions, and yellowed
 * chlorosis zones relative to healthy green foliage, then overlays a smooth
 * thermal heatmap and bounding region box.
 */
const LeafHeatmapOverlay = ({ imageUrl, isHealthy = false, onStats }) => {
  const canvasRef = useRef(null);
  const [showHeatmap, setShowHeatmap] = useState(!isHealthy);
  const [affectedPct, setAffectedPct] = useState(0);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!imageUrl) return;
    let cancelled = false;

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (cancelled || !canvasRef.current) return;
      const canvas = canvasRef.current;
      const maxW = 520;
      const scale = Math.min(1, maxW / (img.naturalWidth || 400));
      const w = Math.max(120, Math.round((img.naturalWidth || 400) * scale));
      const h = Math.max(120, Math.round((img.naturalHeight || 300) * scale));
      canvas.width = w;
      canvas.height = h;

      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, w, h);

      if (!showHeatmap) {
        setReady(true);
        return;
      }

      try {
        const src = ctx.getImageData(0, 0, w, h);
        const data = src.data;
        const heatCanvas = document.createElement('canvas');
        heatCanvas.width = w;
        heatCanvas.height = h;
        const hCtx = heatCanvas.getContext('2d');
        const hImg = hCtx.createImageData(w, h);
        const hData = hImg.data;

        let leafPixels = 0;
        let spotPixels = 0;
        let minX = w, minY = h, maxX = 0, maxY = 0;

        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const idx = (y * w + x) * 4;
            const r = data[idx];
            const g = data[idx + 1];
            const b = data[idx + 2];

            const max = Math.max(r, g, b);
            const min = Math.min(r, g, b);
            const delta = max - min;
            const val = max / 255;
            const sat = max === 0 ? 0 : delta / max;

            // Convert RGB -> Hue (0..360)
            let hue = 0;
            if (delta !== 0) {
              if (max === r) hue = 60 * (((g - b) / delta) % 6);
              else if (max === g) hue = 60 * ((b - r) / delta + 2);
              else hue = 60 * ((r - g) / delta + 4);
              if (hue < 0) hue += 360;
            }

            // Skip very bright white background or pure pitch black borders
            const isLeafCandidate = sat > 0.14 && val > 0.1 && val < 0.96;
            if (!isLeafCandidate) continue;

            // Healthy green foliage hue (~70..165)
            const isGreen = hue >= 68 && hue <= 165 && g >= r * 0.95;
            // Diseased/stressed signs: yellow chlorosis, rust/orange, brown necrotic spots
            const isYellow = hue >= 36 && hue < 68 && sat > 0.28 && val > 0.3;
            const isBrownRust = (hue >= 5 && hue < 42 && sat > 0.24 && val < 0.78) || (r > g * 1.15 && r > b * 1.25 && val < 0.7);
            const isDarkLesion = val < 0.28 && sat > 0.18 && !isGreen;

            if (isGreen || isYellow || isBrownRust || isDarkLesion) {
              leafPixels++;
            }

            let intensity = 0;
            if (!isHealthy) {
              if (isBrownRust || isDarkLesion) intensity = 1.0;
              else if (isYellow) intensity = 0.65;
            }

            if (intensity > 0) {
              spotPixels++;
              if (x < minX) minX = x;
              if (x > maxX) maxX = x;
              if (y < minY) minY = y;
              if (y > maxY) maxY = y;

              // Thermal red/orange/yellow gradient
              hData[idx] = 255;
              hData[idx + 1] = intensity > 0.85 ? 55 : 190;
              hData[idx + 2] = 20;
              hData[idx + 3] = Math.round(intensity * 145);
            }
          }
        }

        hCtx.putImageData(hImg, 0, 0);
        ctx.save();
        ctx.filter = 'blur(3px)';
        ctx.drawImage(heatCanvas, 0, 0);
        ctx.restore();

        const pct = leafPixels > 0 ? Math.min(95, Math.round((spotPixels / leafPixels) * 100)) : 0;
        const finalPct = isHealthy ? 0 : Math.max(pct, 0);
        setAffectedPct(finalPct);
        if (onStats) onStats(finalPct);

        // Draw dashed bounding box around main affected cluster
        if (!isHealthy && spotPixels > 80 && maxX > minX && maxY > minY) {
          ctx.save();
          ctx.strokeStyle = '#fb7185';
          ctx.lineWidth = 2.5;
          ctx.setLineDash([8, 6]);
          const pad = 8;
          ctx.strokeRect(
            Math.max(4, minX - pad),
            Math.max(4, minY - pad),
            Math.min(w - 8, maxX - minX + pad * 2),
            Math.min(h - 8, maxY - minY + pad * 2)
          );
          ctx.restore();
        }
      } catch {
        // Cross-origin tainted canvas fallback: just keep original photo
      }
      setReady(true);
    };
    img.src = imageUrl;

    return () => {
      cancelled = true;
    };
  }, [imageUrl, showHeatmap, isHealthy]);

  if (!imageUrl) return null;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-extrabold text-slate-700 dark:text-slate-200">
          <Flame className="w-4 h-4 text-rose-500" />
          <span>Affected Area Heatmap</span>
          {!isHealthy && showHeatmap && ready && (
            <span className="px-2 py-0.5 rounded-full bg-rose-100 dark:bg-rose-950/70 text-rose-700 dark:text-rose-300 text-[10px] font-black">
              ~{affectedPct}% spotted area
            </span>
          )}
          {isHealthy && (
            <span className="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 text-[10px] font-black">
              No lesions detected
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => setShowHeatmap((s) => !s)}
          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-[11px] font-bold border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
        >
          {showHeatmap ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
          {showHeatmap ? 'Hide Overlay' : 'Show Heatmap'}
        </button>
      </div>

      <div className="relative rounded-2xl overflow-hidden bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-center max-h-80">
        <canvas ref={canvasRef} className="max-h-80 w-auto max-w-full object-contain" />
        {showHeatmap && !isHealthy && (
          <div className="absolute bottom-2.5 right-2.5 flex items-center gap-2 px-2.5 py-1 rounded-lg bg-slate-950/80 text-[10px] font-bold text-white border border-slate-700">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400" /> Mild
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500 ml-1" /> Severe
          </div>
        )}
      </div>
    </div>
  );
};

export default LeafHeatmapOverlay;
