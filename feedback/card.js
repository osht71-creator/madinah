// رسم رسالة الطالب كصورة على شكل تغريدة — بهوية «على خطى الحبيب ٤»
(function () {
  const W = 1080, PAD = 64, FONT = '"Baloo Bhaijaan 2", system-ui, sans-serif';
  const C = { bg: '#0c2c22', card: '#10392c', line: 'rgba(201,165,74,.35)', gold: '#c9a54a', gold2: '#e0c06d', cream: '#f6efdc', muted: '#9fb8ad' };
  const TAG = '#على_خطى_الحبيب';

  const imgCache = {};
  function loadImg(src) {
    if (!imgCache[src]) imgCache[src] = new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
    return imgCache[src];
  }
  let fontsReady = null;
  function loadFonts() {
    if (!fontsReady) fontsReady = Promise.all(['400', '600', '700', '800'].map(w => document.fonts.load(w + ' 40px "Baloo Bhaijaan 2"', 'عربي'))).catch(() => {});
    return fontsReady;
  }

  function wrap(ctx, text, maxW) {
    const out = [];
    String(text).split('\n').forEach(par => {
      const words = par.split(/\s+/).filter(Boolean);
      if (!words.length) { out.push(''); return; }
      let line = '';
      words.forEach(w => {
        const t = line ? line + ' ' + w : w;
        if (ctx.measureText(t).width <= maxW || !line) line = t;
        else { out.push(line); line = w; }
      });
      out.push(line);
    });
    return out;
  }

  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  function star(ctx, cx, cy, r, fill) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? r * 0.45 : r;
      ctx[i ? 'lineTo' : 'moveTo'](cx + rad * Math.cos(a), cy + rad * Math.sin(a));
    }
    ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
  }

  function arDate(d) {
    try { return new Date(d).toLocaleDateString('ar-SA-u-ca-gregory-nu-arab', { day: 'numeric', month: 'long', year: 'numeric' }); }
    catch (e) { return ''; }
  }

  // d = { name, message, rating, time }
  async function render(d) {
    await loadFonts();
    const [school, title] = await Promise.all([loadImg('school.png'), loadImg('title.png')]);
    const cv = document.createElement('canvas');
    const ctx = cv.getContext('2d');
    const innerX = PAD, innerW = W - PAD * 2, textW = innerW - 96;

    ctx.font = `500 48px ${FONT}`;
    ctx.direction = 'rtl';
    const lines = wrap(ctx, d.message, textW);
    const lh = 80;
    const hasStars = d.rating > 0;
    const cardTop = 150;
    const bodyTop = cardTop + 200 + (hasStars ? 70 : 0);
    const bodyH = lines.length * lh;
    const cardH = (bodyTop - cardTop) + bodyH + 70 + 60 + 90;
    const H = cardTop + cardH + 140;
    cv.width = W; cv.height = H;
    ctx.direction = 'rtl';

    // الخلفية
    ctx.fillStyle = C.bg; ctx.fillRect(0, 0, W, H);
    const g = ctx.createRadialGradient(W / 2, 0, 50, W / 2, 0, H);
    g.addColorStop(0, 'rgba(201,165,74,.16)'); g.addColorStop(1, 'rgba(201,165,74,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = C.line; ctx.lineWidth = 3; rr(ctx, 22, 22, W - 44, H - 44, 34); ctx.stroke();

    // شعار الرحلة أعلى المنتصف
    if (title) { const tw = 380, th = tw * title.height / title.width; ctx.drawImage(title, (W - tw) / 2, 48, tw, th); }

    // بطاقة التغريدة
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 12;
    ctx.fillStyle = C.card; rr(ctx, innerX, cardTop, innerW, cardH, 36); ctx.fill(); ctx.restore();
    ctx.strokeStyle = C.line; ctx.lineWidth = 2; rr(ctx, innerX, cardTop, innerW, cardH, 36); ctx.stroke();

    const R = innerX + innerW - 48;           // الحافة اليمنى للنص
    // الصورة الرمزية
    const av = 112, avX = R - av, avY = cardTop + 48;
    ctx.save(); ctx.beginPath(); ctx.arc(avX + av / 2, avY + av / 2, av / 2, 0, Math.PI * 2); ctx.fillStyle = '#0a261d'; ctx.fill(); ctx.clip();
    if (school) { const s = av * .86, sh = s * school.height / school.width; ctx.drawImage(school, avX + (av - s) / 2, avY + (av - sh) / 2, s, sh); }
    ctx.restore();
    ctx.beginPath(); ctx.arc(avX + av / 2, avY + av / 2, av / 2, 0, Math.PI * 2); ctx.strokeStyle = C.gold; ctx.lineWidth = 4; ctx.stroke();

    // الاسم + علامة التوثيق
    const nameR = avX - 26;
    const name = (d.name || '').trim() || 'مشارك في الرحلة';
    ctx.textAlign = 'right'; ctx.textBaseline = 'alphabetic';
    ctx.font = `800 46px ${FONT}`; ctx.fillStyle = C.cream;
    ctx.fillText(name, nameR, avY + 52);
    const nw = ctx.measureText(name).width;
    const bx = nameR - nw - 30, by = avY + 36;
    ctx.beginPath(); ctx.arc(bx, by, 17, 0, Math.PI * 2); ctx.fillStyle = C.gold; ctx.fill();
    ctx.beginPath(); ctx.moveTo(bx - 8, by); ctx.lineTo(bx - 2, by + 7); ctx.lineTo(bx + 9, by - 6);
    ctx.strokeStyle = C.bg; ctx.lineWidth = 4.5; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.textAlign = 'right'; ctx.font = `500 32px ${FONT}`; ctx.fillStyle = C.muted;
    ctx.fillText('رحلة على خطى الحبيب ٤ · مدارس الأندلس', nameR, avY + 100);

    // النجوم
    if (hasStars) {
      for (let i = 0; i < 5; i++) star(ctx, R - 22 - i * 56, cardTop + 222, 22, i < d.rating ? C.gold2 : 'rgba(159,184,173,.25)');
    }

    // نص الرسالة
    ctx.font = `500 48px ${FONT}`; ctx.fillStyle = C.cream; ctx.textAlign = 'right';
    lines.forEach((l, i) => ctx.fillText(l, R, bodyTop + 52 + i * lh));

    // الهاشتاق
    let y = bodyTop + bodyH + 60;
    ctx.font = `700 44px ${FONT}`; ctx.fillStyle = C.gold2; ctx.fillText(TAG, R, y);

    // التاريخ + خط
    y += 62;
    ctx.font = `400 30px ${FONT}`; ctx.fillStyle = C.muted;
    ctx.fillText(arDate(d.time || Date.now()), R, y);
    y += 34;
    ctx.fillStyle = 'rgba(159,184,173,.18)'; ctx.fillRect(innerX + 48, y, innerW - 96, 2);

    // أيقونات التفاعل
    const iy = y + 46;
    ctx.strokeStyle = C.muted; ctx.lineWidth = 3.5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const step = (innerW - 200) / 2, ix = i => R - 30 - i * step;
    // تعليق
    let x = ix(0); rr(ctx, x - 22, iy - 32, 44, 32, 12); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 8, iy); ctx.lineTo(x + 14, iy + 10); ctx.lineTo(x - 2, iy); ctx.stroke();
    // إعادة نشر
    x = ix(1);
    ctx.beginPath(); ctx.moveTo(x - 22, iy - 4); ctx.lineTo(x - 22, iy - 26); ctx.lineTo(x + 12, iy - 26); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - 30, iy - 12); ctx.lineTo(x - 22, iy - 2); ctx.lineTo(x - 14, iy - 12); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 22, iy - 24); ctx.lineTo(x + 22, iy - 2); ctx.lineTo(x - 12, iy - 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 14, iy - 16); ctx.lineTo(x + 22, iy - 26); ctx.lineTo(x + 30, iy - 16); ctx.stroke();
    // إعجاب (ممتلئ ذهبي)
    x = ix(2); const hy = iy - 14;
    ctx.beginPath(); ctx.moveTo(x, hy + 16);
    ctx.bezierCurveTo(x - 30, hy - 4, x - 18, hy - 26, x, hy - 10);
    ctx.bezierCurveTo(x + 18, hy - 26, x + 30, hy - 4, x, hy + 16);
    ctx.fillStyle = '#e0607e'; ctx.fill();

    // التذييل
    ctx.textAlign = 'center'; ctx.font = `600 30px ${FONT}`; ctx.fillStyle = C.gold;
    ctx.fillText('نعرف السيَر ونقتفي الأثر', W / 2, H - 70);
    return cv;
  }

  function toBlob(cv) { return new Promise(r => cv.toBlob(r, 'image/png')); }

  // مشاركة الصورة (واتساب من قائمة المشاركة) — أو تنزيلها إذا الجهاز ما يدعم
  async function share(blob, fileName) {
    const file = new File([blob], fileName || 'ala-khuta-alhabib.png', { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], text: TAG }); return 'shared'; }
      catch (e) { if (e.name === 'AbortError') return 'cancel'; }
    }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; a.click();
    return 'downloaded';
  }

  window.TweetCard = { render, toBlob, share, TAG };
})();
