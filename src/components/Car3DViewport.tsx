import React, { useEffect, useImperativeHandle, useRef, useState } from 'react';
import { translate, type Lang, type UiKey } from '../i18n';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import type {
  CameraPreset,
  Car3DConfig,
  CarModelSpec,
  DamagePin,
} from '../types/workshop';
import { formatEUR } from '../utils/workshopUtils';

export interface Car3DViewportHandle {
  setCameraPreset: (preset: CameraPreset) => void;
  focusOnPoint: (point: [number, number, number]) => void;
  captureSnapshot: () => string | null;
}

interface Car3DViewportProps {
  model: CarModelSpec;
  config: Car3DConfig;
  pins: DamagePin[];
  selectedPinId?: string | null;
  pinPlacementMode?: boolean;
  onSelectPin?: (pin: DamagePin) => void;
  onAddPinAt?: (position: [number, number, number]) => void;
  className?: string;
  lang?: Lang;
  currency?: string;
  exchangeRate?: number;
}

interface ProjectedPin {
  pin: DamagePin;
  x: number;
  y: number;
  visible: boolean;
}

// Calibrated for 32° telephoto automotive photography lens with full-vehicle studio framing
const CAMERA_PRESETS: Record<
  CameraPreset,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  exterior34: { pos: [6.4, 2.25, 6.6], target: [0, 0.72, 0] },
  front: { pos: [0, 1.45, 7.7], target: [0, 0.72, 0] },
  side: { pos: [8.1, 1.45, 0], target: [0, 0.72, 0] },
  rear: { pos: [-3.9, 1.95, -6.9], target: [0, 0.72, 0] },
  top: { pos: [0.01, 8.6, 0.5], target: [0, 0.45, 0] },
  chassis: { pos: [5.8, 0.95, 5.4], target: [0, 0.9, 0] },
};

// Shared GLTF + Draco + Meshopt loader & in-memory cache
const dracoLoader = new DRACOLoader();
dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/');
const gltfLoader = new GLTFLoader();
gltfLoader.setDRACOLoader(dracoLoader);
gltfLoader.setMeshoptDecoder(MeshoptDecoder);

const normalizedModelCache = new Map<string, THREE.Group>();
const preloadInFlight = new Set<string>();

/** Warm the shared GLB cache on hover/focus intent so selecting the model
 * mounts instantly instead of showing the loading overlay. */
export function preloadCarGlb(url: string): void {
  if (!url || normalizedModelCache.has(url) || preloadInFlight.has(url)) return;
  if (!/^https?:|^data:|^blob:/.test(url)) return;
  preloadInFlight.add(url);
  gltfLoader.load(
    url,
    (gltf) => {
      normalizedModelCache.set(url, gltf.scene);
      preloadInFlight.delete(url);
    },
    undefined,
    () => {
      preloadInFlight.delete(url);
    }
  );
}

function normalizeLoadedModel(rawScene: THREE.Group, maxAnisotropy: number): THREE.Group {
  const wrapper = new THREE.Group();
  const clone = rawScene.clone(true);

  const toRemove: THREE.Object3D[] = [];
  const meshEntries: { mesh: THREE.Mesh; box: THREE.Box3; span: number; height: number }[] = [];

  clone.updateMatrixWorld(true);
  clone.traverse((child) => {
    if ((child as THREE.Camera).isCamera || (child as THREE.Light).isLight) {
      toRemove.push(child);
      return;
    }
    if ((child as THREE.Mesh).isMesh) {
      const mesh = child as THREE.Mesh;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;

      const enhanceMat = (m: THREE.Material) => {
        const cm = m.clone();
        cm.side = THREE.DoubleSide;
        const std = cm as THREE.MeshStandardMaterial;
        if (std.map) std.map.anisotropy = maxAnisotropy;
        if (std.normalMap) std.normalMap.anisotropy = maxAnisotropy;
        if (std.roughnessMap) std.roughnessMap.anisotropy = maxAnisotropy;
        if (std.metalnessMap) std.metalnessMap.anisotropy = maxAnisotropy;
        return cm;
      };

      if (Array.isArray(mesh.material)) {
        mesh.material = mesh.material.map(enhanceMat);
      } else if (mesh.material) {
        mesh.material = enhanceMat(mesh.material);
      }

      if (mesh.geometry) {
        mesh.geometry.computeBoundingBox();
        if (mesh.geometry.boundingBox && !mesh.geometry.boundingBox.isEmpty()) {
          const b = mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld);
          const s = new THREE.Vector3();
          b.getSize(s);
          if (Number.isFinite(s.x) && Number.isFinite(s.y) && Number.isFinite(s.z)) {
            const span = Math.max(s.x, s.z);
            meshEntries.push({ mesh, box: b, span, height: s.y });
          }
        }
      }
    }
  });
  toRemove.forEach((o) => o.parent?.remove(o));

  // Hide giant floor/backdrop planes bundled in some Sketchfab GLBs
  if (meshEntries.length >= 4) {
    const sortedSpans = meshEntries.map((e) => e.span).sort((a, b) => a - b);
    const p75 = sortedSpans[Math.floor(sortedSpans.length * 0.75)] || 1;
    meshEntries.forEach((entry) => {
      const isFlatBackdrop = entry.span > p75 * 3.5 && entry.height < entry.span * 0.06;
      if (isFlatBackdrop) {
        entry.mesh.visible = false;
      }
    });
  }

  // Compute clean bounding box strictly from visible car meshes
  const box = new THREE.Box3();
  meshEntries.forEach((entry) => {
    if (entry.mesh.visible) {
      box.union(entry.box);
    }
  });
  if (box.isEmpty()) {
    box.setFromObject(clone);
  }

  const size = new THREE.Vector3();
  box.getSize(size);

  // Align longest horizontal axis along Z (front-to-back)
  if (size.x > size.z * 1.12) {
    clone.rotation.y = Math.PI / 2;
    clone.updateMatrixWorld(true);
    box.makeEmpty();
    clone.traverse((child) => {
      if ((child as THREE.Mesh).isMesh && child.visible) {
        const mesh = child as THREE.Mesh;
        if (mesh.geometry?.boundingBox) {
          box.union(mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld));
        }
      }
    });
    box.getSize(size);
  }

  // Scale uniformly so car length is ~4.55 meters
  const maxHorizontal = Math.max(size.x, size.z, 0.001);
  const scale = 4.55 / maxHorizontal;
  clone.scale.setScalar(scale);

  // Recompute box after scale & center X/Z at 0, ground bottom at Y=0
  clone.updateMatrixWorld(true);
  box.makeEmpty();
  clone.traverse((child) => {
    if ((child as THREE.Mesh).isMesh && child.visible) {
      const mesh = child as THREE.Mesh;
      if (mesh.geometry?.boundingBox) {
        box.union(mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld));
      }
    }
  });
  if (box.isEmpty()) box.setFromObject(clone);

  const center = new THREE.Vector3();
  box.getCenter(center);
  clone.position.set(-center.x, -box.min.y, -center.z);

  wrapper.add(clone);
  return wrapper;
}

function buildNeutralBlueprintSilhouette(model: CarModelSpec, config: Car3DConfig): THREE.Group {
  const group = new THREE.Group();
  const L = Math.max(3.6, Math.min(5.6, model.lengthMm / 1000));
  const W = Math.max(1.6, Math.min(2.2, model.widthMm / 1000));
  const H = Math.max(1.2, Math.min(2.4, model.heightMm / 1000));

  const clayMat = new THREE.MeshPhysicalMaterial({
    color: config.useOriginalPaint ? '#8A94A3' : config.bodyColor,
    roughness: 0.42,
    metalness: 0.2,
    clearcoat: 0.45,
    clearcoatRoughness: 0.18,
    wireframe: config.wireframeChassis,
  });

  const wireMat = new THREE.MeshBasicMaterial({
    color: '#60A5FA',
    wireframe: true,
    transparent: true,
    opacity: 0.16,
  });

  const lowerH = H * 0.44;
  const lowerGeo = new THREE.BoxGeometry(W * 0.94, lowerH, L);
  const lower = new THREE.Mesh(lowerGeo, clayMat);
  lower.position.y = 0.34 + lowerH / 2;
  lower.castShadow = true;
  lower.receiveShadow = true;
  group.add(lower);
  group.add(new THREE.Mesh(lowerGeo, wireMat).translateY(0.34 + lowerH / 2));

  const upperH = H - lowerH - 0.34;
  if (upperH > 0.2) {
    const upperGeo = new THREE.BoxGeometry(W * 0.8, upperH, L * 0.56);
    const upper = new THREE.Mesh(upperGeo, clayMat);
    upper.position.set(0, 0.34 + lowerH + upperH / 2, -L * 0.06);
    upper.castShadow = true;
    upper.receiveShadow = true;
    group.add(upper);
  }

  const wheelR = H > 1.65 ? 0.39 : 0.34;
  const wheelGeo = new THREE.CylinderGeometry(wheelR, wheelR, 0.24, 32);
  wheelGeo.rotateZ(Math.PI / 2);
  const tireMat = new THREE.MeshStandardMaterial({ color: '#181A1F', roughness: 0.88, metalness: 0.05 });
  const wz = L * 0.31;
  const wx = W * 0.46;
  [
    [-wx, wheelR, wz],
    [wx, wheelR, wz],
    [-wx, wheelR, -wz],
    [wx, wheelR, -wz],
  ].forEach(([x, y, z]) => {
    const w = new THREE.Mesh(wheelGeo, tireMat);
    w.position.set(x, y, z);
    w.castShadow = true;
    group.add(w);
  });

  return group;
}

function getPaintParams(finish: Car3DConfig['finish']) {
  switch (finish) {
    case 'gloss':
      return { metalness: 0.28, roughness: 0.12, clearcoat: 1.0, clearcoatRoughness: 0.04 };
    case 'metallic':
      return { metalness: 0.78, roughness: 0.2, clearcoat: 1.0, clearcoatRoughness: 0.06 };
    case 'satin':
      return { metalness: 0.48, roughness: 0.38, clearcoat: 0.28, clearcoatRoughness: 0.32 };
    case 'matte':
      return { metalness: 0.18, roughness: 0.76, clearcoat: 0.0, clearcoatRoughness: 0.7 };
    case 'chrome':
      return { metalness: 0.98, roughness: 0.06, clearcoat: 1.0, clearcoatRoughness: 0.03 };
  }
}

// Dual-layer realistic automotive contact AO shadow (soft outer aura + dark underbody + 4 wheel pockets)
function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 1024);

  // Layer 1: Wide soft ambient occlusion falloff
  const outer = ctx.createRadialGradient(256, 512, 60, 256, 512, 460);
  outer.addColorStop(0, 'rgba(0,0,0,0.72)');
  outer.addColorStop(0.5, 'rgba(0,0,0,0.34)');
  outer.addColorStop(0.82, 'rgba(0,0,0,0.08)');
  outer.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save();
  ctx.scale(0.55, 1.0);
  ctx.fillStyle = outer;
  ctx.fillRect(0, 0, 930, 1024);
  ctx.restore();

  // Layer 2: Tight dark core under the chassis
  ctx.save();
  ctx.filter = 'blur(26px)';
  ctx.fillStyle = 'rgba(0,0,0,0.82)';
  ctx.beginPath();
  ctx.roundRect(122, 175, 268, 674, 88);
  ctx.fill();
  ctx.restore();

  // Layer 3: 4 dark wheel contact pockets
  const wheelCoords = [
    [118, 285],
    [394, 285],
    [118, 740],
    [394, 740],
  ];
  ctx.save();
  ctx.filter = 'blur(14px)';
  ctx.fillStyle = 'rgba(0,0,0,0.92)';
  wheelCoords.forEach(([x, y]) => {
    ctx.beginPath();
    ctx.ellipse(x, y, 36, 74, 0, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

// Procedural micro-textured studio floor (subtle concrete/epoxy grain + radial studio vignette)
function createStudioFloorTextures(variant: 'showroom' | 'detailing-studio' | 'workshop') {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;

  const baseHex =
    variant === 'showroom' ? '#12151C' : variant === 'detailing-studio' ? '#101319' : '#181B22';
  cCtx.fillStyle = baseHex;
  cCtx.fillRect(0, 0, size, size);

  const baseRough =
    variant === 'detailing-studio' ? 42 : variant === 'showroom' ? 68 : 138;
  rCtx.fillStyle = `rgb(${baseRough},${baseRough},${baseRough})`;
  rCtx.fillRect(0, 0, size, size);

  // Subtle architectural concrete/epoxy micro-speckle
  for (let i = 0; i < 6500; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = Math.random() * 1.8 + 0.4;
    const alpha = Math.random() * 0.045;
    cCtx.fillStyle = Math.random() > 0.5 ? `rgba(255,255,255,${alpha})` : `rgba(0,0,0,${alpha * 1.6})`;
    cCtx.fillRect(x, y, r, r);

    const rv = Math.max(15, Math.min(240, baseRough + (Math.random() - 0.5) * 44));
    rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
    rCtx.fillRect(x, y, r * 2, r * 2);
  }

  // Subtle studio floor panel joints for detailing & workshop
  if (variant !== 'showroom') {
    cCtx.strokeStyle = variant === 'detailing-studio' ? 'rgba(255,255,255,0.035)' : 'rgba(255,255,255,0.03)';
    cCtx.lineWidth = 1;
    const step = 128;
    for (let p = 0; p <= size; p += step) {
      cCtx.beginPath();
      cCtx.moveTo(p, 0);
      cCtx.lineTo(p, size);
      cCtx.stroke();
      cCtx.beginPath();
      cCtx.moveTo(0, p);
      cCtx.lineTo(size, p);
      cCtx.stroke();
    }
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(6, 6);
  map.colorSpace = THREE.SRGBColorSpace;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(6, 6);

  return { map, roughnessMap };
}

// Photographic Automotive Light-Tunnel Studio Environment (creates realistic liquid car reflections)
function buildAutomotiveStudioEnv(): THREE.Scene {
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color('#090B10');

  // Dark studio floor absorber so lower body panels catch deep grounded contrast
  const darkFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 40),
    new THREE.MeshBasicMaterial({ color: '#06070A', side: THREE.DoubleSide })
  );
  darkFloor.rotation.x = -Math.PI / 2;
  darkFloor.position.y = -0.2;
  envScene.add(darkFloor);

  // Soft dark cyclorama wall dome
  const wallDome = new THREE.Mesh(
    new THREE.CylinderGeometry(18, 18, 12, 48, 1, true),
    new THREE.MeshBasicMaterial({ color: '#141822', side: THREE.BackSide })
  );
  wallDome.position.y = 5.5;
  envScene.add(wallDome);

  // Main overhead automotive softbox diffuser (wide central key strip)
  const mainOverhead = new THREE.Mesh(
    new THREE.PlaneGeometry(3.6, 13),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 2.65, 2.75), side: THREE.DoubleSide })
  );
  mainOverhead.rotation.x = Math.PI / 2;
  mainOverhead.position.set(0, 7.2, 0);
  envScene.add(mainOverhead);

  // Angled twin studio light-tunnel strips (creates iconic curved reflections down the doors & fenders)
  [-4.4, 4.4].forEach((x, idx) => {
    const stripColor =
      idx === 0
        ? new THREE.Color(2.1, 2.25, 2.55) // cool daylight rim
        : new THREE.Color(2.35, 2.22, 2.05); // warm tungsten rim
    const strip = new THREE.Mesh(
      new THREE.PlaneGeometry(1.55, 13.5),
      new THREE.MeshBasicMaterial({ color: stripColor, side: THREE.DoubleSide })
    );
    strip.position.set(x, 4.8, 0);
    strip.rotation.y = x > 0 ? -Math.PI / 2 : Math.PI / 2;
    strip.rotation.z = x > 0 ? -0.45 : 0.45;
    envScene.add(strip);
  });

  // Low horizon kicker strips (highlights wheel arches and lower rocker panels)
  [-8.5, 8.5].forEach((x) => {
    const kicker = new THREE.Mesh(
      new THREE.PlaneGeometry(12, 1.35),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(1.05, 1.12, 1.25), side: THREE.DoubleSide })
    );
    kicker.position.set(x, 1.65, 0);
    kicker.rotation.y = x > 0 ? -Math.PI / 2 : Math.PI / 2;
    envScene.add(kicker);
  });

  // Front & rear soft bounce cards (gives glass & windshield realistic reflections)
  [9.5, -9.5].forEach((z) => {
    const bounce = new THREE.Mesh(
      new THREE.PlaneGeometry(8.5, 2.4),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(1.3, 1.36, 1.48), side: THREE.DoubleSide })
    );
    bounce.position.set(0, 3.2, z);
    bounce.rotation.y = z > 0 ? Math.PI : 0;
    envScene.add(bounce);
  });

  return envScene;
}

const EXCLUDE_PAINT_REGEX =
  /glass|window|windshield|windscreen|tire|tyre|rubber|wheel|rim|brake|caliper|disc|rotor|light|lamp|headlight|taillight|interior|seat|dash|cockpit|leather|carpet|chrome|exhaust|grille|grid|vent|plastic|plate|license|logo|badge|emblem|mirror|carbon|underbody|floor|engine|frame|steering|screen/i;

const INCLUDE_PAINT_REGEX =
  /paint|body|carpaint|car_paint|exterior|shell|coat|hood|bonnet|door|fender|bumper|roof|trunk|spoiler|primary|color|varnish|lacquer|albedo|main/i;

const GLASS_REGEX = /glass|window|windshield|windscreen|vitre/i;
const CALIPER_REGEX = /caliper|brake_pad|pinza/i;
const RIM_REGEX = /rim|alloy|wheel_metal|spoke|llanta/i;
const TIRE_REGEX = /tire|tyre|rubber|neumatico/i;

function applyLiveMaterialsToGLB(root: THREE.Group, config: Car3DConfig) {
  const paintParams = getPaintParams(config.finish);
  const targetColor = new THREE.Color(config.bodyColor);
  const caliperColor = new THREE.Color(config.caliperColor);
  const wheelColor = new THREE.Color(config.wheelColor);

  const namedPaintMeshes: THREE.Mesh[] = [];
  let fallbackMesh: THREE.Mesh | null = null;
  let fallbackVerts = 0;

  root.traverse((obj) => {
    if (!(obj as THREE.Mesh).isMesh) return;
    const mesh = obj as THREE.Mesh;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    const meshName = mesh.name || '';

    mats.forEach((mat) => {
      if (!mat) return;
      const matName = mat.name || '';
      const combined = `${meshName} ${matName}`;

      if (!mat.userData.__origSaved) {
        const std = mat as THREE.MeshStandardMaterial;
        mat.userData.__origSaved = true;
        mat.userData.__origColor = std.color ? std.color.clone() : null;
        mat.userData.__origRoughness = std.roughness;
        mat.userData.__origMetalness = std.metalness;
        mat.userData.__origOpacity = std.opacity;
        mat.userData.__origTransparent = std.transparent;
        mat.userData.__origWireframe = std.wireframe;
      }

      const stdMat = mat as THREE.MeshStandardMaterial;
      stdMat.wireframe = config.wireframeChassis;
      if ('envMapIntensity' in stdMat) {
        stdMat.envMapIntensity = TIRE_REGEX.test(combined) ? 0.55 : 1.45;
      }

      // Keep tires realistically matte rubber (prevents toy-like shiny tires)
      if (TIRE_REGEX.test(combined) && typeof stdMat.roughness === 'number') {
        stdMat.roughness = Math.max(stdMat.roughness, 0.82);
        stdMat.metalness = Math.min(stdMat.metalness ?? 0.05, 0.08);
      }

      // Glass tinting
      if (GLASS_REGEX.test(combined) && stdMat.transparent) {
        stdMat.opacity = Math.min(0.95, Math.max(0.25, config.windowTint));
        stdMat.roughness = 0.05;
        stdMat.metalness = 0.15;
        stdMat.needsUpdate = true;
      }

      // Brake calipers
      if (CALIPER_REGEX.test(combined) && stdMat.color) {
        stdMat.color.copy(caliperColor);
        stdMat.needsUpdate = true;
      }

      // Wheel rims (when custom paint active)
      if (
        !config.useOriginalPaint &&
        RIM_REGEX.test(combined) &&
        !TIRE_REGEX.test(combined) &&
        stdMat.color
      ) {
        stdMat.color.copy(wheelColor);
        stdMat.needsUpdate = true;
      }

      // Detect body paint candidates
      if (!EXCLUDE_PAINT_REGEX.test(combined)) {
        if (INCLUDE_PAINT_REGEX.test(combined)) {
          namedPaintMeshes.push(mesh);
        } else if (!stdMat.transparent && mesh.geometry?.attributes?.position) {
          const verts = mesh.geometry.attributes.position.count;
          if (verts > fallbackVerts) {
            fallbackVerts = verts;
            fallbackMesh = mesh;
          }
        }
      }
    });
  });

  const paintTargets =
    namedPaintMeshes.length > 0 ? namedPaintMeshes : fallbackMesh ? [fallbackMesh] : [];

  paintTargets.forEach((mesh) => {
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    mats.forEach((mat) => {
      const std = mat as THREE.MeshPhysicalMaterial;
      if (!std || !std.color) return;
      if (config.useOriginalPaint) {
        if (std.userData.__origColor) std.color.copy(std.userData.__origColor);
        if (std.userData.__origRoughness !== undefined) {
          std.roughness = Math.min(std.userData.__origRoughness, 0.24);
        }
        if (std.userData.__origMetalness !== undefined) std.metalness = std.userData.__origMetalness;
        if ('clearcoat' in std) {
          std.clearcoat = 0.85;
          std.clearcoatRoughness = 0.08;
        }
        std.envMapIntensity = 1.65;
      } else {
        std.color.copy(targetColor);
        std.metalness = paintParams.metalness;
        std.roughness = paintParams.roughness;
        std.envMapIntensity = 1.7;
        if ('clearcoat' in std) {
          std.clearcoat = paintParams.clearcoat;
          std.clearcoatRoughness = paintParams.clearcoatRoughness;
        }
      }
      std.needsUpdate = true;
    });
  });
}

// Reusable hydraulic lift with animatable carriage group (zero rebuilds during lift slide!)
interface HydraulicLiftRig {
  group: THREE.Group;
  carriageGroup: THREE.Group;
}

function buildHydraulicLiftRig(): HydraulicLiftRig {
  const group = new THREE.Group();
  const carriageGroup = new THREE.Group();

  const postMat = new THREE.MeshStandardMaterial({ color: '#1F242D', metalness: 0.72, roughness: 0.34 });
  const accentMat = new THREE.MeshStandardMaterial({ color: '#3B82F6', metalness: 0.5, roughness: 0.32 });
  const armMat = new THREE.MeshStandardMaterial({ color: '#323846', metalness: 0.78, roughness: 0.28 });

  [-1.62, 1.62].forEach((x) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.75, 0.24), postMat);
    post.position.set(x, 1.375, -0.1);
    post.castShadow = true;
    post.receiveShadow = true;
    group.add(post);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.16, 0.25), accentMat);
    stripe.position.set(x, 2.42, -0.1);
    group.add(stripe);

    const base = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.04, 0.56), postMat);
    base.position.set(x, 0.02, -0.1);
    base.receiveShadow = true;
    group.add(base);

    const carriage = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.34, 0.3), accentMat);
    carriage.position.set(x * 0.94, 0.14, -0.1);
    carriage.castShadow = true;
    carriageGroup.add(carriage);

    [-0.95, 0.95].forEach((zOff) => {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.06, 0.1), armMat);
      arm.position.set(x * 0.62, 0.08, zOff * 0.72);
      arm.rotation.y = (x > 0 ? 1 : -1) * (zOff > 0 ? 0.52 : -0.52);
      arm.castShadow = true;
      carriageGroup.add(arm);
    });
  });

  const topBar = new THREE.Mesh(new THREE.BoxGeometry(3.42, 0.11, 0.16), postMat);
  topBar.position.set(0, 2.72, -0.1);
  group.add(topBar);

  group.add(carriageGroup);
  return { group, carriageGroup };
}

function disposeObject3D(root: THREE.Object3D) {
  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const mesh = obj as THREE.Mesh;
      if (Array.isArray(mesh.material)) {
        mesh.material.forEach((m) => m.dispose());
      } else if (mesh.material) {
        mesh.material.dispose();
      }
    }
  });
}

export const Car3DViewport = React.forwardRef<Car3DViewportHandle, Car3DViewportProps>(
  (
    {
      model,
      config,
      pins,
      selectedPinId,
      pinPlacementMode = false,
      onSelectPin,
      onAddPinAt,
      className = '',
      lang = 'es',
      currency = 'EUR',
      exchangeRate = 1,
    },
    ref
  ) => {
    const t = (k: UiKey) => translate(lang, k);
    const containerRef = useRef<HTMLDivElement>(null);
    const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
    const sceneRef = useRef<THREE.Scene | null>(null);
    const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
    const controlsRef = useRef<OrbitControls | null>(null);
    const carHolderRef = useRef<THREE.Group | null>(null);
    const loadedCarRef = useRef<THREE.Group | null>(null);
    const liftRigRef = useRef<HydraulicLiftRig | null>(null);
    const envGroupRef = useRef<THREE.Group | null>(null);
    const pinMeshesRef = useRef<THREE.Group | null>(null);
    const keyLightRef = useRef<THREE.DirectionalLight | null>(null);
    const rimLightRef = useRef<THREE.DirectionalLight | null>(null);
    const underLightRef = useRef<THREE.PointLight | null>(null);
    const contactShadowRef = useRef<THREE.Mesh | null>(null);
    const currentLiftRef = useRef<number>(config.liftHeight);
    const entranceProgressRef = useRef<number>(1);
    const maxAnisotropyRef = useRef<number>(4);

    const targetCamPosRef = useRef<THREE.Vector3 | null>(null);
    const targetLookAtRef = useRef<THREE.Vector3 | null>(null);
    const pinsRef = useRef<DamagePin[]>(pins);
    const configRef = useRef<Car3DConfig>(config);
    const forcePinProjectRef = useRef<boolean>(true);
    // Frame-skip bookkeeping: render only when something actually changed.
    const needsRenderRef = useRef<boolean>(true);
    const interactingRef = useRef<boolean>(false);
    const forceShadowRef = useRef<boolean>(true);
    const paintRafRef = useRef<number | null>(null);

    const [projectedPins, setProjectedPins] = useState<ProjectedPin[]>([]);
    const [loadingPct, setLoadingPct] = useState<number | null>(null);
    const [loadError, setLoadError] = useState<string | null>(null);

    pinsRef.current = pins;
    configRef.current = config;

    useEffect(() => {
      forcePinProjectRef.current = true;
      needsRenderRef.current = true;
    }, [pins]);

    useImperativeHandle(ref, () => ({
      setCameraPreset(preset: CameraPreset) {
        const p = CAMERA_PRESETS[preset];
        // Reduced motion: jump straight to the preset, no camera glide.
        if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
          cameraRef.current?.position.set(...p.pos);
          controlsRef.current?.target.set(...p.target);
          targetCamPosRef.current = null;
          targetLookAtRef.current = null;
          needsRenderRef.current = true;
          return;
        }
        targetCamPosRef.current = new THREE.Vector3(...p.pos);
        targetLookAtRef.current = new THREE.Vector3(...p.target);
      },
      focusOnPoint(point: [number, number, number]) {
        const liftY = configRef.current.liftHeight;
        const target = new THREE.Vector3(point[0], point[1] + liftY, point[2]);
        const dir = new THREE.Vector3(point[0] >= 0 ? 1.9 : -1.9, 0.85, point[2] >= 0 ? 2.1 : -2.1);
        if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
          cameraRef.current?.position.copy(target.clone().add(dir));
          controlsRef.current?.target.copy(target);
          targetCamPosRef.current = null;
          targetLookAtRef.current = null;
          needsRenderRef.current = true;
          return;
        }
        targetLookAtRef.current = target;
        targetCamPosRef.current = target.clone().add(dir);
      },
      captureSnapshot() {
        if (!rendererRef.current || !sceneRef.current || !cameraRef.current) return null;
        rendererRef.current.render(sceneRef.current, cameraRef.current);
        return rendererRef.current.domElement.toDataURL('image/png');
      },
    }));

    // Initialize Three.js WebGL Studio once
    useEffect(() => {
      const container = containerRef.current;
      if (!container) return;

      const scene = new THREE.Scene();
      scene.background = new THREE.Color('#0B0E14');
      sceneRef.current = scene;

      const width = container.clientWidth || 640;
      const height = container.clientHeight || 360;

      // 32° telephoto photography lens for authentic automotive proportions
      const camera = new THREE.PerspectiveCamera(32, width / height, 0.1, 100);
      camera.position.set(...CAMERA_PRESETS.exterior34.pos);
      cameraRef.current = camera;

      const renderer = new THREE.WebGLRenderer({
        antialias: true,
        preserveDrawingBuffer: true,
        powerPreference: 'high-performance',
      });
      renderer.setSize(width, height);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      // Shadow map re-renders only on demand (lift/entrance/env changes):
      // the car+light rig is static between those, so per-frame 2048² shadow
      // passes are pure waste.
      renderer.shadowMap.autoUpdate = false;
      renderer.shadowMap.needsUpdate = true;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.18;
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      maxAnisotropyRef.current = Math.min(8, renderer.capabilities.getMaxAnisotropy());

      container.innerHTML = '';
      container.appendChild(renderer.domElement);
      rendererRef.current = renderer;

      // Photographic Automotive Light-Tunnel PMREM Environment
      const pmrem = new THREE.PMREMGenerator(renderer);
      pmrem.compileEquirectangularShader();
      const studioEnvScene = buildAutomotiveStudioEnv();
      const envTex = pmrem.fromScene(studioEnvScene, 0.022).texture;
      scene.environment = envTex;
      pmrem.dispose();

      // Calibrated 4-Point Automotive Studio Lighting Rig
      const hemi = new THREE.HemisphereLight('#DCE9FF', '#12151E', 0.65);
      scene.add(hemi);

      const keyLight = new THREE.DirectionalLight('#FFF9F2', 2.75);
      keyLight.position.set(5.5, 8.5, 5.2);
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(2048, 2048);
      keyLight.shadow.camera.near = 1.5;
      keyLight.shadow.camera.far = 22;
      keyLight.shadow.camera.left = -3.8;
      keyLight.shadow.camera.right = 3.8;
      keyLight.shadow.camera.top = 3.8;
      keyLight.shadow.camera.bottom = -3.8;
      keyLight.shadow.bias = -0.0002;
      keyLight.shadow.normalBias = 0.022;
      scene.add(keyLight);
      keyLightRef.current = keyLight;

      const fillLight = new THREE.DirectionalLight('#BBD5FF', 1.05);
      fillLight.position.set(-6.5, 4.5, 3.5);
      scene.add(fillLight);

      // Silhouette rim backlight (carves out dark paint edges cleanly)
      const rimLight = new THREE.DirectionalLight('#E3EEFF', 1.5);
      rimLight.position.set(-3.5, 4.8, -7.0);
      scene.add(rimLight);
      rimLightRef.current = rimLight;

      const underLight = new THREE.PointLight('#EBF4FF', 0, 7);
      underLight.position.set(0, 0.4, 0);
      scene.add(underLight);
      underLightRef.current = underLight;

      // Grounded Dual-Layer Contact AO Shadow under the car
      const shadowTex = createContactShadowTexture();
      const shadowPlane = new THREE.Mesh(
        new THREE.PlaneGeometry(2.75, 5.5),
        new THREE.MeshBasicMaterial({
          map: shadowTex,
          transparent: true,
          opacity: 0.85,
          depthWrite: false,
        })
      );
      shadowPlane.rotation.x = -Math.PI / 2;
      shadowPlane.position.y = 0.006;
      scene.add(shadowPlane);
      contactShadowRef.current = shadowPlane;

      // Silky damped OrbitControls
      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.055;
      // Zoom toward the cursor (feels precise at any panel size) and keep
      // panning on the ground plane instead of drifting into space.
      controls.zoomToCursor = true;
      controls.screenSpacePanning = false;
      controls.rotateSpeed = 0.72;
      controls.zoomSpeed = 0.85;
      controls.panSpeed = 0.65;
      controls.enablePan = true;
      controls.minDistance = 2.8;
      controls.maxDistance = 15.5;
      controls.maxPolarAngle = Math.PI / 2 - 0.025;
      controls.target.set(...CAMERA_PRESETS.exterior34.target);
      controlsRef.current = controls;

      const onControlStart = () => {
        targetCamPosRef.current = null;
        targetLookAtRef.current = null;
        interactingRef.current = true;
        needsRenderRef.current = true;
      };
      const onControlEnd = () => {
        interactingRef.current = false;
        needsRenderRef.current = true;
      };
      controls.addEventListener('start', onControlStart);
      controls.addEventListener('end', onControlEnd);

      const envGroup = new THREE.Group();
      scene.add(envGroup);
      envGroupRef.current = envGroup;

      const liftRig = buildHydraulicLiftRig();
      liftRig.group.visible = false;
      scene.add(liftRig.group);
      liftRigRef.current = liftRig;

      const carHolder = new THREE.Group();
      scene.add(carHolder);
      carHolderRef.current = carHolder;

      const pinMeshes = new THREE.Group();
      scene.add(pinMeshes);
      pinMeshesRef.current = pinMeshes;

      const resizeObserver = new ResizeObserver(() => {
        if (!container || !rendererRef.current || !cameraRef.current) return;
        const w = container.clientWidth;
        const h = container.clientHeight;
        if (w > 0 && h > 0) {
          cameraRef.current.aspect = w / h;
          cameraRef.current.updateProjectionMatrix();
          rendererRef.current.setSize(w, h);
          forcePinProjectRef.current = true;
          needsRenderRef.current = true;
          forceShadowRef.current = true;
        }
      });
      resizeObserver.observe(container);

      let rafId = 0;
      let lastTime = performance.now();
      let lastCamHash = '';
      let lastRenderedHash = '';
      let lastPreset = '';
      let isVisible = true;
      // Adaptive resolution: step pixelRatio down when frames run long,
      // back up when there is headroom (checked every 2 s, EMA-smoothed).
      const maxPixelRatio = Math.min(window.devicePixelRatio || 1, 2);
      let pixelRatio = maxPixelRatio;
      let emaMs = 16.7;
      let prevFrameNow = performance.now();
      let lastAdaptAt = performance.now();
      // Display-refresh detection (rAF deltas over the first ~40 valid
      // vsync intervals, snapped to common panel rates). The adaptive
      // resolution below then targets THIS panel's frame budget instead of
      // a fixed 60 Hz assumption — e.g. a 300 Hz panel gets ~3.3 ms.
      let refreshHz = 60;
      let hzSamples = 0;
      let hzAccum = 0;
      let hzLocked = false;
      container.dataset.renderScale = pixelRatio.toFixed(2);
      const visObserver = new IntersectionObserver(
        ([entry]) => {
          isVisible = entry.isIntersecting;
          if (isVisible) needsRenderRef.current = true;
        },
        { threshold: 0.05 }
      );
      visObserver.observe(container);
      const projVec = new THREE.Vector3();

      const animate = (now: number) => {
        rafId = requestAnimationFrame(animate);
        if (document.hidden) {
          lastTime = now;
          return;
        }

        // Delta-time independent smoothing (consistent at 60Hz, 120Hz, 144Hz)
        const rawMs = now - prevFrameNow;
        prevFrameNow = now;
        if (rawMs > 0 && rawMs < 500) emaMs = emaMs * 0.95 + rawMs * 0.05;
        if (!hzLocked && rawMs >= 2 && rawMs <= 20) {
          hzAccum += rawMs;
          hzSamples++;
          if (hzSamples >= 40) {
            const measured = 1000 / (hzAccum / hzSamples);
            const common = [60, 75, 90, 100, 120, 144, 165, 180, 200, 240, 300, 360, 480];
            refreshHz = common.reduce(
              (best, c) => (Math.abs(c - measured) < Math.abs(best - measured) ? c : best),
              60
            );
            hzLocked = true;
            emaMs = 1000 / refreshHz;
            lastAdaptAt = now;
            container.dataset.refreshHz = String(refreshHz);
          }
        }
        if (now - lastAdaptAt > 2000) {
          lastAdaptAt = now;
          container.dataset.frameMs = emaMs.toFixed(1);
          const w0 = container.clientWidth;
          const h0 = container.clientHeight;
          const budgetMs = 1000 / refreshHz;
          // On fast panels allow true dynamic resolution below 1.0 (the
          // canvas upscales in CSS) — the only way a mid GPU can hold a
          // 3.3 ms budget at 2K. On 60 Hz panels keep the 1.0 floor for
          // crispness, since the budget there is easy to meet natively.
          const floorPR = refreshHz >= 120 ? 0.6 : 1;
          if (emaMs > budgetMs * 1.5 + 1 && pixelRatio > floorPR && w0 > 0 && h0 > 0) {
            pixelRatio = Math.max(floorPR, pixelRatio * 0.85);
            renderer.setPixelRatio(pixelRatio);
            renderer.setSize(w0, h0);
            container.dataset.renderScale = pixelRatio.toFixed(2);
            // Once resolution is already low, shrink the (expensive) shadow
            // map too: 2048² → 1024² roughly quarters that pass cost.
            const shadow = keyLightRef.current?.shadow;
            if (shadow && pixelRatio <= 1.25 && shadow.mapSize.x > 1024) {
              shadow.mapSize.set(1024, 1024);
              shadow.map?.dispose();
              shadow.map = null;
              forceShadowRef.current = true;
            }
            needsRenderRef.current = true;
            emaMs = budgetMs;
          } else if (emaMs < budgetMs * 0.85 && pixelRatio < maxPixelRatio && w0 > 0 && h0 > 0) {
            pixelRatio = Math.min(maxPixelRatio, pixelRatio * 1.12);
            renderer.setPixelRatio(pixelRatio);
            renderer.setSize(w0, h0);
            container.dataset.renderScale = pixelRatio.toFixed(2);
            needsRenderRef.current = true;
            emaMs = budgetMs;
          }
        }
        const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
        lastTime = now;
        const liftDamp = 1 - Math.exp(-8.5 * dt);
        const camDamp = 1 - Math.exp(-7.2 * dt);

        // Smooth hydraulic lift height & in-place carriage animation (zero GC rebuilds!)
        const targetLift = configRef.current.liftHeight;
        currentLiftRef.current += (targetLift - currentLiftRef.current) * liftDamp;

        // Subtle entrance settle when switching cars
        if (entranceProgressRef.current < 1) {
          entranceProgressRef.current = Math.min(1, entranceProgressRef.current + dt * 3.4);
        }
        const settleEase = 1 - Math.pow(1 - entranceProgressRef.current, 3);
        const entranceDrop = (1 - settleEase) * 0.08;

        if (loadedCarRef.current) {
          loadedCarRef.current.position.y =
            currentLiftRef.current + configRef.current.rideHeight + entranceDrop;
        }

        if (liftRigRef.current) {
          const showLift =
            currentLiftRef.current > 0.015 || configRef.current.environment === 'workshop';
          liftRigRef.current.group.visible = showLift;
          if (showLift) {
            liftRigRef.current.carriageGroup.position.y = currentLiftRef.current;
          }
        }

        if (contactShadowRef.current) {
          const shadowMat = contactShadowRef.current.material as THREE.MeshBasicMaterial;
          shadowMat.opacity = Math.max(0.14, 0.85 - currentLiftRef.current * 0.58);
          const s = 1 + currentLiftRef.current * 0.24;
          contactShadowRef.current.scale.set(s, s, 1);
        }

        if (underLightRef.current) {
          const targetUnder = currentLiftRef.current > 0.12 ? 2.6 : 0;
          underLightRef.current.intensity +=
            (targetUnder - underLightRef.current.intensity) * liftDamp;
        }

        const liftMoving = Math.abs(targetLift - currentLiftRef.current) > 0.0004;
        if (liftMoving || entranceProgressRef.current < 1 || forceShadowRef.current) {
          renderer.shadowMap.needsUpdate = true;
          forceShadowRef.current = false;
        }

        if (keyLightRef.current && rimLightRef.current) {
          const preset = configRef.current.lightingPreset ?? 'daylight';
          if (preset !== lastPreset) {
            lastPreset = preset;
            needsRenderRef.current = true;
            if (preset === 'swirls') {
              keyLightRef.current.color.set('#EFF6FF');
              keyLightRef.current.intensity = 3.35;
              rimLightRef.current.intensity = 1.9;
            } else if (preset === 'warm-showroom') {
              keyLightRef.current.color.set('#FFE8CE');
              keyLightRef.current.intensity = 2.65;
              rimLightRef.current.intensity = 1.35;
            } else {
              keyLightRef.current.color.set('#FFF9F2');
              keyLightRef.current.intensity = 2.75;
              rimLightRef.current.intensity = 1.5;
            }
          }
        }

        // Smooth camera preset glide
        if (targetCamPosRef.current && targetLookAtRef.current) {
          camera.position.lerp(targetCamPosRef.current, camDamp);
          controls.target.lerp(targetLookAtRef.current, camDamp);
          if (
            camera.position.distanceTo(targetCamPosRef.current) < 0.02 &&
            controls.target.distanceTo(targetLookAtRef.current) < 0.02
          ) {
            targetCamPosRef.current = null;
            targetLookAtRef.current = null;
          }
        }

        controls.autoRotate = configRef.current.autoRotate;
        controls.autoRotateSpeed = 0.85;
        // Frame-rate-independent damping: OrbitControls applies its factor
        // per update, so scale it to match a 60 Hz reference at any refresh.
        controls.dampingFactor = 1 - Math.pow(1 - 0.055, dt * 60);
        controls.update();

        // Idle-skip: when the camera, lift and entrance have all settled and
        // nothing requested a render, keep the last frame instead of
        // re-rendering an identical scene at full refresh rate.
        const settled =
          entranceProgressRef.current >= 1 &&
          !liftMoving &&
          !targetCamPosRef.current &&
          !configRef.current.autoRotate &&
          !interactingRef.current;
        const renderHash = `${Math.round(camera.position.x * 500)},${Math.round(camera.position.y * 500)},${Math.round(camera.position.z * 500)},${Math.round(controls.target.x * 500)},${Math.round(controls.target.y * 500)},${Math.round(currentLiftRef.current * 500)},${Math.round(configRef.current.rideHeight * 500)}`;
        if (
          isVisible &&
          (needsRenderRef.current || !settled || renderHash !== lastRenderedHash)
        ) {
          renderer.render(scene, camera);
          lastRenderedHash = renderHash;
          needsRenderRef.current = false;
        }

        // Only project pins & trigger React state if pins exist AND camera/lift actually moved
        if (pinsRef.current.length > 0 && container) {
          const camHash = `${camera.position.x.toFixed(3)},${camera.position.y.toFixed(3)},${camera.position.z.toFixed(3)},${controls.target.x.toFixed(3)},${controls.target.y.toFixed(3)},${currentLiftRef.current.toFixed(3)}`;
          if (forcePinProjectRef.current || camHash !== lastCamHash) {
            forcePinProjectRef.current = false;
            lastCamHash = camHash;
            const w = container.clientWidth;
            const h = container.clientHeight;
            const liftY = currentLiftRef.current;
            const nextProjected: ProjectedPin[] = pinsRef.current.map((pin) => {
              projVec.set(pin.position[0], pin.position[1] + liftY, pin.position[2]);
              projVec.project(camera);
              const visible =
                projVec.z < 1 &&
                projVec.x > -1.08 &&
                projVec.x < 1.08 &&
                projVec.y > -1.08 &&
                projVec.y < 1.08;
              return {
                pin,
                x: (projVec.x * 0.5 + 0.5) * w,
                y: (-projVec.y * 0.5 + 0.5) * h,
                visible,
              };
            });
            setProjectedPins(nextProjected);
          }
        } else if (forcePinProjectRef.current) {
          forcePinProjectRef.current = false;
          setProjectedPins([]);
        }
      };

      rafId = requestAnimationFrame(animate);

      return () => {
        cancelAnimationFrame(rafId);
        if (paintRafRef.current !== null) cancelAnimationFrame(paintRafRef.current);
        resizeObserver.disconnect();
        visObserver.disconnect();
        controls.removeEventListener('start', onControlStart);
        controls.removeEventListener('end', onControlEnd);
        controls.dispose();
        shadowTex.dispose();
        envTex.dispose();
        renderer.dispose();
      };
    }, []);

    // Rebuild photorealistic studio environment when environment preset changes
    useEffect(() => {
      const scene = sceneRef.current;
      const envGroup = envGroupRef.current;
      if (!scene || !envGroup) return;
      needsRenderRef.current = true;
      forceShadowRef.current = true;

      while (envGroup.children.length > 0) {
        const c = envGroup.children[0];
        disposeObject3D(c);
        envGroup.remove(c);
      }

      const { map, roughnessMap } = createStudioFloorTextures(config.environment);

      if (config.environment === 'showroom') {
        scene.background = new THREE.Color('#090C12');
        scene.fog = new THREE.FogExp2('#090C12', 0.045);

        // Seamless infinite studio floor
        const floor = new THREE.Mesh(
          new THREE.CircleGeometry(24, 64),
          new THREE.MeshStandardMaterial({
            map,
            roughnessMap,
            color: '#1A1F2B',
            roughness: 0.42,
            metalness: 0.22,
          })
        );
        floor.rotation.x = -Math.PI / 2;
        floor.receiveShadow = true;
        envGroup.add(floor);

        // Machined brushed-aluminum turntable platter
        const platter = new THREE.Mesh(
          new THREE.CylinderGeometry(2.86, 2.94, 0.028, 72),
          new THREE.MeshStandardMaterial({
            color: '#151923',
            roughness: 0.24,
            metalness: 0.55,
          })
        );
        platter.position.y = -0.012;
        platter.receiveShadow = true;
        envGroup.add(platter);

        // Crisp subtle studio rim ring (cool titanium-blue, zero orange)
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(2.85, 2.885, 72),
          new THREE.MeshBasicMaterial({
            color: '#60A5FA',
            transparent: true,
            opacity: 0.55,
            side: THREE.DoubleSide,
          })
        );
        ring.rotation.x = -Math.PI / 2;
        ring.position.y = 0.004;
        envGroup.add(ring);
      } else if (config.environment === 'detailing-studio') {
        scene.background = new THREE.Color('#080A0F');
        scene.fog = new THREE.FogExp2('#080A0F', 0.048);

        const floor = new THREE.Mesh(
          new THREE.PlaneGeometry(36, 36),
          new THREE.MeshStandardMaterial({
            map,
            roughnessMap,
            color: '#171C26',
            roughness: 0.24,
            metalness: 0.35,
          })
        );
        floor.rotation.x = -Math.PI / 2;
        floor.receiveShadow = true;
        envGroup.add(floor);

        // Sleek overhead detailing LED tunnel bars
        const ledMat = new THREE.MeshBasicMaterial({ color: '#F8FAFC' });
        const frameMat = new THREE.MeshStandardMaterial({
          color: '#1B1F29',
          roughness: 0.4,
          metalness: 0.6,
        });
        [-1.45, 0, 1.45].forEach((x) => {
          const bar = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.035, 5.6), ledMat);
          bar.position.set(x, 3.45, 0);
          envGroup.add(bar);
        });
        [-2.8, 2.8].forEach((z) => {
          const cross = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.04, 0.09), frameMat);
          cross.position.set(0, 3.47, z);
          envGroup.add(cross);
        });
      } else {
        scene.background = new THREE.Color('#0C0F16');
        scene.fog = new THREE.FogExp2('#0C0F16', 0.042);

        const floor = new THREE.Mesh(
          new THREE.PlaneGeometry(36, 36),
          new THREE.MeshStandardMaterial({
            map,
            roughnessMap,
            color: '#202531',
            roughness: 0.62,
            metalness: 0.14,
          })
        );
        floor.rotation.x = -Math.PI / 2;
        floor.receiveShadow = true;
        envGroup.add(floor);

        // Subtle architectural bay lines (muted slate-blue, clean)
        const lineMat = new THREE.MeshBasicMaterial({
          color: '#3B82F6',
          transparent: true,
          opacity: 0.42,
        });
        [-1.9, 1.9].forEach((x) => {
          const l = new THREE.Mesh(new THREE.PlaneGeometry(0.055, 6.2), lineMat);
          l.rotation.x = -Math.PI / 2;
          l.position.set(x, 0.004, 0);
          envGroup.add(l);
        });
      }

      return () => {
        map.dispose();
        roughnessMap.dispose();
      };
    }, [config.environment]);

    // Load Real GLB Model ONLY when hasExactGlb !== false; otherwise render honest scale silhouette
    useEffect(() => {
      const carHolder = carHolderRef.current;
      if (!carHolder) return;

      let cancelled = false;
      setLoadError(null);

      const clearCurrentCar = () => {
        while (carHolder.children.length > 0) {
          const prev = carHolder.children[0];
          disposeObject3D(prev);
          carHolder.remove(prev);
        }
      };

      if (model.hasExactGlb === false) {
        clearCurrentCar();
        const sil = buildNeutralBlueprintSilhouette(model, configRef.current);
        sil.position.y = configRef.current.liftHeight + configRef.current.rideHeight;
        carHolder.add(sil);
        loadedCarRef.current = sil;
        entranceProgressRef.current = 0;
        setLoadingPct(null);
        return () => {
          cancelled = true;
        };
      }

      const mountNormalized = (cachedGroup: THREE.Group) => {
        if (cancelled) return;
        const instance = normalizeLoadedModel(cachedGroup, maxAnisotropyRef.current);
        clearCurrentCar();
        instance.position.y = configRef.current.liftHeight + configRef.current.rideHeight;
        applyLiveMaterialsToGLB(instance, configRef.current);
        carHolder.add(instance);
        loadedCarRef.current = instance;
        entranceProgressRef.current = 0;
        setLoadingPct(null);
      };

      const cached = normalizedModelCache.get(model.glbUrl);
      if (cached) {
        mountNormalized(cached);
        return () => {
          cancelled = true;
        };
      }

      setLoadingPct(5);
      let lastEmittedPct = 5;
      gltfLoader.load(
        model.glbUrl,
        (gltf) => {
          if (cancelled) return;
          normalizedModelCache.set(model.glbUrl, gltf.scene);
          mountNormalized(gltf.scene);
        },
        (xhr) => {
          if (cancelled) return;
          if (xhr.total > 0) {
            // Throttle progress state updates: ≥2% steps only, otherwise each
            // network chunk re-renders the whole viewport subtree.
            const pct = Math.min(99, Math.round((xhr.loaded / xhr.total) * 100));
            if (Math.abs(pct - lastEmittedPct) >= 2) {
              lastEmittedPct = pct;
              setLoadingPct(pct);
            }
          }
        },
        (err) => {
          if (cancelled) return;
          console.error('Error loading GLB:', model.glbUrl, err);
          setLoadingPct(null);
          setLoadError(t('vp.loadError'));
        }
      );

      return () => {
        cancelled = true;
      };
    }, [model.id, model.glbUrl, model.hasExactGlb]);

    // Update live paint, finish, wheel/caliper & wireframe without re-downloading GLB or rebuilding lift!
    // Coalesce slider ticks: at most one full material pass per frame.
    useEffect(() => {
      needsRenderRef.current = true;
      forceShadowRef.current = true;
      if (paintRafRef.current !== null) cancelAnimationFrame(paintRafRef.current);
      paintRafRef.current = requestAnimationFrame(() => {
        paintRafRef.current = null;
        if (loadedCarRef.current) {
          applyLiveMaterialsToGLB(loadedCarRef.current, configRef.current);
        }
      });
    }, [
      config.bodyColor,
      config.useOriginalPaint,
      config.finish,
      config.wheelColor,
      config.caliperColor,
      config.windowTint,
      config.wireframeChassis,
    ]);

    // Rebuild 3D pin markers
    useEffect(() => {
      const pinGroup = pinMeshesRef.current;
      if (!pinGroup) return;
      needsRenderRef.current = true;
      while (pinGroup.children.length > 0) {
        const c = pinGroup.children[0];
        disposeObject3D(c);
        pinGroup.remove(c);
      }

      pins.forEach((pin) => {
        const color =
          pin.severity === 'critical' ? '#EF4444' : pin.severity === 'warn' ? '#F59E0B' : '#10B981';
        const sphere = new THREE.Mesh(
          new THREE.SphereGeometry(0.055, 16, 16),
          new THREE.MeshBasicMaterial({ color })
        );
        sphere.position.set(pin.position[0], pin.position[1] + config.liftHeight, pin.position[2]);
        pinGroup.add(sphere);
      });
      forcePinProjectRef.current = true;
    }, [pins, config.liftHeight]);

    // Click-to-place damage pin directly onto real GLB mesh
    const handleCanvasClick = (e: React.MouseEvent<HTMLDivElement>) => {
      if (
        !pinPlacementMode ||
        !onAddPinAt ||
        !containerRef.current ||
        !cameraRef.current ||
        !carHolderRef.current
      ) {
        return;
      }
      const rect = containerRef.current.getBoundingClientRect();
      const mouse = new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1
      );
      const raycaster = new THREE.Raycaster();
      raycaster.setFromCamera(mouse, cameraRef.current);
      const hits = raycaster.intersectObjects(carHolderRef.current.children, true);
      if (hits.length > 0) {
        const pt = hits[0].point;
        onAddPinAt([
          Number(pt.x.toFixed(2)),
          Number((pt.y - config.liftHeight).toFixed(2)),
          Number(pt.z.toFixed(2)),
        ]);
      }
    };

    // Keyboard orbit/zoom when the viewport has focus (arrow keys rotate,
    // +/- dolly). Direct spherical edits: instant, no glide needed.
    const handleViewportKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
      const cam = cameraRef.current;
      const ctl = controlsRef.current;
      if (!cam || !ctl) return;
      const sph = new THREE.Spherical().setFromVector3(cam.position.clone().sub(ctl.target));
      let handled = true;
      switch (e.key) {
        case 'ArrowLeft':
          sph.theta -= 0.15;
          break;
        case 'ArrowRight':
          sph.theta += 0.15;
          break;
        case 'ArrowUp':
          sph.phi = Math.max(0.15, sph.phi - 0.1);
          break;
        case 'ArrowDown':
          sph.phi = Math.min(Math.PI / 2 - 0.025, sph.phi + 0.1);
          break;
        case '+':
        case '=':
          sph.radius = Math.max(2.8, sph.radius * 0.9);
          break;
        case '-':
        case '_':
          sph.radius = Math.min(15.5, sph.radius * 1.1);
          break;
        default:
          handled = false;
      }
      if (!handled) return;
      e.preventDefault();
      targetCamPosRef.current = null;
      targetLookAtRef.current = null;
      cam.position.copy(ctl.target.clone().add(new THREE.Vector3().setFromSpherical(sph)));
      needsRenderRef.current = true;
    };

    return (
      <div
        tabIndex={0}
        role="region"
        aria-label={t('vp.viewAria')}
        onKeyDown={handleViewportKeyDown}
        className={`relative overflow-hidden select-none ${
          pinPlacementMode ? 'cursor-crosshair' : 'cursor-grab active:cursor-grabbing'
        } ${className}`}
        onClick={handleCanvasClick}
      >
        <div ref={containerRef} className="w-full h-full" />

        {/* Real GLB Loading Overlay */}
        {loadingPct !== null && (
          <div className="pointer-events-none absolute inset-0 bg-black/50 backdrop-blur-xs flex flex-col items-center justify-center gap-2.5 z-10">
            <div
              role="progressbar"
              aria-label={t('vp.loading')}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={loadingPct}
              className="w-48 h-1.5 bg-white/15 rounded-full overflow-hidden"
            >
              <div
                className="h-full transition-all duration-150"
                style={{ width: `${loadingPct}%`, backgroundColor: 'var(--accent)' }}
              />
            </div>
            <div className="text-[11px] font-medium text-white/90" aria-live="polite">
              Cargando modelo 3D real ({model.brandName} {model.modelName}) · {loadingPct}%
            </div>
          </div>
        )}

        {loadError && (
          <div className="absolute inset-0 bg-black/70 flex items-center justify-center p-4 z-10">
            <div className="bento-tile p-4 max-w-xs text-center text-xs text-[var(--ink-primary)]">
              {loadError}
            </div>
          </div>
        )}

        {/* Honest Scale Silhouette Notice + 1-Click Sketchfab GLB Search */}
        {model.hasExactGlb === false && loadingPct === null && !loadError && (
          <div className="absolute bottom-14 left-1/2 -translate-x-1/2 bg-black/80 backdrop-blur-md text-white text-[11px] font-medium px-3.5 py-1.5 rounded-full shadow-lg whitespace-nowrap border border-white/15 flex items-center gap-2.5">
            <span>
              {t('vp.silhouette')} ({model.lengthMm}×{model.widthMm} mm) · {t('vp.noGlb')}
            </span>
            <a
              href={`https://sketchfab.com/search?q=${encodeURIComponent(`${model.brandName} ${model.modelName}`)}&type=models&features=downloadable`}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="accent-btn px-2.5 py-0.5 rounded-full text-[10px] font-bold"
            >
              {t('vp.searchGlb')} ↗
            </a>
          </div>
        )}

        {/* Projected 3D Damage / Inspection Pins */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          {projectedPins.map(({ pin, x, y, visible }) => {
            if (!visible) return null;
            const isSelected = selectedPinId === pin.id;
            const dotColor =
              pin.severity === 'critical'
                ? 'bg-red-500 ring-red-500/30'
                : pin.severity === 'warn'
                ? 'bg-amber-500 ring-amber-500/30'
                : 'bg-emerald-500 ring-emerald-500/30';

            return (
              <button
                key={pin.id}
                type="button"
                aria-label={`${t('vp.pinDamage')}: ${pin.label} · ${pin.area} · ${pin.severity === 'critical' ? t('vp.sevCritical') : pin.severity === 'warn' ? t('vp.sevWarn') : t('vp.sevOk')}${pin.extraCost > 0 ? ` · +${formatEUR(pin.extraCost, 0, lang, currency, exchangeRate)}` : ''}`}
                aria-pressed={isSelected}
                onClick={(ev) => {
                  ev.stopPropagation();
                  onSelectPin?.(pin);
                }}
                style={{
                  left: `${x}px`,
                  top: `${y}px`,
                  ...(isSelected
                    ? { backgroundColor: 'var(--accent)', color: 'var(--accent-ink)' }
                    : {}),
                }}
                className={`active:scale-95 pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium shadow-lg backdrop-blur-md transition-transform hover:scale-105 ${
                  isSelected
                    ? 'ring-2 ring-white/50'
                    : 'bg-[#0F1218]/90 text-[#F3F5F8] border border-white/15'
                }`}
              >
                <span className={`w-2 h-2 rounded-full ring-4 ${dotColor}`} />
                <span className="max-w-[130px] truncate" title={pin.label}>{pin.label}</span>
                {pin.extraCost > 0 && !pin.approvedByClient && (
                  <span
                    className="text-[10px] font-mono-num font-semibold"
                    style={{ color: isSelected ? 'var(--accent-ink)' : 'var(--accent)' }}
                  >
                    +{pin.extraCost}€
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {pinPlacementMode && (
          <div className="pointer-events-none accent-btn absolute top-3 left-1/2 -translate-x-1/2 text-xs font-medium px-3.5 py-1.5 rounded-full shadow-lg z-20">
            Haz clic sobre cualquier parte del coche 3D para marcar un punto de inspección
          </div>
        )}
      </div>
    );
  }
);

Car3DViewport.displayName = 'Car3DViewport';
