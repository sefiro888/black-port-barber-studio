/* Entrada: BLACK se estampa y PORT se pinta con spray. Una vez por visita; se salta con un toque o una tecla. */
(function () {
  'use strict';
  const doc = document.documentElement, az = (a, b) => a + Math.random() * (b - a), gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;
  /* Un toque de spray: núcleo blando, grano y salpicadura. Lo usan la intro y la portada «Spray». */
  const cache = {};
  function boquilla(color) {
    if (cache[color]) return cache[color];
    const s = document.createElement('canvas'); s.width = s.height = 128; const x = s.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, color + 'ff'); g.addColorStop(.45, color + 'd8'); g.addColorStop(.72, color + '4a'); g.addColorStop(1, color + '00'); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 1500; i++) { const a = az(0, 6.3), r = 34 + 30 * Math.sqrt(Math.random()); x.globalAlpha = az(.2, .9); x.fillRect(64 + Math.cos(a) * r, 64 + Math.sin(a) * r, 1.5, 1.5); }
    return (cache[color] = s);
  }
  function grano(c, x, y, R, color, n) { c.fillStyle = color; for (let i = 0; i < n; i++) { const a = az(0, 6.3), r = R * (.8 + Math.abs(gauss()) * 2.1); c.globalAlpha = az(.12, .75); const t = Math.random() < .05 ? az(1.4, 2.8) : az(.35, 1.2); c.beginPath(); c.arc(x + Math.cos(a) * r, y + Math.sin(a) * r, t, 0, 7); c.fill(); } c.globalAlpha = 1; }
  function toque(c, x, y, R, color) { const s = boquilla(color), d = R * az(2.05, 2.35); c.globalAlpha = .62; c.save(); c.translate(x, y); c.rotate(az(0, 6.3)); c.drawImage(s, -d / 2, -d / 2, d, d); c.restore(); grano(c, x, y, R, color, 3); }
  window.BPSpray = { toque, grano };

  /* Recorrido de la mano, en las coordenadas del logo (1500 × 783). El segundo valor es la duración en segundos. */
  const TRAZOS = [['M632 350L652 440L676 606', .2], ['M604 432L660 438M612 345C700 340 800 425 778 462C756 494 690 470 640 446', .27], ['M884 350C800 352 792 600 876 604C962 606 962 352 880 350', .34],
    ['M1010 350L1022 440L1042 612', .19], ['M980 440L1030 442M994 345C1080 340 1222 420 1198 470C1180 484 1100 470 1040 446', .26], ['M1092 462L1172 612', .13], ['M1234 378L1468 366', .16], ['M1352 384L1344 622', .18]];
  const GOTEO = [[868, 600, 772, 27], [889, 600, 730, 24]];
  let capa = null;
  function ver() {
    if (capa || !window.BP) { doc.classList.remove('con-intro'); return; }
    doc.classList.add('con-intro');
    capa = document.createElement('div'); capa.className = 'entrada'; capa.setAttribute('role', 'dialog'); capa.setAttribute('aria-label', 'Presentación de Black Port');
    capa.innerHTML = '<div class="in-pared"></div><canvas></canvas><button type="button">Saltar</button>'; document.body.append(capa);
    const resto = [...document.body.children].filter(x => x !== capa && x.tagName !== 'SCRIPT'); resto.forEach(x => { x.inert = true; });
    const lienzo = capa.querySelector('canvas'), c = lienzo.getContext('2d'), boton = capa.querySelector('button'), dpr = Math.min(devicePixelRatio || 1, 1.75), W = innerWidth, A = innerHeight;
    lienzo.width = W * dpr; lienzo.height = A * dpr; const an = Math.min(W * .84, A * 1.15, 980), k = an / 1500, ox = (W - an) / 2, oy = (A - 783 * k) / 2 + 20 * k;
    const nueva = (w, h) => { const q = document.createElement('canvas'); q.width = w; q.height = h; return q; };
    const mw = Math.ceil(an * dpr), mh = Math.ceil(783 * k * dpr), mas = nueva(mw, mh), M = mas.getContext('2d'), roja = nueva(mw, mh), Rj = roja.getContext('2d'), nube = nueva(lienzo.width, lienzo.height), N = nube.getContext('2d'); N.scale(dpr, dpr); const e = k * dpr;
    const letras = Object.entries(window.BP.logo).map(([n, d], i) => ({ p: new Path2D(d), i, t: .18 + i * .115, c: 'Ba'.includes(n) ? '#e4e3e1' : '#dad9d7' })), cx = [150, 440, 702, 985, 1258], cy = [213, 206, 256, 258, 210];
    const ns = 'http://www.w3.org/2000/svg'; let t = 1.02; const tr = TRAZOS.map(([d, s]) => { const p = document.createElementNS(ns, 'path'); p.setAttribute('d', d); const o = { p, l: p.getTotalLength(), a: t, s, u: 0 }; t += s + .045; return o; }), finT = t, port = new Image(); port.src = 'assets/img/logo-port.svg';
    let t0 = performance.now(), raf, ido = false, foco = null;
    boton.focus({ preventScroll: true });
    function cuadro(ms) {
      const s = (ms - t0) / 1000; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, lienzo.width, lienzo.height);
      let golpe = 0; letras.forEach(l => { const q = (s - l.t) / .24; if (q > .8 && q < 2) golpe = Math.max(golpe, 1 - (q - .8) / 1.2); }); const tem = golpe * 2.2;
      c.setTransform(dpr * k, 0, 0, dpr * k, (ox + az(-tem, tem)) * dpr, (oy + az(-tem, tem)) * dpr);
      letras.forEach(l => { const q = Math.min(1, Math.max(0, (s - l.t) / .24)); if (!q) return; const f = 1 + .34 * Math.pow(1 - q, 3); c.save(); c.globalAlpha = Math.min(1, q * 1.6); c.translate(cx[l.i], cy[l.i]); c.scale(f, f); c.translate(-cx[l.i], -cy[l.i]); c.fillStyle = l.c; c.fill(l.p, 'evenodd'); c.restore(); });
      // spray
      foco = null;
      tr.forEach(o => { const q = Math.min(1, (s - o.a) / o.s); if (q <= 0) return; const hasta = o.l * (q < .5 ? 2 * q * q * .8 + q * .2 : q); while (o.u < hasta) { const p = o.p.getPointAtLength(o.u); toque(M, p.x * e, p.y * e, 57 * e, '#ffffff'); if (Math.random() < .55) grano(N, ox + p.x * k, oy + p.y * k, 50 * k, '#d3252b', 5); o.u += 9; } if (q < 1) foco = o.p.getPointAtLength(hasta); });
      GOTEO.forEach(([x, y, y2, g], i) => { const q = Math.min(1, (s - finT + .12 - i * .1) / .75); if (q <= 0) return; const h = y + (y2 - y) * (1 - Math.pow(1 - q, 2.2)); M.globalAlpha = 1; M.fillStyle = '#fff'; M.beginPath(); M.roundRect((x - g) * e, (y - 40) * e, g * 2 * e, (h - y + 40) * e, g * e); M.fill(); });
      if (s > finT) { M.globalAlpha = Math.min(1, (s - finT) * .25); M.fillStyle = '#fff'; M.fillRect(560 * e, 320 * e, 930 * e, 305 * e); M.globalAlpha = 1; }
      if (port.complete && port.naturalWidth) { Rj.globalCompositeOperation = 'source-over'; Rj.clearRect(0, 0, mw, mh); Rj.drawImage(port, 0, 0, mw, mh); Rj.globalCompositeOperation = 'destination-in'; Rj.drawImage(mas, 0, 0); }
      c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(nube, 0, 0); c.drawImage(roja, ox * dpr, oy * dpr);
      if (foco) { const x = (ox + foco.x * k) * dpr, y = (oy + foco.y * k) * dpr, r = az(120, 150) * e; const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, '#ff5a4a66'); g.addColorStop(.4, '#d3252b2e'); g.addColorStop(1, '#d3252b00'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
      if (!ido && s > finT + 1.0) salir(); if (capa) raf = requestAnimationFrame(cuadro);
    }
    function salir(ya) {
      if (ido) return; ido = true; try { sessionStorage.setItem('bp-spray', '1'); } catch (x) { /* sin almacenamiento */ }
      resto.forEach(x => { x.inert = false; }); boton.hidden = true; removeEventListener('keydown', tecla);
      const m = document.querySelector('.marca img').getBoundingClientRect(), f = m.width / an; // el logo vuela hasta su sitio en la cabecera
      lienzo.style.transformOrigin = '0 0'; lienzo.style.transform = ya ? 'none' : `translate(${m.left - ox * f}px,${m.top - oy * f}px) scale(${f})`; capa.classList.add(ya ? 'corta' : 'sale');
      setTimeout(() => { doc.classList.remove('con-intro'); document.dispatchEvent(new Event('bp-intro-fin')); }, ya ? 60 : 330);
      setTimeout(() => { cancelAnimationFrame(raf); capa.remove(); capa = null; }, ya ? 320 : 900);
    }
    function tecla(x) { if (x.key !== 'Tab') salir(true); }
    capa.addEventListener('click', () => salir(true)); addEventListener('keydown', tecla); raf = requestAnimationFrame(cuadro);
  }
  window.BPIntro = { ver };
  if (doc.classList.contains('con-intro')) ver();
})();
