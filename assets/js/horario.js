/* Estado abierto/cerrado con la hora de Tenerife. Funciones puras: se prueban con Node (pruebas/horario.test.js). */
(function (raiz) {
  'use strict';
  const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  const min = h => { const [a, b] = h.split(':'); return +a * 60 + +b; };
  const hora = h => h.replace(/^0/, '');

  // Fecha y minutos del día en la zona indicada, sea cual sea la del visitante.
  function ahoraEn(zona, fecha) {
    const p = {};
    new Intl.DateTimeFormat('en-CA', { timeZone: zona, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(fecha).forEach(x => { p[x.type] = x.value; });
    return { iso: `${p.year}-${p.month}-${p.day}`, min: +p.hour * 60 + +p.minute };
  }
  const aFecha = iso => new Date(iso + 'T12:00:00Z');
  const diaSemana = iso => aFecha(iso).getUTCDay();
  function sumar(iso, n) { const d = aFecha(iso); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }

  // Devuelve los tramos del día, o null si no hay horario confirmado.
  function tramos(cfg, iso) {
    if (cfg.excepciones && iso in cfg.excepciones) return cfg.excepciones[iso];
    if (cfg.sinConfirmar && iso in cfg.sinConfirmar) return null;
    const t = cfg.horario && cfg.horario[diaSemana(iso)];
    return t === undefined ? null : t;
  }

  function estado(cfg, fecha) {
    const a = ahoraEn(cfg.zona, fecha), hoy = tramos(cfg, a.iso);
    if (hoy === null) return { tipo: 'duda', titulo: 'Festivo', detalle: 'Consulta disponibilidad en Booksy' };
    const t = hoy.find(x => a.min >= min(x[0]) && a.min < min(x[1]));
    if (t && min(t[1]) - a.min <= 30) return { tipo: 'pronto', titulo: 'Abierto', detalle: `Cierra en ${min(t[1]) - a.min} min` };
    if (t) return { tipo: 'abierto', titulo: 'Abierto', detalle: 'Cierra a las ' + hora(t[1]) };
    const luego = hoy.find(x => a.min < min(x[0]));
    if (luego) return { tipo: 'cerrado', titulo: 'Cerrado', detalle: 'Abre hoy a las ' + hora(luego[0]) };
    for (let i = 1; i <= 14; i++) {
      const iso = sumar(a.iso, i), d = tramos(cfg, iso);
      if (d === null) return { tipo: 'cerrado', titulo: 'Cerrado', detalle: 'Próxima apertura en Booksy' };
      if (d.length) return { tipo: 'cerrado', titulo: 'Cerrado', detalle: `Abre ${i === 1 ? 'mañana' : 'el ' + DIAS[diaSemana(iso)]} a las ${hora(d[0][0])}` };
    }
    return { tipo: 'duda', titulo: 'Cerrado', detalle: 'Consulta disponibilidad en Booksy' };
  }

  // Días especiales de las próximas dos semanas.
  function especiales(cfg, fecha) {
    const hoy = ahoraEn(cfg.zona, fecha).iso, r = [];
    for (let i = 0; i <= 14; i++) {
      const iso = sumar(hoy, i);
      if ((cfg.excepciones && iso in cfg.excepciones) || (cfg.sinConfirmar && iso in cfg.sinConfirmar)) r.push({ iso, tramos: tramos(cfg, iso) });
    }
    return r;
  }
  const texto = t => t === null ? 'Consulta en Booksy' : (t.map(x => `${hora(x[0])} a ${x[1]}`).join(' y ') || 'Cerrado');

  const api = { ahoraEn, estado, especiales, tramos, texto, diaSemana, sumar };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else raiz.BPHorario = api;
})(this);
