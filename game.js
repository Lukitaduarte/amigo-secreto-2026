(() => {
  "use strict";
  const C = window.CONFIG;
  const $ = (id) => document.getElementById(id);
  const cv = $("c"), ctx = cv.getContext("2d"), wrap = $("wrap");

  // ---------- dimensões ----------
  const W = 420, GROUND = 72, SPACING = 235;
  let H = 740, scale = 1;

  function resize() {
    const vw = innerWidth, vh = innerHeight;
    H = Math.round(Math.min(920, Math.max(640, (W * vh) / vw)));
    scale = Math.min(vw / W, vh / H);
    const dpr = Math.min(2.5, window.devicePixelRatio || 1);
    cv.width = Math.round(W * scale * dpr);
    cv.height = Math.round(H * scale * dpr);
    cv.style.width = W * scale + "px";
    cv.style.height = H * scale + "px";
    wrap.style.width = W * scale + "px";
    wrap.style.height = H * scale + "px";
    ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
  }
  addEventListener("resize", resize);
  resize();

  // ---------- utilidades ----------
  const fmt = (n) => Math.max(0, Math.round(n)).toLocaleString("pt-BR");
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, k) => a + (b - a) * k;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const store = {
    get(k, d) { try { const v = localStorage.getItem("vooNatal." + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem("vooNatal." + k, JSON.stringify(v)); } catch (e) {} },
  };
  function loadImg(src) { const i = new Image(); i.src = src; return i; }
  const ok = (i) => i && i.complete && i.naturalWidth > 0;
  function rr(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function poly(g, pts) { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); g.closePath(); g.fill(); }
  function circleRect(cx, cy, r, x, y, w, h) {
    const nx = clamp(cx, x, x + w), ny = clamp(cy, y, y + h);
    return (cx - nx) ** 2 + (cy - ny) ** 2 < r * r;
  }

  // ---------- imagens ----------
  const facePilot = loadImg(C.rostoPiloto);
  const faceHits = C.rostosBatida.map(loadImg);
  C.fotos.forEach(loadImg); // pré-carrega

  // ---------- áudio ----------
  let actx = null, muted = store.get("muted", false);
  const laugh = new Audio(C.risada);
  let laughOk = false;
  laugh.preload = "auto";
  laugh.setAttribute("playsinline", "");
  // iOS ignora preload/canplaythrough: checa se o arquivo existe
  fetch(C.risada, { method: "HEAD" }).then((r) => (laughOk = r.ok)).catch(() => {});

  // iOS: Web Audio respeita a chave de silencioso. "playback" faz tocar mesmo assim.
  try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch (e) {}
  // fallback p/ iOS antigo: um <audio> mudo em loop coloca a sessão em modo playback
  const silentWav = "data:audio/wav;base64,UklGRkQDAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YSADAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgA==";
  const keepAlive = new Audio(silentWav);
  keepAlive.loop = true; keepAlive.setAttribute("playsinline", "");

  function ac() {
    if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } }
    if (actx.state !== "running") actx.resume().catch(() => {});
    return actx;
  }
  let unlocked = false;
  function unlockGesture() {
    const a = ac(); if (!a) return;
    // toca 1 amostra silenciosa dentro do gesto (desbloqueia iOS/Android)
    try { const b = a.createBuffer(1, 1, 22050), s = a.createBufferSource(); s.buffer = b; s.connect(a.destination); s.start(0); } catch (e) {}
    if (!unlocked) { unlocked = true; keepAlive.play().catch(() => {}); }
  }
  ["touchstart", "touchend", "pointerdown", "click", "keydown"].forEach((ev) =>
    addEventListener(ev, unlockGesture, { capture: true, passive: true }));
  document.addEventListener("visibilitychange", () => { if (!document.hidden && actx) actx.resume().catch(() => {}); });
  function tone(freq, dur, type = "sine", vol = 0.15, slide = 0, when = 0) {
    if (muted) return;
    const a = ac(); if (!a) return;
    const t = a.currentTime + when, o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + 0.02);
  }
  const sfx = {
    flap() { tone(420, 0.12, "triangle", 0.07, 260); },
    coin() { tone(988, 0.08, "square", 0.05); tone(1319, 0.2, "square", 0.05, 0, 0.07); },
    gift() { [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.16, "triangle", 0.08, 0, i * 0.06)); },
    bad() { tone(320, 0.4, "sawtooth", 0.06, -220); },
    hit() { tone(200, 0.5, "sawtooth", 0.1, -150); tone(90, 0.6, "square", 0.07, -40, 0.05); },
    pass() { tone(700, 0.05, "sine", 0.04); },
    jingle() {
      const E = 659, G = 784, Cc = 523, D = 587;
      const n = [[E,.2],[E,.2],[E,.4],[E,.2],[E,.2],[E,.4],[E,.2],[G,.2],[Cc,.3],[D,.1],[E,.7]];
      let t = 0;
      n.forEach(([f, d]) => { tone(f, d * 1.1, "triangle", 0.09, 0, t); tone(f / 2, d * 1.1, "sine", 0.05, 0, t); t += d; });
    },
  };
  function playLaugh() {
    if (muted || !laughOk) return;
    try { laugh.currentTime = 0; laugh.play().catch(() => {}); } catch (e) {}
  }
  function unlockAudio() {
    unlockGesture();
    if (laughOk) { laugh.muted = true; laugh.play().then(() => { laugh.pause(); laugh.muted = false; }).catch(() => { laugh.muted = false; }); }
  }

  // ---------- cenário pré-renderizado ----------
  const SK_W = 840, SK_H = 300;
  const SKY = {
    sp: ["#0b1530", "#2d3c80"], lisboa: ["#1a1240", "#6a3f7e"], paris: ["#101a3e", "#4c3c70"],
    ny: ["#070f24", "#27407a"], polo: ["#041c26", "#1d5d6b"],
  };
  function seeded(seed) { let s = seed; return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; }

  function buildSkyline(tipo, seed) {
    const c = document.createElement("canvas"), S = 2;
    c.width = SK_W * S; c.height = SK_H * S;
    const g = c.getContext("2d"); g.scale(S, S);
    const r = seeded(seed), base = SK_H, dark = "#0e1736", lit = "#ffd66b";
    // prédios
    let x = 0;
    while (x < SK_W - 20) {
      const w = 26 + r() * 46;
      const h = tipo === "polo" ? 26 + r() * 30 : tipo === "ny" ? 60 + r() * 140 : 36 + r() * 100;
      g.fillStyle = dark;
      if (tipo === "polo" || tipo === "lisboa") {
        g.fillRect(x, base - h, w - 3, h);
        poly(g, [[x - 3, base - h], [x + (w - 3) / 2, base - h - 16], [x + w, base - h]]);
        if (tipo === "polo") { g.fillStyle = "#e9f2ff"; poly(g, [[x - 3, base - h], [x + (w - 3) / 2, base - h - 16], [x + w, base - h], [x + (w - 3) / 2, base - h - 9]]); }
      } else g.fillRect(x, base - h, w - 3, h);
      for (let wy = base - h + 8; wy < base - 6; wy += 11)
        for (let wx = x + 5; wx < x + w - 9; wx += 8)
          if (r() < 0.28) { g.fillStyle = r() < 0.15 ? "#ff8fa3" : lit; g.globalAlpha = 0.55 + r() * 0.4; g.fillRect(wx, wy, 3, 4); g.globalAlpha = 1; }
      x += w;
    }
    // monumento
    const cx = SK_W * 0.5;
    g.fillStyle = dark; g.strokeStyle = dark;
    if (tipo === "sp") {
      g.fillRect(cx - 24, base - 210, 48, 210);
      g.fillRect(cx - 30, base - 222, 60, 14);
      g.fillRect(cx - 2, base - 270, 4, 50);
      g.fillStyle = "#ff3b3b"; g.beginPath(); g.arc(cx, base - 272, 4, 0, 7); g.fill();
    } else if (tipo === "lisboa") {
      g.fillRect(cx - 44, base - 80, 88, 80);
      g.fillRect(cx - 26, base - 190, 52, 112);
      for (let i = 0; i < 6; i++) g.fillRect(cx - 26 + i * 9.6, base - 200, 6, 12);
      for (const sx of [-44, 36]) { g.fillRect(cx + sx, base - 104, 8, 24); g.beginPath(); g.arc(cx + sx + 4, base - 104, 5, Math.PI, 0); g.fill(); }
      g.fillStyle = lit; g.globalAlpha = 0.8;
      for (let i = 0; i < 3; i++) { g.fillRect(cx - 14 + i * 12, base - 160, 5, 10); g.fillRect(cx - 14 + i * 12, base - 125, 5, 10); }
      g.globalAlpha = 1;
    } else if (tipo === "paris") {
      g.beginPath();
      g.moveTo(cx - 52, base); g.quadraticCurveTo(cx - 16, base - 80, cx - 8, base - 180);
      g.lineTo(cx - 2, base - 250); g.lineTo(cx + 2, base - 250); g.lineTo(cx + 8, base - 180);
      g.quadraticCurveTo(cx + 16, base - 80, cx + 52, base);
      g.lineTo(cx + 28, base); g.quadraticCurveTo(cx, base - 50, cx - 28, base); g.closePath(); g.fill();
      g.fillRect(cx - 30, base - 70, 60, 7); g.fillRect(cx - 16, base - 140, 32, 6);
      g.fillStyle = lit; for (let i = 0; i < 22; i++) { g.globalAlpha = 0.5 + r() * 0.5; const yy = base - r() * 240, ww = Math.max(2, (base - yy) < 60 ? 30 : 10); g.fillRect(cx - ww / 2 + r() * ww, yy, 2, 2); }
      g.globalAlpha = 1;
    } else if (tipo === "ny") {
      g.fillRect(cx - 36, base - 150, 72, 150);
      g.fillRect(cx - 26, base - 200, 52, 52);
      g.fillRect(cx - 16, base - 230, 32, 32);
      g.fillRect(cx - 8, base - 250, 16, 22);
      g.fillRect(cx - 2, base - 300, 4, 52);
      g.fillStyle = lit; g.globalAlpha = 0.85;
      g.fillRect(cx - 16, base - 230, 32, 5); g.fillRect(cx - 26, base - 200, 52, 4);
      g.globalAlpha = 1;
    } else if (tipo === "polo") {
      g.fillStyle = "#0f3b2e";
      for (let i = 0; i < 5; i++) { const y = base - 40 - i * 38, w = 90 - i * 15; poly(g, [[cx - w, y + 30], [cx, y - 30], [cx + w, y + 30]]); }
      g.fillStyle = "#3a2410"; g.fillRect(cx - 10, base - 20, 20, 20);
      const cols = ["#ff4d6d", "#ffd166", "#06d6a0", "#4cc9f0", "#ffffff"];
      for (let i = 0; i < 40; i++) {
        const yy = base - 30 - r() * 190, half = (90 * (yy - (base - 230))) / 230;
        g.fillStyle = cols[i % 5]; g.beginPath(); g.arc(cx + (r() * 2 - 1) * half * 0.8, yy, 2.6, 0, 7); g.fill();
      }
      g.fillStyle = "#ffd166";
      g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rad = i % 2 ? 7 : 16; g.lineTo(cx + Math.cos(a) * rad, base - 222 + Math.sin(a) * rad); } g.closePath(); g.fill();
    }
    return c;
  }
  const skylines = {};
  C.escalas.forEach((e, i) => (skylines[e.tipo] = buildSkyline(e.tipo, 1234 + i * 977)));

  const stripe = (() => {
    const pc = document.createElement("canvas"); pc.width = pc.height = 28;
    const g = pc.getContext("2d");
    g.fillStyle = "#fbfbfb"; g.fillRect(0, 0, 28, 28);
    g.fillStyle = "#d62839";
    poly(g, [[0, 0], [14, 0], [0, 14]]);
    poly(g, [[28, 0], [28, 14], [14, 28], [0, 28]]);
    return ctx.createPattern(pc, "repeat");
  })();

  const stars = Array.from({ length: 70 }, () => ({ x: Math.random() * W, y: Math.random() * 480, r: rnd(0.5, 1.7), p: Math.random() * 6 }));
  const clouds = Array.from({ length: 6 }, (_, i) => ({ x: i * 120 + rnd(0, 60), y: rnd(130, 420), s: rnd(0.6, 1.3) }));
  const snow = Array.from({ length: 90 }, () => ({ x: Math.random() * W, y: Math.random() * 900, r: rnd(1, 3), vy: rnd(25, 70), p: Math.random() * 6 }));

  // ---------- estado ----------
  let state = "menu";
  let plane, pipes, items, popups, parts, sleigh, house, banner;
  let score = 0, bonusT = 0, phase = 0, prevPhase = 0, phaseFade = 1, landT = 0, dieT = 0;
  let t = 0, scroll = 0, speedMul = 0.5, shake = 0, flash = 0, hitFace = null, P, puffT = 0;
  let tries = 0, deaths = 0, best = store.get("best", 0), sleighCd = 4;

  function params() {
    const vip = deaths >= 3;
    return { gap: vip ? 232 : 198, speed: vip ? 140 : 155, grav: vip ? 1250 : 1400, flap: -420, vip };
  }
  function reset() {
    P = params();
    plane = { x: W * 0.28, y: H * 0.42, vy: 0, rot: 0 };
    pipes = []; items = []; popups = []; parts = []; sleigh = null; house = null; banner = null;
    score = 0; bonusT = 0; phase = 0; prevPhase = 0; phaseFade = 1; landT = 0; dieT = 0; hitFace = null; sleighCd = 4;
  }
  reset();

  function phaseFor(s) { let p = 0; C.escalas.forEach((e, i) => { if (s >= e.milhas) p = i; }); return p; }
  function addScore(n, x, y, color) {
    const mult = n > 0 && bonusT > 0 ? 2 : 1;
    const v = n * mult;
    score = Math.max(0, score + v);
    popups.push({ x, y, text: (v > 0 ? "+" : "−") + fmt(Math.abs(v)), color: color || (v > 0 ? "#ffd166" : "#ff6b6b"), life: 1 });
  }
  function burst(x, y, color, n = 12) {
    for (let i = 0; i < n; i++) { const a = Math.random() * 7, s = rnd(60, 200); parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rnd(0.4, 0.8), r: rnd(2, 4), c: color }); }
  }

  function spawnPipe(x) {
    const top = 120, bot = H - GROUND - 120;
    const gy = rnd(top, bot);
    pipes.push({ x, gy, gap: P.gap, w: 70, passed: false, label: pick(C.placas) });
    const r = Math.random();
    if (r < 0.55) items.push({ type: "coin", x: x + 35, by: gy });
    else if (r < 0.78) items.push({ type: "gift", x: x + 35, by: gy });
    const r2 = Math.random(), mx = x + 35 + SPACING / 2, my = rnd(130, H - GROUND - 130);
    if (r2 < 0.1 && score > 3000) items.push({ type: "star", x: mx, by: my });
    else if (r2 < 0.26 && score > 5000) items.push({ type: "exp", x: mx, by: my });
    else if (r2 < 0.5) items.push({ type: "coin", x: mx, by: my });
  }

  // ---------- entrada ----------
  function flap() {
    if (state === "ready") { state = "play"; }
    if (state !== "play") return;
    plane.vy = P.flap; sfx.flap();
    for (let i = 0; i < 4; i++) parts.push({ x: plane.x - 30, y: plane.y + 6, vx: rnd(-120, -60), vy: rnd(-20, 40), life: 0.4, r: rnd(2, 4), c: "#ffffffaa" });
  }
  cv.addEventListener("pointerdown", (e) => { e.preventDefault(); flap(); });
  addEventListener("keydown", (e) => {
    if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") {
      e.preventDefault();
      if (state === "ready" || state === "play") flap();
      else if ($("menu").classList.contains("on")) $("btnStart").click();
      else if ($("over").classList.contains("on")) $("btnRetry").click();
    }
  });

  // ---------- telas ----------
  function show(id) { ["menu", "over", "win"].forEach((k) => $(k).classList.toggle("on", k === id)); }
  $("menuFace").src = C.rostoPiloto;
  $("menuTitle").textContent = `Feliz Natal, ${C.nome}!`;
  $("menuName").textContent = C.nome.toUpperCase();
  $("menuGoal").textContent = fmt(C.meta);

  $("btnStart").onclick = () => { unlockAudio(); show(null); reset(); state = "ready"; };
  $("btnRetry").onclick = () => { show(null); reset(); state = "ready"; };
  $("btnAgain").onclick = () => { show(null); reset(); state = "ready"; };
  const muteBtn = $("mute");
  const syncMute = () => (muteBtn.textContent = muted ? "🔇" : "🔊");
  syncMute();
  muteBtn.onclick = () => { muted = !muted; store.set("muted", muted); syncMute(); if (muted) laugh.pause(); };

  const zoom = $("zoom");
  zoom.onclick = () => zoom.classList.remove("on");

  function die() {
    if (state !== "play") return;
    state = "dying"; dieT = 0; deaths++; tries++;
    hitFace = pick(faceHits); shake = 14; flash = 1;
    plane.vy = -260;
    sfx.hit(); playLaugh();
    burst(plane.x, plane.y, "#ffd166", 20);
    if (score > best) { best = score; store.set("best", best); }
  }
  function showOver() {
    state = "over";
    const i = (deaths - 1) % C.frasesGameOver.length;
    $("overPhoto").src = C.fotos[(deaths - 1) % C.fotos.length];
    $("overPhrase").textContent = C.frasesGameOver[i];
    $("overTry").textContent = "TENTATIVA #" + tries;
    $("overMiss").innerHTML = `Faltaram <b>${fmt(C.meta - score)}</b> milhas pra Ceia 🎄<br>Seu recorde: ${fmt(best)}`;
    $("overVip").textContent = deaths >= 3 ? "✨ Modo Milheira VIP ativado: mais espaço entre as tarifas." : "";
    show("over");
  }
  function showWin() {
    state = "win";
    tries++;
    if (score > best) { best = score; store.set("best", best); }
    $("winFace").src = C.rostoPiloto;
    $("winTitle").textContent = `Feliz Natal, ${C.nome}!`;
    $("winName").textContent = C.nome.toUpperCase();
    $("winMiles").textContent = fmt(score);
    $("winTries").textContent = tries;
    $("winMsg").innerHTML = C.mensagem.map((p) => `<p>${p}</p>`).join("");
    $("winSig").textContent = "— " + C.assinatura;
    const gal = $("gal"); gal.innerHTML = "";
    C.fotos.forEach((src) => {
      const im = document.createElement("img"); im.src = src; im.loading = "lazy"; im.alt = "";
      im.onclick = () => { zoom.querySelector("img").src = src; zoom.classList.add("on"); };
      gal.appendChild(im);
    });
    show("win");
    $("win").scrollTop = 0;
    sfx.jingle(); setTimeout(playLaugh, 2600);
  }

  // ---------- atualização ----------
  function update(dt) {
    t += dt;
    const targetMul = state === "dying" || state === "over" ? 0 : state === "landing" ? (house && house.stop ? 0 : 0.8) : state === "menu" || state === "win" ? 0.45 : 1;
    speedMul = lerp(speedMul, targetMul, Math.min(1, dt * 3));
    const spd = (P ? P.speed : 150) * speedMul;
    scroll += spd * dt;

    phaseFade = Math.min(1, phaseFade + dt / 1.6);
    shake = Math.max(0, shake - dt * 40);
    flash = Math.max(0, flash - dt * 3);
    if (banner) { banner.t += dt; if (banner.t > 2.4) banner = null; }
    bonusT = Math.max(0, bonusT - dt);

    // neve
    for (const s of snow) {
      s.y += s.vy * dt; s.x += Math.sin(t + s.p) * 12 * dt - spd * 0.35 * dt;
      if (s.y > H) { s.y = -5; s.x = Math.random() * W; }
      if (s.x < -5) s.x += W + 10;
    }
    // partículas
    for (const p of parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 200 * dt; p.life -= dt; }
    parts = parts.filter((p) => p.life > 0);
    for (const p of popups) { p.y -= 40 * dt; p.life -= dt * 0.9; }
    popups = popups.filter((p) => p.life > 0);

    if (state === "menu" || state === "ready" || state === "win") {
      plane.y = H * 0.42 + Math.sin(t * 2.4) * 12; plane.rot = Math.sin(t * 2.4) * 0.06;
      exhaust(dt);
      return;
    }

    if (state === "play") {
      plane.vy = Math.min(plane.vy + P.grav * dt, 650);
      plane.y += plane.vy * dt;
      plane.rot = lerp(plane.rot, clamp(plane.vy / 700, -0.45, 0.9), Math.min(1, dt * 10));
      if (plane.y < 30) { plane.y = 30; plane.vy = 0; }
      exhaust(dt);

      const last = pipes[pipes.length - 1];
      if (!last || last.x < W - SPACING) spawnPipe(last ? last.x + SPACING : W + 80);

      const hx = plane.x + 5, hy = plane.y - 4, hr = 17;
      for (const p of pipes) {
        p.x -= spd * dt;
        const topH = p.gy - p.gap / 2, botY = p.gy + p.gap / 2;
        if (circleRect(hx, hy, hr, p.x, 0, p.w, topH) || circleRect(hx, hy, hr, p.x, botY, p.w, H) ||
            circleRect(hx, hy, hr, p.x - 8, topH - 30, p.w + 16, 30) || circleRect(hx, hy, hr, p.x - 8, botY, p.w + 16, 30)) { die(); break; }
        if (!p.passed && p.x + p.w < plane.x) { p.passed = true; addScore(1000, plane.x, plane.y - 50); sfx.pass(); }
      }
      pipes = pipes.filter((p) => p.x > -120);

      for (const it of items) {
        it.x -= spd * dt;
        const iy = it.by + Math.sin(t * 3 + it.x * 0.05) * 6;
        if (!it.got && (it.x - hx) ** 2 + (iy - hy) ** 2 < 32 * 32) {
          it.got = true;
          if (it.type === "coin") { addScore(500, it.x, iy); sfx.coin(); burst(it.x, iy, "#ffd166", 8); }
          else if (it.type === "gift") { addScore(2000, it.x, iy, "#ff8fa3"); sfx.gift(); burst(it.x, iy, "#ff4d6d", 14); }
          else if (it.type === "star") { bonusT = 6; sfx.gift(); burst(it.x, iy, "#fff3b0", 18); popups.push({ x: it.x, y: iy - 20, text: "BÔNUS 100%!", color: "#fff3b0", life: 1.3 }); }
          else if (it.type === "exp") { addScore(-1500, it.x, iy); sfx.bad(); popups.push({ x: it.x, y: iy - 22, text: "milhas expiradas 😱", color: "#ff6b6b", life: 1.2 }); }
        }
      }
      items = items.filter((i) => i.x > -40 && !i.got);

      // trenó do Papai Noel
      sleighCd -= dt;
      if (!sleigh && sleighCd <= 0 && score >= 9000) {
        sleigh = { x: W + 80, y: rnd(110, H - GROUND - 160), hit: false };
        sleighCd = rnd(7, 11);
      }
      if (sleigh) {
        sleigh.x -= (spd + 120) * dt;
        if (!sleigh.hit && Math.abs(sleigh.x - hx) < 44 && Math.abs(sleigh.y - hy) < 26) {
          sleigh.hit = true; addScore(-3000, plane.x, plane.y - 40); sfx.bad(); shake = 8;
          popups.push({ x: W / 2, y: plane.y - 70, text: "Papai Noel furou a fila! 🎅", color: "#ffffff", life: 1.5 });
        }
        if (sleigh.x < -140) sleigh = null;
      }

      if (plane.y > H - GROUND - 14) { plane.y = H - GROUND - 14; die(); }

      const np = phaseFor(score);
      if (np !== phase) {
        prevPhase = phase; phase = np; phaseFade = 0;
        banner = { text: `✈ Escala em ${C.escalas[np].nome}`, t: 0 };
        sfx.gift();
      }
      if (score >= C.meta && state === "play") {
        state = "landing"; landT = 0; house = { x: W + 140, stop: false };
        banner = { text: "Iniciando descida para a Ceia 🎄", t: 0 };
        sleigh = null;
      }
    } else if (state === "landing") {
      landT += dt;
      for (const p of pipes) p.x -= spd * dt;
      for (const it of items) it.x -= spd * dt;
      exhaust(dt);
      const ty = H - GROUND - 26;
      plane.x = lerp(plane.x, W * 0.34, dt * 0.8);
      plane.y = lerp(plane.y, ty, dt * (landT > 1.2 ? 1.6 : 0.7));
      plane.vy = 0;
      plane.rot = lerp(plane.rot, 0.08, dt * 3);
      if (!house.stop) { house.x -= spd * dt; if (house.x <= W * 0.62) house.stop = true; }
      if (Math.random() < 0.25) burst(rnd(0, W), rnd(60, H * 0.5), pick(["#ff4d6d", "#ffd166", "#06d6a0", "#4cc9f0"]), 1);
      if (landT > 4.2) showWin();
    } else if (state === "dying") {
      dieT += dt;
      plane.vy = Math.min(plane.vy + 1500 * dt, 800);
      plane.y = Math.min(plane.y + plane.vy * dt, H - GROUND - 14);
      plane.rot = lerp(plane.rot, 1.4, dt * 5);
      if (dieT > 1.1) showOver();
    }
  }
  function exhaust(dt) {
    puffT -= dt;
    if (puffT <= 0) {
      puffT = 0.05;
      const c = Math.cos(plane.rot), s = Math.sin(plane.rot);
      parts.push({ x: plane.x - 44 * c, y: plane.y - 44 * s + 2, vx: -80, vy: rnd(-10, 10), life: 0.5, r: rnd(2, 4), c: "#ffffff66" });
    }
  }

  // ---------- desenho ----------
  function drawSky() {
    const paint = (tipo, a) => {
      const [c1, c2] = SKY[tipo];
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, c1); g.addColorStop(1, c2);
      ctx.globalAlpha = a; ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1;
    };
    paint(C.escalas[prevPhase].tipo, 1);
    paint(C.escalas[phase].tipo, phaseFade);
    // aurora no Polo Norte
    if (C.escalas[phase].tipo === "polo") {
      ctx.globalAlpha = 0.35 * phaseFade;
      for (let k = 0; k < 3; k++) {
        ctx.strokeStyle = k === 1 ? "#7bffb5" : "#4cc9f0"; ctx.lineWidth = 18 - k * 4;
        ctx.beginPath();
        for (let x = 0; x <= W; x += 10) ctx.lineTo(x, 150 + k * 30 + Math.sin(x * 0.02 + t * 0.6 + k) * 22);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    // estrelas
    for (const s of stars) {
      ctx.globalAlpha = 0.4 + Math.sin(t * 2 + s.p) * 0.3;
      ctx.fillStyle = "#fff";
      const x = (((s.x - scroll * 0.02) % W) + W) % W;
      ctx.fillRect(x, s.y, s.r, s.r);
    }
    ctx.globalAlpha = 1;
    // lua
    const mg = ctx.createRadialGradient(W - 72, 96, 10, W - 72, 96, 70);
    mg.addColorStop(0, "#fff8d6aa"); mg.addColorStop(1, "#fff8d600");
    ctx.fillStyle = mg; ctx.fillRect(W - 150, 20, 160, 160);
    ctx.fillStyle = "#fff6cf"; ctx.beginPath(); ctx.arc(W - 72, 96, 26, 0, 7); ctx.fill();
    ctx.fillStyle = "#e9dfb3"; ctx.beginPath(); ctx.arc(W - 80, 90, 5, 0, 7); ctx.arc(W - 64, 104, 4, 0, 7); ctx.fill();
  }
  function drawSkyline() {
    const y = H - GROUND - SK_H + 14;
    const off = (scroll * 0.18) % SK_W;
    const paint = (tipo, a) => {
      const img = skylines[tipo];
      ctx.globalAlpha = a;
      for (let x = -off; x < W; x += SK_W) ctx.drawImage(img, x, y, SK_W, SK_H);
      ctx.globalAlpha = 1;
    };
    if (phaseFade < 1) paint(C.escalas[prevPhase].tipo, 1 - phaseFade);
    paint(C.escalas[phase].tipo, phaseFade);
  }
  function drawClouds() {
    ctx.fillStyle = "#ffffff";
    for (const c of clouds) {
      const x = ((((c.x - scroll * 0.45) % (W + 260)) + W + 260) % (W + 260)) - 130;
      ctx.globalAlpha = 0.13;
      ctx.beginPath();
      ctx.ellipse(x, c.y, 50 * c.s, 18 * c.s, 0, 0, 7);
      ctx.ellipse(x + 28 * c.s, c.y - 12 * c.s, 30 * c.s, 20 * c.s, 0, 0, 7);
      ctx.ellipse(x - 26 * c.s, c.y - 6 * c.s, 26 * c.s, 15 * c.s, 0, 0, 7);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  function drawGround() {
    const gy = H - GROUND;
    const g = ctx.createLinearGradient(0, gy, 0, H);
    g.addColorStop(0, "#f4f8ff"); g.addColorStop(1, "#b9c8ea");
    ctx.fillStyle = g; ctx.fillRect(0, gy, W, GROUND);
    // pinheirinhos
    const sp = 96, off = scroll % sp;
    for (let x = -off - sp; x < W + sp; x += sp) {
      const k = Math.floor((x + scroll) / sp);
      const tx = x + 30, h = 30 + (Math.abs(k * 37) % 18);
      ctx.fillStyle = "#1f5a43";
      poly(ctx, [[tx - 15, gy + 4], [tx, gy - h], [tx + 15, gy + 4]]);
      ctx.fillStyle = "#ffffff"; ctx.globalAlpha = 0.85;
      poly(ctx, [[tx - 6, gy - h + 14], [tx, gy - h], [tx + 6, gy - h + 14]]);
      ctx.globalAlpha = 1;
      const cols = ["#ff4d6d", "#ffd166", "#4cc9f0"];
      for (let i = 0; i < 3; i++) { ctx.fillStyle = cols[(i + k) % 3]; ctx.globalAlpha = 0.6 + 0.4 * Math.sin(t * 5 + i + k); ctx.beginPath(); ctx.arc(tx - 6 + i * 6, gy - h * 0.35 + (i % 2) * 6, 2, 0, 7); ctx.fill(); }
      ctx.globalAlpha = 1;
    }
    // pista
    ctx.fillStyle = "#8fa3cf";
    for (let x = -(scroll % 60); x < W; x += 60) ctx.fillRect(x, gy + 38, 30, 4);
  }
  function board(x, y, w, h, label) {
    rr(x, y, w, h, 6); ctx.fillStyle = "#0a1128"; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = "#ffc93c"; ctx.stroke();
    ctx.textAlign = "center";
    ctx.fillStyle = "#9fb3ff"; ctx.font = "600 8.5px Fredoka, sans-serif";
    ctx.fillText(label[0], x + w / 2, y + 11);
    ctx.fillStyle = "#ffc93c"; ctx.font = "700 12px 'JetBrains Mono', monospace";
    ctx.fillText(label[1], x + w / 2, y + 25);
    // luzinhas
    for (let i = 0; i < 5; i++) { ctx.fillStyle = ["#ff4d6d", "#06d6a0", "#ffd166"][i % 3]; ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t * 6 + i); ctx.beginPath(); ctx.arc(x + 8 + i * ((w - 16) / 4), y, 2.2, 0, 7); ctx.fill(); }
    ctx.globalAlpha = 1;
  }
  function drawPipes() {
    const gb = H - GROUND;
    for (const p of pipes) {
      const topH = p.gy - p.gap / 2, botY = p.gy + p.gap / 2;
      ctx.save(); ctx.translate(p.x, 0);
      const rects = [[0, 0, p.w, topH - 30], [0, botY + 30, p.w, gb - botY - 30]];
      ctx.fillStyle = stripe;
      for (const r of rects) ctx.fillRect(...r);
      const sh = ctx.createLinearGradient(0, 0, p.w, 0);
      sh.addColorStop(0, "rgba(0,0,0,.28)"); sh.addColorStop(0.35, "rgba(255,255,255,.15)"); sh.addColorStop(1, "rgba(0,0,0,.38)");
      ctx.fillStyle = sh;
      for (const r of rects) ctx.fillRect(...r);
      board(-8, topH - 30, p.w + 16, 30, p.label);
      board(-8, botY, p.w + 16, 30, p.label);
      ctx.restore();
    }
  }
  function drawItems() {
    for (const it of items) {
      const y = it.by + Math.sin(t * 3 + it.x * 0.05) * 6, x = it.x;
      if (it.type === "coin") {
        const sx = Math.max(0.25, Math.abs(Math.cos(t * 3 + x * 0.02)));
        ctx.save(); ctx.translate(x, y); ctx.scale(sx, 1);
        ctx.fillStyle = "#e0a100"; ctx.beginPath(); ctx.arc(0, 0, 13, 0, 7); ctx.fill();
        ctx.fillStyle = "#ffd166"; ctx.beginPath(); ctx.arc(0, 0, 10, 0, 7); ctx.fill();
        ctx.fillStyle = "#b07800"; ctx.font = "700 12px Fredoka, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText("M", 0, 1); ctx.restore(); ctx.textBaseline = "alphabetic";
      } else if (it.type === "gift") {
        ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 4 + x) * 0.12);
        ctx.fillStyle = "#e63946"; ctx.fillRect(-12, -9, 24, 21);
        ctx.fillStyle = "#c1121f"; ctx.fillRect(-14, -13, 28, 7);
        ctx.fillStyle = "#ffd166"; ctx.fillRect(-2.5, -13, 5, 25); ctx.fillRect(-12, 0, 24, 4);
        ctx.beginPath(); ctx.ellipse(-6, -16, 6, 4, -0.5, 0, 7); ctx.ellipse(6, -16, 6, 4, 0.5, 0, 7); ctx.fill();
        ctx.restore();
      } else {
        ctx.save(); ctx.translate(x, y);
        const glow = it.type === "star" ? "#fff3b0" : "#ff4d6d";
        const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 24); g.addColorStop(0, glow + "aa"); g.addColorStop(1, glow + "00");
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 24, 0, 7); ctx.fill();
        ctx.font = "24px system-ui, 'Apple Color Emoji', 'Segoe UI Emoji', sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText(it.type === "star" ? "⭐" : "⏳", 0, 1);
        if (it.type === "exp") { ctx.font = "700 8px Fredoka, sans-serif"; ctx.fillStyle = "#ffb3c1"; ctx.fillText("EXPIRANDO", 0, 22); }
        ctx.restore(); ctx.textBaseline = "alphabetic";
      }
    }
  }
  function drawSleigh() {
    if (!sleigh) return;
    ctx.save(); ctx.translate(sleigh.x, sleigh.y + Math.sin(t * 5) * 4);
    ctx.font = "26px system-ui, 'Apple Color Emoji', 'Segoe UI Emoji', sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("🦌🦌🛷", 0, 0);
    ctx.font = "18px system-ui, 'Apple Color Emoji', sans-serif"; ctx.fillText("🎅", 34, -10);
    ctx.restore(); ctx.textBaseline = "alphabetic";
  }
  function drawHouse() {
    if (!house) return;
    const x = house.x, b = H - GROUND + 4;
    // placa
    ctx.save();
    ctx.fillStyle = "#7a1d2b"; rr(x - 70, b - 120, 140, 90, 4); ctx.fill();
    ctx.fillStyle = "#5b1420"; ctx.fillRect(x + 30, b - 170, 18, 40);
    ctx.fillStyle = "#f4f8ff"; ctx.fillRect(x + 27, b - 174, 24, 8);
    ctx.fillStyle = "#3b0d16"; poly(ctx, [[x - 86, b - 118], [x, b - 176], [x + 86, b - 118]]);
    ctx.fillStyle = "#f4f8ff"; poly(ctx, [[x - 90, b - 114], [x, b - 180], [x + 90, b - 114], [x + 78, b - 112], [x, b - 166], [x - 78, b - 112]]);
    ctx.fillStyle = "#ffcf6e";
    ctx.shadowColor = "#ffcf6e"; ctx.shadowBlur = 18;
    ctx.fillRect(x - 54, b - 100, 30, 28); ctx.fillRect(x + 24, b - 100, 30, 28);
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#3b0d16"; ctx.fillRect(x - 13, b - 70, 26, 40);
    ctx.fillStyle = "#1f5a43"; ctx.beginPath(); ctx.arc(x, b - 82, 8, 0, 7); ctx.lineWidth = 3; ctx.strokeStyle = "#1f5a43"; ctx.stroke();
    const cols = ["#ff4d6d", "#ffd166", "#06d6a0", "#4cc9f0"];
    for (let i = 0; i <= 16; i++) {
      const k = i / 16, lx = x - 86 + 172 * k, ly = b - 116 - 60 * (1 - Math.abs(k * 2 - 1));
      ctx.fillStyle = cols[i % 4]; ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t * 7 + i); ctx.beginPath(); ctx.arc(lx, ly, 3, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.font = "700 15px Fredoka, sans-serif"; ctx.textAlign = "center"; ctx.fillStyle = "#ffd166";
    ctx.fillText("CEIA DE NATAL 🎄", x, b - 196);
    ctx.restore();
    if (Math.random() < 0.15) parts.push({ x: x + 39, y: b - 176, vx: rnd(-10, 10), vy: -40, life: 1, r: rnd(3, 6), c: "#ffffff44" });
  }
  function drawPlane() {
    const p = plane;
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.scale(0.88, 0.88);
    // cauda
    ctx.fillStyle = "#d62839"; poly(ctx, [[-40, -2], [-54, -30], [-41, -30], [-24, -2]]);
    ctx.fillStyle = "#ffd166"; ctx.font = "700 9px Fredoka, sans-serif"; ctx.textAlign = "center";
    // asa de trás
    ctx.fillStyle = "#a4161a"; poly(ctx, [[-4, 0], [8, 0], [-10, -14], [-18, -14]]);
    // fuselagem
    ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.ellipse(0, 4, 45, 15, 0, 0, 7); ctx.fill();
    ctx.save(); ctx.beginPath(); ctx.ellipse(0, 4, 45, 15, 0, 0, 7); ctx.clip();
    ctx.fillStyle = "#d62839"; ctx.fillRect(-50, 8, 100, 4);
    ctx.fillStyle = "#dfe5f2"; ctx.fillRect(-50, 12, 100, 10);
    ctx.fillStyle = "#16245a"; ctx.fillRect(34, -12, 16, 30);
    ctx.restore();
    ctx.fillStyle = "#5ab0ff";
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(-30 + i * 9, 2, 2.6, 0, 7); ctx.fill(); }
    // asa da frente
    ctx.fillStyle = "#d62839"; poly(ctx, [[-12, 9], [8, 9], [-8, 32], [-24, 32]]);
    ctx.fillStyle = "#a4161a"; ctx.fillRect(-14, 18, 14, 7);
    // cabine com o rosto
    const fx = 18, fy = -13, fr = 20;
    ctx.save(); ctx.beginPath(); ctx.arc(fx, fy, fr, 0, 7); ctx.fillStyle = "#cfd6e6"; ctx.fill(); ctx.clip();
    const f = hitFace || facePilot;
    if (ok(f)) ctx.drawImage(f, fx - fr, fy - fr, fr * 2, fr * 2);
    ctx.restore();
    ctx.lineWidth = 3.5; ctx.strokeStyle = "#ffffff"; ctx.beginPath(); ctx.arc(fx, fy, fr, 0, 7); ctx.stroke();
    // gorro de Papai Noel
    ctx.save(); ctx.translate(fx + 1, fy - fr + 5); ctx.rotate(-0.22);
    const wob = Math.sin(t * 9) * 2;
    ctx.fillStyle = "#e63946";
    ctx.beginPath(); ctx.moveTo(-fr * 0.85, 0); ctx.lineTo(fr * 0.85, 0);
    ctx.quadraticCurveTo(fr * 0.5, -fr * 1.35, -fr * 1.25, -fr * 0.95 + wob);
    ctx.quadraticCurveTo(-fr * 0.55, -fr * 0.6, -fr * 0.85, 0); ctx.fill();
    ctx.fillStyle = "#ffffff"; rr(-fr * 0.95, -4, fr * 1.9, 8, 4); ctx.fill();
    ctx.beginPath(); ctx.arc(-fr * 1.25, -fr * 0.95 + wob, 5, 0, 7); ctx.fill();
    ctx.restore();
    // bônus 2x: brilho
    if (bonusT > 0) { ctx.globalAlpha = 0.5 + 0.3 * Math.sin(t * 12); ctx.strokeStyle = "#fff3b0"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(4, -2, 52, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; }
    ctx.restore();
  }
  function drawParts() {
    for (const p of parts) { ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 2)); ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); }
    ctx.globalAlpha = 1;
  }
  function drawSnow() {
    ctx.fillStyle = "#ffffff";
    for (const s of snow) { ctx.globalAlpha = 0.5 + s.r * 0.15; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 7); ctx.fill(); }
    ctx.globalAlpha = 1;
  }
  function drawPopups() {
    ctx.textAlign = "center";
    for (const p of popups) {
      ctx.globalAlpha = Math.min(1, p.life * 1.5);
      ctx.font = "700 16px Fredoka, sans-serif";
      ctx.lineWidth = 4; ctx.strokeStyle = "#0b1530"; ctx.strokeText(p.text, p.x, p.y);
      ctx.fillStyle = p.color; ctx.fillText(p.text, p.x, p.y);
    }
    ctx.globalAlpha = 1;
  }
  function drawHUD() {
    if (state === "menu") return;
    const x = 12, y = 12, w = W - 24, h = 50;
    rr(x, y, w, h, 14); ctx.fillStyle = "rgba(8,14,36,.72)"; ctx.fill();
    ctx.textAlign = "left"; ctx.fillStyle = "#ffd166"; ctx.font = "700 18px 'JetBrains Mono', monospace";
    ctx.fillText(fmt(score), x + 14, y + 24);
    const sw = ctx.measureText(fmt(score)).width;
    ctx.fillStyle = "#c9d3ff"; ctx.font = "600 12px Fredoka, sans-serif"; ctx.fillText(" milhas", x + 14 + sw, y + 24);
    const next = C.escalas[phase + 1];
    ctx.textAlign = "right"; ctx.fillStyle = "#ffffff"; ctx.font = "600 12px Fredoka, sans-serif";
    ctx.fillText(next ? `próx.: ${next.nome}` : "destino: Ceia 🎄", x + w - 14, y + 22);
    // barra
    const bx = x + 14, by = y + 33, bw = w - 28, k = clamp(score / C.meta, 0, 1);
    rr(bx, by, bw, 7, 4); ctx.fillStyle = "rgba(255,255,255,.15)"; ctx.fill();
    if (k > 0) { rr(bx, by, Math.max(8, bw * k), 7, 4); ctx.fillStyle = bonusT > 0 ? "#fff3b0" : "#ffc93c"; ctx.fill(); }
    ctx.font = "12px system-ui, 'Apple Color Emoji', sans-serif"; ctx.textAlign = "center"; ctx.fillText("✈️", bx + bw * k, by + 7);
    ctx.fillText("🎄", bx + bw, by + 7);
    if (bonusT > 0) {
      rr(W / 2 - 70, y + h + 6, 140, 24, 12); ctx.fillStyle = "#ffc93c"; ctx.fill();
      ctx.fillStyle = "#0b1530"; ctx.font = "700 13px Fredoka, sans-serif"; ctx.fillText(`⭐ MILHAS 2x · ${Math.ceil(bonusT)}s`, W / 2, y + h + 22);
    }
    if (P && P.vip && state === "ready") {
      ctx.fillStyle = "#ffd166"; ctx.font = "600 12px Fredoka, sans-serif"; ctx.fillText("✨ Modo Milheira VIP", W / 2, y + h + 22);
    }
  }
  function drawBanner() {
    if (!banner) return;
    const k = banner.t < 0.3 ? banner.t / 0.3 : banner.t > 2 ? 1 - (banner.t - 2) / 0.4 : 1;
    ctx.globalAlpha = clamp(k, 0, 1);
    const y = 104 + (1 - clamp(k, 0, 1)) * -20;
    ctx.font = "700 17px Fredoka, sans-serif";
    const w = ctx.measureText(banner.text).width + 36;
    rr(W / 2 - w / 2, y, w, 36, 18); ctx.fillStyle = "#d62839"; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = "#ffd166"; ctx.stroke();
    ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.fillText(banner.text, W / 2, y + 24);
    ctx.globalAlpha = 1;
  }
  function drawReady() {
    const a = 0.65 + 0.35 * Math.sin(t * 5);
    ctx.globalAlpha = a; ctx.textAlign = "center";
    ctx.font = "700 24px Fredoka, sans-serif";
    ctx.lineWidth = 5; ctx.strokeStyle = "#0b1530";
    ctx.strokeText("Toque para decolar", W / 2, H * 0.62); ctx.fillStyle = "#fff"; ctx.fillText("Toque para decolar", W / 2, H * 0.62);
    ctx.font = "34px system-ui, 'Apple Color Emoji', sans-serif"; ctx.fillText("👆", W / 2, H * 0.62 + 46);
    ctx.globalAlpha = 1;
  }

  function render() {
    ctx.save();
    if (shake > 0) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    drawSky(); drawSkyline(); drawClouds(); drawPipes(); drawItems(); drawSleigh(); drawHouse(); drawGround();
    drawParts(); drawPlane(); drawSnow(); drawPopups();
    ctx.restore();
    drawHUD(); drawBanner();
    if (state === "ready") drawReady();
    if (flash > 0) { ctx.fillStyle = `rgba(255,255,255,${flash * 0.7})`; ctx.fillRect(0, 0, W, H); }
  }

  let last = performance.now();
  function loop(now) {
    const dt = Math.min(0.033, (now - last) / 1000); last = now;
    update(dt); render();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
  if (location.search.includes("debug")) window.__dbg = () => ({ plane, pipes, state, score, H });
})();
