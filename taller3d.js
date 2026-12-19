/* Taller 3D realista (three.js r128, se carga solo al acercarse a la sección) */
(function () {
  'use strict';
  const URL_THREE = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
  const seccion = document.getElementById('taller');
  if (!seccion) return;
  const wraps = Array.prototype.slice.call(seccion.querySelectorAll('.escena-wrap'));
  if (wraps.length < 3) return;

  let iniciado = false;
  function iniciar() {
    if (iniciado) return;
    iniciado = true;
    const s = document.createElement('script');
    s.src = URL_THREE;
    s.onload = construir;
    document.head.appendChild(s);
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((en, ob) => {
      if (en.some((x) => x.isIntersecting)) { iniciar(); ob.disconnect(); }
    }, { rootMargin: '500px' }).observe(seccion);
  } else {
    iniciar();
  }

  function construir() {
    const T = window.THREE;
    if (!T) return;
    const reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const lerp = (a, b, k) => a + (b - a) * k;
    const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
    const suave = (k) => { k = clamp(k); return k * k * (3 - 2 * k); };
    let sem = 7;
    const azar = () => { sem |= 0; sem = (sem + 0x6D2B79F5) | 0; let t = Math.imul(sem ^ (sem >>> 15), 1 | sem); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

    /* ---------- Texturas generadas por código ---------- */
    const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
    const repetir = (t, rx, ry) => { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); return t; };

    const [cRuido, gR] = lienzo(256, 256);
    gR.fillStyle = '#808080'; gR.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 5000; i++) {
      const v = Math.floor(azar() * 255);
      gR.fillStyle = 'rgba(' + v + ',' + v + ',' + v + ',.35)';
      gR.beginPath(); gR.arc(azar() * 256, azar() * 256, 1 + azar() * 3, 0, 6.283); gR.fill();
    }
    const ruido = (rx, ry) => { const t = new T.CanvasTexture(cRuido); return repetir(t, rx, ry); };

    function madera(base, rx, ry) {
      const [c, g] = lienzo(512, 512);
      g.fillStyle = base; g.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 70; i++) {
        const y = azar() * 512;
        g.strokeStyle = 'rgba(' + (azar() < 0.5 ? '70,40,15' : '230,190,130') + ',' + (0.05 + azar() * 0.12) + ')';
        g.lineWidth = 1 + azar() * 5; g.beginPath(); g.moveTo(0, y);
        for (let x = 0; x <= 512; x += 64) g.lineTo(x, y + Math.sin(x * 0.02 + i) * 6);
        g.stroke();
      }
      g.fillStyle = 'rgba(50,28,10,.5)';
      for (let k = 0; k < 4; k++) g.fillRect(0, k * 128, 512, 3);
      return repetir(new T.CanvasTexture(c), rx, ry);
    }
    function ladrillo(rx, ry) {
      const [c, g] = lienzo(512, 256);
      g.fillStyle = '#8a7a6a'; g.fillRect(0, 0, 512, 256);
      for (let r = 0; r < 8; r++) {
        for (let x = -64 + (r % 2 ? 32 : 0); x < 512; x += 64) {
          g.fillStyle = 'hsl(' + (12 + azar() * 10) + ',' + (35 + azar() * 20) + '%,' + (28 + azar() * 14) + '%)';
          g.fillRect(x + 2, r * 32 + 2, 60, 28);
        }
      }
      return repetir(new T.CanvasTexture(c), rx, ry);
    }
    const [cHumo, gH] = lienzo(128, 128);
    const grad = gH.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, 'rgba(255,255,255,.9)'); grad.addColorStop(1, 'rgba(255,255,255,0)');
    gH.fillStyle = grad; gH.fillRect(0, 0, 128, 128);
    const texHumo = new T.CanvasTexture(cHumo);

    /* ---------- Piezas ---------- */
    function geoMasa(r, ws, hs) {
      const g = new T.SphereGeometry(r, ws, hs);
      const p = g.attributes.position; const v = new T.Vector3();
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i);
        const n = v.clone().normalize();
        const k = 1 + 0.035 * Math.sin(n.x * 3.1 + 1.3) * Math.sin(n.z * 2.7 + 0.4) + 0.025 * Math.sin(n.y * 5 + n.x * 2.2);
        v.multiplyScalar(k); p.setXYZ(i, v.x, v.y, v.z);
      }
      g.computeVertexNormals();
      return g;
    }
    const matMasa = () => new T.MeshStandardMaterial({ color: 0xf2e4c4, roughness: 0.88, bumpMap: ruido(4, 3), bumpScale: 0.9 });

    function crearPan(lx, ly, lz) {
      const g = new T.SphereGeometry(1, 48, 32);
      const p = g.attributes.position; const col = [];
      const c1 = new T.Color(0x9e5f1f), c2 = new T.Color(0xdba24a), c = new T.Color();
      for (let i = 0; i < p.count; i++) {
        const k = clamp((p.getY(i) + 0.2) / 1.1);
        c.copy(c1).lerp(c2, k * k * (0.7 + 0.3 * azar()));
        col.push(c.r, c.g, c.b);
      }
      g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
      const m = new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, bumpMap: ruido(3, 2), bumpScale: 1.2 }));
      m.scale.set(lx, ly, lz); m.castShadow = true; m.receiveShadow = true;
      const grupo = new T.Group(); grupo.add(m);
      const mc = new T.MeshStandardMaterial({ color: 0xefc27f, roughness: 0.8 });
      for (let i = -1; i <= 1; i++) {
        const x = i * lx * 0.38;
        const yy = ly * Math.sqrt(Math.max(0, 1 - (x / lx) * (x / lx)));
        const s = new T.Mesh(new T.SphereGeometry(1, 16, 10), mc);
        s.scale.set(lx * 0.2, ly * 0.07, lz * 0.13);
        s.position.set(x, yy * 0.97, 0); s.rotation.y = 0.55;
        grupo.add(s);
      }
      return grupo;
    }
    function nuevoSprite() {
      const sp = new T.Sprite(new T.SpriteMaterial({ map: texHumo, transparent: true, depthWrite: false, opacity: 0 }));
      sp.visible = false;
      return sp;
    }
    function luces(scene) {
      scene.add(new T.HemisphereLight(0xfff4e0, 0x8a6a45, 0.75));
      const sol = new T.DirectionalLight(0xfff0d4, 1.5);
      sol.position.set(5, 10, 7); sol.castShadow = true; sol.shadow.mapSize.set(1024, 1024);
      const c = sol.shadow.camera; c.left = -8; c.right = 8; c.top = 8; c.bottom = -8; c.near = 1; c.far = 30;
      sol.shadow.bias = -0.0006; scene.add(sol);
    }
    function suelo(scene, color) {
      const m = new T.Mesh(new T.PlaneGeometry(40, 40), new T.MeshStandardMaterial({ map: madera(color, 8, 8), roughness: 0.8 }));
      m.rotation.x = -Math.PI / 2; m.receiveShadow = true; scene.add(m);
      scene.fog = new T.Fog(0xe9dcc3, 14, 27);
    }

    /* ---------- Escena 1: fermentación ---------- */
    function escenaFermentacion({ scene, camera, pivot }) {
      camera.fov = 32; camera.position.set(0, 3.8, 10.2); camera.lookAt(0, 1.7, 0);
      luces(scene); suelo(scene, '#b98b5a');
      const perfil = [[0, 0], [1.0, 0.02], [1.8, 0.3], [2.3, 0.9], [2.55, 1.6], [2.6, 1.95], [2.52, 2.0], [2.45, 1.95], [2.4, 1.6], [2.15, 0.95], [1.6, 0.4], [0, 0.25]]
        .map((q) => new T.Vector2(q[0], q[1]));
      const cuenco = new T.Mesh(new T.LatheGeometry(perfil, 96), new T.MeshStandardMaterial({ color: 0x9b5a2f, roughness: 0.35, metalness: 0.05, side: T.DoubleSide }));
      cuenco.castShadow = true; cuenco.receiveShadow = true; pivot.add(cuenco);
      const masa = new T.Mesh(geoMasa(2, 72, 52), matMasa());
      masa.scale.set(1.17, 0.6, 1.17); masa.position.y = 1.5; masa.castShadow = true; masa.receiveShadow = true;
      pivot.add(masa);
      const burbujas = [];
      for (let i = 0; i < 16; i++) {
        const d = new T.Vector3(azar() * 2 - 1, 0.35 + azar() * 0.65, azar() * 2 - 1).normalize();
        const b = new T.Mesh(new T.SphereGeometry(0.07 + azar() * 0.12, 16, 12),
          new T.MeshStandardMaterial({ color: 0xfff7e2, roughness: 0.25, transparent: true, opacity: 0.75 }));
        b.position.copy(d).multiplyScalar(1.99); b.userData.fase = azar() * 6.28;
        masa.add(b); burbujas.push(b);
      }
      return (t) => {
        masa.scale.y = 0.58 + 0.34 * (1 - Math.cos(t * 0.75)) / 2;
        masa.rotation.y = t * 0.03;
        burbujas.forEach((b) => b.scale.setScalar(0.6 + 0.5 * (0.5 + 0.5 * Math.sin(t * 1.6 + b.userData.fase))));
      };
    }

    /* ---------- Escena 2: amasado y laminado con rodillo ---------- */
    function escenaAmasado({ scene, camera, pivot }) {
      camera.fov = 34; camera.position.set(0, 5.6, 9.4); camera.lookAt(0, 0.5, 0);
      luces(scene); suelo(scene, '#c49a64');
      const V = 2.14;
      const masa = new T.Mesh(geoMasa(1, 72, 52), matMasa());
      masa.castShadow = true; masa.receiveShadow = true; pivot.add(masa);
      const harina = new T.Mesh(new T.CircleGeometry(3.4, 48), new T.MeshBasicMaterial({ map: texHumo, transparent: true, opacity: 0.55, depthWrite: false }));
      harina.rotation.x = -Math.PI / 2; harina.position.y = 0.012; pivot.add(harina);

      const mad = new T.MeshStandardMaterial({ color: 0xcf9e62, roughness: 0.55, map: madera('#cf9e62', 1, 1) });
      const pin = new T.Group();
      const rodillo = new T.Group();
      const cuerpo = new T.Mesh(new T.CylinderGeometry(0.42, 0.42, 4.6, 40), mad);
      cuerpo.rotation.z = Math.PI / 2; cuerpo.castShadow = true; rodillo.add(cuerpo); pin.add(rodillo);
      [-1, 1].forEach((s) => {
        const a = new T.Mesh(new T.CylinderGeometry(0.2, 0.2, 1.3, 24), mad);
        a.rotation.z = Math.PI / 2; a.position.x = s * 2.95; a.castShadow = true; pin.add(a);
      });
      pivot.add(pin);

      const polvo = []; for (let i = 0; i < 22; i++) { const sp = nuevoSprite(); pivot.add(sp); polvo.push({ sp, vida: 1, vx: 0, vz: 0 }); }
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
        const s = Math.sqrt(V / h);
        masa.scale.set(s, h, s); masa.position.y = h * 0.96;
        const sup = h * 0.96 + h * Math.sqrt(Math.max(0, 1 - (z / s) * (z / s)));
        const sobre = Math.abs(z) < s;
        pin.position.set(0, Math.max(0.42, sup + 0.34) + lev * 1.8, z);
        rodillo.rotation.x = -z / 0.42;

        acc += dt;
        if (sobre && lev < 0.5 && acc > 0.06) {
          acc = 0;
          const q = polvo.find((p) => p.vida >= 1);
          if (q) {
            q.vida = 0; q.vx = (azar() - 0.5) * 0.4; q.vz = (azar() - 0.5) * 0.4;
            q.sp.position.set((azar() - 0.5) * 3.2, 0.5, z); q.sp.visible = true;
          }
        }
        polvo.forEach((q) => {
          if (q.vida >= 1) { q.sp.visible = false; return; }
          q.vida += dt * 0.7;
          q.sp.position.x += q.vx * dt; q.sp.position.z += q.vz * dt; q.sp.position.y += dt * 0.6;
          q.sp.scale.setScalar(0.3 + q.vida * 0.9);
          q.sp.material.opacity = Math.sin(Math.PI * clamp(q.vida)) * 0.4;
        });
      };
    }

    /* ---------- Escena 3: horno y charola recién salida ---------- */
    function escenaHorno({ scene, camera, pivot, wrap }) {
      camera.fov = 34; camera.position.set(0, 3.9, 11.8); camera.lookAt(0, 1.9, 0);
      luces(scene); suelo(scene, '#b98b5a');
      const ladr = (rx, ry) => new T.MeshStandardMaterial({ map: ladrillo(rx, ry), color: 0xd9bfae, roughness: 0.95 });
      const caja = (w, h, d, x, y, z, mat) => {
        const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat);
        m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; pivot.add(m); return m;
      };
      caja(6.6, 0.5, 3.4, 0, 0.25, -0.5, ladr(4, 1));
      caja(1.5, 2.2, 3.4, -2.55, 1.6, -0.5, ladr(2, 2));
      caja(1.5, 2.2, 3.4, 2.55, 1.6, -0.5, ladr(2, 2));
      caja(6.6, 1.5, 3.4, 0, 3.45, -0.5, ladr(4, 1.5));
      caja(3.6, 2.2, 0.2, 0, 1.6, -2.1, new T.MeshStandardMaterial({ color: 0x4a1f0a, emissive: 0xff5a14, emissiveIntensity: 0.85, roughness: 1 }));
      caja(3.6, 0.15, 3.2, 0, 0.575, -0.5, new T.MeshStandardMaterial({ color: 0x6b5a4c, roughness: 0.9 }));
      const fuego = new T.PointLight(0xff8a30, 1.8, 11); fuego.position.set(0, 1.6, -1.2); pivot.add(fuego);

      const bandeja = new T.Group();
      const plancha = new T.Mesh(new T.BoxGeometry(3.3, 0.08, 2.7), new T.MeshStandardMaterial({ color: 0x9aa0a8, metalness: 0.75, roughness: 0.35 }));
      plancha.castShadow = true; plancha.receiveShadow = true; bandeja.add(plancha);
      [-0.85, 0.85].forEach((x) => [-0.9, 0, 0.9].forEach((z) => {
        const pan = crearPan(0.68, 0.42, 0.4);
        pan.position.set(x, 0.04 + 0.42 * 0.85, z); pan.rotation.y = (azar() - 0.5) * 0.3;
        bandeja.add(pan);
      }));
      bandeja.position.set(0, 0.69, -0.5); pivot.add(bandeja);

      const humo = []; for (let i = 0; i < 18; i++) { const sp = nuevoSprite(); pivot.add(sp); humo.push({ sp, vida: 1 }); }
      let acc = 0;

      return (t, dt) => {
        const u = (t % 7) / 7;
        let s;
        if (u < 0.08) s = 0; else if (u < 0.4) s = suave((u - 0.08) / 0.32); else if (u < 0.78) s = 1; else s = 1 - suave((u - 0.78) / 0.22);
        bandeja.position.z = lerp(-0.5, 2.3, s);
        fuego.intensity = 1.8 + 0.35 * Math.sin(t * 7) + 0.2 * Math.sin(t * 13.3);
        wrap.classList.toggle('es-sale', s > 0.9);

        acc += dt;
        if (s > 0.8 && acc > 0.1) {
          acc = 0;
          const q = humo.find((p) => p.vida >= 1);
          if (q) {
            q.vida = 0;
            q.sp.position.set((azar() - 0.5) * 2.6, 1.0, bandeja.position.z + (azar() - 0.5) * 2.2);
            q.sp.visible = true;
          }
        }
        humo.forEach((q, i) => {
          if (q.vida >= 1) { q.sp.visible = false; return; }
          q.vida += dt * 0.28;
          q.sp.position.y += dt * 0.55; q.sp.position.x += Math.sin(t * 1.3 + i) * dt * 0.12;
          q.sp.scale.setScalar(0.6 + q.vida * 1.8);
          q.sp.material.opacity = Math.sin(Math.PI * clamp(q.vida)) * 0.32;
        });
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
        renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
        const scene = new T.Scene(); scene.background = new T.Color(0xe9dcc3);
        const camera = new T.PerspectiveCamera(34, 1.5, 0.1, 60);
        const pivot = new T.Group(); scene.add(pivot);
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

    montar(wraps[0], escenaFermentacion);
    montar(wraps[1], escenaAmasado);
    montar(wraps[2], escenaHorno);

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
