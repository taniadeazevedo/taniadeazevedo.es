// Logos 2026 · selector de versión, animaciones y ficha de identidad
(() => {
  const FICHAS = window.LF_FICHAS;                                         // datos de cada marca (los escribe pagina.py)
  const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;    // ¿se pide menos movimiento?
  const NS = "http://www.w3.org/2000/svg";                                 // para crear dibujos
  const crear = (etiqueta, datos = {}) => Object.assign(document.createElement(etiqueta), datos); // atajo para crear elementos
  const dibujo = (svg) => { const d = document.createElement("div"); d.innerHTML = svg.trim(); return d.firstElementChild; }; // texto → SVG

  // ============ Animaciones: un solo reloj; cada una solo trabaja cuando se ve ============
  let animaciones = [];                                                    // { activa(), mueve(t), para() }
  (function reloj(t) {
    animaciones.forEach((a) => { const si = !quieto && a.activa(); if (si) a.mueve(t - (a.desde || (a.desde = t))); else if (a.desde) { a.desde = 0; a.para(); } });
    requestAnimationFrame(reloj);
  })(0);

  // ---------- Tiento: el sello y la firma se escriben solos ----------
  function pluma(color, activa, soloSello = false) {                      // soloSello: el isotipo solo, en la esquina del vídeo
    const lienzo = crear("canvas", soloSello ? { width: 828, height: 720 } : { width: 1200, height: 900 });  // 828 × 720: como el vídeo
    const c = lienzo.getContext("2d");
    const sello = TIENTO.sello, firma = soloSello ? [] : TIENTO.firma;
    const medio = (v) => (Math.min(...v) + Math.max(...v)) / 2, largo = (v) => Math.max(...v) - Math.min(...v);
    const xs = sello.flatMap(([x, , r]) => [x - r, x + r]), ys = sello.flatMap(([, y, r]) => [y - r, y + r]); // lo que ocupa el sello
    const total = sello.length + firma.length;
    const puntos = (lista, n) => { c.beginPath(); for (let i = 0; i < n; i++) { const [x, y, r] = lista[i]; c.moveTo(x + r, y); c.arc(x, y, r, 0, 2 * Math.PI); } c.fill(); };
    const pintar = (avance) => {                                           // avance: 0 (nada) a 1 (todo escrito)
      const n = Math.round(avance * total);
      c.clearRect(0, 0, lienzo.width, lienzo.height); c.fillStyle = color;
      c.save();
      if (soloSello) { const k = 150 / Math.max(largo(xs), largo(ys)); c.translate(44, 44); c.scale(k, k); c.translate(-Math.min(...xs), -Math.min(...ys)); } // pequeño, arriba a la izquierda
      else { c.translate(600, 245); c.scale(0.9, 0.9); }
      puntos(sello, Math.min(n, sello.length)); c.restore();               // primero el sello
      if (!firma.length) return;
      c.save(); c.translate(600, 590); c.rotate(-4 * Math.PI / 180); c.scale(1.12, 1.12); c.translate(-378 * 1.16, -153 * 0.9); // después la firma
      puntos(firma, Math.max(0, Math.min(n - sello.length, firma.length))); c.restore();
    };
    pintar(1);
    const escribe = soloSello ? 2600 : 3800, ciclo = soloSello ? 4800 : 5600; // cuánto tarda en escribir y en repetir
    if (activa) animaciones.push({ activa, mueve: (t) => pintar(Math.min(1, (t % ciclo) / escribe)), para: () => pintar(1) });
    return lienzo;
  }

  // ---------- Baja Voz: cada letra un poco más pequeña que la anterior ----------
  function voz(activa, conBarras = false) {                              // conBarras: el volumen de cada letra
    const svg = dibujo(`<svg xmlns="${NS}" viewBox="${conBarras ? "-420 -1212 3980 1895" : "-560 -1770 4260 3095"}" preserveAspectRatio="xMidYMid meet" fill="#fff"></svg>`); // con barras, más de cerca
    const barras = conBarras ? LETRAS.map(() => { const p = document.createElementNS(NS, "path"); p.setAttribute("fill-opacity", ".17"); svg.appendChild(p); return p; }) : []; // detrás de las letras
    const trazos = LETRAS.map((l) => { const p = document.createElementNS(NS, "path"); p.setAttribute("d", l.d); svg.appendChild(p); return p; });
    const pintar = (q) => {
      let x = 0; const sitio = LETRAS.map((l, i) => { if (i === 4) x += 133; const e = 1 - i * 0.09 * q; const s = { x, e }; x += l.avance * e - e * 10; return s; });
      const margen = (3140 - x) / 2; trazos.forEach((p, i) => p.setAttribute("transform", `translate(${margen + sitio[i].x} 0) scale(${sitio[i].e})`));
      barras.forEach((p, i) => {                                           // cada barra mide justo lo que su letra e imita su inclinación
        const { x: px, e } = sitio[i], a = margen + px, w = LETRAS[i].avance;
        p.setAttribute("d", `M${a + 10 * e} 9L${a + 120 * e} ${-516 * e}H${a + (w + 95) * e}L${a + (w - 15) * e} 9Z`);
      });
    };
    pintar(1);
    let q = 1;
    animaciones.push({ activa, mueve: (t) => { q += ((Math.floor(t / 2400) % 2 === 0 ? 0 : 1) - q) * 0.07; pintar(q); }, para: () => { q = 1; pintar(1); } });
    return svg;
  }

  // ---------- Merengue: el logo va cambiando de color, como en un vídeo ----------
  function ciclo(d, pares, activa) {
    const capa = (recorte) => `<g ${recorte}><rect width="940" height="1000"/><rect class="lf-flores" width="940" height="1000" mask="url(#lf-merengues)" opacity=".3"/><path d="${d}" transform="translate(70 413) scale(0.8696) translate(-5.5 -24)"/></g>`; // fondo + logo centrado
    const svg = dibujo(`<svg xmlns="${NS}" viewBox="0 0 940 1000" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Logo de Merengue en sus colores"><mask id="lf-merengues" maskUnits="userSpaceOnUse" x="0" y="0" width="940" height="1000"><image href="identidad/merengue-ciclo.jpg" width="940" height="1000" preserveAspectRatio="xMidYMid slice"/></mask><clipPath id="lf-ola"><circle cx="470" cy="500" r="0"/></clipPath>${capa("")}${capa('clip-path="url(#lf-ola)"')}</svg>`);
    const [abajo, arriba] = svg.querySelectorAll("g"), ola = svg.querySelector("circle");
    const tinte = (g, [fondo, logo]) => { g.querySelector("rect").setAttribute("fill", fondo); g.querySelector("path").setAttribute("fill", logo); g.querySelector(".lf-flores").setAttribute("fill", logo); };
    const pintar = (i, avance) => {                                        // i: color que entra · avance: 0 a 1
      tinte(abajo, pares[(i + pares.length - 1) % pares.length]); tinte(arriba, pares[i]);
      const suave = avance < 0.5 ? 4 * avance ** 3 : 1 - (-2 * avance + 2) ** 3 / 2;  // arranca y frena despacio
      ola.setAttribute("r", String(suave * 700));                          // el color nuevo crece desde el centro
    };
    const quietoEn = () => pintar(0, 1);
    quietoEn();
    animaciones.push({ activa, mueve: (t) => { const paso = 1800, n = Math.floor(t / paso); pintar(n % pares.length, n ? Math.min(1, (t % paso) / 700) : 1); }, para: quietoEn });
    return svg;
  }

  // ============ Tarjetas y selector de versión ============
  const cartas = [...document.querySelectorAll(".lf-card")];
  const botones = [...document.querySelectorAll(".lf-modos button")];
  const detalle = document.getElementById("lf-detalle");
  cartas.forEach((carta) => {                                              // animaciones propias de la tarjeta
    const hueco = carta.querySelector("[data-anim]"); if (!hueco) return;
    const activa = () => carta.dataset.ver === "positivo" && !detalle.open;
    const tipo = hueco.dataset.anim;
    hueco.replaceWith(tipo === "pluma" ? pluma("#FBF2DC", activa) : voz(activa));
  });
  botones.forEach((boton) => boton.addEventListener("click", () => {       // al elegir una versión, cambian todas
    botones.forEach((b) => b.setAttribute("aria-pressed", b === boton ? "true" : "false"));
    cartas.forEach((c) => { c.dataset.ver = boton.dataset.modo; });
  }));

  // ============ Textos: las líneas se cortan en los puntos y las comas ============
  const trozos = (texto, corte) => texto.split(corte).flatMap((parte, i) => (i ? [" ", parte] : [parte]));
  const caja = (hijos) => { const s = crear("span"); s.append(...hijos); return s; };   // un bloque que intenta no partirse
  const conSentido = (texto) => trozos(texto, /(?<=\.)\s+/).map((frase) => (frase === " " ? frase : caja(trozos(frase, /(?<=,)\s+/).map((c) => (c === " " ? c : caja([c]))))));

  // ============ «Ver más»: la ficha de cada marca ============
  const enFicha = () => detalle.open;
  let dentro = 0;                                                          // animaciones creadas dentro de la ficha
  function pieza(p) {                                                      // convierte una descripción en una pieza de la cuadrícula
    const f = crear("figure", { className: "lf-pieza" });
    f.style.setProperty("--r", p.r);
    if (p.fondo) f.style.setProperty("--fondo", p.fondo);
    if (p.clase) f.classList.add(p.clase);
    if (p.t === "img") {
      const i = crear("img", { src: p.s, alt: "", loading: "lazy" });
      f.append(i);
    }
    if (p.t === "ciclo") f.append(ciclo(p.d, p.pares, enFicha));
    if (p.t === "pila") { f.classList.add("lf-pila"); f.append(...p.piezas.map(pieza)); }
    if (p.t === "pluma") {                                                 // la firma que se escribe, sola o sobre un vídeo
      if (p.video) {                                                       // vídeo de fondo: sin sonido y en bucle
        const v = crear("video", { src: p.video, poster: p.poster, muted: true, loop: true, playsInline: true, autoplay: !quieto, preload: "auto" });
        v.setAttribute("muted", ""); v.setAttribute("playsinline", ""); v.setAttribute("aria-label", "Manos modelando un cuenco en el torno, con el sello de Tiento");
        f.append(v); if (!quieto) v.play().catch(() => {});                // si el móvil no deja, queda la imagen fija
      }
      if (p.video) f.append(crear("div", { className: "lf-velo" }));      // capa negra para que el sello se lea
      f.append(pluma(p.color, enFicha, Boolean(p.video)));
    }
    if (p.t === "voz") {                                                   // el logo animado, sobre una foto oscurecida
      if (p.foto) f.append(crear("img", { src: p.foto, alt: "Patio con sillas y guirnaldas de luces antes de un concierto" }), crear("div", { className: "lf-velo" }));
      f.append(voz(enFicha, true));
    }
    if (p.t === "porque") {                                                // la explicación del logo, en texto
      f.className = p.lado ? "lf-porque lf-porque--lado" : "lf-porque"; f.style.setProperty("--tinta", p.tinta); f.style.setProperty("--titulo", p.titulo);
      f.append(...p.puntos.map(([titulo, frase]) => { const d = crear("div"); const texto = crear("p"); texto.append(...conSentido(frase)); d.append(crear("h3", { textContent: titulo }), texto); return d; }));
    }
    return f;
  }
  document.querySelectorAll(".lf-mas, .lf-card").forEach((boton) => boton.addEventListener("click", () => {
    const f = FICHAS[boton.dataset.ficha];
    animaciones = animaciones.slice(0, dentro || (dentro = animaciones.length)); // se olvidan las de la ficha anterior
    detalle.querySelector("h2").textContent = f.nombre;
    detalle.querySelector(".lf-intro").replaceChildren(...conSentido(f.intro));
    detalle.querySelector(".lf-colores").replaceChildren(...f.colores.map((hex) => { const li = crear("li"); li.style.background = hex; return li; })); // la gama, sin códigos ni nombres
    detalle.querySelector(".lf-filas").replaceChildren(...f.filas.map((fila) => { const d = crear("div", { className: "lf-fila" }); d.append(...fila.map(pieza)); return d; }));
    detalle.querySelector(".lf-final").replaceChildren(...(f.caso ? [crear("a", { className: "lf-caso", href: f.caso, textContent: "Ver el proyecto" })] : []));
    detalle.showModal(); detalle.scrollTop = 0;
  }));
  detalle.querySelector(".lf-cerrar").addEventListener("click", () => detalle.close());
  detalle.addEventListener("click", (e) => { if (e.target === detalle) detalle.close(); });   // clic fuera: se cierra
  detalle.addEventListener("close", () => { if (!detalle.open) detalle.querySelector(".lf-filas").replaceChildren(); }); // se vacía solo si sigue cerrada
})();
