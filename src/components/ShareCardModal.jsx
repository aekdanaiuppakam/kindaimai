import React, { useEffect, useRef, useState } from 'react';
import { X, Download, Share2, Sun, Moon } from 'lucide-react';
import OrangeCatSvg from './OrangeCatSvg.jsx';
import { formatBaht } from '../utils/calculator';

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapThaiText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      // Break very long Thai chunks without spaces
      if (ctx.measureText(word).width > maxWidth) {
        let chunk = '';
        for (const ch of word) {
          if (ctx.measureText(chunk + ch).width > maxWidth) {
            lines.push(chunk);
            chunk = ch;
          } else {
            chunk += ch;
          }
        }
        current = chunk;
      } else {
        current = word;
      }
    }
  }
  if (current) lines.push(current);
  return lines;
}

export default function ShareCardModal({
  open,
  mascot,
  activePlan,
  budget,
  streak,
  accessory,
  defaultDark,
  onClose,
  onShared
}) {
  const [cardTheme, setCardTheme] = useState(defaultDark ? 'dark' : 'light');
  const [exporting, setExporting] = useState(false);
  const catSvgRef = useRef(null);

  useEffect(() => {
    setCardTheme(defaultDark ? 'dark' : 'light');
  }, [defaultDark, open]);

  useEffect(() => {
    if (!open) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const isDark = cardTheme === 'dark';
  const firstSeg = activePlan.segments[0];
  const normalSeg = activePlan.segments.find((s) => s.type === 'normal');
  const primaryMission = activePlan.activeMissions[0] || null;

  const headlineLabel = activePlan.hasActiveMission && primaryMission
    ? `เป้าภารกิจ${primaryMission.name} (${formatBaht(primaryMission.cost)} ฿)`
    : mascot.isPreview
      ? mascot.sourceLabel
      : 'งบค่ากินต่อวันของฉัน';

  const subLine =
    activePlan.hasActiveMission && firstSeg && normalSeg
      ? `${firstSeg.days} วันนี้ ${formatBaht(firstSeg.dailyBudget)} ฿/วัน → หลังจากนั้น ${normalSeg.days} วันกลับมา ${formatBaht(normalSeg.dailyBudget)} ฿/วัน`
      : `งบคงเหลือ ${formatBaht(budget.remainingBudget)} ฿ • เหลืออีก ${budget.daysLeft} วัน`;

  const renderCardBlob = async () => {
    const W = 1080;
    const H = 1350;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    // Warm background gradient
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    if (isDark) {
      bgGrad.addColorStop(0, '#1B1714');
      bgGrad.addColorStop(0.55, '#221C18');
      bgGrad.addColorStop(1, '#161311');
    } else {
      bgGrad.addColorStop(0, '#FFF7EE');
      bgGrad.addColorStop(0.5, '#FAF8F4');
      bgGrad.addColorStop(1, '#EEF8F2');
    }
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Subtle ambient orbs
    ctx.save();
    ctx.fillStyle = isDark ? 'rgba(240, 131, 79, 0.14)' : 'rgba(253, 186, 116, 0.25)';
    ctx.beginPath();
    ctx.arc(170, 180, 240, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = isDark ? 'rgba(68, 181, 141, 0.1)' : 'rgba(167, 243, 208, 0.22)';
    ctx.beginPath();
    ctx.arc(920, 1180, 260, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Inner elevated card
    const cardX = 88;
    const cardY = 120;
    const cardW = W - 176;
    const cardH = H - 240;

    ctx.save();
    ctx.shadowColor = isDark ? 'rgba(0,0,0,0.45)' : 'rgba(42,33,24,0.08)';
    ctx.shadowBlur = 46;
    ctx.shadowOffsetY = 18;
    drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 52);
    ctx.fillStyle = isDark ? '#26201C' : '#FFFFFF';
    ctx.fill();
    ctx.restore();

    drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 52);
    ctx.strokeStyle = isDark ? '#38302A' : '#ECE5DA';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Brand top text
    ctx.textAlign = 'center';
    ctx.fillStyle = isDark ? '#B7ACA2' : '#685F58';
    ctx.font = '600 32px "Anuphan", "IBM Plex Sans Thai", sans-serif';
    ctx.fillText('กินได้มั้ย?  •  KinDaiMai', W / 2, cardY + 86);

    // Mood Pill
    const moodText = `${mascot.meta.emoji}  ${mascot.meta.label}`;
    ctx.font = '700 32px "Anuphan", "IBM Plex Sans Thai", sans-serif';
    const pillW = ctx.measureText(moodText).width + 76;
    drawRoundedRect(ctx, W / 2 - pillW / 2, cardY + 118, pillW, 64, 32);
    ctx.fillStyle = isDark ? '#332A24' : '#FFF4EB';
    ctx.fill();
    ctx.strokeStyle = isDark ? '#544337' : '#FAD3B8';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = isDark ? '#F6B087' : '#D45B26';
    ctx.fillText(moodText, W / 2, cardY + 162);

    // Draw serialized Nong Som SVG
    if (catSvgRef.current) {
      const clone = catSvgRef.current.cloneNode(true);
      clone.setAttribute('width', '420');
      clone.setAttribute('height', '382');
      const xml = new XMLSerializer().serializeToString(clone);
      const svgUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(xml)}`;
      await new Promise((resolve) => {
        const img = new Image();
        img.onload = () => {
          ctx.drawImage(img, W / 2 - 205, cardY + 206, 410, 374);
          resolve();
        };
        img.onerror = resolve;
        img.src = svgUrl;
      });
    }

    // Headline label
    ctx.fillStyle = isDark ? '#B7ACA2' : '#685F58';
    ctx.font = '600 34px "Anuphan", "IBM Plex Sans Thai", sans-serif';
    ctx.fillText(headlineLabel, W / 2, cardY + 634);

    // Giant daily budget figure
    ctx.fillStyle = isDark ? '#F6F1EA' : '#241E1A';
    ctx.font = '800 128px "Plus Jakarta Sans", "Anuphan", sans-serif';
    ctx.fillText(`${formatBaht(mascot.dailyAmount)} ฿`, W / 2, cardY + 764);

    ctx.fillStyle = isDark ? '#988E86' : '#988E86';
    ctx.font = '600 34px "Anuphan", "IBM Plex Sans Thai", sans-serif';
    ctx.fillText('งบค่ากินต่อวัน', W / 2, cardY + 816);

    // Sub-line pill
    drawRoundedRect(ctx, cardX + 56, cardY + 852, cardW - 112, 76, 22);
    ctx.fillStyle = isDark ? '#1D1815' : '#FAF7F2';
    ctx.fill();
    ctx.fillStyle = isDark ? '#E3DAD0' : '#4E4640';
    ctx.font = '600 28px "Anuphan", "IBM Plex Sans Thai", sans-serif';
    ctx.fillText(subLine, W / 2, cardY + 900);

    // Speech quote
    ctx.fillStyle = isDark ? '#C7BDB3' : '#574F49';
    ctx.font = '500 30px "Anuphan", "IBM Plex Sans Thai", sans-serif';
    const quoteLines = wrapThaiText(ctx, `“${mascot.speech}”`, cardW - 140).slice(0, 2);
    quoteLines.forEach((line, idx) => {
      ctx.fillText(line, W / 2, cardY + 986 + idx * 44);
    });

    // Streak badge if active
    if (streak > 0) {
      ctx.fillStyle = isDark ? '#F59763' : '#E86F3A';
      ctx.font = '700 28px "Anuphan", "IBM Plex Sans Thai", sans-serif';
      ctx.fillText(`🔥 คุมงบเข้าเป้าติดกัน ${streak} วันแล้ว!`, W / 2, cardY + cardH - 54);
    }

    // Bottom watermark
    ctx.fillStyle = isDark ? '#786E65' : '#988E86';
    ctx.font = '600 26px "Plus Jakarta Sans", "Anuphan", sans-serif';
    ctx.fillText('kindaimai-three.vercel.app', W / 2, H - 56);

    return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  };

  const handleDownload = async () => {
    setExporting(true);
    try {
      const blob = await renderCardBlob();
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `kindaimai-card-${Date.now()}.png`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      onShared?.('บันทึกรูปการ์ดลงเครื่องแล้ว! พร้อมลงสตอรี่เลย 📸');
    } finally {
      setExporting(false);
    }
  };

  const handleNativeShare = async () => {
    setExporting(true);
    try {
      const blob = await renderCardBlob();
      if (!blob) return;
      const file = new File([blob], 'kindaimai-card.png', { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: 'กินได้มั้ย? — งบค่ากินของฉันกับน้องส้ม',
          text: `${headlineLabel}: ${formatBaht(mascot.dailyAmount)} ฿/วัน`
        });
        onShared?.('แชร์การ์ดสำเร็จแล้ว!');
      } else {
        await handleDownload();
      }
    } catch {
      // User dismissed share sheet
    } finally {
      setExporting(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-modal-title"
      onClick={onClose}
    >
      <div className="modal-card share-modal-card" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="modal-close-btn"
          onClick={onClose}
          aria-label="ปิดหน้าต่างการ์ดแชร์"
        >
          <X size={18} />
        </button>

        <h2 id="share-modal-title" className="auth-modal-title" style={{ marginBottom: 4 }}>
          การ์ดแชร์อวดเพื่อน 📸
        </h2>
        <p className="auth-modal-subtitle" style={{ marginBottom: 12 }}>
          เซฟเป็นรูปสวยๆ ลง IG Story หรือส่งเข้ากลุ่ม LINE ได้เลย
        </p>

        {/* Theme Switch for Share Card */}
        <div className="share-theme-row">
          <button
            type="button"
            className={`share-theme-chip ${!isDark ? 'active' : ''}`}
            onClick={() => setCardTheme('light')}
          >
            <Sun size={13} /> โทนครีม
          </button>
          <button
            type="button"
            className={`share-theme-chip ${isDark ? 'active' : ''}`}
            onClick={() => setCardTheme('dark')}
          >
            <Moon size={13} /> โหมดดึก
          </button>
        </div>

        {/* Live Share Card Preview */}
        <div className={`share-card-preview ${isDark ? 'theme-dark' : 'theme-light'}`}>
          <div className="scp-brand">กินได้มั้ย? • KinDaiMai</div>
          <span className="scp-pill">
            {mascot.meta.emoji} {mascot.meta.label}
          </span>
          <div className="scp-cat">
            <OrangeCatSvg mood={mascot.mood} accessory={accessory} svgRef={catSvgRef} />
          </div>
          <div className="scp-label">{headlineLabel}</div>
          <div className="scp-amount num">
            {formatBaht(mascot.dailyAmount)} <span>฿/วัน</span>
          </div>
          <div className="scp-sub">{subLine}</div>
          <p className="scp-quote">“{mascot.speech}”</p>
          {streak > 0 && (
            <div className="scp-streak">🔥 คุมงบเข้าเป้าติดกัน {streak} วัน!</div>
          )}
        </div>

        <div className="confirm-actions" style={{ marginTop: 14 }}>
          <button
            type="button"
            className="confirm-cancel-btn"
            disabled={exporting}
            onClick={handleDownload}
            style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}
          >
            <Download size={15} />
            {exporting ? 'กำลังสร้าง...' : 'บันทึกรูป PNG'}
          </button>
          <button
            type="button"
            className="primary-btn"
            disabled={exporting}
            onClick={handleNativeShare}
            style={{ minHeight: 44 }}
          >
            <Share2 size={15} />
            แชร์ลง Story / LINE
          </button>
        </div>
      </div>
    </div>
  );
}
