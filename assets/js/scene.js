/* =========================================================
   Skyvel — hyper-realistic 3D glass scene (Three.js)
   Loaded as a module. Fails silently to a CSS-only hero if
   WebGL or the CDN is unavailable.
   ========================================================= */

const canvas = document.getElementById("scene");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* Build a soft vertical gradient texture for the scene background. */
function makeGradientTexture(THREE) {
  const c = document.createElement("canvas");
  c.width = 8;
  c.height = 512;
  const ctx = c.getContext("2d");
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, "#e6efff");
  g.addColorStop(0.45, "#f5f9ff");
  g.addColorStop(1, "#eef2fc");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 8, 512);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* A soft radial blob used as coloured light behind the glass. */
function makeBlobTexture(THREE, rgb) {
  const size = 256;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  g.addColorStop(0, `rgba(${rgb}, 0.85)`);
  g.addColorStop(0.45, `rgba(${rgb}, 0.32)`);
  g.addColorStop(1, `rgba(${rgb}, 0)`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* A soft contact shadow to ground the object. */
function makeShadowTexture(THREE) {
  const size = 256;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(size / 2, size / 2, 6, size / 2, size / 2, size / 2);
  g.addColorStop(0, "rgba(15, 23, 42, 0.42)");
  g.addColorStop(0.55, "rgba(15, 23, 42, 0.16)");
  g.addColorStop(1, "rgba(15, 23, 42, 0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function initMobileScene(THREE, scene, camera, renderer, parent) {
  const group = new THREE.Group();
  scene.add(group);

  const globe = new THREE.Mesh(
    new THREE.SphereGeometry(0.82, 24, 16),
    new THREE.MeshStandardMaterial({
      color: 0x3977e8,
      metalness: 0.35,
      roughness: 0.28,
      emissive: 0x183a85,
      emissiveIntensity: 0.35,
    })
  );
  group.add(globe);

  const grid = new THREE.Mesh(
    new THREE.SphereGeometry(0.84, 16, 12),
    new THREE.MeshBasicMaterial({
      color: 0xc7e9ff,
      wireframe: true,
      transparent: true,
      opacity: 0.42,
    })
  );
  group.add(grid);

  const orbit = new THREE.Mesh(
    new THREE.TorusGeometry(1.05, 0.018, 6, 64),
    new THREE.MeshBasicMaterial({ color: 0xd946ef, transparent: true, opacity: 0.82 })
  );
  orbit.rotation.set(1.05, 0.35, 0.18);
  group.add(orbit);

  const orbitTwo = new THREE.Mesh(
    new THREE.TorusGeometry(0.96, 0.012, 6, 64),
    new THREE.MeshBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.7 })
  );
  orbitTwo.rotation.set(-0.74, 0.48, -0.3);
  group.add(orbitTwo);

  const satellite = new THREE.Mesh(
    new THREE.SphereGeometry(0.075, 10, 8),
    new THREE.MeshBasicMaterial({ color: 0xffd166 })
  );
  group.add(satellite);

  scene.add(new THREE.AmbientLight(0xffffff, 1.3));
  const key = new THREE.DirectionalLight(0xffffff, 2);
  key.position.set(2, 3, 5);
  scene.add(key);

  let baseY = 0;

  function layout() {
    const width = parent.clientWidth || window.innerWidth;
    const height = parent.clientHeight || window.innerHeight;
    renderer.setSize(width, height, false);
    camera.aspect = width / Math.max(height, 1);
    camera.updateProjectionMatrix();

    const halfH = Math.tan((camera.fov / 2) * (Math.PI / 180)) * camera.position.z;
    const halfW = halfH * camera.aspect;
    const targetElement = parent.querySelector(".eyebrow");
    const parentRect = parent.getBoundingClientRect();
    const targetRect = targetElement?.getBoundingClientRect();
    const cxRatio = targetRect ? 0.83 : 0.5;
    const cyRatio = targetRect
      ? (targetRect.bottom - parentRect.y + 32) / Math.max(parentRect.height, 1)
      : 0.3;
    const diameter = Math.min(width * 0.18, 64);
    const worldDiameter = diameter * ((2 * halfH) / Math.max(height, 1));

    group.position.set((cxRatio * 2 - 1) * halfW, (1 - cyRatio * 2) * halfH, 0);
    group.scale.setScalar(worldDiameter / 2.12);
    baseY = group.position.y;
  }

  layout();

  const resizeObserver = "ResizeObserver" in window ? new ResizeObserver(layout) : null;
  resizeObserver?.observe(parent);
  window.addEventListener("resize", layout, { passive: true });

  let visible = true;
  let running = true;
  let lastFrame = 0;
  const frameInterval = 1000 / 30;
  const clock = new THREE.Clock();

  if ("IntersectionObserver" in window) {
    const visibilityObserver = new IntersectionObserver(
      (entries) => {
        visible = entries.some((entry) => entry.isIntersecting);
      },
      { threshold: 0.02 }
    );
    visibilityObserver.observe(canvas);
  }

  document.addEventListener("visibilitychange", () => {
    running = !document.hidden;
  });

  function drawFrame() {
    const t = clock.getElapsedTime();
    group.rotation.y = t * 0.16;
    group.rotation.x = Math.sin(t * 0.42) * 0.06;
    group.position.y = baseY + Math.sin(t * 0.55) * 0.06;
    orbit.rotation.z = t * 0.12;
    orbitTwo.rotation.z = -t * 0.16;
    satellite.position.set(
      Math.cos(t * 0.55) * 1.03,
      Math.sin(t * 0.55) * 0.36,
      Math.sin(t * 0.55) * 0.2
    );
    renderer.render(scene, camera);
  }

  function animate(now) {
    requestAnimationFrame(animate);
    if (!visible || !running || now - lastFrame < frameInterval) return;
    lastFrame = now;
    drawFrame();
  }

  if (reducedMotion) {
    drawFrame();
  } else {
    animate();
  }
}

async function initScene() {
  if (!canvas) return;
  const isMobile = window.matchMedia("(max-width: 760px)").matches;

  let THREE;
  let RoomEnvironment;
  try {
    THREE = await import("three");
    if (!isMobile) {
      ({ RoomEnvironment } = await import("three/addons/environments/RoomEnvironment.js"));
    }
  } catch (error) {
    console.warn("[Skyvel] 3D library unavailable, using CSS background.", error);
    canvas.style.display = "none";
    return;
  }

  const parent = canvas.parentElement;
  let renderer;

  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: !isMobile,
      powerPreference: isMobile ? "low-power" : "high-performance",
    });
  } catch (error) {
    console.warn("[Skyvel] WebGL unavailable.", error);
    canvas.style.display = "none";
    return;
  }

  const scene = new THREE.Scene();
  scene.background = isMobile ? null : makeGradientTexture(THREE);

  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
  camera.position.set(0, 0, isMobile ? 5.2 : 8.6);

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2));
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  if (isMobile) {
    initMobileScene(THREE, scene, camera, renderer, parent);
    return;
  }

  /* ---------- Environment (bright studio reflections) ---------- */
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTexture;

  const isCalm = canvas.dataset.scene === "calm";
  const group = new THREE.Group();
  scene.add(group);

  /* ---------- Coloured backdrop (what the glass refracts) ---------- */
  const blobs = new THREE.Group();
  blobs.position.z = -2.6;
  group.add(blobs);

  const blobSpecs = [
    { rgb: "59, 130, 246", x: 0.2, y: 0.3, s: 7.2, o: 0.5 },
    { rgb: "96, 165, 250", x: -1.9, y: 1.3, s: 5.2, o: 0.62 },
    { rgb: "167, 139, 250", x: 1.8, y: -0.6, s: 4.6, o: 0.6 },
    { rgb: "244, 114, 182", x: 0.6, y: 2.0, s: 3.6, o: 0.6 },
  ];
  blobSpecs.forEach((spec) => {
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: makeBlobTexture(THREE, spec.rgb),
        transparent: true,
        depthWrite: false,
        opacity: spec.o,
      })
    );
    sprite.position.set(spec.x, spec.y, 0);
    sprite.scale.set(spec.s, spec.s, 1);
    blobs.add(sprite);
  });

  /* ---------- Contact shadow ---------- */
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(5.4, 5.4),
    new THREE.MeshBasicMaterial({
      map: makeShadowTexture(THREE),
      transparent: true,
      depthWrite: false,
      opacity: 0.55,
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(0, -1.72, 0.4);
  group.add(shadow);

  /* ---------- Materials ---------- */
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0xeaf2ff,
    metalness: 0,
    roughness: 0.03,
    transmission: 1,
    thickness: 1.15,
    ior: 1.5,
    clearcoat: 1,
    clearcoatRoughness: 0.02,
    attenuationColor: new THREE.Color(0x9db8ff),
    attenuationDistance: 2.6,
    envMapIntensity: 1.8,
    iridescence: 0.25,
    iridescenceIOR: 1.3,
    iridescenceThicknessRange: [100, 400],
    specularIntensity: 1,
    transparent: true,
  });

  const chrome = new THREE.MeshPhysicalMaterial({
    color: 0xdde6f5,
    metalness: 1,
    roughness: 0.06,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
    envMapIntensity: 1.7,
  });

  const gold = new THREE.MeshPhysicalMaterial({
    color: 0xf6c46a,
    metalness: 1,
    roughness: 0.16,
    envMapIntensity: 1.5,
  });

  /* ---------- The crystal orb ---------- */
  const orb = new THREE.Mesh(new THREE.SphereGeometry(1.5, 96, 96), glass);
  orb.position.set(0, 0, 0);
  group.add(orb);

  // Chrome knot suspended inside the glass — distorted by refraction.
  const core = new THREE.Mesh(new THREE.TorusKnotGeometry(0.5, 0.15, 180, 32), chrome);
  core.position.set(0, 0, 0);
  group.add(core);

  // A thin chrome ring orbiting the orb.
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.03, 20, 240), chrome);
  ring.rotation.set(1.18, 0.28, 0.16);
  group.add(ring);

  // A second, thinner ring for depth.
  const ringTwo = new THREE.Mesh(
    new THREE.TorusGeometry(1.55, 0.012, 12, 200),
    new THREE.MeshBasicMaterial({ color: 0x6366f1, transparent: true, opacity: 0.35 })
  );
  ringTwo.rotation.set(-0.92, 0.5, -0.3);
  group.add(ringTwo);

  // Gold accent sphere.
  const goldSphere = new THREE.Mesh(new THREE.SphereGeometry(0.2, 48, 48), gold);
  goldSphere.position.set(1.62, -1.12, 0.55);
  group.add(goldSphere);

  // Small glass pebble.
  const pebble = new THREE.Mesh(new THREE.IcosahedronGeometry(0.26, 1), glass);
  pebble.position.set(-1.7, 1.2, 0.7);
  group.add(pebble);
  pebble.visible = false;

  /* ---------- Lights ---------- */
  scene.add(new THREE.AmbientLight(0xffffff, 0.65));

  const key = new THREE.DirectionalLight(0xffffff, 2.4);
  key.position.set(5, 7, 6);
  scene.add(key);

  const fill = new THREE.DirectionalLight(0xdfe9ff, 1.1);
  fill.position.set(-5, 2, 6);
  scene.add(fill);

  const rim = new THREE.DirectionalLight(0xffffff, 2.2);
  rim.position.set(6, 4, -2);
  scene.add(rim);

  const rimBlue = new THREE.PointLight(0x60a5fa, 55, 24);
  rimBlue.position.set(-4.5, 3, -1.5);
  scene.add(rimBlue);

  const rimPink = new THREE.PointLight(0xf472b6, 42, 22);
  rimPink.position.set(4.2, -2.4, -1);
  scene.add(rimPink);

  const topWarm = new THREE.PointLight(0xffe4c4, 30, 18);
  topWarm.position.set(0.4, 4.8, 1.5);
  scene.add(topWarm);

  /* ---------- Layout ---------- */
  let baseY = 0;

  function layout() {
    const width = parent.clientWidth || window.innerWidth;
    const height = parent.clientHeight || window.innerHeight;

    renderer.setSize(width, height, false);
    camera.aspect = width / Math.max(height, 1);
    camera.updateProjectionMatrix();

    const halfH = Math.tan((camera.fov / 2) * (Math.PI / 180)) * camera.position.z;
    const halfW = halfH * camera.aspect;

    let cxRatio = 0.86;
    let cyRatio = 0.47;
    let scale = 0.72;
    let z = 0;

    if (isCalm) {
      cxRatio = 0.82;
      cyRatio = 0.45;
      scale = 0.62;
      z = -0.6;
    } else {
      const visual = document.querySelector(".hero-visual");
      if (visual) {
        const pr = parent.getBoundingClientRect();
        const vr = visual.getBoundingClientRect();
        cxRatio = (vr.x + vr.width / 2 - pr.x) / Math.max(pr.width, 1);
        cyRatio = (vr.y + vr.height / 2 - pr.y) / Math.max(pr.height, 1);
        scale = 0.95;
      }
    }

    const worldX = (cxRatio * 2 - 1) * halfW;
    const worldY = (1 - cyRatio * 2) * halfH + (isCalm ? 0.2 : 0.08);

    group.position.set(worldX, worldY, z);
    group.scale.setScalar(scale);
    baseY = group.position.y;
  }

  layout();

  const resizeObserver = "ResizeObserver" in window ? new ResizeObserver(layout) : null;
  resizeObserver?.observe(parent);
  window.addEventListener("resize", layout, { passive: true });

  /* ---------- Pointer parallax ---------- */
  const pointer = { x: 0, y: 0 };
  const target = { x: 0, y: 0 };

  window.addEventListener(
    "pointermove",
    (event) => {
      target.x = (event.clientX / window.innerWidth) * 2 - 1;
      target.y = (event.clientY / window.innerHeight) * 2 - 1;
    },
    { passive: true }
  );

  /* ---------- Animation ---------- */
  let visible = true;
  let running = true;
  const clock = new THREE.Clock();

  if ("IntersectionObserver" in window) {
    const visibilityObserver = new IntersectionObserver(
      (entries) => {
        visible = entries.some((entry) => entry.isIntersecting);
      },
      { threshold: 0.02 }
    );
    visibilityObserver.observe(canvas);
  }

  document.addEventListener("visibilitychange", () => {
    running = !document.hidden;
  });

  function drawFrame() {
    const t = clock.getElapsedTime();

    pointer.x += (target.x - pointer.x) * 0.045;
    pointer.y += (target.y - pointer.y) * 0.045;

    group.rotation.y = t * 0.1 + pointer.x * 0.26;
    group.rotation.x = pointer.y * 0.12 + Math.sin(t * 0.42) * 0.035;
    group.position.y = baseY + Math.sin(t * 0.55) * 0.08;

    orb.rotation.y = t * 0.06;

    core.rotation.x = t * 0.34;
    core.rotation.y = t * 0.26;

    ring.rotation.z = t * 0.08;
    ringTwo.rotation.z = -t * 0.11;

    goldSphere.position.y = -1.12 + Math.sin(t * 0.7 + 2) * 0.08;
    goldSphere.rotation.y = t * 0.3;

    pebble.rotation.x = t * 0.4;
    pebble.rotation.y = t * 0.3;
    pebble.position.y = 1.2 + Math.sin(t * 0.6 + 1) * 0.06;

    camera.position.x = pointer.x * 0.3;
    camera.position.y = -pointer.y * 0.2;
    camera.lookAt(0, 0, 0);

    renderer.render(scene, camera);
  }

  function animate() {
    requestAnimationFrame(animate);
    if (!visible || !running) return;
    drawFrame();
  }

  if (reducedMotion) {
    drawFrame();
  } else {
    animate();
  }
}

initScene();
