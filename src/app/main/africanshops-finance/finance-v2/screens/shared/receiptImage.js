// Draws the receipt to an image (reg-242) so it can be downloaded or shared without any extra library.
// Plain canvas text: a title, the amount, then label / value rows. Long values (a session ID) wrap.

const W = 720; // logical pixels; drawn at the screen's pixel ratio for a sharp image
const PAD = 44;

export function drawReceiptCanvas(lines, { brand = 'AfricanShops', pixelRatio = 2 } = {}) {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const font = (size, weight = 400) => `${weight} ${size}px -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif`;

  // pass 1: work out the height, wrapping long values
  const measure = document.createElement('canvas').getContext('2d');
  const wrap = (text, maxW, f) => {
    measure.font = f;
    const out = [];
    let cur = '';
    String(text).split('').forEach((ch) => {
      if (measure.measureText(cur + ch).width > maxW && cur) { out.push(cur); cur = ch; } else { cur += ch; }
    });
    if (cur) out.push(cur);
    return out;
  };
  let h = PAD + 56; // brand line
  const plan = lines.map((l) => {
    if (l.t === 'head') return { ...l, h: 40 };
    if (l.t === 'amount') return { ...l, h: 70 };
    if (l.t === 'sub') return { ...l, h: 40 };
    if (l.t === 'rule') return { ...l, h: 30 };
    const valLines = wrap(l.value, W - PAD * 2 - 260, font(24, l.strong ? 700 : 500));
    return { ...l, valLines, h: 16 + Math.max(1, valLines.length) * 32 };
  });
  plan.forEach((p) => { h += p.h; });
  h += PAD + 40;

  canvas.width = W * pixelRatio;
  canvas.height = h * pixelRatio;
  ctx.scale(pixelRatio, pixelRatio);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, h);
  ctx.fillStyle = '#16a34a';
  ctx.fillRect(0, 0, W, 10);

  let y = PAD + 24;
  ctx.fillStyle = '#c2410c';
  ctx.font = font(26, 800);
  ctx.textAlign = 'left';
  ctx.fillText(brand, PAD, y);
  y += 32;

  plan.forEach((p) => {
    if (p.t === 'head') { ctx.fillStyle = '#6b7280'; ctx.font = font(24, 600); ctx.textAlign = 'center'; ctx.fillText(p.text, W / 2, y + 24); }
    else if (p.t === 'amount') { ctx.fillStyle = p.tone === 'ok' ? '#15803d' : '#b45309'; ctx.font = font(52, 800); ctx.textAlign = 'center'; ctx.fillText(p.text, W / 2, y + 52); }
    else if (p.t === 'sub') { ctx.fillStyle = '#6b7280'; ctx.font = font(22, 500); ctx.textAlign = 'center'; ctx.fillText(p.text, W / 2, y + 24); }
    else if (p.t === 'rule') { ctx.strokeStyle = '#e5e7eb'; ctx.setLineDash([6, 6]); ctx.beginPath(); ctx.moveTo(PAD, y + 14); ctx.lineTo(W - PAD, y + 14); ctx.stroke(); ctx.setLineDash([]); }
    else {
      ctx.textAlign = 'left'; ctx.fillStyle = '#6b7280'; ctx.font = font(22, 500); ctx.fillText(p.label, PAD, y + 28);
      ctx.textAlign = 'right'; ctx.fillStyle = '#111827'; ctx.font = font(24, p.strong ? 700 : 500);
      p.valLines.forEach((vl, i) => ctx.fillText(vl, W - PAD, y + 28 + i * 32));
    }
    y += p.h;
  });

  ctx.textAlign = 'center';
  ctx.fillStyle = '#9ca3af';
  ctx.font = font(18, 500);
  ctx.fillText(`${brand} · powered by Scanafrique Ltd`, W / 2, h - PAD + 8);
  return canvas;
}

const toBlob = (canvas) =>
  new Promise((resolve) => {
    canvas.toBlob(resolve, 'image/png');
  });

export async function downloadReceiptImage(lines, fileBase) {
  const blob = await toBlob(drawReceiptCanvas(lines));
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${fileBase || 'receipt'}.png`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/** The phone's share sheet with the image when it can; otherwise the receipt as text on the clipboard. Returns 'shared', 'copied' or 'failed'. */
export async function shareReceipt(lines, fileBase, textFallback) {
  try {
    const blob = await toBlob(drawReceiptCanvas(lines));
    const file = new File([blob], `${fileBase || 'receipt'}.png`, { type: 'image/png' });
    if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: 'Receipt' }); return 'shared'; }
    if (navigator.share) { await navigator.share({ title: 'Receipt', text: textFallback }); return 'shared'; }
    await navigator.clipboard.writeText(textFallback);
    return 'copied';
  } catch (e) {
    if (e?.name === 'AbortError') return 'shared'; // the person closed the share sheet
    try { await navigator.clipboard.writeText(textFallback); return 'copied'; } catch { return 'failed'; }
  }
}
