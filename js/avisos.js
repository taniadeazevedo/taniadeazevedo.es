/* ============================================================
   AVISOS AL MÓVIL (ntfy): te llega una notificación cuando una persona visita tu portfolio.
   Cuenta qué hace en la web, con qué aparato y navegador, su idioma, su zona horaria, de dónde llega
   y su CIUDAD APROXIMADA (la calcula el servicio get.geojs.io a partir de la IP; la IP no se manda al canal).
   FILTRO DE ROBOTS: solo avisa si la pestaña se ve unos segundos Y hay ratón, toque, rueda o teclado.
   ENLACES CON ETIQUETA: taniadeazevedo.es/?de=nombre → el aviso dice "Envío: nombre".
   Para no avisarte de tus propias visitas: abre una vez https://taniadeazevedo.es/?soyyo en cada dispositivo tuyo.
   OJO: el nombre del canal se ve en el código de la web; no mandes nunca aquí datos privados.
   ============================================================ */
(() => {
  const CANAL = 'https://avisos.avisos-bfc.workers.dev';                    // intermediario en Cloudflare: reenvía los avisos a ntfy (ntfy.sh bloquea los envíos directos desde el navegador)
  const ESPERA = 4;                                                        // segundos con la página a la vista antes de dar la visita por buena
  const ALTO_IMPOSIBLE = 3500;                                             // ninguna pantalla real es tan alta: es un robot "fotografiando" la página
  const MAXIMO = 20;                                                       // tope de avisos por visita (el resumen final no cuenta)

  const local = /localhost|127\.0\.0\.1/.test(location.hostname);          // ¿estás probando en tu ordenador?
  const forzar = local && location.search.includes('avisos=forzar');       // solo en local: ?avisos=forzar permite probar los avisos
  try {                                                                    // si el navegador bloquea el almacenamiento, no pasa nada
    if (new URLSearchParams(location.search).has('soyyo')) {               // si entras con ?soyyo…
      localStorage.setItem('web-soyyo', '1');                              // …este dispositivo queda marcado como tuyo
      history.replaceState(null, '', location.pathname);                   // y se limpia la dirección
    }
    if (localStorage.getItem('web-soyyo')) return;                         // eres tú: no se avisa de nada
  } catch (e) {}
  if ((local && !forzar) || location.protocol === 'file:') return;         // pruebas en local: sin avisos
  if (navigator.webdriver || /bot|crawl|spider|headless|lighthouse|preview|facebookexternalhit|slurp/i.test(navigator.userAgent)) return; // robots que se presentan como tales
  if (!screen.width || innerHeight > ALTO_IMPOSIBLE) return;               // robots sin pantalla o con una pantalla imposible

  // MEMORIA DE LA VISITA (dura hasta que se cierra la pestaña)
  const leer = k => { try { return sessionStorage.getItem('aviso-' + k); } catch (e) { return null; } }; // lee un dato
  const apuntar = (k, v) => { try { sessionStorage.setItem('aviso-' + k, v); } catch (e) {} };           // guarda un dato

  // DE DÓNDE LLEGA: web de origen y etiqueta ?de=
  const params = new URLSearchParams(location.search);                     // lo que va detrás del ? en la dirección
  const etiqueta = (params.get('de') || '').replace(/[^\p{L}\p{N}._-]/gu, '').slice(0, 40); // etiqueta limpia y corta
  if (etiqueta) {                                                          // si el enlace trae etiqueta…
    apuntar('de', etiqueta);                                               // …se recuerda durante toda la visita
    params.delete('de');                                                   // …y se quita de la dirección
    const resto = params.toString();                                       // lo demás que hubiera se conserva
    history.replaceState(null, '', location.pathname + (resto ? '?' + resto : '') + location.hash);
  }
  let origen = '';                                                         // web desde la que llega
  try { origen = document.referrer ? new URL(document.referrer).hostname.replace(/^www\./, '') : ''; } catch (e) {}
  if (origen && origen !== location.hostname.replace(/^www\./, '')) apuntar('origen', origen); // solo si viene de fuera
  const envio = () => leer('de') ? 'Envío: ' + leer('de') : '';            // línea de la etiqueta (vacía si no hay)
  const procedencia = () => leer('origen') ? 'Viene de ' + leer('origen') : ''; // línea del origen

  // FICHA DEL VISITANTE: aparato, navegador, sistema, pantalla, idioma y zona horaria
  const ua = navigator.userAgent;                                          // texto con el que se presenta el navegador
  const buscar = lista => (lista.find(([patron]) => patron.test(ua)) || [, ''])[1]; // primer nombre cuyo patrón coincide
  const aparato = /iPad|Tablet/i.test(ua) ? 'tableta' : /Mobi|Android|iPhone/i.test(ua) ? 'móvil' : 'ordenador'; // tipo de aparato
  const navegador = buscar([[/LinkedInApp/, 'app de LinkedIn'], [/Instagram/, 'app de Instagram'], [/Edg/, 'Edge'], [/OPR\//, 'Opera'], [/SamsungBrowser/, 'Samsung'], [/Firefox|FxiOS/, 'Firefox'], [/Chrome|CriOS/, 'Chrome'], [/Safari/, 'Safari']]);
  const sistema = buscar([[/iPhone/, 'iPhone'], [/iPad/, 'iPad'], [/Android/, 'Android'], [/Windows/, 'Windows'], [/Mac OS X/, 'Mac'], [/Linux/, 'Linux']]);
  let zona = '';                                                           // zona horaria (orienta sobre el país)
  try { zona = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
  const ficha = () => [[aparato, navegador, sistema, screen.width + '×' + screen.height].filter(Boolean).join(' · '),
                       [navigator.language, zona].filter(Boolean).join(' · ')]; // dos líneas: aparato / idioma y zona

  // CIUDAD APROXIMADA (se consulta una sola vez por visita y solo cuando ya es una persona)
  const sitio = () => leer('ciudad') ? 'Cerca de ' + leer('ciudad') : ''; // línea de la ciudad (vacía si no se sabe)
  const buscarCiudad = () => {
    if (leer('ciudad') !== null) return Promise.resolve();                 // ya se consultó en esta visita
    const corte = new AbortController();                                   // permite cancelar la consulta
    const reloj = setTimeout(() => corte.abort(), 2500);                   // si tarda más de 2,5 s, se abandona
    return fetch('https://get.geojs.io/v1/ip/geo.json', { signal: corte.signal, credentials: 'omit', referrerPolicy: 'no-referrer' }) // sin cookies ni dirección de origen
      .then(r => r.ok ? r.json() : null)                                   // respuesta en formato de datos
      .then(d => { if (d) apuntar('ciudad', [d.city || d.region, d.country_code].filter(Boolean).join(', ')); }) // solo ciudad y país: la IP se descarta
      .catch(() => {})                                                     // si falla (o hay bloqueador), el aviso sale sin ciudad
      .finally(() => clearTimeout(reloj));                                 // se apaga el reloj
  };

  // ENVÍO DE UN AVISO (una sola vez por visita y por clave)
  const hechos = new Set();                                                // avisos ya mandados desde esta página
  const avisar = (clave, titulo, lineas, emoji) => {
    const total = Number(leer('total') || 0);                              // avisos que lleva la visita
    if (hechos.has(clave) || leer(clave) || (total >= MAXIMO && clave !== 'resumen')) return; // repetido o tope alcanzado
    hechos.add(clave); apuntar(clave, '1'); apuntar('total', total + 1);   // se anota
    const url = CANAL + '?title=' + encodeURIComponent(titulo) + '&tags=' + (emoji || 'eyes'); // título y emoji del aviso
    const cuerpo = lineas.filter(Boolean).join('\n');                      // el texto, una cosa por línea
    if (!(navigator.sendBeacon && navigator.sendBeacon(url, cuerpo)))      // sendBeacon llega aunque se cierre la página
      fetch(url, { method: 'POST', body: cuerpo, keepalive: true }).catch(() => {}); // plan B
  };

  // 1) ¿ES UNA PERSONA? Se espera a un gesto real
  let humano = !!leer('persona');                                          // ya lo demostró en otra página de esta visita
  ['pointermove', 'pointerdown', 'touchstart', 'wheel', 'keydown'].forEach(tipo => // ratón, dedo, rueda o teclado
    addEventListener(tipo, e => { if (e.isTrusted) humano = true; }, { passive: true, capture: true })); // isTrusted: gesto de verdad, no inventado por código

  const pagina = document.title.split('–')[0].split('·')[0].trim() || 'tu web'; // nombre corto de la página
  const esInicio = location.pathname === '/' || /^\/index\.html?$/.test(location.pathname); // ¿es la portada?
  let confirmada = false;                                                  // ¿visita ya dada por buena?
  let pendiente = null;                                                    // aviso de apertura que espera a saber la ciudad
  const soltar = () => { if (pendiente) { const mandar = pendiente; pendiente = null; mandar(); } }; // lo manda (una vez)
  const confirmar = () => {                                                // da la visita por buena y avisa
    if (confirmada) return;
    confirmada = true;
    apuntar('persona', '1');                                               // se recuerda para las siguientes páginas
    apuntar('paginas', Number(leer('paginas') || 0) + 1);                  // una página más vista
    const primera = !leer('primera'); apuntar('primera', '1');             // ¿es el primer aviso de la visita?
    pendiente = () => avisar('abre-' + location.pathname,
      esInicio ? 'Han abierto tu portfolio' : 'Están viendo: ' + pagina,
      ['taniadeazevedo.es' + location.pathname, ...(primera ? [sitio()] : []), envio(), ...(primera ? [procedencia(), ...ficha()] : [])]); // ciudad y ficha solo la primera vez
    buscarCiudad().then(soltar, soltar);                                   // con la ciudad (o sin ella) se manda
  };
  addEventListener('pagehide', soltar);                                    // si se va antes de saber la ciudad, se manda igual

  // 2) CADA SEGUNDO: contar tiempo, confirmar la visita y mirar a qué sección ha llegado
  const secciones = { proyectos: ['Están mirando tus proyectos', 'Bajaron hasta Proyectos destacados'],
                      experience: ['Están leyendo tu experiencia', 'Bajaron hasta Experiencia'],
                      contact: ['Han llegado a Contacto', 'Bajaron hasta el formulario de contacto'] };
  const seguidos = {};                                                     // segundos seguidos con cada sección a la vista
  let aLaVista = 0;                                                        // segundos que esta página ha estado a la vista
  let fondo = 0;                                                           // hasta dónde ha bajado (0 a 100)
  const medir = () => {                                                    // actualiza lo más abajo que se ha llegado
    const alto = document.documentElement.scrollHeight;                    // altura total de la página
    if (alto) fondo = Math.max(fondo, Math.min(100, Math.round((scrollY + innerHeight) / alto * 100)));
  };
  addEventListener('scroll', medir, { passive: true });                    // al hacer scroll se vuelve a medir
  setInterval(() => {
    if (document.visibilityState !== 'visible') return;                    // si la pestaña no se ve, no cuenta
    aLaVista++;
    apuntar('segundos', Number(leer('segundos') || 0) + 1);                // tiempo total de la visita
    medir();
    if (humano && aLaVista >= ESPERA && innerHeight <= ALTO_IMPOSIBLE) confirmar(); // persona + tiempo = visita buena
    if (!confirmada) return;
    Object.keys(secciones).forEach(id => {
      const el = document.getElementById(id);                              // la sección con ese id
      if (!el) return;                                                     // si esta página no la tiene, se salta
      const r = el.getBoundingClientRect();                                // dónde está respecto a la pantalla
      const visible = Math.min(r.bottom, innerHeight) - Math.max(r.top, 0); // cuántos píxeles se ven
      const enPantalla = scrollY > 100 && visible > Math.min(r.height, innerHeight) * 0.4; // ha bajado y la tiene delante
      seguidos[id] = enPantalla ? (seguidos[id] || 0) + 1 : 0;             // suma o vuelve a empezar
      if (seguidos[id] >= 2) avisar('sec-' + id, secciones[id][0], [secciones[id][1], envio()]); // se ha parado a mirarla
    });
  }, 1000);

  // 3) AL PULSAR ALGO IMPORTANTE: un proyecto, CV, WhatsApp, tu email o LinkedIn
  const PROYECTOS = { 'open-house-madrid': 'Open House Madrid', 'sud-club': 'SUD CLUB', 'liv-golf': 'LIV Golf Valderrama', // carpeta de cada proyecto → nombre
                      'planazo': 'PLANAZO', 'entzun': 'ENTZUN', 'calcula-lo-tuyo': 'Calcula lo tuyo',
                      'estrella-damm-n-a-andalucia-masters': 'Estrella Damm N.A. Andalucía Masters',
                      'open-house-malaga': 'Open House Málaga', 'logofolio': 'Logos 2026', 'fit-bites': 'Fit Bites', 'la-nueva-linea': 'La Nueva Línea' };
                      // al publicar un proyecto nuevo, añádelo aquí
  let cambiandoDePagina = false;                                           // ¿se va a otra página de tu web?
  document.addEventListener('click', e => {
    if (!e.isTrusted) return;                                              // clics inventados por código: no cuentan
    const a = e.target.closest && e.target.closest('a[href]');             // el enlace pulsado
    if (!a) return;
    const h = a.getAttribute('href') || '';                                // y su destino
    const importante = /\.pdf(\?|$)/i.test(h) ? ['cv', 'Han descargado tu CV', 'CV en PDF', 'page_facing_up']
      : /wa\.me|whatsapp/i.test(h) ? ['wa', 'Te han pulsado WhatsApp', 'Botón de WhatsApp', 'speech_balloon']
      : /cal\.com/i.test(h) ? ['cita', 'Quieren agendar una llamada', 'Botón de Cal.com', 'calendar']
      : /^mailto:taniadeazevedoribeiro@/i.test(h) ? ['mail', 'Han pulsado tu email', 'Enlace a tu correo', 'e-mail']
      : /linkedin\.com/i.test(h) ? ['linkedin', 'Han abierto tu LinkedIn', 'Enlace a LinkedIn', 'briefcase']
      : null;                                                              // cualquier otro enlace
    if (importante) {
      confirmar();                                                         // quien pulsa esto es una persona: no hace falta esperar
      avisar(importante[0], importante[1], [importante[2] + ' · ' + aparato, envio(), procedencia()], importante[3]);
      return;
    }
    if (a.origin !== location.origin) return;                              // enlace a otra web: nada más que hacer
    const carpeta = (a.pathname.match(/^\/([^/]+)\/(?:index\.html)?$/) || [])[1]; // carpeta a la que lleva el enlace
    if (PROYECTOS.hasOwnProperty(carpeta) && a.pathname !== location.pathname) { // ¿ha pinchado en un proyecto?
      confirmar();                                                         // quien pincha es una persona
      avisar('proy-' + carpeta, 'Han pinchado en ' + PROYECTOS[carpeta],
        ['Desde ' + (esInicio ? 'la portada' : pagina), envio()], 'art');
      apuntar('abre-' + a.pathname, '1');                                  // al llegar no se repite el "Están viendo"
    }
    if (a.target !== '_blank') {                                           // enlace a otra página tuya en la misma pestaña
      cambiandoDePagina = true;                                            // para no mandar el resumen todavía
      setTimeout(() => { cambiandoDePagina = false; }, 3000);              // por si al final no cambia
    }
  }, true);

  // 4) AL IRSE (o cambiar de pestaña): un único resumen de la visita
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') soltar();                   // no se queda ningún aviso sin mandar
    if (document.visibilityState !== 'hidden' || !confirmada || cambiandoDePagina) return; // solo si de verdad se va
    const s = Number(leer('segundos') || aLaVista);                        // segundos en total
    if (s < 10) return;                                                    // visitas muy cortas: sin resumen
    const tiempo = s >= 60 ? Math.floor(s / 60) + ' min ' + (s % 60) + ' s' : s + ' s'; // en minutos y segundos
    const n = Number(leer('paginas') || 1);                                // páginas vistas
    medir();
    avisar('resumen', 'Resumen de la visita',
      [tiempo + ' en total · ' + n + (n === 1 ? ' página' : ' páginas'),
       (esInicio ? 'En la portada' : 'En ' + pagina) + ' bajaron hasta el ' + fondo + ' %', sitio(), envio()], 'stopwatch');
  });
})();
