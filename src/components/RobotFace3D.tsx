import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

interface RobotFace3DProps {
  isThinking: boolean;
  runCompleted: boolean;
  turnCount: number;
}

function createRoundedRectShape(
  width: number,
  height: number,
  radius: number
): THREE.Shape {
  const x = -width / 2;
  const y = -height / 2;
  const r = Math.min(radius, width / 2, height / 2);
  const shape = new THREE.Shape();
  shape.moveTo(x + r, y);
  shape.lineTo(x + width - r, y);
  shape.quadraticCurveTo(x + width, y, x + width, y + r);
  shape.lineTo(x + width, y + height - r);
  shape.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  shape.lineTo(x + r, y + height);
  shape.quadraticCurveTo(x, y + height, x, y + height - r);
  shape.lineTo(x, y + r);
  shape.quadraticCurveTo(x, y, x + r, y);
  return shape;
}

function createJawShape(
  topWidth: number,
  bottomWidth: number,
  height: number,
  radius: number
): THREE.Shape {
  const hwTop = topWidth / 2;
  const hwBot = bottomWidth / 2;
  const hh = height / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-hwBot + radius, -hh);
  shape.lineTo(hwBot - radius, -hh);
  shape.quadraticCurveTo(hwBot, -hh, hwBot, -hh + radius);
  shape.lineTo(hwTop, hh - radius);
  shape.quadraticCurveTo(hwTop, hh, hwTop - radius, hh);
  shape.lineTo(-hwTop + radius, hh);
  shape.quadraticCurveTo(-hwTop, hh, -hwTop, hh - radius);
  shape.lineTo(-hwBot, -hh + radius);
  shape.quadraticCurveTo(-hwBot, -hh, -hwBot + radius, -hh);
  return shape;
}

function createGlowDiscTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 64);
    grad.addColorStop(0, 'rgba(236, 72, 153, 0.55)');
    grad.addColorStop(0.45, 'rgba(168, 85, 247, 0.22)');
    grad.addColorStop(1, 'rgba(8, 8, 12, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function RobotFace3D({
  isThinking,
  runCompleted,
  turnCount,
}: RobotFace3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef({ isThinking, runCompleted, turnCount });
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  stateRef.current = { isThinking, runCompleted, turnCount };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const isSoftwareGl = (() => {
      try {
        const probeCanvas = document.createElement('canvas');
        const gl = probeCanvas.getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );

    const width = container.clientWidth || 180;
    const height = container.clientHeight || 160;
    renderer.setSize(width, height);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    // Procedural studio reflections for brushed titanium and optical visor glass
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 30);
    camera.position.set(0, 0.08, 4.25);
    camera.lookAt(0, -0.02, 0);

    // 3-point warm/cool + pink aura lighting rig
    const hemiLight = new THREE.HemisphereLight(0xd8b4fe, 0x161224, 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1f8, 2.2);
    keyLight.position.set(2.8, 3.6, 4.2);
    scene.add(keyLight);

    const pinkRimLight = new THREE.DirectionalLight(0xf472b6, 2.1);
    pinkRimLight.position.set(-3.4, 2.0, -2.2);
    scene.add(pinkRimLight);

    const violetAccent = new THREE.PointLight(0xa855f7, 2.0, 9);
    violetAccent.position.set(2.2, -0.8, 2.4);
    scene.add(violetAccent);

    const disposables: Array<{ dispose: () => void }> = [envTarget.texture];
    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      disposables.push(g);
      return g;
    };
    const trackMat = <T extends THREE.Material>(m: T): T => {
      disposables.push(m);
      return m;
    };

    // PBR Materials with clear roughness/metalness contrast
    const obsidianShellMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x1e1d2b,
        metalness: 0.86,
        roughness: 0.24,
      })
    );

    const brushedTrimMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x9ca3af,
        metalness: 0.94,
        roughness: 0.18,
        anisotropy: 0.7,
      })
    );

    const matteBezelMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x0b0a12,
        metalness: 0.28,
        roughness: 0.72,
      })
    );

    const jawArmorMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x2a273d,
        metalness: 0.8,
        roughness: 0.34,
      })
    );

    const visorGlassMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x090714,
        metalness: 0.12,
        roughness: 0.07,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
      })
    );

    const eyeGlowMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfdf2f8,
        emissive: 0xf472b6,
        emissiveIntensity: 2.1,
        roughness: 0.15,
        metalness: 0.1,
      })
    );

    const pupilGlowMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0xffffff,
        emissiveIntensity: 2.6,
        roughness: 0.1,
        metalness: 0,
      })
    );

    const accentRingMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xd946ef,
        emissive: 0xc026d3,
        emissiveIntensity: 1.4,
        roughness: 0.2,
        metalness: 0.2,
      })
    );

    const mouthGlowMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf9a8d4,
        emissive: 0xec4899,
        emissiveIntensity: 1.8,
        roughness: 0.2,
        metalness: 0.1,
      })
    );

    // Root rig
    const rootRig = new THREE.Group();
    scene.add(rootRig);

    // 1. Grounded Neck Pedestal & Aura Base Disc
    const auraTex = createGlowDiscTexture();
    disposables.push(auraTex);
    const auraDiscGeo = trackGeo(new THREE.PlaneGeometry(2.6, 2.6));
    const auraDiscMat = trackMat(
      new THREE.MeshBasicMaterial({
        map: auraTex,
        transparent: true,
        depthWrite: false,
      })
    );
    const auraDisc = new THREE.Mesh(auraDiscGeo, auraDiscMat);
    auraDisc.rotation.x = -Math.PI / 2;
    auraDisc.position.y = -1.04;
    rootRig.add(auraDisc);

    const neckPoints = [
      new THREE.Vector2(0, -1.03),
      new THREE.Vector2(0.52, -1.03),
      new THREE.Vector2(0.56, -0.94),
      new THREE.Vector2(0.4, -0.88),
      new THREE.Vector2(0.32, -0.68),
      new THREE.Vector2(0.38, -0.58),
      new THREE.Vector2(0, -0.58),
    ];
    const neckGeo = trackGeo(new THREE.LatheGeometry(neckPoints, 32));
    const neckMesh = new THREE.Mesh(neckGeo, jawArmorMat);
    rootRig.add(neckMesh);

    const collarRingGeo = trackGeo(new THREE.TorusGeometry(0.48, 0.025, 14, 48));
    const collarRing = new THREE.Mesh(collarRingGeo, accentRingMat);
    collarRing.rotation.x = Math.PI / 2;
    collarRing.position.y = -0.91;
    rootRig.add(collarRing);

    // Articulated Head Group (tracks pointer & bobs smoothly)
    const headGroup = new THREE.Group();
    headGroup.position.y = 0.08;
    rootRig.add(headGroup);

    // 2. Primary Silhouette: Sculpted Beveled Robotic Cranium
    const craniumShape = createRoundedRectShape(1.56, 1.24, 0.36);
    const craniumGeo = trackGeo(
      new THREE.ExtrudeGeometry(craniumShape, {
        depth: 0.72,
        bevelEnabled: true,
        bevelThickness: 0.16,
        bevelSize: 0.12,
        bevelSegments: 5,
      })
    );
    craniumGeo.center();
    const craniumMesh = new THREE.Mesh(craniumGeo, obsidianShellMat);
    headGroup.add(craniumMesh);

    // Top Cranial Crown Ridge
    const crownShape = createRoundedRectShape(0.86, 0.16, 0.07);
    const crownGeo = trackGeo(
      new THREE.ExtrudeGeometry(crownShape, {
        depth: 0.64,
        bevelEnabled: true,
        bevelThickness: 0.04,
        bevelSize: 0.04,
        bevelSegments: 3,
      })
    );
    crownGeo.center();
    const crownMesh = new THREE.Mesh(crownGeo, brushedTrimMat);
    crownMesh.position.set(0, 0.76, 0.02);
    headGroup.add(crownMesh);

    // 3. Recessed Visor Bezel & Optical Glass Screen
    const bezelShape = createRoundedRectShape(1.36, 0.84, 0.24);
    const bezelGeo = trackGeo(
      new THREE.ExtrudeGeometry(bezelShape, {
        depth: 0.12,
        bevelEnabled: true,
        bevelThickness: 0.03,
        bevelSize: 0.03,
        bevelSegments: 3,
      })
    );
    bezelGeo.center();
    const bezelMesh = new THREE.Mesh(bezelGeo, matteBezelMat);
    bezelMesh.position.set(0, 0.06, 0.44);
    headGroup.add(bezelMesh);

    const visorShape = createRoundedRectShape(1.24, 0.72, 0.2);
    const visorGeo = trackGeo(
      new THREE.ExtrudeGeometry(visorShape, {
        depth: 0.05,
        bevelEnabled: true,
        bevelThickness: 0.02,
        bevelSize: 0.02,
        bevelSegments: 3,
      })
    );
    visorGeo.center();
    const visorMesh = new THREE.Mesh(visorGeo, visorGlassMat);
    visorMesh.position.set(0, 0.06, 0.5);
    headGroup.add(visorMesh);

    // Brow Overhang Trim
    const browShape = createRoundedRectShape(1.42, 0.12, 0.05);
    const browGeo = trackGeo(
      new THREE.ExtrudeGeometry(browShape, {
        depth: 0.18,
        bevelEnabled: true,
        bevelThickness: 0.025,
        bevelSize: 0.025,
        bevelSegments: 2,
      })
    );
    browGeo.center();
    const browMesh = new THREE.Mesh(browGeo, brushedTrimMat);
    browMesh.position.set(0, 0.51, 0.48);
    browMesh.rotation.x = 0.16;
    headGroup.add(browMesh);

    // 4. Sculpted Jaw / Chin Guard Plate
    const jawShape = createJawShape(1.22, 0.78, 0.34, 0.1);
    const jawGeo = trackGeo(
      new THREE.ExtrudeGeometry(jawShape, {
        depth: 0.46,
        bevelEnabled: true,
        bevelThickness: 0.05,
        bevelSize: 0.04,
        bevelSegments: 3,
      })
    );
    jawGeo.center();
    const jawMesh = new THREE.Mesh(jawGeo, jawArmorMat);
    jawMesh.position.set(0, -0.56, 0.24);
    headGroup.add(jawMesh);

    // Glowing Chin Core Accent Strip
    const chinAccentGeo = trackGeo(new THREE.BoxGeometry(0.36, 0.035, 0.04));
    const chinAccent = new THREE.Mesh(chinAccentGeo, accentRingMat);
    chinAccent.position.set(0, -0.62, 0.52);
    headGroup.add(chinAccent);

    // 5. Dual Side Ear Audio-Pods & Twin Temple Antennas
    const earHubGeo = trackGeo(new THREE.CylinderGeometry(0.27, 0.27, 0.18, 28));
    const earCapGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.21, 0.08, 24));
    const earRingGeo = trackGeo(new THREE.TorusGeometry(0.24, 0.024, 12, 36));

    const antennaStemGeo = trackGeo(
      new THREE.CylinderGeometry(0.022, 0.034, 0.34, 12)
    );
    const antennaTipGeo = trackGeo(new THREE.SphereGeometry(0.052, 16, 16));

    const antennaTips: THREE.Mesh[] = [];

    for (const side of [-1, 1]) {
      const earGroup = new THREE.Group();
      earGroup.position.set(side * 0.94, 0.04, 0);

      const earHub = new THREE.Mesh(earHubGeo, jawArmorMat);
      earHub.rotation.z = Math.PI / 2;
      earGroup.add(earHub);

      const earCap = new THREE.Mesh(earCapGeo, brushedTrimMat);
      earCap.rotation.z = Math.PI / 2;
      earCap.position.x = side * 0.11;
      earGroup.add(earCap);

      const earRing = new THREE.Mesh(earRingGeo, accentRingMat);
      earRing.rotation.y = Math.PI / 2;
      earRing.position.x = side * 0.095;
      earGroup.add(earRing);

      headGroup.add(earGroup);

      // Temple Antenna
      const antGroup = new THREE.Group();
      antGroup.position.set(side * 0.72, 0.64, -0.05);
      antGroup.rotation.z = -side * 0.24;

      const stem = new THREE.Mesh(antennaStemGeo, brushedTrimMat);
      stem.position.y = 0.17;
      antGroup.add(stem);

      const tip = new THREE.Mesh(antennaTipGeo, eyeGlowMat);
      tip.position.y = 0.36;
      antGroup.add(tip);
      antennaTips.push(tip);

      headGroup.add(antGroup);
    }

    // 6. Expressive Holographic Eyes (behind/flush on visor front)
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(0, 0.15, 0.545);
    headGroup.add(eyeGroup);

    const eyeGeo = trackGeo(new THREE.CapsuleGeometry(0.11, 0.14, 10, 20));
    const pupilGeo = trackGeo(new THREE.SphereGeometry(0.048, 14, 14));

    const leftEyePivot = new THREE.Group();
    leftEyePivot.position.set(-0.31, 0, 0);
    const leftEyeMesh = new THREE.Mesh(eyeGeo, eyeGlowMat);
    leftEyeMesh.scale.set(1, 1, 0.32);
    leftEyePivot.add(leftEyeMesh);
    const leftPupil = new THREE.Mesh(pupilGeo, pupilGlowMat);
    leftPupil.position.set(0, 0.02, 0.032);
    leftPupil.scale.set(1, 1, 0.4);
    leftEyePivot.add(leftPupil);
    eyeGroup.add(leftEyePivot);

    const rightEyePivot = new THREE.Group();
    rightEyePivot.position.set(0.31, 0, 0);
    const rightEyeMesh = new THREE.Mesh(eyeGeo, eyeGlowMat);
    rightEyeMesh.scale.set(1, 1, 0.32);
    rightEyePivot.add(rightEyeMesh);
    const rightPupil = new THREE.Mesh(pupilGeo, pupilGlowMat);
    rightPupil.position.set(0, 0.02, 0.032);
    rightPupil.scale.set(1, 1, 0.4);
    rightEyePivot.add(rightPupil);
    eyeGroup.add(rightEyePivot);

    // 7. Animated Equalizer Voice Mouth Bars
    const mouthGroup = new THREE.Group();
    mouthGroup.position.set(0, -0.17, 0.542);
    headGroup.add(mouthGroup);

    const barCount = 7;
    const barGeo = trackGeo(new THREE.CapsuleGeometry(0.022, 0.09, 6, 12));
    const mouthBars: THREE.Mesh[] = [];
    for (let i = 0; i < barCount; i++) {
      const offsetNorm = (i - (barCount - 1) / 2) / ((barCount - 1) / 2); // -1..1
      const bar = new THREE.Mesh(barGeo, mouthGlowMat);
      bar.position.x = offsetNorm * 0.32;
      // Gentle friendly smile arc curve
      bar.position.y = Math.pow(offsetNorm, 2) * 0.042;
      bar.scale.set(1, 1, 0.4);
      mouthGroup.add(bar);
      mouthBars.push(bar);
    }

    // Pre-compile shaders on hardware GPU
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Pointer tracking state
    let pointerNormX = 0;
    let pointerNormY = 0;

    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        pointerNormX = THREE.MathUtils.clamp(
          ((e.clientX - rect.left) / rect.width) * 2 - 1,
          -1,
          1
        );
        pointerNormY = THREE.MathUtils.clamp(
          ((e.clientY - rect.top) / rect.height) * 2 - 1,
          -1,
          1
        );
      }
    };
    const onPointerLeave = () => {
      pointerNormX = 0;
      pointerNormY = 0;
    };

    const domEl = renderer.domElement;
    domEl.addEventListener('pointermove', onPointerMove);
    domEl.addEventListener('pointerleave', onPointerLeave);

    let contextLost = false;
    const onContextLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
    };
    const onContextRestored = () => {
      contextLost = false;
    };
    domEl.addEventListener('webglcontextlost', onContextLost);
    domEl.addEventListener('webglcontextrestored', onContextRestored);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 180;
      const h = container.clientHeight || 160;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObserver = new ResizeObserver(onResize);
    resizeObserver.observe(container);

    let frameId = 0;
    let disposed = false;
    const clock = new THREE.Clock();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const syncState = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (syncState === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      if (contextLost) {
        frameId = requestAnimationFrame(tick);
        return;
      }

      const dt = Math.min(clock.getDelta(), 0.1);
      const elapsed = clock.getElapsedTime();
      const live = stateRef.current;

      if (!prefersReducedMotion) {
        // Gentle idle head hover + pointer look tracking
        const idleYaw = Math.sin(elapsed * 0.8) * 0.08;
        const idlePitch = Math.sin(elapsed * 1.15) * 0.04;
        const targetYaw = pointerNormX * 0.38 + idleYaw;
        const targetPitch = pointerNormY * 0.24 + idlePitch;

        headGroup.rotation.y = THREE.MathUtils.damp(
          headGroup.rotation.y,
          targetYaw,
          6,
          dt
        );
        headGroup.rotation.x = THREE.MathUtils.damp(
          headGroup.rotation.x,
          targetPitch,
          6,
          dt
        );
        headGroup.position.y = 0.08 + Math.sin(elapsed * 1.6) * 0.032;

        // Eye gaze tracking + thinking scan
        const scanOffset = live.isThinking ? Math.sin(elapsed * 5.2) * 0.055 : 0;
        const targetEyeX = pointerNormX * 0.055 + scanOffset;
        const targetEyeY = -pointerNormY * 0.04;
        eyeGroup.position.x = THREE.MathUtils.damp(
          eyeGroup.position.x,
          targetEyeX,
          10,
          dt
        );
        eyeGroup.position.y = THREE.MathUtils.damp(
          eyeGroup.position.y,
          0.15 + targetEyeY,
          10,
          dt
        );

        // Natural blinking every ~3.8s
        const blinkPhase = elapsed % 3.8;
        const isBlinking = !live.isThinking && blinkPhase > 3.62;
        const targetEyeScaleY = isBlinking
          ? 0.09
          : live.isThinking
            ? 1.12
            : live.runCompleted
              ? 0.88
              : 1.0;

        leftEyePivot.scale.y = THREE.MathUtils.damp(
          leftEyePivot.scale.y,
          targetEyeScaleY,
          22,
          dt
        );
        rightEyePivot.scale.y = THREE.MathUtils.damp(
          rightEyePivot.scale.y,
          targetEyeScaleY,
          22,
          dt
        );

        // Expressive eye glow intensity
        const targetEmissive = live.isThinking
          ? 2.4 + Math.sin(elapsed * 8) * 0.45
          : live.runCompleted
            ? 2.35
            : 2.0;
        eyeGlowMat.emissiveIntensity = targetEmissive;

        // Voice / equalizer mouth bars animation
        for (let i = 0; i < mouthBars.length; i++) {
          const bar = mouthBars[i];
          const centerFalloff = 1 - Math.abs(i - 3) / 4;
          let targetScaleY = 0.42 + centerFalloff * 0.3;

          if (live.isThinking) {
            const wave = Math.abs(Math.sin(elapsed * 9.5 + i * 0.85));
            targetScaleY = 0.38 + wave * (0.95 * centerFalloff + 0.35);
          } else if (live.runCompleted) {
            targetScaleY = 0.45 + centerFalloff * 0.42;
          } else {
            targetScaleY =
              0.38 +
              centerFalloff * 0.25 +
              Math.sin(elapsed * 2.2 + i * 0.6) * 0.08;
          }
          bar.scale.y = THREE.MathUtils.damp(bar.scale.y, targetScaleY, 14, dt);
        }

        // Subtle antenna tip glow boost when thinking
        const tipScale = live.isThinking
          ? 1.15 + Math.sin(elapsed * 7) * 0.12
          : 1.0;
        antennaTips[0]?.scale.setScalar(tipScale);
        antennaTips[1]?.scale.setScalar(tipScale);
      }

      renderer.render(scene, camera);

      if (prefersReducedMotion) return;
      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      domEl.removeEventListener('pointermove', onPointerMove);
      domEl.removeEventListener('pointerleave', onPointerLeave);
      domEl.removeEventListener('webglcontextlost', onContextLost);
      domEl.removeEventListener('webglcontextrestored', onContextRestored);

      for (const item of disposables) {
        item.dispose();
      }
      renderer.dispose();
      if (domEl.parentNode === container) {
        container.removeChild(domEl);
      }
    };
  }, []);

  return (
    <div className="relative w-full h-40 sm:h-44 flex items-center justify-center overflow-hidden rounded-2xl bg-[#0B0B11] border border-white/10">
      {webglUnavailable ? (
        <div
          className="flex items-center justify-center gap-4 w-24 h-20 rounded-2xl border border-pink-400/40 bg-[#181822]"
          aria-label="Robotic AI coach emblem"
        >
          <span className="w-3 h-5 rounded-full bg-pink-400" />
          <span className="w-3 h-5 rounded-full bg-pink-400" />
        </div>
      ) : (
        <div
          ref={mountRef}
          className="w-full h-full"
          aria-label="Interactive 3D robotic AI coach face"
        />
      )}
    </div>
  );
}
