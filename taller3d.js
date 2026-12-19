/* Taller 3D realista (three.js r128, se carga solo al acercarse a la sección) */
(function () {
  'use strict';
  const URL_THREE = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
  const seccion = document.getElementById('taller');
  if (!seccion) return;
  const wraps = Array.prototype.slice.call(seccion.querySelectorAll('.escena-wrap'));
  if (!wraps.length) return;

  /* Si existe el video de la tarjeta (data-video) se usa; si no, entra la escena 3D */
  function intentarVideo(wrap) {
    return new Promise((resolve) => {
      const src = wrap.getAttribute('data-video');
      if (!src) return resolve(false);
      const quieto = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const v = document.createElement('video');
      let listo = false;
      v.className = 'escena-video'; v.muted = true; v.defaultMuted = true; v.loop = true; v.playsInline = true; v.preload = 'auto';
      v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('disablepictureinpicture', '');
      const poster = wrap.getAttribute('data-poster'); if (poster) v.poster = poster;
      const svg = wrap.querySelector('svg');
      v.setAttribute('role', 'img'); v.setAttribute('aria-label', (svg && svg.getAttribute('aria-label')) || 'Video del taller');
      const timer = setTimeout(() => fin(false), 7000);
      const fin = (ok) => { if (listo) return; listo = true; clearTimeout(timer); resolve(ok); };
      v.addEventListener('loadeddata', () => {
        if (listo) return;
        wrap.appendChild(v); wrap.classList.add('es-video');
        if ('IntersectionObserver' in window) {
          new IntersectionObserver((en) => { if (en[0].isIntersecting && !quieto) v.play().catch(() => {}); else v.pause(); }, { threshold: 0.25 }).observe(wrap);
        } else if (!quieto) { v.play().catch(() => {}); }
        fin(true);
      }, { once: true });
      v.addEventListener('error', () => fin(false), { once: true });
      v.src = src;
      v.play().catch(() => {});
    });
  }

  let iniciado = false;
  function iniciar() {
    if (iniciado) return;
    iniciado = true;
    Promise.all(wraps.map(intentarVideo)).then((ok) => {
      const pend = wraps.filter((w, i) => !ok[i]);
      if (!pend.length) return;
      const s = document.createElement('script');
      s.src = URL_THREE;
      s.onload = () => construir(pend);
      document.head.appendChild(s);
    });
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((en, ob) => {
      if (en.some((x) => x.isIntersecting)) { iniciar(); ob.disconnect(); }
    }, { rootMargin: '500px' }).observe(seccion);
  } else {
    iniciar();
  }

  function construir(pend) {
    const T = window.THREE;
    if (!T) return;
    const reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const lerp = (a, b, k) => a + (b - a) * k;
    const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
    const suave = (k) => { k = clamp(k); return k * k * k * (k * (k * 6 - 15) + 10); }; // smootherstep: arranque y frenado sin tirones
    let sem = 7;
    const azar = () => { sem |= 0; sem = (sem + 0x6D2B79F5) | 0; let t = Math.imul(sem ^ (sem >>> 15), 1 | sem); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const K = (hex) => new T.Color(hex).convertSRGBToLinear(); // colores en sRGB -> lineal (render correcto)

    /* Muelle amortiguado: da el "rebote" natural de la masa */
    function muelle(x0, k, c) {
      return { x: x0, v: 0, meta: x0, listo: false,
        paso(dt) { if (!this.listo) { this.x = this.meta; this.listo = true; return this.x; }
          dt = Math.min(dt, 0.033); this.v += (k * (this.meta - this.x) - c * this.v) * dt; this.x += this.v * dt; return this.x; } };
    }

    /* ---------- Texturas generadas por código ---------- */
    const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
    const textura = (c, rx, ry, color) => {
      const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry);
      t.anisotropy = 4; if (color) t.encoding = T.sRGBEncoding; return t;
    };
    function manchas(g, w, h, n, rmin, rmax, rgb, a) {
      for (let i = 0; i < n; i++) {
        const x = azar() * w, y = azar() * h, r = rmin + azar() * (rmax - rmin);
        const gr = g.createRadialGradient(x, y, 0, x, y, r);
        gr.addColorStop(0, 'rgba(' + rgb + ',' + a + ')'); gr.addColorStop(1, 'rgba(' + rgb + ',0)');
        g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
      }
    }
    function texMasa() {
      const [c, g] = lienzo(512, 512);
      g.fillStyle = '#e6d2a6'; g.fillRect(0, 0, 512, 512);
      manchas(g, 512, 512, 90, 20, 70, '205,175,125', 0.3);
      manchas(g, 512, 512, 60, 15, 50, '255,246,224', 0.3);
      for (let i = 0; i < 900; i++) { g.fillStyle = 'rgba(255,255,255,' + (0.25 + azar() * 0.4) + ')'; g.fillRect(azar() * 512, azar() * 512, 1 + azar() * 2, 1 + azar() * 2); }
      return textura(c, 3, 2, true);
    }
    function texRuidoSuave() {
      const [c, g] = lienzo(256, 256);
      g.fillStyle = '#808080'; g.fillRect(0, 0, 256, 256);
      manchas(g, 256, 256, 160, 8, 30, '255,255,255', 0.14);
      manchas(g, 256, 256, 160, 8, 30, '0,0,0', 0.14);
      return textura(c, 4, 3, false);
    }
    function madera(base, claro, rx, ry) {
      const [c, g] = lienzo(512, 512);
      g.fillStyle = base; g.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 90; i++) {
        const y = azar() * 512;
        g.strokeStyle = 'rgba(' + (azar() < 0.55 ? '40,22,8' : claro) + ',' + (0.04 + azar() * 0.1) + ')';
        g.lineWidth = 1 + azar() * 4; g.beginPath(); g.moveTo(0, y);
        for (let x = 0; x <= 512; x += 32) g.lineTo(x, y + Math.sin(x * 0.015 + i * 1.7) * 5 + Math.sin(x * 0.05 + i) * 1.5);
        g.stroke();
      }
      manchas(g, 512, 512, 14, 20, 60, '30,16,6', 0.12);
      g.fillStyle = 'rgba(25,12,4,.7)';
      for (let k = 0; k < 4; k++) g.fillRect(0, k * 128, 512, 2.5);
      return textura(c, rx, ry, true);
    }
    function ladrillo(rx, ry, soloBump) {
      const [c, g] = lienzo(512, 256);
      g.fillStyle = soloBump ? '#000' : '#9b8d7c'; g.fillRect(0, 0, 512, 256);
      for (let r = 0; r < 8; r++) {
        for (let x = -64 + (r % 2 ? 32 : 0); x < 512; x += 64) {
          g.fillStyle = soloBump ? 'rgb(' + (170 + azar() * 70 | 0) + ',' + (170 + azar() * 70 | 0) + ',' + (170 + azar() * 70 | 0) + ')'
            : 'hsl(' + (10 + azar() * 12) + ',' + (32 + azar() * 22) + '%,' + (26 + azar() * 16) + '%)';
          g.fillRect(x + 3, r * 32 + 3, 58, 26);
        }
      }
      if (!soloBump) manchas(g, 512, 256, 40, 20, 60, '20,12,8', 0.22);
      return textura(c, rx, ry, !soloBump);
    }
    function texLino() {
      const [c, g] = lienzo(256, 256);
      g.fillStyle = '#efe6d3'; g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 256; i += 2) { g.fillStyle = 'rgba(120,100,70,' + (0.05 + azar() * 0.08) + ')'; g.fillRect(i, 0, 1, 256); g.fillRect(0, i, 256, 1); }
      g.fillStyle = 'rgba(52,86,140,.75)'; g.fillRect(0, 40, 256, 14); g.fillRect(0, 62, 256, 5); g.fillRect(0, 196, 256, 14);
      return textura(c, 1, 1, true);
    }
    function texHumoSuave() {
      const [c, g] = lienzo(128, 128);
      for (let i = 0; i < 7; i++) {
        const x = 64 + (azar() - 0.5) * 40, y = 64 + (azar() - 0.5) * 40, r = 26 + azar() * 22;
        const gr = g.createRadialGradient(x, y, 0, x, y, r);
        gr.addColorStop(0, 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
      }
      return new T.CanvasTexture(c);
    }
    function texPunto() {
      const [c, g] = lienzo(64, 64);
      const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
      return new T.CanvasTexture(c);
    }
    const texHumo = texHumoSuave();
    const texBrasa = texPunto();

    /* ---------- Piezas ---------- */
    const nz = (x, y, z) => Math.sin(x * 5 + y * 3) * Math.sin(y * 7 + z * 4) * Math.sin(z * 6 + x * 2);
    const ruidoV = (x, y, z) => 0.5 + 0.5 * (0.6 * nz(x, y, z) + 0.3 * nz(x * 2.3 + 1.7, y * 2.3, z * 2.3 + 0.5) + 0.1 * nz(x * 5 + 3.1, y * 5, z * 5));

    function geoMasa(r, ws, hs, p) {
      const g = new T.SphereGeometry(r, ws, hs);
      const pos = g.attributes.position; const v = new T.Vector3();
      const f = (a) => Math.sign(a) * Math.pow(Math.abs(a), p);
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i);
        const n = v.clone().normalize();
        const k = 1 + 0.03 * Math.sin(n.x * 3.1 + 1.3) * Math.sin(n.z * 2.7 + 0.4) + 0.02 * Math.sin(n.y * 5 + n.x * 2.2);
        pos.setXYZ(i, f(n.x) * r * k, f(n.y) * r * k, f(n.z) * r * k);
      }
      g.computeVertexNormals();
      return g;
    }
    function matMasa() {
      return new T.MeshPhysicalMaterial({ map: texMasa(), color: 0xe9dfca, roughness: 0.74, clearcoat: 0.12, clearcoatRoughness: 0.55, bumpMap: texRuidoSuave(), bumpScale: 1.4 });
    }

    function crearPan(lx, ly, lz) {
      const g = new T.SphereGeometry(1, 96, 64);
      const p = g.attributes.position; const col = []; const v = new T.Vector3();
      const cTop = K(0xae641c), cDark = K(0x4e2208), cBase = K(0x824a18), cHarina = K(0xdccfb4), c = new T.Color();
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i);
        let y = v.y; if (y < -0.3) y = -0.3 + (y + 0.3) * 0.3;
        const n = ruidoV(v.x * 1.5, v.y * 1.5, v.z * 1.5), n2 = ruidoV(v.x * 6, v.y * 6, v.z * 6);
        const b = 1 + (n2 - 0.5) * 0.035;
        p.setXYZ(i, v.x * b, y * b, v.z * b);
        const alt = clamp((v.y + 0.3) / 1.0);
        c.copy(cBase).lerp(cTop, alt * 0.8).lerp(cDark, clamp((n - 0.42) * 1.7) * 0.8 * (0.4 + alt * 0.6));
        if (v.y > 0.1 && n2 > 0.8) c.lerp(cHarina, (n2 - 0.8) * 3.5);
        col.push(c.r, c.g, c.b);
      }
      g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
      g.computeVertexNormals();
      const m = new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.68, metalness: 0 }));
      m.scale.set(lx, ly, lz); m.castShadow = true; m.receiveShadow = true;
      const grupo = new T.Group(); grupo.add(m);
      const miga = new T.MeshStandardMaterial({ color: K(0xf1d89f), roughness: 0.9 });
      const labio = new T.MeshStandardMaterial({ color: K(0xb87427), roughness: 0.6 });
      for (let i = -1; i <= 1; i++) {
        const x = i * lx * 0.4;
        const yy = ly * Math.sqrt(Math.max(0, 1 - (x / lx) * (x / lx)));
        const ang = Math.atan2(-x / (lx * lx) * ly * ly, yy) * 0.3;
        const s = new T.Mesh(new T.SphereGeometry(1, 20, 12), miga);
        s.scale.set(lx * 0.2, ly * 0.045, lz * 0.1); s.position.set(x, yy * 0.985, 0); s.rotation.set(0, 0.5, ang);
        const l = new T.Mesh(new T.SphereGeometry(1, 20, 12), labio);
        l.scale.set(lx * 0.22, ly * 0.06, lz * 0.07); l.position.set(x, yy * 0.99, lz * 0.13); l.rotation.set(0, 0.5, ang);
        grupo.add(s, l);
      }
      return grupo;
    }
    function nuevoSprite(tex, aditivo, color) {
      const sp = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0, color: color || 0xffffff, blending: aditivo ? T.AdditiveBlending : T.NormalBlending }));
      sp.visible = false;
      return sp;
    }
    function motas(pivot, w, h, d, cy) {
      const n = 70, pos = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { pos[i * 3] = (azar() - 0.5) * w; pos[i * 3 + 1] = cy + azar() * h; pos[i * 3 + 2] = (azar() - 0.5) * d; }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3));
      pivot.add(new T.Points(g, new T.PointsMaterial({ size: 0.07, map: texBrasa, color: K(0xffe9c0), transparent: true, opacity: 0.5, depthWrite: false, sizeAttenuation: true })));
      return (t, dt) => {
        for (let i = 0; i < n; i++) {
          pos[i * 3] += Math.sin(t * 0.3 + i) * dt * 0.06; pos[i * 3 + 1] += dt * 0.05; pos[i * 3 + 2] += Math.cos(t * 0.25 + i * 2) * dt * 0.04;
          if (pos[i * 3 + 1] > cy + h) pos[i * 3 + 1] = cy;
        }
        g.attributes.position.needsUpdate = true;
      };
    }
    function entorno(renderer) {
      const pm = new T.PMREMGenerator(renderer);
      const e = new T.Scene();
      e.add(new T.Mesh(new T.BoxGeometry(24, 24, 24), new T.MeshBasicMaterial({ color: K(0xcdb996), side: T.BackSide })));
      const panel = (w, h, x, y, z, v) => {
        const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(v, v * 0.92, v * 0.78), side: T.DoubleSide }));
        m.position.set(x, y, z); m.lookAt(0, 0, 0); e.add(m);
      };
      panel(9, 5, 7, 9, 7, 6); panel(6, 6, -10, 5, 3, 2.2); panel(12, 3, 0, 11, -6, 2.5);
      const tex = pm.fromScene(e, 0.04).texture; pm.dispose();
      return tex;
    }
    function luces(scene) {
      scene.add(new T.HemisphereLight(0xfff1dd, 0x6b4d33, 0.32));
      const sol = new T.DirectionalLight(0xfff0d9, 1.65);
      sol.position.set(5, 10, 7); sol.castShadow = true; sol.shadow.mapSize.set(1536, 1536);
      const c = sol.shadow.camera; c.left = -9; c.right = 9; c.top = 9; c.bottom = -9; c.near = 1; c.far = 32;
      sol.shadow.bias = -0.0005; sol.shadow.normalBias = 0.02; scene.add(sol);
    }
    function suelo(scene, base, claro) {
      const m = new T.Mesh(new T.PlaneGeometry(44, 44), new T.MeshStandardMaterial({ map: madera(base, claro, 4, 4), roughness: 0.62, metalness: 0, envMapIntensity: 0.6 }));
      m.rotation.x = -Math.PI / 2; m.receiveShadow = true; scene.add(m);
      scene.fog = new T.Fog(K(0xe6d8bd), 15, 30);
    }

    /* ---------- Escena 1: fermentación ---------- */
    function escenaFermentacion({ scene, camera, pivot }) {
      const mira = new T.Vector3(0, 1.5, 0), base = new T.Vector3(0, 4.4, 12);
      camera.fov = 32; camera.position.copy(base); camera.lookAt(mira);
      luces(scene); suelo(scene, '#6f4a2c', '210,160,100');
      const perfil = [[0, 0], [1.0, 0.02], [1.8, 0.3], [2.3, 0.9], [2.55, 1.6], [2.6, 1.95], [2.52, 2.0], [2.45, 1.95], [2.4, 1.6], [2.15, 0.95], [1.6, 0.4], [0, 0.25]]
        .map((q) => new T.Vector2(q[0], q[1]));
      const cuenco = new T.Mesh(new T.LatheGeometry(perfil, 96), new T.MeshPhysicalMaterial({ color: K(0x8e4222), roughness: 0.45, clearcoat: 1, clearcoatRoughness: 0.12, side: T.DoubleSide }));
      cuenco.castShadow = true; cuenco.receiveShadow = true; pivot.add(cuenco);
      const masa = new T.Mesh(geoMasa(2, 96, 64, 1), matMasa());
      masa.scale.set(1.17, 0.6, 1.17); masa.position.y = 1.5; masa.castShadow = true; masa.receiveShadow = true;
      pivot.add(masa);

      // trapo de lino y cuchara de madera
      const lino = new T.Mesh(new T.BoxGeometry(2.3, 0.14, 1.7), new T.MeshStandardMaterial({ map: texLino(), roughness: 1 }));
      lino.position.set(-4.2, 0.07, 2.0); lino.rotation.y = 0.35; lino.castShadow = true; lino.receiveShadow = true; pivot.add(lino);
      const mad = new T.MeshStandardMaterial({ color: K(0xc99660), roughness: 0.55 });
      const cuchara = new T.Group();
      const mango = new T.Mesh(new T.CylinderGeometry(0.09, 0.07, 2.6, 16), mad); mango.rotation.z = Math.PI / 2; cuchara.add(mango);
      const cabeza = new T.Mesh(new T.SphereGeometry(0.5, 24, 16), mad); cabeza.scale.set(1.1, 0.2, 0.75); cabeza.position.x = 1.55; cuchara.add(cabeza);
      cuchara.position.set(4.7, 0.16, 1.7); cuchara.rotation.y = -0.6; cuchara.traverse((o) => { o.castShadow = true; }); pivot.add(cuchara);

      const burbujas = [];
      for (let i = 0; i < 12; i++) {
        const b = new T.Mesh(new T.SphereGeometry(1, 16, 12), new T.MeshPhysicalMaterial({ color: K(0xfff3d6), roughness: 0.2, clearcoat: 1, transparent: true, opacity: 0.8 }));
        b.visible = false; b.userData = { activa: false, t0: 0, dur: 1.6, r: 0.1 };
        masa.add(b); burbujas.push(b);
      }
      const alto = muelle(0.58, 40, 6), polvo = motas(pivot, 12, 5, 7, 0.2);
      return (t, dt) => {
        alto.meta = 0.58 + 0.34 * (1 - Math.cos(t * 0.75)) / 2;
        masa.scale.y = alto.paso(dt) + Math.sin(t * 2.3) * 0.004;
        masa.rotation.y = t * 0.03;
        burbujas.forEach((b) => {
          const d = b.userData;
          if (!d.activa) {
            if (!reducido && azar() < dt * 0.9) {
              const dir = new T.Vector3(azar() * 2 - 1, 0.45 + azar() * 0.55, azar() * 2 - 1).normalize();
              b.position.copy(dir).multiplyScalar(1.99); d.r = 0.07 + azar() * 0.13; d.t0 = t; d.dur = 1.2 + azar(); d.activa = true; b.scale.setScalar(0.001); b.visible = true;
            }
            return;
          }
          const k = (t - d.t0) / d.dur;
          if (k >= 1.08) { d.activa = false; b.visible = false; return; }
          b.scale.setScalar(k < 1 ? suave(k) * d.r : d.r * (1 - (k - 1) * 12.5));
        });
        camera.position.set(base.x + Math.sin(t * 0.21) * 0.25, base.y + Math.sin(t * 0.17) * 0.08, base.z); camera.lookAt(mira);
        polvo(t, dt);
      };
    }

    /* ---------- Escena 2: amasado y laminado con rodillo ---------- */
    function escenaAmasado({ scene, camera, pivot }) {
      const mira = new T.Vector3(0, 0.3, 0), base = new T.Vector3(0, 6.4, 10.8);
      camera.fov = 34; camera.position.copy(base); camera.lookAt(mira);
      luces(scene); suelo(scene, '#7c5535', '225,175,110');
      const V = 2.14;
      const masa = new T.Mesh(geoMasa(1, 96, 64, 0.8), matMasa());
      masa.castShadow = true; masa.receiveShadow = true; pivot.add(masa);
      const harina = new T.Mesh(new T.CircleGeometry(3.6, 48), new T.MeshBasicMaterial({ map: texHumo, transparent: true, opacity: 0.6, depthWrite: false }));
      harina.rotation.x = -Math.PI / 2; harina.position.y = 0.012; pivot.add(harina);
      const monton = new T.Mesh(new T.SphereGeometry(1, 40, 24), new T.MeshStandardMaterial({ color: K(0xf6f1e6), roughness: 1, bumpMap: texRuidoSuave(), bumpScale: 2 }));
      monton.scale.set(0.9, 0.38, 0.8); monton.position.set(4.6, 0.1, -1.6); monton.receiveShadow = true; monton.castShadow = true; pivot.add(monton);
      const rasp = new T.Group();
      const hoja = new T.Mesh(new T.BoxGeometry(2.0, 0.03, 1.2), new T.MeshStandardMaterial({ color: 0xb9bec6, metalness: 0.9, roughness: 0.3 }));
      const asa = new T.Mesh(new T.BoxGeometry(1.9, 0.12, 0.28), new T.MeshStandardMaterial({ color: K(0x6a4426), roughness: 0.6 }));
      asa.position.set(0, 0.07, 0.5); hoja.position.y = 0.02; rasp.add(hoja, asa);
      rasp.position.set(-4.6, 0.04, -1.9); rasp.rotation.y = 0.5; rasp.traverse((o) => { o.castShadow = true; }); pivot.add(rasp);

      const mad = new T.MeshStandardMaterial({ color: 0xffffff, map: madera('#cf9e62', '240,200,140', 1, 1), roughness: 0.5 });
      const pin = new T.Group(), rodillo = new T.Group();
      const cuerpo = new T.Mesh(new T.CylinderGeometry(0.42, 0.42, 4.6, 48), mad);
      cuerpo.rotation.z = Math.PI / 2; cuerpo.castShadow = true; rodillo.add(cuerpo); pin.add(rodillo);
      [-1, 1].forEach((s) => {
        const a = new T.Mesh(new T.CylinderGeometry(0.2, 0.2, 1.3, 24), mad);
        a.rotation.z = Math.PI / 2; a.position.x = s * 2.95; a.castShadow = true; pin.add(a);
      });
      pivot.add(pin);

      const polvo = []; for (let i = 0; i < 22; i++) { const sp = nuevoSprite(texHumo, false); pivot.add(sp); polvo.push({ sp, vida: 1, vx: 0, vz: 0 }); }
      const hS = muelle(0.95, 90, 9), motasF = motas(pivot, 12, 4, 7, 0.3);
      let acc = 0;
      return (t, dt) => {
        const u = t % 6;
        let z, h, lev = 0;
        if (u < 2.2) {
          const k = u / 2.2;
          z = lerp(-4.8, 3.2, suave(k)); lev = 1 - suave(k / 0.15);
          h = lerp(0.95, 0.62, suave((k - 0.15) / 0.85));
        } else if (u < 4.4) {
          const k = (u - 2.2) / 2.2;
          z = lerp(3.2, -3.2, suave(k)); h = lerp(0.62, 0.38, suave(k));
        } else {
          const k = (u - 4.4) / 1.6;
          z = lerp(-3.2, -4.8, suave(k)); lev = suave(k * 3); h = lerp(0.38, 0.95, suave(k));
        }
        hS.meta = h; h = hS.paso(dt);
        const s = Math.sqrt(V / h);
        masa.scale.set(s, h, s); masa.position.y = h * 0.97;
        const perfilZ = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(z) / s, 2.4)), 0.45);
        const sup = h * 0.97 + h * perfilZ;
        const sobre = Math.abs(z) < s;
        pin.position.set(0, Math.max(0.42, sup + 0.36) + lev * 1.8, z);
        pin.rotation.z = Math.sin(t * 0.8) * 0.006;
        rodillo.rotation.x = -z / 0.42;

        acc += dt;
        if (sobre && lev < 0.5 && acc > 0.05) {
          acc = 0;
          const q = polvo.find((p) => p.vida >= 1);
          if (q) {
            q.vida = 0; q.vx = (azar() - 0.5) * 0.5; q.vz = (azar() - 0.5) * 0.5;
            q.sp.position.set((azar() - 0.5) * 3.4, 0.45, z); q.sp.visible = true;
          }
        }
        polvo.forEach((q) => {
          if (q.vida >= 1) { q.sp.visible = false; return; }
          q.vida += dt * 0.65;
          q.sp.position.x += q.vx * dt; q.sp.position.z += q.vz * dt; q.sp.position.y += dt * 0.55;
          q.sp.scale.setScalar(0.35 + q.vida * 1.1);
          q.sp.material.opacity = Math.sin(Math.PI * clamp(q.vida)) * 0.42;
        });
        camera.position.set(base.x + Math.sin(t * 0.19) * 0.3, base.y, base.z); camera.lookAt(mira);
        motasF(t, dt);
      };
    }

    /* ---------- Escena 3: horno y charola recién salida ---------- */
    function escenaHorno({ scene, camera, pivot, wrap }) {
      const mira = new T.Vector3(0, 1.9, 0.6), base = new T.Vector3(0, 3.7, 10.3);
      camera.fov = 34; camera.position.copy(base); camera.lookAt(mira);
      luces(scene); suelo(scene, '#6f4a2c', '210,160,100');
      const ladr = (rx, ry) => new T.MeshStandardMaterial({ map: ladrillo(rx, ry, false), bumpMap: ladrillo(rx, ry, true), bumpScale: 1.2, color: 0xffffff, roughness: 0.95 });
      const caja = (w, h, d, x, y, z, mat) => {
        const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat);
        m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; pivot.add(m); return m;
      };
      caja(6.6, 0.5, 3.4, 0, 0.25, -0.5, ladr(1.8, 0.4));
      caja(1.5, 2.2, 3.4, -2.55, 1.6, -0.5, ladr(0.8, 1));
      caja(1.5, 2.2, 3.4, 2.55, 1.6, -0.5, ladr(0.8, 1));
      caja(6.6, 1.5, 3.4, 0, 3.45, -0.5, ladr(1.8, 0.7));
      caja(3.9, 0.22, 0.35, 0, 2.8, 1.2, new T.MeshStandardMaterial({ color: K(0x2a2420), roughness: 0.8 }));
      caja(3.6, 2.2, 0.2, 0, 1.6, -2.1, new T.MeshStandardMaterial({ color: K(0x4a1f0a), emissive: K(0xff5a14), emissiveIntensity: 1.1, roughness: 1 }));
      caja(3.6, 0.15, 3.2, 0, 0.575, -0.5, new T.MeshStandardMaterial({ color: K(0x5a4a3e), roughness: 0.9 }));
      const fuego = new T.PointLight(0xff7a22, 2.2, 11, 1.4); fuego.position.set(0, 1.6, -1.2); pivot.add(fuego);

      const bandeja = new T.Group();
      const plancha = new T.Mesh(new T.BoxGeometry(3.3, 0.08, 2.7), new T.MeshStandardMaterial({ color: 0x8d9299, metalness: 0.85, roughness: 0.42 }));
      plancha.castShadow = true; plancha.receiveShadow = true; bandeja.add(plancha);
      [-0.85, 0.85].forEach((x) => [-0.9, 0, 0.9].forEach((z) => {
        const pan = crearPan(0.68, 0.42, 0.4);
        pan.position.set(x, 0.04 + 0.42 * 0.85, z); pan.rotation.y = (azar() - 0.5) * 0.3;
        bandeja.add(pan);
      }));
      bandeja.position.set(0, 0.69, -0.5); pivot.add(bandeja);

      const humo = []; for (let i = 0; i < 20; i++) { const sp = nuevoSprite(texHumo, false); pivot.add(sp); humo.push({ sp, vida: 1 }); }
      const brasas = []; for (let i = 0; i < 14; i++) { const sp = nuevoSprite(texBrasa, true, 0xff7a1a); pivot.add(sp); brasas.push({ sp, vida: 1 }); }
      const motasF = motas(pivot, 12, 4, 6, 0.3), zS = muelle(-0.5, 55, 8);
      let acc = 0, accB = 0;

      return (t, dt) => {
        const u = (t % 7) / 7;
        let s;
        if (u < 0.08) s = 0; else if (u < 0.4) s = suave((u - 0.08) / 0.32); else if (u < 0.78) s = 1; else s = 1 - suave((u - 0.78) / 0.22);
        zS.meta = lerp(-0.5, 2.3, s); bandeja.position.z = zS.paso(dt);
        fuego.intensity = 2.2 + 0.45 * Math.sin(t * 7) + 0.25 * Math.sin(t * 13.3) + 0.15 * Math.sin(t * 23.1);
        wrap.classList.toggle('es-sale', s > 0.9);

        acc += dt; accB += dt;
        if (s > 0.8 && acc > 0.09) {
          acc = 0;
          const q = humo.find((p) => p.vida >= 1);
          if (q) { q.vida = 0; q.sp.position.set((azar() - 0.5) * 2.6, 1.0, bandeja.position.z + (azar() - 0.5) * 2.2); q.sp.visible = true; }
        }
        if (accB > 0.18) {
          accB = 0;
          const q = brasas.find((p) => p.vida >= 1);
          if (q) { q.vida = 0; q.sp.position.set((azar() - 0.5) * 2.6, 0.8, -1.4 + azar() * 0.8); q.sp.visible = true; }
        }
        humo.forEach((q, i) => {
          if (q.vida >= 1) { q.sp.visible = false; return; }
          q.vida += dt * 0.26;
          q.sp.position.y += dt * 0.55; q.sp.position.x += Math.sin(t * 1.3 + i) * dt * 0.14;
          q.sp.scale.setScalar(0.7 + q.vida * 2);
          q.sp.material.opacity = Math.sin(Math.PI * clamp(q.vida)) * 0.3;
        });
        brasas.forEach((q, i) => {
          if (q.vida >= 1) { q.sp.visible = false; return; }
          q.vida += dt * 0.5;
          q.sp.position.y += dt * 0.7; q.sp.position.x += Math.sin(t * 3 + i * 5) * dt * 0.25;
          q.sp.scale.setScalar(0.12 + (1 - q.vida) * 0.08);
          q.sp.material.opacity = Math.sin(Math.PI * clamp(q.vida)) * (0.7 + 0.3 * Math.sin(t * 20 + i));
        });
        camera.position.set(base.x + Math.sin(t * 0.2) * 0.3, base.y, base.z); camera.lookAt(mira);
        motasF(t, dt);
      };
    }

    /* ---------- Montaje: renderer, arrastre para girar y bucle ---------- */
    const escenas = [];
    function montar(wrap, constructor) {
      let renderer;
      try { renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'low-power' }); } catch (err) { return; }
      const canvas = renderer.domElement;
      try {
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
        renderer.outputEncoding = T.sRGBEncoding;
        renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.92;
        renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
        const scene = new T.Scene(); scene.background = K(0xe6d8bd);
        const camera = new T.PerspectiveCamera(34, 1.5, 0.1, 60);
        const pivot = new T.Group(); scene.add(pivot);
        try { scene.environment = entorno(renderer); } catch (err) { /* sin reflejos de ambiente */ }
        const actualizar = constructor({ scene, camera, pivot, wrap });
        camera.updateProjectionMatrix();

        const svg = wrap.querySelector('svg');
        canvas.className = 'escena-3d'; canvas.setAttribute('role', 'img');
        canvas.setAttribute('aria-label', (svg && svg.getAttribute('aria-label')) || 'Animación 3D del taller');
        wrap.appendChild(canvas); wrap.classList.add('es-3d');
        const hint = document.createElement('span'); hint.className = 'e-hint'; hint.textContent = 'Arrastra para girar'; wrap.appendChild(hint);

        const e = { visible: false, ultimo: 0, yaw: 0, arrastra: false };
        e.dibujar = (t) => {
          const dt = Math.min(0.05, Math.max(0, t - e.ultimo)); e.ultimo = t;
          if (!e.arrastra) e.yaw += (0 - e.yaw) * Math.min(1, dt * 1.5);
          pivot.rotation.y = e.yaw + (reducido ? 0 : Math.sin(t * 0.35) * 0.06);
          actualizar(t, dt);
          renderer.render(scene, camera);
        };

        let x0 = 0;
        canvas.addEventListener('pointerdown', (ev) => { e.arrastra = true; x0 = ev.clientX; canvas.setPointerCapture(ev.pointerId); canvas.classList.add('arrastrando'); });
        canvas.addEventListener('pointermove', (ev) => {
          if (!e.arrastra) return;
          e.yaw = clamp(e.yaw + (ev.clientX - x0) * 0.01, -1.2, 1.2); x0 = ev.clientX;
          if (reducido) e.dibujar(3);
        });
        const suelta = () => { e.arrastra = false; canvas.classList.remove('arrastrando'); };
        canvas.addEventListener('pointerup', suelta); canvas.addEventListener('pointercancel', suelta);

        const ajustar = () => {
          const w = wrap.clientWidth, h = wrap.clientHeight; if (!w || !h) return;
          renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
          if (reducido) e.dibujar(3);
        };
        if ('ResizeObserver' in window) new ResizeObserver(ajustar).observe(wrap);
        else { ajustar(); window.addEventListener('resize', ajustar); }
        if ('IntersectionObserver' in window) new IntersectionObserver((en) => { e.visible = en[0].isIntersecting; }, { threshold: 0 }).observe(wrap);
        else e.visible = true;
        escenas.push(e);
      } catch (err) {
        console.error('Escena 3D no disponible:', err);
        if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
        wrap.classList.remove('es-3d'); renderer.dispose();
      }
    }

    const tipos = { fermentacion: escenaFermentacion, amasado: escenaAmasado, horno: escenaHorno };
    (pend || wraps).forEach((w) => { const f = tipos[w.getAttribute('data-escena')]; if (f) montar(w, f); });

    if (!reducido && escenas.length) {
      const bucle = (ms) => {
        const t = ms / 1000;
        escenas.forEach((e) => { if (e.visible) e.dibujar(t); });
        requestAnimationFrame(bucle);
      };
      requestAnimationFrame(bucle);
    }
  }
})();
