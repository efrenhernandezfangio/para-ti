// Escena básica Three.js con corazones y música
(function () {
  const container = document.getElementById('scene-container');
  const overlay = document.getElementById('overlay');
  const startBtn = document.getElementById('startBtn');
  const envelope = document.getElementById('envelope');
  const nombreInput = document.getElementById('nombre');
  const ytUrlInput = document.getElementById('ytUrl');
  const nombreSpan = document.getElementById('nombreSpan');
  const audio = document.getElementById('bgm');
  const ytPlayerContainer = document.getElementById('yt-player');
  const burst = document.getElementById('burst');
  const typedLine1 = document.getElementById('typedLine1');
  const typedLine2 = document.getElementById('typedLine2');

  let started = false;
  let ytPlayer = null;
  let ytReady = false;

  // Renderer
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.appendChild(renderer.domElement);

  // Scene & Camera
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(
    55,
    window.innerWidth / window.innerHeight,
    0.1,
    100
  );
  camera.position.set(0, 1.2, 6);

  // Lights (más riqueza): hemisphere + key + rim
  const hemi = new THREE.HemisphereLight(0xffe9f2, 0x1a1a2e, 0.8);
  scene.add(hemi);
  const keyLight = new THREE.PointLight(0xff6b8b, 50, 50);
  keyLight.position.set(5, 6, 4);
  scene.add(keyLight);
  const rimLight = new THREE.PointLight(0x88aaff, 18, 34);
  rimLight.position.set(-6, -3, -4);
  scene.add(rimLight);
  const fillLight = new THREE.DirectionalLight(0xffffff, 0.2);
  fillLight.position.set(0, 2, -4);
  scene.add(fillLight);

  // Niebla suave de profundidad
  scene.fog = new THREE.FogExp2(0x0f1130, 0.02);

  // Heart shape helper
  function createHeartShape() {
    const s = new THREE.Shape();
    // Un corazón estilizado con curvas Bezier (coordenadas normalizadas)
    s.moveTo(0, 0.5);
    s.bezierCurveTo(0, 0.5, -0.25, 0.9, -0.8, 0.9);
    s.bezierCurveTo(-1.6, 0.9, -1.6, -0.2, -1.6, -0.2);
    s.bezierCurveTo(-1.6, -0.8, -1.1, -1.25, -0.2, -1.45);
    s.bezierCurveTo(0, -1.6, 0.2, -1.45, 0.2, -1.45);
    s.bezierCurveTo(1.1, -1.25, 1.6, -0.8, 1.6, -0.2);
    s.bezierCurveTo(1.6, -0.2, 1.6, 0.9, 0.8, 0.9);
    s.bezierCurveTo(0.25, 0.9, 0, 0.5, 0, 0.5);
    return s;
  }

  function createMainHeart() {
    const heartShape = createHeartShape();
    const extrudeSettings = {
      depth: 0.8,
      bevelEnabled: true,
      bevelSegments: 8,
      steps: 2,
      bevelSize: 0.12,
      bevelThickness: 0.12,
    };
    const geometry = new THREE.ExtrudeGeometry(heartShape, extrudeSettings);
    geometry.center();
    const material = new THREE.MeshPhysicalMaterial({
      color: 0xff2d55,
      roughness: 0.25,
      metalness: 0.15,
      clearcoat: 0.7,
      clearcoatRoughness: 0.2,
      sheen: 1.0,
      sheenRoughness: 0.8,
      sheenColor: new THREE.Color(0xff8fb3),
      emissive: 0x1a0810,
      emissiveIntensity: 0.12,
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.scale.setScalar(1.5);
    return mesh;
  }

  function createSmallHeartMaterial() {
    const hue = 0.95 + Math.random() * 0.04; // rojo con ligera variación
    const color = new THREE.Color().setHSL(hue, 0.75, 0.5);
    return new THREE.MeshStandardMaterial({
      color,
      roughness: 0.55,
      metalness: 0.05,
      emissive: color.clone().multiplyScalar(0.15),
      emissiveIntensity: 0.06,
    });
  }

  function createSmallHeartGeometry() {
    const heartShape = createHeartShape();
    return new THREE.ExtrudeGeometry(heartShape, {
      depth: 0.32,
      bevelEnabled: false,
      steps: 1,
    });
  }

  const mainHeart = createMainHeart();
  scene.add(mainHeart);

  // Grupo de corazones flotantes
  const smallHeartsGroup = new THREE.Group();
  scene.add(smallHeartsGroup);
  const smallHeartGeometry = createSmallHeartGeometry();
  smallHeartGeometry.center();
  // Material base variado
  const baseMaterial = createSmallHeartMaterial();

  // Partículas tipo sparkles
  const sparkGeometry = new THREE.BufferGeometry();
  const SPARK_COUNT = 150;
  const positions = new Float32Array(SPARK_COUNT * 3);
  const colors = new Float32Array(SPARK_COUNT * 3);
  for (let i = 0; i < SPARK_COUNT; i++) {
    positions[i * 3 + 0] = (Math.random() - 0.5) * 9;
    positions[i * 3 + 1] = (Math.random() - 0.5) * 6;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 9;
    const c = new THREE.Color(0xffbcd1).offsetHSL((Math.random() - 0.5) * 0.02, 0, (Math.random() - 0.5) * 0.1);
    colors[i * 3 + 0] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }
  sparkGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  sparkGeometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const sparkMaterial = new THREE.PointsMaterial({ size: 0.04, vertexColors: true, transparent: true, opacity: 0.9 });
  const sparks = new THREE.Points(sparkGeometry, sparkMaterial);
  scene.add(sparks);

  const FLOAT_AREA = { x: 8, y: 8, z: 8 };
  const smallHearts = [];
  const HEART_COUNT = 70;
  for (let i = 0; i < HEART_COUNT; i++) {
    const instanceMaterial = i % 3 === 0 ? createSmallHeartMaterial() : baseMaterial;
    const mesh = new THREE.Mesh(smallHeartGeometry, instanceMaterial);
    const scale = 0.2 + Math.random() * 0.35;
    mesh.scale.setScalar(scale);
    mesh.position.set(
      (Math.random() - 0.5) * FLOAT_AREA.x,
      (Math.random() - 0.5) * FLOAT_AREA.y,
      (Math.random() - 0.5) * FLOAT_AREA.z
    );
    mesh.rotation.y = Math.random() * Math.PI;
    mesh.rotation.x = Math.random() * Math.PI * 0.1;
    smallHeartsGroup.add(mesh);
    smallHearts.push({ mesh, speed: 0.004 + Math.random() * 0.01 });
  }

  // Cámara orbitando suavemente
  let angle = Math.random() * Math.PI * 2;
  const orbitRadius = 6.2;
  const parallax = { x: 0, y: 0 };

  // Animación
  let rafId = 0;
  function animate() {
    rafId = requestAnimationFrame(animate);

    // Pulso del corazón principal
    const t = performance.now() * 0.0015;
    const pulse = 1 + Math.sin(t * 2.2) * 0.04;
    mainHeart.scale.setScalar(1.5 * pulse);
    mainHeart.rotation.y += 0.01;
    mainHeart.rotation.x = Math.sin(t * 0.6) * 0.08;

    // Corazones pequeños flotando hacia arriba
    for (const h of smallHearts) {
      h.mesh.position.y += h.speed;
      h.mesh.rotation.y += 0.01 + h.speed * 3.0;
      if (h.mesh.position.y > FLOAT_AREA.y * 0.5) {
        h.mesh.position.y = -FLOAT_AREA.y * 0.5;
        h.mesh.position.x = (Math.random() - 0.5) * FLOAT_AREA.x;
        h.mesh.position.z = (Math.random() - 0.5) * FLOAT_AREA.z;
      }
    }

    // Ligeras vibraciones de partículas
    const pos = sparkGeometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i) + Math.sin(t * 2 + i) * 0.002;
      pos.setY(i, y);
    }
    pos.needsUpdate = true;

    // Orbitar la cámara con parallax
    angle += 0.0032;
    camera.position.x = Math.cos(angle) * orbitRadius + parallax.x * 0.4;
    camera.position.z = Math.sin(angle) * orbitRadius + parallax.x * 0.2;
    camera.position.y = 1.2 + parallax.y * 0.3;
    camera.lookAt(0, 0.2, 0);

    renderer.render(scene, camera);
  }

  function startExperience() {
    if (started) return;
    started = true;

    // Personalizar nombre
    const name = (nombreInput.value || 'Mi Amor').trim();
    nombreSpan.textContent = name;

    // Música: YouTube si hay URL válida, si no usar MP3 local
    const url = (ytUrlInput?.value || '').trim();
    const videoId = extractYouTubeId(url);
    if (videoId) {
      initYouTubePlayer(videoId);
    } else {
      audio.volume = 0.9;
      audio.play().catch(() => {
        audio.setAttribute('controls', '');
      });
    }

    // Abrir sobre y pasar a la escena 3D
    if (envelope) {
      envelope.classList.add('open');
      if (burst) {
        burst.classList.add('burst-active');
        setTimeout(() => burst.classList.remove('burst-active'), 1000);
      }
      // Texto dentro de la carta mientras se abre
      typeInLetter(typedLine1, 22);
      setTimeout(() => typeInLetter(typedLine2, '❤️', 26), 900);

      setTimeout(() => {
        overlay.classList.add('hidden');
        // Asegurar que no bloquee clics
        setTimeout(() => { overlay.style.display = 'none'; }, 650);
        animate();
      }, 900);
    } else {
      overlay.classList.add('hidden');
      setTimeout(() => { overlay.style.display = 'none'; }, 650);
      animate();
    }
  }

  startBtn && startBtn.addEventListener('click', startExperience);
  if (envelope) {
    const trigger = (e) => {
      e && e.preventDefault();
      startExperience();
    };
    envelope.addEventListener('click', trigger);
    envelope.addEventListener('pointerup', trigger);
    envelope.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') trigger(e);
    });
  }
  // Fallback: clic en cualquier área del overlay inicia si aún no comenzó
  overlay && overlay.addEventListener('click', (e) => {
    if (!started && e.target && e.target.closest('#envelope') == null) {
      startExperience();
    }
  });
  nombreInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') startExperience();
  });

  // Resize
  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  // Parallax con mouse/touch
  window.addEventListener('pointermove', (e) => {
    const nx = (e.clientX / window.innerWidth) * 2 - 1;
    const ny = (e.clientY / window.innerHeight) * 2 - 1;
    parallax.x = nx;
    parallax.y = -ny;
  });

  // Limpieza si se necesitara (no esencial en página simple)
  window.addEventListener('beforeunload', () => cancelAnimationFrame(rafId));

  // =====================
  // YouTube Player helpers
  // =====================
  function extractYouTubeId(input) {
    if (!input) return null;
    try {
      const url = new URL(input);
      if (url.hostname.includes('youtu.be')) {
        return url.pathname.slice(1) || null;
      }
      if (url.hostname.includes('youtube.com')) {
        if (url.searchParams.get('v')) return url.searchParams.get('v');
        const path = url.pathname;
        // youtu.be/ID, youtube.com/embed/ID, youtube.com/shorts/ID
        const parts = path.split('/').filter(Boolean);
        const idx = parts.findIndex((p) => p === 'embed' || p === 'shorts');
        if (idx !== -1 && parts[idx + 1]) return parts[idx + 1];
      }
    } catch (e) {}
    return null;
  }

  function ensureYouTubeApiLoaded(callback) {
    if (window.YT && window.YT.Player) {
      ytReady = true;
      callback && callback();
      return;
    }
    const scriptId = 'youtube-iframe-api';
    if (!document.getElementById(scriptId)) {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      tag.id = scriptId;
      document.head.appendChild(tag);
    }
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = function () {
      prev && prev();
      ytReady = true;
      callback && callback();
    };
  }

  function initYouTubePlayer(videoId) {
    ensureYouTubeApiLoaded(() => {
      if (ytPlayer && typeof ytPlayer.loadVideoById === 'function') {
        ytPlayer.loadVideoById({ videoId, startSeconds: 0, suggestedQuality: 'small' });
        ytPlayer.setVolume(90);
        return;
      } else if (ytPlayer && typeof ytPlayer.destroy === 'function') {
        try { ytPlayer.destroy(); } catch (_) {}
        ytPlayer = null;
      }
      ytPlayer = new YT.Player(ytPlayerContainer, {
        width: '0',
        height: '0',
        videoId,
        playerVars: {
          autoplay: 1,
          controls: 0,
          disablekb: 1,
          fs: 0,
          iv_load_policy: 3,
          modestbranding: 1,
          rel: 0,
          playsinline: 1,
          origin: window.location.origin,
        },
        events: {
          onReady: (event) => {
            event.target.setVolume(90);
            event.target.playVideo();
          },
          onStateChange: (event) => {
            // Loop manual para asegurar bucle en YouTube
            if (event.data === YT.PlayerState.ENDED) {
              ytPlayer.seekTo(0, true);
              ytPlayer.playVideo();
            }
          },
        },
      });
    });
  }

  // Pre-cargar API y player en pausa si hay un link por defecto, para asegurar reproducción inmediata al click
  (function preloadYouTubeIfConfigured() {
    const defaultUrl = (ytUrlInput?.value || '').trim();
    const defaultId = extractYouTubeId(defaultUrl);
    if (!defaultId) {
      // Solo asegurar API lista por si se llena el link dinámicamente más tarde
      ensureYouTubeApiLoaded();
      return;
    }
    ensureYouTubeApiLoaded(() => {
      if (ytPlayer) return;
      ytPlayer = new YT.Player(ytPlayerContainer, {
        width: '0',
        height: '0',
        videoId: defaultId,
        playerVars: {
          autoplay: 0,
          controls: 0,
          disablekb: 1,
          fs: 0,
          iv_load_policy: 3,
          modestbranding: 1,
          rel: 0,
          playsinline: 1,
          origin: window.location.origin,
        },
        events: {
          onReady: (event) => {
            event.target.setVolume(90);
            // No reproducir aún; se hará en el gesto del usuario
          },
        },
      });
    });
  })();

  // Simple typing effect
  function typeInLetter(target, text, speedMs) {
    if (!target) return;
    target.textContent = '';
    let i = 0;
    const timer = setInterval(() => {
      target.textContent += text[i] || '';
      i += 1;
      if (i >= text.length) clearInterval(timer);
    }, speedMs);
  }
})();

