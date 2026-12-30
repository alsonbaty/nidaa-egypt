import * as T from "three";

// All dimensions are normalized to the reference texture's height.
const nodes = [
  [637, 369],
  [670, 452],
  [593, 485],
  [495, 581],
  [412, 605],
  [510, 622],
  [452, 746],
  [340, 783],
  [205, 841],
  [302, 898],
  [392, 925],
  [246, 982],
  [229, 1095],
  [323, 1042],
  [438, 1149],
  [497, 1258],
  [699, 1158],
  [723, 1027],
  [847, 983],
  [928, 814],
  [753, 692],
  [815, 663],
  [852, 581],
  [612, 729],
  [588, 837],
  [655, 903],
  [573, 1022],
  [496, 1042],
];
export function mount(host: HTMLElement) {
  const renderer = new T.WebGLRenderer({
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
  });
  renderer.setPixelRatio(Math.min(1.65, devicePixelRatio));
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(12, 1, 0.1, 30);
  const root = new T.Group();
  scene.add(root);
  // Orthographic projection of the studio lighting onto a surface of revolution.
  const curve = new T.SplineCurve(
    [
      [0, -0.459],
      [0.128, -0.427],
      [0.22, -0.353],
      [0.28, -0.269],
      [0.304, -0.126],
      [0.28, -0.008],
      [0.226, 0.096],
      [0.131, 0.224],
      [0.044, 0.36],
      [0, 0.48],
    ].map(([x, y]) => new T.Vector2(x, y)),
  );
  const body = new T.LatheGeometry(curve.getPoints(90), 100);
  const pos = body.attributes.position,
    uv = body.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, pos.getX(i) * 1.25 + 0.5, pos.getY(i) + 0.5);
  }
  const tex = new T.TextureLoader().load("/ruby.webp", () => {
    host.classList.add("ready");
  });
  tex.colorSpace = T.SRGBColorSpace;
  const liquid = new T.MeshBasicMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
  });
  const drop = new T.Mesh(body, liquid);
  root.add(drop);
  const points = nodes.map(
    ([x, y], i) =>
      new T.Vector3(
        (x - 561) / 1402,
        (701 - y) / 1402,
        0.04 + 0.03 * Math.sin(i * 83),
      ),
  );
  const expanded = points.map((_, i) =>
    new T.Vector3().setFromSphericalCoords(
      0.43,
      Math.acos(1 - (2 * (i + 0.5)) / points.length),
      i * 2.4,
    ),
  );
  const glow = new T.CanvasTexture(
    Object.assign(document.createElement("canvas"), { width: 64, height: 64 }),
  );
  const ctx = glow.image.getContext("2d")!,
    rad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  rad.addColorStop(0, "#fff");
  rad.addColorStop(0.12, "#fff");
  rad.addColorStop(0.2, "#ff6745");
  rad.addColorStop(1, "#ff001000");
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, 64, 64);
  const pinMaterial = new T.SpriteMaterial({
    map: glow,
    blending: T.AdditiveBlending,
    depthTest: false,
  });
  const pins = points.map(() => {
    const pin = new T.Sprite(pinMaterial);
    pin.renderOrder = 2;
    root.add(pin);
    return pin;
  });
  const edges: number[] = [];
  expanded.forEach((v, i) =>
    expanded.forEach((w, j) => {
      if (i < j && w.distanceTo(v) < 0.4) edges.push(i, j);
    }),
  );
  const wires = new T.BufferGeometry().setFromPoints(points);
  wires.setIndex(edges);
  const lines = new T.LineSegments(
    wires,
    new T.LineBasicMaterial({
      color: 0xff636b,
      transparent: true,
      depthTest: false,
    }),
  );
  lines.renderOrder = 1;
  lines.frustumCulled = false;
  root.add(lines);
  const dust = new T.Points(
    new T.BufferGeometry().setFromPoints(
      Array.from(
        { length: 380 },
        (_, i) =>
          new T.Vector3(
            Math.sin(i * 99) * 0.95,
            Math.cos(i * 18) * 0.72,
            Math.sin(i * 72) * 0.6,
          ),
      ),
    ),
    new T.PointsMaterial({
      size: 0.005,
      color: 0xff6169,
      opacity: 0.6,
      transparent: true,
      map: glow,
    }),
  );
  scene.add(dust);
  let x = 0,
    y = 0,
    active = false;
  function move(e: PointerEvent) {
    x = e.clientX / innerWidth - 0.5;
    y = e.clientY / innerHeight - 0.5;
  }
  function resize() {
    const { clientWidth: w, clientHeight: h } = host;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  const resizeObserver = new ResizeObserver(resize);
  const track = host.closest(".track") as HTMLElement;
  function draw(ms: number) {
    const time = ms / 1000;
    const p = T.MathUtils.smoothstep(
      -track.getBoundingClientRect().top /
        Math.max(
          innerHeight * 0.46,
          track.offsetHeight - host.parentElement!.offsetHeight,
        ),
      0.05,
      0.95,
    );
    camera.position.set(x * 0.12, y * 0.08, 4.78);
    camera.lookAt(0, 0, 0);
    root.rotation.y +=
      (x * 0.19 + p * 1.7 + Math.sin(time * 0.7) * 0.035 - root.rotation.y) *
      0.085;
    root.rotation.x = y * 0.08;
    root.position.y = Math.sin(time * 1.5) * 0.011;
    liquid.opacity = 1 - p;
    drop.scale.setScalar(1 + p * 0.18);
    dust.rotation.z = time * 0.028;
    pins.forEach((pin, i) => {
      pin.position.lerpVectors(points[i], expanded[i], p);
      pin.scale.setScalar(0.016 + 0.009 * Math.sin(i + time * 2.5) + p * 0.05);
      wires.attributes.position.setXYZ(
        i,
        pin.position.x,
        pin.position.y,
        pin.position.z,
      );
    });
    wires.attributes.position.needsUpdate = true;
    lines.material.opacity = p * 0.7;
    renderer.render(scene, camera);
  }
  host.append(renderer.domElement);
  resizeObserver.observe(host);
  resize();
  const observer = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting !== active) {
      active = entry.isIntersecting;
      renderer.setAnimationLoop(active ? draw : null);
    }
  });
  observer.observe(host);
  window.addEventListener("pointermove", move);
  return () => {
    window.removeEventListener("pointermove", move);
    observer.disconnect();
    resizeObserver.disconnect();
    renderer.setAnimationLoop(null);
    for (const obj of [
      tex,
      glow,
      body,
      liquid,
      pinMaterial,
      wires,
      lines.material,
      dust.geometry,
      dust.material,
      renderer,
    ])
      obj.dispose();
    renderer.domElement.remove();
    host.classList.remove("ready");
  };
}
