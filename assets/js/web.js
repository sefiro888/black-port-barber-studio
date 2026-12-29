(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const BP = window.BP, H = window.BPHorario, calma = matchMedia('(prefers-reduced-motion: reduce)');
  const doc = document.documentElement;

  /* ---------- Estado, horario ---------- */
  function pintarEstado() {
    const ya = new Date(), e = H.estado(BP, ya), hoy = H.ahoraEn(BP.zona, ya).iso;
    $$('[data-estado]').forEach(n => { n.dataset.tipo = e.tipo; $('strong', n).textContent = e.titulo; $('small', n).textContent = e.detalle; });
    $$('[data-horas]').forEach(t => $$('tr', t).forEach(f => {
      const esHoy = +f.dataset.d === H.diaSemana(hoy);
      f.lastElementChild.textContent = H.texto(esHoy ? H.tramos(BP, hoy) : BP.horario[f.dataset.d]);
      f.classList.toggle('hoy', esHoy);
    }));
    const esp = H.especiales(BP, ya), fmt = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'short', timeZone: 'UTC' });
    $$('[data-especiales]').forEach(n => {
      n.hidden = !esp.length; n.replaceChildren();
      if (!esp.length) return;
      const p = document.createElement('p'); p.textContent = 'Estos días cambia:'; const ul = document.createElement('ul');
      esp.forEach(x => { const li = document.createElement('li'), a = document.createElement('span'), b = document.createElement('span'); const s = fmt.format(new Date(x.iso + 'T12:00:00Z')).replace(',', ''); a.textContent = s[0].toUpperCase() + s.slice(1); b.textContent = H.texto(x.tramos).replace(/ a /g, '\u00a0a\u00a0'); li.append(a, b); ul.append(li); });
      n.append(p, ul);
    });
  }
  if (H && BP) { pintarEstado(); setInterval(pintarEstado, 30000); }

  /* ---------- Menú ---------- */
  const hamb = $('.hamb'), menu = $('#menu'), movil = matchMedia('(max-width:1179px)');
  function abrirMenu(si) { hamb.setAttribute('aria-expanded', si); doc.classList.toggle('menu-abierto', si); $('main').inert = si; $('.pie').inert = si; }
  hamb.addEventListener('click', () => abrirMenu(hamb.getAttribute('aria-expanded') !== 'true'));
  menu.addEventListener('click', e => { if (e.target.closest('a')) abrirMenu(false); });
  movil.addEventListener('change', () => abrirMenu(false));
  addEventListener('keydown', e => { if (e.key === 'Escape' && doc.classList.contains('menu-abierto')) { abrirMenu(false); hamb.focus(); } });
  const ms = $('.m-s'), mb = $('.m-b'), raton = matchMedia('(hover:hover) and (min-width:1180px)'); let espera = 0;
  const mega = si => { clearTimeout(espera); mb.setAttribute('aria-expanded', si); doc.classList.toggle('mega-on', si); };
  mb.addEventListener('click', () => mega(mb.getAttribute('aria-expanded') !== 'true'));
  ms.addEventListener('pointerenter', e => { if (raton.matches && e.pointerType === 'mouse') { clearTimeout(espera); espera = setTimeout(() => mega(true), 90); } });
  ms.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { clearTimeout(espera); espera = setTimeout(() => mega(false), 220); } });
  ms.addEventListener('focusout', e => { if (e.relatedTarget && !ms.contains(e.relatedTarget)) mega(false); });
  ms.addEventListener('keydown', e => { if (e.key === 'Escape' && doc.classList.contains('mega-on')) { mega(false); mb.focus(); } });
  document.addEventListener('pointerdown', e => { if (!ms.contains(e.target)) mega(false); }); movil.addEventListener('change', () => mega(false));
  const cab = $('.cab'); const bajar = () => cab.classList.toggle('fija', scrollY > 24); addEventListener('scroll', bajar, { passive: true }); bajar();

  /* ---------- Pestañas accesibles ---------- */
  function pestanas(lista, alCambiar) {
    const tabs = $$('[role=tab]', lista), ver = (n, foco) => {
      const antes = tabs.findIndex(t => t.getAttribute('aria-selected') === 'true');
      if (n === antes) return;
      tabs.forEach((t, i) => { t.setAttribute('aria-selected', i === n); t.tabIndex = i === n ? 0 : -1; });
      const p = i => document.getElementById(tabs[i].getAttribute('aria-controls'));
      alCambiar(p(antes), p(n), n > antes); if (foco) tabs[n].focus();
      const l = lista; if (l.scrollWidth > l.clientWidth) l.scrollTo({ left: tabs[n].offsetLeft - 20, behavior: calma.matches ? 'auto' : 'smooth' });
    };
    lista.addEventListener('click', e => { const t = e.target.closest('[role=tab]'); if (t) ver(tabs.indexOf(t)); });
    lista.addEventListener('keydown', e => {
      const i = tabs.indexOf(document.activeElement), n = tabs.length;
      const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (d) { e.preventDefault(); ver((i + d + n) % n, true); } else if (e.key === 'Home') { e.preventDefault(); ver(0, true); } else if (e.key === 'End') { e.preventDefault(); ver(n - 1, true); }
    });
  }

  /* ---------- Botón fijo del móvil: recuerda el servicio elegido ---------- */
  const fijo = $('.barra .ba-c');
  const bm = $('.ba-m'), mas = $('#mas');
  if (bm) {
    const panel = v => { mas.hidden = !v; bm.setAttribute('aria-expanded', v); doc.classList.toggle('con-mas', v); };
    bm.addEventListener('click', () => panel(mas.hidden)); mas.addEventListener('click', e => { if (e.target.closest('a')) panel(false); });
    document.addEventListener('pointerdown', e => { if (!mas.hidden && !e.target.closest('.barra')) panel(false); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !mas.hidden) { panel(false); bm.focus(); } }); addEventListener('pageshow', () => panel(false));
  }
  function elegir(id, guardar = true) {
    const s = BP.servicios[id]; if (!s || !fijo) return;
    fijo.href = s.u; const n = $('[data-rn]', fijo); n.hidden = false; n.textContent = `${s.n}, ${s.p} €`;
    if (guardar) try { sessionStorage.setItem('bp-serv', id); } catch (e) { /* sin almacenamiento, solo vale en esta página */ }
  }
  try { elegir(sessionStorage.getItem('bp-serv'), false); } catch (e) { /* nada guardado */ }

  /* ---------- Barra de lectura: una mecha de lava ---------- */
  const mecha = $('[data-mecha]');
  if (mecha) {
    let pend = 0; const arde = () => { pend = 0; const t = doc.scrollHeight - innerHeight; mecha.style.setProperty('--p', t > 0 ? Math.min(1, Math.max(0, scrollY / t)).toFixed(4) : 0); };
    const pedir = () => { if (!pend) pend = requestAnimationFrame(arde); }; addEventListener('scroll', pedir, { passive: true }); addEventListener('resize', pedir); new ResizeObserver(pedir).observe(document.body); arde();
  }

  /* ---------- Marcas de agua: se cargan al acercarse y aparecen al llegar ---------- */
  const cargar = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('lista'); cargar.unobserve(e.target); } }), { rootMargin: '700px 0px' });
  const asomar = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('vista'); asomar.unobserve(e.target); } }), { threshold: .15 });
  $$('[data-agua]').forEach(m => { cargar.observe(m); asomar.observe(m); });

  /* ---------- Reseñas ---------- */
  $$('[data-resenas]').forEach(x => pestanas($('[role=tablist]', x), (a, b) => { a.hidden = true; b.hidden = false; }));

  /* ---------- Antes y después ---------- */
  $$('[data-cambios]').forEach(x => pestanas($('[role=tablist]', x), (a, b) => { a.hidden = true; b.hidden = false; }));
  $$('[data-ad]').forEach(x => {
    const i = $('input', x), pon = () => { x.style.setProperty('--x', i.value + '%'); i.setAttribute('aria-valuetext', `${i.value} % antes, ${100 - i.value} % después`); };
    i.addEventListener('input', pon); pon();
  });

  /* ---------- Cuándo volver ---------- */
  const vuelta = $('[data-vuelta]');
  if (vuelta) {
    const que = vuelta.elements.que, dia = vuelta.elements.dia, fmt = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
    let fecha = '';
    const calcula = () => {
      const o = que.selectedOptions[0], vale = dia.value && dia.validity.valid, caja = $('.vu-r', vuelta); caja.classList.toggle('sin', !vale);
      if (!vale) { $('[data-vd]', vuelta).textContent = 'Elige el día de tu cita'; $('[data-vt]', vuelta).textContent = $('[data-vn]', vuelta).textContent = ''; return; }
      fecha = H.sumar(dia.value, o.dataset.s * 7); for (let n = 0; n < 14 && !(H.tramos(BP, fecha) || []).length; n++) fecha = H.sumar(fecha, 1); // nunca en día cerrado
      const d = new Date(fecha + 'T12:00:00Z'), s = fmt.format(d); $('[data-vn]', vuelta).textContent = d.getUTCDate(); $('[data-vd]', vuelta).textContent = s[0].toUpperCase() + s.slice(1); $('[data-vt]', vuelta).textContent = `Plazo orientativo: ${o.dataset.r}.`;
    };
    dia.value = H.ahoraEn(BP.zona, new Date()).iso; vuelta.addEventListener('input', calcula); vuelta.addEventListener('submit', e => e.preventDefault()); calcula();
    vuelta.poner = v => { que.value = v; calcula(); };
  }

  /* ---------- Buscador de corte ---------- */
  const bus = $('[data-busca]');
  if (bus) {
    const pasos = $$('.bu-p', bus), res = $('[data-br]', bus), atras = $('[data-batras]', bus), q = s => $(`[data-${s}]`, bus), r = {}; let n = 0;
    const FOTO = { // solo fotos reales; el pie dice qué se ve
      nada: { corto: { bajo: 't03', medio: 'gafas', alto: 't10' }, medio: { bajo: 't03', medio: 't02', alto: 'v-degradado-barba' }, largo: { bajo: 't12', medio: 'mullet', alto: 't11' } },
      barba: { corto: 'v-barba-gafas', medio: 'v-degradado-barba', largo: 't11' }, dibujo: { corto: 't10', medio: 't07', largo: 't08' }, color: { corto: 't15', medio: 't14', largo: 'v-rojo-neon' } };
    const LADOS = { bajo: 'taper', medio: 'degradado medio', alto: 'degradado alto' };
    const ARRIBA = { corto: ', corto arriba', medio: ' con volumen arriba', largo: ' con mullet' };
    const DICE = { bajo: 'El rebaje se queda en la patilla y la nuca. Es el que mejor crece: aguanta tres o cuatro semanas.', medio: 'El degradado empieza en la sien y pide repaso cada dos o tres semanas.', alto: 'El degradado sube por encima de la sien. Es el de más contraste y el que antes se nota: una o dos semanas.' };
    const foto = k => { for (const c of Object.values(BP.galeria)) { const f = c.f.find(x => x[0] === k); if (f) return f; } };
    const ver = (i, foco = true) => {
      n = i; pasos.forEach((p, j) => { p.hidden = j !== i; }); const fin = i === pasos.length; res.hidden = !fin; atras.hidden = !i; bus.style.setProperty('--b', i / pasos.length); q('bn').textContent = fin ? 'Resultado' : `Pregunta ${i + 1} de ${pasos.length}`;
      if (fin) resultado(); if (!foco) return;
      (fin ? q('bt') : $('h3', pasos[i])).focus({ preventScroll: true }); const y = bus.getBoundingClientRect(); if (y.top < 130 || y.top > innerHeight * .6) scrollTo({ top: scrollY + y.top - 150, behavior: calma.matches ? 'auto' : 'smooth' });
    };
    function resultado() {
      const id = { nada: 'corte', dibujo: 'corte', barba: 'corte-barba', color: 'mechas' }[r.extra], s = BP.servicios[id], f = FOTO[r.extra][r.arriba], k = typeof f === 'string' ? f : f[r.lados], [key, w, h, ws, alt] = foto(k), avisos = [];
      const nombre = LADOS[r.lados], t = nombre[0].toUpperCase() + nombre.slice(1) + ARRIBA[r.arriba]; q('bt').textContent = t;
      const im = q('bf'); im.width = w; im.height = h; im.sizes = '(max-width:760px) 90vw, 380px'; im.srcset = ws.map(x => `assets/img/${key}-${x}.webp ${x}w`).join(', '); im.src = `assets/img/${key}-${ws[1] || ws[0]}.webp`; im.alt = alt; q('bp').textContent = `Foto de referencia: ${alt[0].toLowerCase() + alt.slice(1)}.`;
      q('bd').textContent = DICE[r.lados];
      if (r.ritmo === 'mes' && r.lados !== 'bajo') avisos.push('Si vas a tardar un mes en volver, piensa en un taper: crecerá sin que se note tanto.');
      const sem = { nada: 'corte-semanal', dibujo: 'corte-semanal', barba: 'corte-barba-semanal' }[r.extra]; if (r.ritmo === 'semana' && sem) avisos.push(`Si repites el mismo servicio a la semana siguiente, baja a ${BP.servicios[sem].p} €.`);
      if (r.extra === 'dibujo') avisos.push('Si el dibujo es elaborado, pregunta por WhatsApp antes de reservar.');
      if (r.extra === 'color') avisos.push(`El precio es el de las mechas. Si quieres todo el cabello, la decoloración completa cuesta ${BP.servicios.decoloracion.p} €. Las dos llevan el corte incluido.`);
      q('ba').hidden = !avisos.length; q('ba').textContent = avisos.join(' ');
      q('be').textContent = s.p + ' €'; q('bs').textContent = `${s.n}, ${s.m}`; q('bb').href = s.u; elegir(id);
      const mas = { nada: '', barba: ', más la barba', dibujo: ', más una línea o un dibujo', color: ', más color' }[r.extra];
      q('bw').href = 'https://wa.me/34677817833?text=' + encodeURIComponent(`Hola Héctor, he usado el buscador de la web y me ha salido esto: ${nombre}${ARRIBA[r.arriba]}${mas}. ¿Cómo lo ves para mi pelo?`);
    }
    pasos.forEach((p, i) => p.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; r[p.dataset.k] = b.dataset.v; $$('button', p).forEach(o => o.setAttribute('aria-pressed', o === b)); ver(i + 1); }));
    atras.addEventListener('click', () => ver(n - 1));
    q('bo').addEventListener('click', () => { $$('[aria-pressed]', bus).forEach(b => b.removeAttribute('aria-pressed')); ver(0); });
    q('bv').addEventListener('click', () => { vuelta.poner(r.extra === 'barba' ? 'barba' : r.extra === 'color' ? 'mechas' : r.arriba === 'largo' ? 'mullet' : r.lados === 'bajo' ? 'taper' : r.lados); $('#recordatorio').scrollIntoView({ behavior: calma.matches ? 'auto' : 'smooth' }); vuelta.elements.que.focus({ preventScroll: true }); });
  }

  /* ---------- Reserva exprés ---------- */
  $$('.expres').forEach(x => {
    const pinta = () => { const r = $('input:checked', x); if (!r) return; $('[data-xn]', x).textContent = r.dataset.n; $('[data-xp]', x).textContent = r.dataset.p + ' €'; $('[data-xm]', x).textContent = r.dataset.m; $('[data-xb]', x).href = r.dataset.u; };
    pestanas($('[role=tablist]', x), (a, b) => { a.hidden = true; b.hidden = false; $('input', b).checked = true; pinta(); });
    x.addEventListener('change', pinta); pinta();
    x.addEventListener('change', e => elegir(e.target.value)); $('[role=tablist]', x).addEventListener('click', () => elegir($('input:checked', x).value));
  });

  /* ---------- Carpeta ---------- */
  $$('[data-carpeta]').forEach(c => {
    const tapa = $('.c-tapa', c), dentro = $('.c-dentro', c), boton = $('.c-boton', c); dentro.inert = true;
    const poner = si => {
      c.dataset.abierta = si; tapa.setAttribute('aria-expanded', si); tapa.setAttribute('aria-label', si ? 'Cerrar la carpeta del portfolio' : 'Abrir la carpeta del portfolio'); dentro.inert = !si;
      $('[data-c-abrir]', c).hidden = si; $('[data-c-cerrar]', c).hidden = !si;
      if (si) { setTimeout(() => $('[role=tab][aria-selected=true]', c).focus({ preventScroll: true }), calma.matches ? 0 : 750); const r = c.getBoundingClientRect(); if (r.top < 70 || r.bottom > innerHeight) c.scrollIntoView({ behavior: calma.matches ? 'auto' : 'smooth', block: r.height > innerHeight - 80 ? 'start' : 'center' }); }
      else tapa.focus({ preventScroll: true });
    };
    tapa.addEventListener('click', () => poner(c.dataset.abierta !== 'true')); boton.addEventListener('click', () => poner(c.dataset.abierta !== 'true'));
    c.addEventListener('keydown', e => { if (e.key === 'Escape' && c.dataset.abierta === 'true') { e.stopPropagation(); poner(false); } });
    pestanas($('[role=tablist]', c), (a, b, sig) => {
      $$('.hoja', c).forEach(h => { h.classList.remove('sale', 'entra', 'atras'); if (h !== a && h !== b) h.hidden = true; });
      b.hidden = false; if (calma.matches) { a.hidden = true; return; }
      const m = sig ? a : b; m.classList.add(sig ? 'sale' : 'entra');
      m.addEventListener('animationend', () => { m.classList.remove('sale', 'entra'); a.hidden = a.getAttribute('aria-labelledby') !== $('[aria-selected=true]', c).id; }, { once: true });
    });
  });

  /* ---------- Visor de fotos ---------- */
  if ($('[data-g]')) {
    const d = document.createElement('dialog'); d.className = 'visor'; d.setAttribute('aria-label', 'Visor de fotos');
    d.innerHTML = '<div class="vi-c"><p><b></b> <span></span></p><div><button type="button" data-z aria-pressed="false">Ampliar</button><button type="button" data-x>Cerrar</button></div></div><div class="vi-e"><img alt=""></div><button type="button" class="vi-f ant" aria-label="Foto anterior"><svg viewBox="0 0 24 24"><path d="M15 4l-8 8 8 8"/></svg></button><button type="button" class="vi-f sig" aria-label="Foto siguiente"><svg viewBox="0 0 24 24"><path d="M9 4l8 8-8 8"/></svg></button><p class="vi-d" aria-live="polite"></p><div class="vi-m"></div>';
    document.body.append(d);
    const img = $('.vi-e img', d), esc = $('.vi-e', d), zb = $('[data-z]', d), tira = $('.vi-m', d); let g, i = 0, desde, ancho = 0;
    const zoom = si => { d.classList.toggle('zoom', si); zb.setAttribute('aria-pressed', si); zb.textContent = si ? 'Reducir' : 'Ampliar'; img.style.width = si ? Math.round(Math.min(ancho * 1.25, Math.max(innerWidth * 1.3, 900))) + 'px' : ''; if (si) { esc.scrollLeft = (esc.scrollWidth - esc.clientWidth) / 2; esc.scrollTop = (esc.scrollHeight - esc.clientHeight) / 3; } };
    const ver = n => {
      const f = BP.galeria[g].f; i = (n + f.length) % f.length; const [k, w, h, ws, alt] = f[i]; ancho = w; zoom(false);
      img.removeAttribute('srcset'); img.width = w; img.height = h; img.sizes = '(max-width:760px) 100vw, 1100px'; img.srcset = ws.map(x => `assets/img/${k}-${x}.webp ${x}w`).join(', '); img.src = `assets/img/${k}-${ws.at(-1)}.webp`; img.alt = alt;
      $('.vi-c b', d).textContent = BP.galeria[g].t; $('.vi-c span', d).textContent = `${i + 1} de ${f.length}`; $('.vi-d', d).textContent = alt;
      $$('button', tira).forEach((b, j) => { b.setAttribute('aria-current', j === i); if (j === i) tira.scrollTo({ left: b.offsetLeft - tira.clientWidth / 2 + 30, behavior: 'smooth' }); });
    };
    const abrir = (gr, n, de) => {
      g = gr; desde = de; tira.replaceChildren(...BP.galeria[g].f.map((f, j) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', `Foto ${j + 1}`); const m = new Image(60, 76); m.src = `assets/img/${f[0]}-${f[3][0]}.webp`; m.alt = ''; b.append(m); b.onclick = () => ver(j); return b; }));
      d.showModal(); doc.classList.add('fijo'); ver(n); $('[data-x]', d).focus();
    };
    document.addEventListener('click', e => { const b = e.target.closest('[data-g]'); if (b) abrir(b.dataset.g, +b.dataset.i, b); });
    d.addEventListener('close', () => { doc.classList.remove('fijo'); if (desde) desde.focus({ preventScroll: true }); });
    $('[data-x]', d).onclick = () => d.close(); $('.ant', d).onclick = () => ver(i - 1); $('.sig', d).onclick = () => ver(i + 1); zb.onclick = () => zoom(!d.classList.contains('zoom')); img.ondblclick = () => zoom(!d.classList.contains('zoom'));
    esc.addEventListener('click', e => { if (e.target === esc) d.close(); });
    d.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') ver(i - 1); if (e.key === 'ArrowRight') ver(i + 1); });
    let x0 = null; esc.addEventListener('touchstart', e => { x0 = e.touches.length === 1 && !d.classList.contains('zoom') ? e.touches[0].clientX : null; }, { passive: true });
    esc.addEventListener('touchend', e => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 45) ver(i + (dx < 0 ? 1 : -1)); });
  }

  /* ---------- Filtros ---------- */
  $$('.filtros').forEach(f => f.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    $$('button', f).forEach(x => x.setAttribute('aria-pressed', x === b)); $$('[data-filtrable] > *').forEach(x => { x.hidden = !!b.dataset.f && x.dataset.c !== b.dataset.f; });
  }));

  /* ---------- Vídeos: uno a la vez, a petición ---------- */
  const vids = $$('.video video');
  vids.forEach(v => {
    const b = v.nextElementSibling;
    b.addEventListener('click', () => { vids.forEach(o => o !== v && o.pause()); v.controls = true; v.play().catch(() => { v.controls = true; }); v.focus(); });
    v.addEventListener('play', () => v.parentElement.classList.add('on'));
    v.addEventListener('ended', () => { v.parentElement.classList.remove('on'); v.controls = false; v.load(); });
  });

  /* ---------- 1706: la lava sube con el desplazamiento ---------- */
  const lava = $('[data-lava]');
  if (lava && !calma.matches) {
    const sube = () => { const r = lava.getBoundingClientRect(); lava.style.setProperty('--nivel', Math.min(1, Math.max(0, (innerHeight - r.top) / (innerHeight * .75 + r.height * .35))).toFixed(3)); };
    new IntersectionObserver(([e]) => { e.isIntersecting ? (addEventListener('scroll', sube, { passive: true }), sube()) : removeEventListener('scroll', sube); }).observe(lava);
  }

  /* ---------- Portadas ---------- */
  const zona = $('[data-portadas]');
  let ponerPortada = null;
  if (zona) {
    const pos = $$('.po', zona), tabs = $$('[data-ir]', zona), pausa = $('[data-pausa]', zona), DUR = 9000, dur = () => pos[act].dataset.dur * 1000 || DUR;
    let act = 0, reloj = 0, quieto = calma.matches, encima = false, helada = false;
    const programar = () => { clearTimeout(reloj); zona.classList.remove('corre'); if (quieto || encima || doc.classList.contains('con-intro')) return; void zona.offsetWidth; zona.classList.add('corre'); reloj = setTimeout(() => ver(act + 1), dur()); };
    const ver = (n, foco) => {
      act = (n + pos.length) % pos.length;
      pos.forEach((p, i) => { p.classList.toggle('activa', i === act); p.inert = i !== act; });
      tabs.forEach((t, i) => { t.setAttribute('aria-selected', i === act); t.tabIndex = i === act ? 0 : -1; }); if (foco) tabs[act].focus();
      zona.style.setProperty('--dur', dur() + 'ms'); const u = tabs[act].parentElement; if (u.scrollWidth > u.clientWidth) u.scrollLeft = tabs[act].offsetLeft - u.offsetLeft - 60;
      zona.dataset.act = pos[act].dataset.po; zona.dispatchEvent(new CustomEvent('portada', { detail: pos[act].dataset.po })); programar();
    };
    const parar = si => { quieto = si; programar(); }; // deja de rotar, pero la portada elegida sigue viva
    const helar = si => { helada = si; zona.classList.toggle('helada', si); pausa.setAttribute('aria-pressed', si); pausa.textContent = si ? 'Reanudar' : 'Pausar'; parar(si); zona.dispatchEvent(new Event('helada')); };
    if (quieto) { pausa.hidden = true; $('[data-intro-otra]', zona).hidden = true; }
    tabs.forEach((t, i) => t.addEventListener('click', () => { parar(true); ver(i); }));
    $('[role=tablist]', zona).addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); parar(true); ver(act + d, true); } });
    pausa.addEventListener('click', () => helar(!helada));
    $('[data-intro-otra]', zona).addEventListener('click', () => { ver(0); window.BPIntro.ver(); });
    zona.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) { encima = true; programar(); } }); zona.addEventListener('focusout', () => { if (encima) { encima = false; programar(); } });
    let x0 = null; zona.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
    zona.addEventListener('touchend', e => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 60) { parar(true); ver(act + (dx < 0 ? 1 : -1)); } });
    const pedida = new URLSearchParams(location.search).get('portada') || zona.dataset.inicial, k = pos.findIndex(p => p.dataset.po === pedida);
    ponerPortada = () => { if (new URLSearchParams(location.search).get('portada')) parar(true); ver(Math.max(0, k)); };
    document.addEventListener('visibilitychange', () => { if (document.hidden) { clearTimeout(reloj); zona.classList.remove('corre'); } else programar(); });
    document.addEventListener('bp-intro-fin', programar);

    /* Vídeo: se descarga al mostrarse; en móvil, un solo bucle */
    const vids = $$('.pv video', zona), visibles = () => vids.filter(v => v.offsetWidth); let cerca = true;
    const carteles = () => visibles().forEach(v => { if (!v.poster) v.poster = v.dataset.poster; });
    const rodar = () => { const va = zona.dataset.act === 'video' && !helada && cerca && !document.hidden && !calma.matches && !doc.classList.contains('con-intro'); vids.forEach(v => { if (va && v.offsetWidth) { if (!v.src) v.src = v.dataset.src; if (v.paused) v.play().catch(() => { /* se queda el cartel */ }); } else if (!v.paused) v.pause(); }); };
    zona.addEventListener('portada', e => { if (e.detail === 'video') carteles(); rodar(); }); zona.addEventListener('helada', rodar); document.addEventListener('visibilitychange', rodar); document.addEventListener('bp-intro-fin', rodar);
    addEventListener('resize', () => { if (zona.dataset.act === 'video') { carteles(); rodar(); } }); new IntersectionObserver(es => { cerca = es[0].isIntersecting; rodar(); }).observe(zona);
    addEventListener('load', () => setTimeout(carteles, 1500));
  }

  /* ---------- Trazo de spray bajo los títulos ---------- */
  if (!calma.matches) { const o = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('visto'); o.unobserve(e.target); } }), { threshold: .4 }); $$('.trazo').forEach(t => o.observe(t)); } else $$('.trazo').forEach(t => t.classList.add('visto'));

  /* ---------- Tijeras de neón: se encienden, dan dos cortes y repiten al tocarlas o al ir a reservar ---------- */
  $$('[data-tijeras]').forEach(x => {
    const corta = () => { if (calma.matches || !x.classList.contains('tj-on')) return; x.classList.remove('tj-corta'); void x.offsetWidth; x.classList.add('tj-corta'); };
    new IntersectionObserver((es, o) => { if (!es[0].isIntersecting) return; o.disconnect(); setTimeout(() => { x.classList.add('tj-on'); setTimeout(corta, 1900); }, 350); }, { threshold: .3 }).observe(x);
    x.addEventListener('click', corta); const r = $('.btn-g', x.closest('section')); if (r) r.addEventListener('pointerenter', corta);
  });

  /* ---------- Índice de página ---------- */
  const ind = $('.indice');
  if (ind) { const as = $$('a', ind), obj = as.map(a => $(a.getAttribute('href'))); const marca = () => { let n = -1; obj.forEach((x, i) => { if (x && x.getBoundingClientRect().top < innerHeight * .4) n = i; }); as.forEach((a, i) => { if (i === n && a.getAttribute('aria-current') !== 'true') { a.setAttribute('aria-current', 'true'); const u = a.closest('ul'); if (u.scrollWidth > u.clientWidth) u.scrollTo({ left: a.offsetLeft - 24, behavior: 'smooth' }); } else if (i !== n) a.removeAttribute('aria-current'); }); if (n < 0) as[0].closest('ul').scrollLeft = 0; }; addEventListener('scroll', marca, { passive: true }); marca(); }
  if (ponerPortada) ponerPortada();

  /* ---------- Volcán ---------- */
  const hero = $('[data-hero]'); if (!hero) return;
  const cartel = $('[data-cartel]', hero), svg = $('.neon', hero), lienzo = $('.hero-fx', hero);
  if (calma.matches) return; // sin movimiento: el cartel queda encendido y quieto
  const c = lienzo.getContext('2d'), ligero = matchMedia('(max-width:760px)').matches || (navigator.hardwareConcurrency || 8) < 4;
  let W, A, K, bx, by, dpr, raf = 0, visible = true, t0 = 0, previo = 0, tic = 0, parts = [], px = 0, py = 0, lx = 0, ly = 0, cola = 0, soplo = 5;
  const X = x => bx + (x - 380) * K, Y = y => by + (y - 180) * K; // coordenadas del SVG a píxeles
  function medir() {
    const r = hero.getBoundingClientRect(), s = svg.getBoundingClientRect(); dpr = Math.min(devicePixelRatio || 1, ligero ? 1.25 : 1.6);
    W = r.width; A = r.height; lienzo.width = W * dpr; lienzo.height = A * dpr; c.setTransform(dpr, 0, 0, dpr, 0, 0); K = s.width / 1170; bx = s.left - r.left; by = s.top - r.top;
    hero.style.setProperty('--cx', X(967) + 'px'); hero.style.setProperty('--cy', Y(640) + 'px');
  }
  // Brasas pre-dibujadas: más barato que un degradado por partícula y fotograma.
  const sprite = [['#fff1c9', '#ff9a4a'], ['#ffb066', '#ff5a22'], ['#ff6a3a', '#ef2d22']].map(([a, b]) => { const s = document.createElement('canvas'); s.width = s.height = 64; const x = s.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, a); g.addColorStop(.16, b); g.addColorStop(.42, b + '44'); g.addColorStop(1, b + '00'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return s; });
  const az = (a, b) => a + Math.random() * (b - a);
  function lanzar(n, f) {
    for (let k = 0; k < n; k++) { const an = -Math.PI / 2 + az(-1, 1) * az(.12, .62), v = az(520, 1500) * f, pes = Math.random() < .3; parts.push({ x: 967 + az(-52, 52), y: 540, vx: Math.cos(an) * v, vy: Math.sin(an) * v, r: pes ? az(9, 17) : az(3, 8), v: 0, d: az(.8, 1.9), g: 1500, e: false }); }
  }
  const brasa = () => parts.push({ x: az(250, 1700), y: az(600, 1750), vx: az(-24, 24), vy: az(-95, -35), r: az(2.5, 6), v: 0, d: az(3, 6.5), g: 0, e: true, f: az(0, 6) });
  const COLADAS = [[[925, 552], [890, 610], [862, 668], [826, 716], [792, 772], [748, 822], [716, 868]], [[1010, 552], [1040, 610], [1080, 672], [1122, 726], [1168, 776], [1206, 836], [1246, 876]], [[967, 566], [958, 620], [974, 676], [962, 736], [972, 790]]];
  function colada(p, av, op) {
    if (op <= .01 || av <= 0) return; const n = (p.length - 1) * Math.min(1, av), e = Math.floor(n);
    c.beginPath(); c.moveTo(X(p[0][0]), Y(p[0][1]));
    for (let k = 1; k <= e; k++) c.lineTo(X(p[k][0]), Y(p[k][1]));
    let u = p[e]; if (e < p.length - 1) { const q = p[e + 1], r = n - e; u = [u[0] + (q[0] - u[0]) * r, u[1] + (q[1] - u[1]) * r]; c.lineTo(X(u[0]), Y(u[1])); }
    c.lineCap = c.lineJoin = 'round';
    for (const [w, col, o] of [[34, '#ef2d22', .16], [15, '#ff5a22', .5], [5, '#ffc27a', .95]]) { c.globalAlpha = o * op; c.strokeStyle = col; c.lineWidth = w * K; c.stroke(); }
    if (av < 1) { c.globalAlpha = op; const s = 90 * K; c.drawImage(sprite[0], X(u[0]) - s / 2, Y(u[1]) - s / 2, s, s); }
  }
  function cuadro(ms) {
    raf = 0; if (!visible || document.hidden || !hero.classList.contains('activa') || zona.classList.contains('helada')) return; raf = requestAnimationFrame(cuadro);
    const t = (ms - t0) / 1000; if (t > 5 && (tic ^= 1)) return; // en reposo, a mitad de fotogramas
    const dt = Math.min(.05, (ms - previo) / 1000); previo = ms;
    c.clearRect(0, 0, W, A); c.globalCompositeOperation = 'lighter';
    if (t > .95 && t < 1.95) { cola += dt * (ligero ? 95 : 210); const n = cola | 0; cola -= n; lanzar(n, 1 - (t - .95) * .3); }
    if (t > soplo) { soplo = t + az(4.5, 8); lanzar(ligero ? 4 : 8, .42); } // resoplido pequeño, no otra erupción
    if (t > 1.2 && parts.length < (ligero ? 16 : 34) && Math.random() < dt * 7) brasa();
    const golpe = Math.exp(-Math.pow((t - 1.35) * 2.1, 2)), pulso = .5 + .5 * Math.sin(t * 1.5);
    const vivo = Math.max(0, 1 - Math.max(0, t - 2.8) / 1.8), op = vivo * .95 + (t > 2.8 ? (.2 + .1 * pulso) * (1 - vivo) : 0);
    COLADAS.forEach((p, k) => colada(p, (t - 1.15 - k * .13) / 1.25, op));
    parts = parts.filter(p => {
      p.v += dt; if (p.v > p.d) return false; p.vy += p.g * dt; p.x += (p.vx + (p.e ? Math.sin(t * 1.3 + p.f) * 22 : 0)) * dt; p.y += p.vy * dt;
      const q = p.v / p.d; let a = p.e ? Math.sin(Math.PI * q) * .55 : 1 - q * q; if (!p.e) a *= Math.min(1, Math.max(0, (1010 - p.y) / 90)); if (p.e && p.x > 430 && p.x < 1510 && p.y > 1000) a *= .35; // el nombre queda limpio
      if (a <= .01) return true; const x = X(p.x), y = Y(p.y), s = p.r * 7 * K; c.globalAlpha = a;
      if (!p.e) { c.strokeStyle = q < .35 ? '#ffb066' : '#ef4a22'; c.lineWidth = p.r * .75 * K; c.lineCap = 'round'; c.beginPath(); c.moveTo(X(p.x - p.vx * .035), Y(p.y - p.vy * .035)); c.lineTo(x, y); c.stroke(); }
      c.drawImage(sprite[p.e ? 2 : q < .3 ? 0 : q < .65 ? 1 : 2], x - s / 2, y - s / 2, s, s); return true;
    });
    if (t > .9) { const s = (230 + golpe * 330 + pulso * 26) * K; c.globalAlpha = Math.min(1, .2 + golpe * .6); c.drawImage(sprite[1], X(967) - s / 2, Y(520) - s / 2, s, s); }
    c.globalAlpha = 1; lx += (px - lx) * .06; ly += (py - ly) * .06;
    hero.style.setProperty('--lx', lx.toFixed(1) + 'px'); hero.style.setProperty('--ly', ly.toFixed(1) + 'px');
    hero.style.setProperty('--calor', (Math.min(1, Math.max(0, (t - .2) / 1.4)) * (.72 + .1 * pulso) + golpe * .4).toFixed(3));
    if (t > 2.6 && !hero.classList.contains('viva')) fin();
  }
  const seguir = () => { if (!raf && visible && !document.hidden && hero.classList.contains('activa') && !zona.classList.contains('helada')) { const ya = performance.now(); if (previo) t0 += ya - previo; previo = ya; raf = requestAnimationFrame(cuadro); } };
  function fin() { hero.classList.remove('enciende'); hero.classList.add('viva'); }
  function encender() { hero.classList.remove('viva', 'enciende', 'espera'); void hero.offsetWidth; hero.classList.add('enciende'); parts = []; soplo = 6; cola = 0; t0 = previo = performance.now(); seguir(); }
  function directo() { parts = []; soplo = 6; t0 = performance.now() - 4600; previo = performance.now(); fin(); seguir(); }
  zona.addEventListener('portada', e => { if (e.detail === 'volcan') encender(); }); zona.addEventListener('helada', seguir);
  document.addEventListener('bp-intro-fin', () => { if (hero.classList.contains('activa')) encender(); });
  hero.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const r = hero.getBoundingClientRect(); px = (e.clientX - r.left - W / 2) / W * 90; py = (e.clientY - r.top - A / 2) / A * 60; });
  hero.addEventListener('pointerleave', () => { px = py = 0; });
  new ResizeObserver(medir).observe(hero); medir();
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) seguir(); }).observe(hero);
  document.addEventListener('visibilitychange', seguir);
  if (doc.classList.contains('con-intro')) hero.classList.add('enciende', 'espera'); else directo();
})();
