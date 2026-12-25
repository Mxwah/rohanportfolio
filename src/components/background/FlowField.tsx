import { useEffect, useRef } from "react";
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { useReducedMotion } from "../../lib/useReducedMotion";
import { heroCurve } from "../../lib/field-link";

// The river of value. Tens of thousands of luminous particles flow along a
// spline whose course IS the live DCF's 5-year cash-flow curve (field-link):
// drag a slider and the river re-routes. The cursor is a physical presence
// that particles burst away from and heal behind. A small fraction of the
// particles are bright embers that drive a real bloom pass, which is what
// separates "white dots" from spectacle. On load the river ignites, streaming
// in from the left.
//
// The river belongs to the hero: below it, it fades out and parks. Mode is read
// from which section covers the viewport center, and every property lerps, so it
// fades rather than cuts.
//
// Engineering notes:
// - Particles are STATELESS: every position derives from (seed, time) in the
//   vertex shader. No GPGPU ping-pong, nothing to corrupt, trivially robust.
// - The canvas renders its own opaque near-black (same hex as the site bg) so
//   the bloom composer never fights alpha compositing.
// - The loop early-returns once fully parked, so the rest of the page costs no
//   GPU work.
// - Reduced motion renders a single lit frame. WebGL failure leaves the flat
//   background. DPR capped, bloom at half resolution.

const BG = 0x0b0b0d;

const VERT = /* glsl */ `
  attribute float aSeed;
  attribute float aSeed2;
  attribute float aSize;
  attribute float aAlpha;
  attribute float aTrail;
  attribute float aEmber;
  uniform float uTime;
  uniform float uIgnite;
  uniform float uYOff;
  uniform float uWake;
  uniform float uLift;
  uniform vec3 uMouse;
  uniform vec3 uPts[5];
  varying float vAlpha;

  vec3 catmull(vec3 p0, vec3 p1, vec3 p2, vec3 p3, float t) {
    float t2 = t * t;
    float t3 = t2 * t;
    return 0.5 * ((2.0 * p1) + (-p0 + p2) * t
      + (2.0 * p0 - 5.0 * p1 + 4.0 * p2 - p3) * t2
      + (-p0 + 3.0 * p1 - 3.0 * p2 + p3) * t3);
  }

  vec3 splineAt(float t) {
    float f = clamp(t, 0.0, 0.9999) * 4.0;
    int i = int(floor(f));
    float u = f - float(i);
    vec3 p0 = uPts[i > 0 ? i - 1 : 0];
    vec3 p1 = uPts[i];
    vec3 p2 = uPts[i < 4 ? i + 1 : 4];
    vec3 p3 = uPts[i < 3 ? i + 2 : 4];
    return catmull(p0, p1, p2, p3, u);
  }

  void main() {
    float speed = 0.018 + 0.045 * aSeed2;
    // Trail copies share their head's seed and ride a beat behind it, so an
    // ember reads as a comet instead of a dot. Still stateless: only t shifts.
    float t = fract(aSeed + uTime * speed - aTrail * 0.009);
    vec3 pos = splineAt(t);

    // Living meander: surges that travel downstream, so the course always
    // reads as a river and never settles into a straight channel. The FCF
    // curve stays the macro trend; these waves are the water. Under the
    // meander runs a much slower, wider swell: the long breath that makes the
    // course read as big water rather than a ribbon.
    float crest = sin(t * 9.0 - uTime * 0.35);
    pos.y += crest * 0.55 + sin(t * 2.1 - uTime * 0.11) * 0.85;
    pos.z += cos(t * 6.0 + uTime * 0.22) * 0.8 + sin(t * 1.7 + uTime * 0.09) * 0.7;

    vec3 tang = normalize(splineAt(min(t + 0.02, 1.0)) - splineAt(max(t - 0.02, 0.0)) + vec3(1e-4));
    vec3 side = normalize(cross(tang, vec3(0.0, 0.0, 1.0)));
    vec3 upv = normalize(cross(side, tang));

    float ang = aSeed2 * 6.2831 + uTime * (0.05 + 0.2 * aSeed);
    // Width swells and narrows along the course, like pools and narrows.
    float rad = (0.22 + 1.5 * aSeed * aSeed)
      * (0.75 + 0.25 * sin(uTime * 0.4 + aSeed * 40.0))
      * (0.8 + 0.35 * sin(t * 7.0 - uTime * 0.3));
    vec3 off = (side * cos(ang) + upv * sin(ang)) * rad;
    off.x += sin(uTime * 0.7 + aSeed * 90.0) * 0.12;
    off.y += cos(uTime * 0.9 + aSeed * 70.0) * 0.12;

    vec3 wp = pos + off;

    // The cursor as a physical presence: burst away, heal behind, and leave a
    // wake of rings that travel outward and downstream, the way a hand pulled
    // through water throws rings that the current carries off.
    vec3 d = wp - uMouse;
    float dd = dot(d, d);
    vec3 dn = normalize(d + vec3(1e-3));
    wp += dn * exp(-dd * 0.3) * 1.8;
    float downstream = smoothstep(-0.6, 0.6, dot(dn, tang));
    wp += upv * sin(sqrt(dd) * 2.6 - uTime * 4.5) * exp(-dd * 0.05) * downstream * uWake;

    wp.y += uYOff; // per-act mood: the river sinks low under later acts

    vec4 mv = modelViewMatrix * vec4(wp, 1.0);
    gl_Position = projectionMatrix * mv;
    float dist = max(-mv.z, 0.1);

    // Light on water. Embers breathe at their own rate, every particle flares
    // as the crest it rides turns into the light, and the thread running down
    // the middle of the channel stays the brightest part of the current.
    //
    // All of it is gated by uLift, which falls to zero under the acts where
    // the river is dimmed behind copy. Adding light on top of an already dim
    // river is exactly how background spectacle starts eating body text, so
    // the highlights only exist where the river is allowed to be the subject.
    float tw = 1.0 + aEmber * 0.22 * uLift * sin(uTime * (1.4 + 2.6 * aSeed2) + aSeed * 50.0);
    float glint = smoothstep(0.55, 1.0, crest) * (0.3 + 0.9 * aEmber) * uLift;
    float core = (1.0 - smoothstep(0.0, 0.9, rad)) * uLift;

    // Ignition sweeps downstream behind a bright leading edge; stream ends
    // stay feathered. The edge only exists while the river is lighting up.
    float ignite = smoothstep(t, t + 0.06, uIgnite);
    float front = smoothstep(0.09, 0.0, abs(t - uIgnite)) * (1.0 - smoothstep(0.75, 1.0, uIgnite));
    float ends = smoothstep(0.0, 0.05, t) * (1.0 - smoothstep(0.95, 1.0, t));

    // Brightness dials, deliberately modest. These stack multiplicatively on
    // an additively-blended field that already sums thousands of overlapping
    // sprites, so each one buys far more glow than its number suggests: the
    // first pass ran 2.2 on the front and blew the hero out.
    gl_PointSize = aSize * (26.0 / dist) * (1.0 + 0.3 * glint + 0.08 * front);
    vAlpha = aAlpha * ignite * ends * tw * (1.0 + 0.28 * glint + 0.18 * core + 0.15 * front);
  }
`;

const FRAG = /* glsl */ `
  precision mediump float;
  uniform float uGlobal;
  uniform float uSurge;
  varying float vAlpha;

  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float a = exp(-dot(c, c) * 14.0) * vAlpha * uGlobal * (1.0 + uSurge);
    gl_FragColor = vec4(vec3(1.0), a);
  }
`;

const SPLINE_X = [-16, -8, 0, 8, 16];
const SPLINE_Z = [-3, -5.5, -2.5, -6, -4];

function targetY(i: number): number {
  return -1.6 + heroCurve[i] * 3.0;
}

export function FlowField({ hold = false }: { hold?: boolean }) {
  // While the opening scene covers the page the river stays unlit, so its
  // ignition plays as the page is revealed instead of behind the overlay.
  const holdRef = useRef(hold);
  holdRef.current = hold;
  const mountRef = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance" });
    } catch {
      return; // No WebGL: the flat background stands on its own.
    }

    // Mobile GPUs pay for both the particle count and the bloom pass's own
    // resolution (a multi-pass blur chain, the single most expensive thing
    // in this scene); capping DPR harder there is a bigger win than it looks
    // since fill-rate cost scales with the square of pixel ratio.
    const isMobile = window.innerWidth < 768;
    const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1 : 1.5);
    renderer.setPixelRatio(dpr);
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setClearColor(BG, 1);
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(BG);
    const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 80);
    camera.position.set(0, 0.4, 10);
    camera.lookAt(0, 0, -3);

    // Stateless particles: seeds in, positions out (vertex shader).
    const count = isMobile ? 9000 : 42000;
    const positions = new Float32Array(count * 3); // required by three, unused by the shader
    const seeds = new Float32Array(count);
    const seeds2 = new Float32Array(count);
    const sizes = new Float32Array(count);
    const alphas = new Float32Array(count);
    const trails = new Float32Array(count);
    const embers = new Float32Array(count);
    // Embers are emitted as short strands: a head plus TRAIL copies sharing
    // its seed, which the shader walks back along the course to draw a comet
    // tail. Trails come out of the same particle budget rather than adding to
    // it, so the strand rate is tuned to keep ember HEADS at the ~2.5% the
    // scene had before (p / (1 + TRAIL * p) = 0.025).
    const TRAIL = isMobile ? 2 : 3;
    for (let i = 0; i < count; ) {
      const seed = Math.random();
      const seed2 = Math.random();
      if (Math.random() < 0.028 && i + TRAIL < count) {
        const size = 3.2 + Math.random() * 1.8;
        const alpha = 0.7 + Math.random() * 0.3;
        for (let k = 0; k <= TRAIL; k++) {
          const fade = 1 - k / (TRAIL + 1);
          seeds[i + k] = seed;
          seeds2[i + k] = seed2;
          embers[i + k] = 1;
          trails[i + k] = k;
          sizes[i + k] = size * (0.35 + 0.65 * fade);
          alphas[i + k] = alpha * fade * fade;
        }
        i += TRAIL + 1;
      } else {
        seeds[i] = seed;
        seeds2[i] = seed2;
        sizes[i] = 0.9 + Math.random() * 1.1;
        alphas[i] = 0.1 + Math.random() * 0.2;
        i += 1;
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 1));
    geometry.setAttribute("aSeed2", new THREE.BufferAttribute(seeds2, 1));
    geometry.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
    geometry.setAttribute("aAlpha", new THREE.BufferAttribute(alphas, 1));
    geometry.setAttribute("aTrail", new THREE.BufferAttribute(trails, 1));
    geometry.setAttribute("aEmber", new THREE.BufferAttribute(embers, 1));
    geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, -4), 40); // never frustum-culled

    const splinePts = SPLINE_X.map((x, i) => new THREE.Vector3(x, targetY(i), SPLINE_Z[i]));
    const material = new THREE.ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      uniforms: {
        uTime: { value: 0 },
        uIgnite: { value: 0 },
        uGlobal: { value: 1 },
        uYOff: { value: 0 },
        uSurge: { value: 0 },
        uLift: { value: 1 },
        // Wake amplitude. Vanishes on its own far from the cursor (the
        // exp falloff), so it costs nothing before the first mousemove.
        uWake: { value: isMobile ? 0 : 0.45 },
        uMouse: { value: new THREE.Vector3(0, 0, -60) },
        uPts: { value: splinePts },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    scene.add(new THREE.Points(geometry, material));

    // Bloom resolution: half on desktop, a quarter on mobile (the bloom pass's
    // own multi-pass blur chain is the single most expensive part of this
    // scene, independent of the particle count above it).
    const bloomDiv = isMobile ? 4 : 2;
    const composer = new EffectComposer(renderer);
    composer.setPixelRatio(dpr);
    composer.setSize(window.innerWidth, window.innerHeight);
    composer.addPass(new RenderPass(scene, camera));
    // Threshold up and strength up together: only the embers and the dense
    // core thread clear the cut, so highlights bloom richly while the body of
    // the river stays clean instead of smearing into haze.
    const bloom = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth / bloomDiv, window.innerHeight / bloomDiv),
      0.9,
      0.7,
      0.22,
    );
    composer.addPass(bloom);
    composer.addPass(new OutputPass());

    // Cursor: repulsion target in world space near the river plane.
    const mouseNdc = new THREE.Vector2(0, 0);
    const mouseWorld = new THREE.Vector3(0, 0, -60);
    let hasMouse = false;
    const onMove = (e: MouseEvent) => {
      hasMouse = true;
      mouseNdc.set((e.clientX / window.innerWidth) * 2 - 1, -((e.clientY / window.innerHeight) * 2 - 1));
    };
    window.addEventListener("mousemove", onMove, { passive: true });

    const onResize = () => {
      renderer.setSize(window.innerWidth, window.innerHeight);
      composer.setSize(window.innerWidth, window.innerHeight);
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
    };
    window.addEventListener("resize", onResize);

    // Per-act moods. Whichever section covers the viewport center sets the
    // river's target: alpha, vertical offset, and flow speed all lerp there.
    // The river belongs to the hero. Below it the river is off (and parked, so
    // no GPU work).
    const MODES: Array<{ id: string; a: number; y: number; s: number }> = [
      { id: "model", a: 1, y: 0, s: 1 },
      { id: "education", a: 0, y: -2.6, s: 0.45 },
      { id: "experience", a: 0, y: -2.6, s: 0.45 },
      { id: "projects", a: 0, y: -2.6, s: 0.45 },
      { id: "simulator", a: 0, y: -2.6, s: 0.45 },
      { id: "macro", a: 0, y: -2.6, s: 0.45 },
      { id: "mont-ai", a: 0, y: -2.6, s: 0.45 },
      { id: "aria", a: 0, y: -2.6, s: 0.45 },
      { id: "leadership", a: 0, y: -1.6, s: 0.6 },
      { id: "contact", a: 0, y: -0.9, s: 0.7 },
    ];
    const sectionEls = new Map<string, HTMLElement>();
    const target = { a: 1, y: 0, s: 1 };
    const state = { a: 1, y: 0, s: 1 };
    let scanCounter = 0;
    let scrollDepth = 0;
    let currentMode = "";
    let surge = 0;

    const scanMode = () => {
      const vh = window.innerHeight;
      const mid = vh * 0.5;
      // Depth of field: the camera eases back as the page goes deeper, so the
      // river opens out instead of staying the same ribbon at every scroll.
      scrollDepth = Math.min(1, window.scrollY / Math.max(1, vh * 5));
      for (const m of MODES) {
        let el = sectionEls.get(m.id);
        // Re-look-up after a route change, when the cached node is detached.
        if (!el?.isConnected) {
          sectionEls.delete(m.id);
          const found = document.getElementById(m.id);
          if (!found) continue;
          sectionEls.set(m.id, found);
          el = found;
        }
        const rect = el.getBoundingClientRect();
        if (rect.top <= mid && rect.bottom >= mid) {
          target.a = m.a;
          target.y = m.y;
          target.s = m.s;
          // Crossing into a new act sends a surge of light down the current.
          // The very first scan only records where we started.
          if (m.id !== currentMode) {
            if (currentMode !== "") surge = 1;
            currentMode = m.id;
          }
          break;
        }
      }
      // A route without sections (/dcf, 404) has no river.
      if (sectionEls.size === 0) target.a = 0;
    };

    let frame = 0;
    let running = true;
    let last = performance.now();
    let flowTime = 0;
    let elapsed = 0;
    const u = material.uniforms;

    const renderFrame = (now: number) => {
      if (running && !reduced) frame = requestAnimationFrame(renderFrame);
      // Fades run on wall-clock time, so the river clears just as fast on a
      // slow device; the flow itself uses a capped step so it never jumps.
      const real = Math.max(0, (now - last) / 1000);
      const ease = 1 - Math.exp(-3.1 * real); // 0.05 a frame at 60fps
      const dt = Math.min(real, 1 / 20);
      last = now;
      if (!holdRef.current) elapsed += Math.min(real, 0.25);

      if (scanCounter++ % 6 === 0 || real > 0.05) scanMode();
      state.a += (target.a - state.a) * ease;
      state.y += (target.y - state.y) * ease;
      state.s += (target.s - state.s) * ease;
      u.uGlobal.value = state.a;
      u.uYOff.value = state.y;
      // Parked: no GPU work, and the canvas is hidden so the last frame drawn
      // can't linger behind the page.
      const parked = target.a === 0 && state.a < 0.02;
      renderer.domElement.style.visibility = parked ? "hidden" : "visible";
      if (parked) return;

      flowTime += dt * state.s;
      u.uTime.value = flowTime;
      const ig = Math.min(1, Math.max(0, (elapsed - 0.35) / 2.8));
      u.uIgnite.value = 1 - Math.pow(1 - ig, 3);

      // The surge decays on a half-life, and is scaled by how lit the act
      // already is: full effect in the hero, ~nothing under the acts where
      // the river is dimmed to keep numbers and copy legible.
      surge *= Math.pow(0.5, dt / 0.4);
      // One curve drives both: 0 wherever the river is dimmed behind copy,
      // 1 where it is the subject. Under the text acts this leaves the river
      // at exactly the brightness it had before any of this was added.
      const lift = Math.max(0, (state.a - 0.2) / 0.8);
      u.uLift.value = lift;
      u.uSurge.value = surge * lift * 0.3;

      // River re-routes toward the live model's curve.
      const pts = u.uPts.value as THREE.Vector3[];
      for (let k = 0; k < 5; k++) {
        pts[k].y += (targetY(k) - pts[k].y) * 0.06;
      }

      // Cursor world position on the river plane, smoothed.
      if (hasMouse) {
        const planeZ = -3;
        const halfH = Math.tan((camera.fov * Math.PI) / 360) * (camera.position.z - planeZ);
        const halfW = halfH * camera.aspect;
        mouseWorld.set(mouseNdc.x * halfW, mouseNdc.y * halfH, planeZ);
      }
      (u.uMouse.value as THREE.Vector3).lerp(mouseWorld, 0.12);

      // Slow camera drift, cursor lean, and the scroll-driven pull-back.
      camera.position.x += (mouseNdc.x * 0.7 - camera.position.x) * 0.02;
      camera.position.y += (0.4 + mouseNdc.y * 0.3 + scrollDepth * 0.9 - camera.position.y) * 0.02;
      camera.position.z += (10 + scrollDepth * 2.2 - camera.position.z) * 0.02;
      camera.lookAt(0, 0, -3);

      composer.render();
    };

    let onStillScroll: (() => void) | undefined;
    if (reduced) {
      u.uIgnite.value = 1;
      u.uTime.value = 12;
      composer.render(); // one still, fully lit frame
      // The still belongs to the hero too: hide it anywhere else.
      onStillScroll = () => {
        scanMode();
        renderer.domElement.style.opacity = target.a === 1 ? "1" : "0";
      };
      onStillScroll();
      window.addEventListener("scroll", onStillScroll, { passive: true });
    } else {
      frame = requestAnimationFrame(renderFrame);
    }

    const onVisibility = () => {
      if (document.hidden) {
        running = false;
        cancelAnimationFrame(frame);
      } else if (!reduced && !running) {
        running = true;
        frame = requestAnimationFrame(renderFrame);
      }
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      running = false;
      cancelAnimationFrame(frame);
      window.removeEventListener("mousemove", onMove);
      if (onStillScroll) window.removeEventListener("scroll", onStillScroll);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onVisibility);
      geometry.dispose();
      material.dispose();
      bloom.dispose();
      composer.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) mount.removeChild(renderer.domElement);
    };
  }, [reduced]);

  return (
    <div
      ref={mountRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0"
      style={{ zIndex: "var(--z-bg)" as unknown as number }}
    />
  );
}
