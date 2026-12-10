"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import * as THREE from "three";
import { CSS3DObject, CSS3DRenderer } from "three/addons/renderers/CSS3DRenderer.js";
import { buildClips } from "@/lib/mochi/clips";
import { buildMascot } from "@/lib/mochi/mascot";

type ControlKey = "forward" | "backward" | "left" | "right";
type ViewMode = "follow" | "first-person";

const ZONES = [
  {
    name: "Fase 1",
    detail: "Pulau Ceria",
    position: new THREE.Vector3(0, 0.45, 32),
    missionId: "fase-1-bahasa-inggris",
  },
  {
    name: "Fase 2",
    detail: "Kota Pengetahuan",
    position: new THREE.Vector3(-22, 0.45, 0),
    missionId: "fase-2-bahasa-inggris",
  },
  {
    name: "Fase 3",
    detail: "Ekspedisi Bumi",
    position: new THREE.Vector3(19, 0.45, -30),
    missionId: "fase-3-bahasa-inggris",
  },
] as const;

const ROUTE_POINTS = [
  new THREE.Vector3(0, 1.15, 42),
  new THREE.Vector3(0, 1.15, 32),
  new THREE.Vector3(-10, 1.15, 15),
  new THREE.Vector3(-22, 1.15, 0),
  new THREE.Vector3(-8, 1.15, -14),
  new THREE.Vector3(19, 1.15, -30),
] as const;

function createTexture(size: number, draw: (context: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("Canvas 2D tidak tersedia untuk tekstur peta.");
  }

  draw(context);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createTerrainTexture() {
  const texture = createTexture(512, (context) => {
    context.fillStyle = "#79bd86";
    context.fillRect(0, 0, 512, 512);
    for (let index = 0; index < 1400; index += 1) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const radius = 1 + Math.random() * 5;
      const shade = 110 + Math.floor(Math.random() * 70);
      context.fillStyle = `rgba(${shade - 25}, ${shade + 30}, ${shade - 18}, ${0.08 + Math.random() * 0.13})`;
      context.beginPath();
      context.arc(x, y, radius, 0, Math.PI * 2);
      context.fill();
    }
  });
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(8, 8);
  texture.anisotropy = 8;
  return texture;
}

function createPathTexture() {
  const texture = createTexture(256, (context) => {
    context.fillStyle = "#c19a61";
    context.fillRect(0, 0, 256, 256);
    for (let index = 0; index < 420; index += 1) {
      const shade = 120 + Math.floor(Math.random() * 80);
      context.fillStyle = `rgba(${shade + 35}, ${shade}, ${shade - 30}, 0.22)`;
      context.beginPath();
      context.arc(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 7, 0, Math.PI * 2);
      context.fill();
    }
  });
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(16, 2);
  texture.anisotropy = 8;
  return texture;
}

function createLabel(text: string, detail: string) {
  const element = document.createElement("div");
  element.className = "pov-zone-label";
  element.innerHTML = `<strong>${text}</strong><span>${detail}</span>`;
  const label = new CSS3DObject(element);
  label.scale.set(0.04, 0.04, 0.04);
  return label;
}

function createIsland(color: number) {
  const island = new THREE.Group();
  const rockMaterial = new THREE.MeshStandardMaterial({
    color: 0x657a68,
    roughness: 0.86,
    metalness: 0.04,
  });
  const soilMaterial = new THREE.MeshStandardMaterial({
    color,
    roughness: 0.78,
    metalness: 0.02,
  });
  const grassMaterial = new THREE.MeshStandardMaterial({
    color: 0xb7d98a,
    roughness: 0.92,
  });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 10.5, 1.25, 64), rockMaterial);
  base.position.y = 0.45;
  base.castShadow = true;
  base.receiveShadow = true;
  island.add(base);

  const surface = new THREE.Mesh(new THREE.CylinderGeometry(7.7, 8.2, 0.42, 64), soilMaterial);
  surface.position.y = 1.25;
  surface.receiveShadow = true;
  island.add(surface);

  const grass = new THREE.Mesh(new THREE.CylinderGeometry(7.35, 7.7, 0.18, 64), grassMaterial);
  grass.position.y = 1.55;
  grass.receiveShadow = true;
  island.add(grass);

  for (let index = 0; index < 18; index += 1) {
    const angle = (index / 18) * Math.PI * 2;
    const radius = 7.4 + (index % 3) * 0.35;
    const rock = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.34 + (index % 4) * 0.08, 0),
      rockMaterial,
    );
    rock.position.set(Math.cos(angle) * radius, 1.52, Math.sin(angle) * radius);
    rock.scale.set(1.35, 0.7, 1);
    rock.rotation.set(index * 0.2, angle, index * 0.14);
    rock.castShadow = true;
    island.add(rock);
  }

  return island;
}

function createTree() {
  const tree = new THREE.Group();
  const trunkMaterial = new THREE.MeshStandardMaterial({ color: 0x795239, roughness: 0.95 });
  const leafMaterial = new THREE.MeshStandardMaterial({ color: 0x3e9869, roughness: 0.82 });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 2.1, 10), trunkMaterial);
  trunk.position.y = 1.05;
  trunk.castShadow = true;
  tree.add(trunk);

  const foliage: Array<{
    position: [number, number, number];
    scale: [number, number, number];
  }> = [
    { position: [0, 2.15, 0], scale: [1.15, 1.25, 1.15] },
    { position: [-0.58, 1.85, 0.18], scale: [0.82, 0.92, 0.82] },
    { position: [0.55, 1.94, -0.12], scale: [0.88, 1, 0.88] },
  ];
  foliage.forEach(({ position, scale }) => {
    const leaves = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), leafMaterial);
    leaves.position.set(...position);
    leaves.scale.set(...scale);
    leaves.castShadow = true;
    tree.add(leaves);
  });

  return tree;
}

function createMochi() {
  const mascot = buildMascot();
  mascot.root.scale.setScalar(3.2);
  mascot.root.position.set(0, 0.2, 42);
  return mascot;
}

function terrainHeight(x: number, z: number) {
  return (
    -0.28 +
    Math.sin(x * 0.16) * 0.16 +
    Math.cos(z * 0.13) * 0.14 +
    Math.sin((x + z) * 0.08) * 0.12
  );
}

function groundHeight(x: number, z: number) {
  const islandTop = 2.05;
  const islandRadius = 8.6;
  const rampWidth = 2.4;
  const routeTop = 1.8;
  const routeWidth = 1.45;
  const routeRamp = 1.1;
  let height = terrainHeight(x, z);

  ZONES.forEach((zone) => {
    const distance = Math.hypot(x - zone.position.x, z - zone.position.z);
    if (distance < islandRadius) {
      const ramp = THREE.MathUtils.smoothstep(distance, islandRadius - rampWidth, islandRadius);
      height = THREE.MathUtils.lerp(islandTop, height, ramp);
    }
  });

  let routeDistance = Number.POSITIVE_INFINITY;
  for (let index = 0; index < ROUTE_POINTS.length - 1; index += 1) {
    const start = ROUTE_POINTS[index];
    const end = ROUTE_POINTS[index + 1];
    const dx = end.x - start.x;
    const dz = end.z - start.z;
    const lengthSquared = dx * dx + dz * dz;
    const t = lengthSquared === 0
      ? 0
      : THREE.MathUtils.clamp(((x - start.x) * dx + (z - start.z) * dz) / lengthSquared, 0, 1);
    const nearestX = start.x + dx * t;
    const nearestZ = start.z + dz * t;
    routeDistance = Math.min(routeDistance, Math.hypot(x - nearestX, z - nearestZ));
  }

  if (routeDistance < routeWidth + routeRamp) {
    const ramp = THREE.MathUtils.smoothstep(
      routeDistance,
      routeWidth,
      routeWidth + routeRamp,
    );
    height = THREE.MathUtils.lerp(routeTop, height, ramp);
  }

  return height;
}

export default function MochiPov() {
  const router = useRouter();
  const routerRef = useRef(router);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const controlsRef = useRef<Record<ControlKey, boolean>>({
    forward: false,
    backward: false,
    left: false,
    right: false,
  });
  const viewModeRef = useRef<ViewMode>("follow");
  const nearbyZoneRef = useRef<(typeof ZONES)[number] | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>("follow");
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const [nearbyZone, setNearbyZone] = useState<(typeof ZONES)[number] | null>(null);
  const [renderError, setRenderError] = useState<string | null>(null);

  useEffect(() => {
    viewModeRef.current = viewMode;
  }, [viewMode]);

  useEffect(() => {
    routerRef.current = router;
  }, [router]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }

    const context = canvas.getContext("webgl2") ?? canvas.getContext("webgl");
    if (!context) {
      setRenderError("WebGL tidak tersedia pada browser atau perangkat ini.");
      return;
    }

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xcfeee8);
    scene.fog = new THREE.Fog(0xcfeee8, 48, 105);

    const camera = new THREE.PerspectiveCamera(58, 1, 0.1, 180);
    const renderer = new THREE.WebGLRenderer({ canvas, context, antialias: true });
    const labelRenderer = new CSS3DRenderer();
    labelRenderer.domElement.className = "pov-label-layer";
    canvas.parentElement?.appendChild(labelRenderer.domElement);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;

    const hemiLight = new THREE.HemisphereLight(0xffffff, 0x6a9f91, 2.2);
    scene.add(hemiLight);

    const sun = new THREE.DirectionalLight(0xfff2c7, 3.1);
    sun.position.set(-18, 32, 22);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.left = -55;
    sun.shadow.camera.right = 55;
    sun.shadow.camera.top = 55;
    sun.shadow.camera.bottom = -55;
    scene.add(sun);

    const terrainTexture = createTerrainTexture();
    const terrain = new THREE.Mesh(
      new THREE.PlaneGeometry(112, 112, 96, 96),
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: terrainTexture,
        bumpMap: terrainTexture,
        bumpScale: 0.32,
        roughness: 0.88,
        metalness: 0.03,
      }),
    );
    terrain.rotation.x = -Math.PI / 2;
    terrain.position.y = -0.28;
    terrain.receiveShadow = true;
    const terrainPositions = terrain.geometry.attributes.position;
    for (let index = 0; index < terrainPositions.count; index += 1) {
      const x = terrainPositions.getX(index);
      const y = terrainPositions.getY(index);
      const height =
        Math.sin(x * 0.16) * 0.16 +
        Math.cos(y * 0.13) * 0.14 +
        Math.sin((x + y) * 0.08) * 0.12;
      terrainPositions.setZ(index, height);
    }
    terrain.geometry.computeVertexNormals();
    scene.add(terrain);

    const waterUniforms = {
      uTime: { value: 0 },
      uDeepColor: { value: new THREE.Color(0x176d88) },
      uShallowColor: { value: new THREE.Color(0x73d7d7) },
      uSunColor: { value: new THREE.Color(0xfff2c7) },
    };
    const water = new THREE.Mesh(
      new THREE.CircleGeometry(92, 128),
      new THREE.ShaderMaterial({
        uniforms: waterUniforms,
        transparent: true,
        side: THREE.DoubleSide,
        vertexShader: `
          varying vec3 vWorldPosition;
          varying vec2 vUv;
          uniform float uTime;

          void main() {
            vUv = uv;
            vec3 transformed = position;
            transformed.z += sin(position.x * 0.15 + uTime * 1.3) * 0.14;
            transformed.z += cos(position.y * 0.12 + uTime * 1.1) * 0.11;
            vec4 worldPosition = modelMatrix * vec4(transformed, 1.0);
            vWorldPosition = worldPosition.xyz;
            gl_Position = projectionMatrix * viewMatrix * worldPosition;
          }
        `,
        fragmentShader: `
          varying vec3 vWorldPosition;
          varying vec2 vUv;
          uniform float uTime;
          uniform vec3 uDeepColor;
          uniform vec3 uShallowColor;
          uniform vec3 uSunColor;

          void main() {
            float wave = sin(vWorldPosition.x * 0.24 + uTime * 1.4)
              + cos(vWorldPosition.z * 0.18 - uTime * 1.1);
            float reflection = pow(max(0.0, 1.0 - abs(wave) * 0.22), 7.0);
            vec3 color = mix(uDeepColor, uShallowColor, smoothstep(-1.2, 1.2, wave));
            color = mix(color, uSunColor, reflection * 0.42);
            gl_FragColor = vec4(color, 0.78);
          }
        `,
      }),
    );
    water.rotation.x = -Math.PI / 2;
    water.position.y = -0.18;
    water.renderOrder = 1;
    scene.add(water);

    const zoneColors = [0xf4c85b, 0x58a9e8, 0x9d78df];
    ZONES.forEach((zone, index) => {
      const island = createIsland(zoneColors[index]);
      island.position.copy(zone.position);
      scene.add(island);

      const label = createLabel(zone.name, zone.detail);
      label.position.set(zone.position.x, 6.2, zone.position.z);
      scene.add(label);
    });

    const routeCurve = new THREE.CatmullRomCurve3([...ROUTE_POINTS]);
    const route = new THREE.Mesh(
      new THREE.TubeGeometry(routeCurve, 160, 0.65, 12, false),
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: createPathTexture(),
        roughness: 0.82,
        metalness: 0.04,
      }),
    );
    route.receiveShadow = true;
    scene.add(route);

    const decorGroup = new THREE.Group();
    for (let index = 0; index < 42; index += 1) {
      const angle = (index / 42) * Math.PI * 2;
      const radius = 11 + (index % 5) * 5.2;
      const tree = createTree();
      tree.position.set(Math.cos(angle) * radius, 1.25, Math.sin(angle) * radius);
      tree.rotation.y = angle;
      tree.scale.setScalar(0.75 + (index % 4) * 0.08);
      decorGroup.add(tree);
    }
    scene.add(decorGroup);

    const mochi = createMochi();
    scene.add(mochi.root);

    const mixer = new THREE.AnimationMixer(mochi.root);
    const clips = buildClips();
    const idleAction = mixer.clipAction(clips.idle.clip);
    const bounceAction = mixer.clipAction(clips.bounce.clip);
    idleAction.setLoop(THREE.LoopRepeat, Infinity).play();
    let activeAction = idleAction;
    const velocity = new THREE.Vector3();
    const targetCamera = new THREE.Vector3();
    const lookTarget = new THREE.Vector3();
    const forward = new THREE.Vector3();
    const right = new THREE.Vector3();
    let headingYaw = 0;
    let cameraOffsetYaw = 0;
    let elapsed = 0;
    let dragging = false;
    let lastPointerX = 0;
    let animationFrame = 0;
    let disposed = false;
    let groundY = groundHeight(mochi.root.position.x, mochi.root.position.z);

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      camera.aspect = rect.width / Math.max(rect.height, 1);
      camera.updateProjectionMatrix();
      renderer.setSize(rect.width, rect.height, false);
      labelRenderer.setSize(rect.width, rect.height);
    };

    const keyMap: Record<string, ControlKey> = {
      ArrowUp: "forward",
      KeyW: "forward",
      ArrowDown: "backward",
      KeyS: "backward",
      ArrowLeft: "left",
      KeyA: "left",
      ArrowRight: "right",
      KeyD: "right",
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.code === "Enter" && nearbyZoneRef.current) {
        event.preventDefault();
        routerRef.current.push(
          `/?phase=${nearbyZoneRef.current.name.replace("Fase ", "")}&mission=${nearbyZoneRef.current.missionId}`,
        );
        return;
      }

      if (event.code === "KeyQ") {
        event.preventDefault();
        cameraOffsetYaw += 0.12;
        return;
      }

      if (event.code === "KeyE") {
        event.preventDefault();
        cameraOffsetYaw -= 0.12;
        return;
      }

      const control = keyMap[event.code];
      if (control) {
        event.preventDefault();
        controlsRef.current[control] = true;
      }
    };

    const handleKeyUp = (event: KeyboardEvent) => {
      const control = keyMap[event.code];
      if (control) {
        controlsRef.current[control] = false;
      }
    };

    const resetControls = () => {
      controlsRef.current = {
        forward: false,
        backward: false,
        left: false,
        right: false,
      };
      dragging = false;
    };

    const handlePointerDown = (event: PointerEvent) => {
      dragging = true;
      lastPointerX = event.clientX;
      canvas.setPointerCapture(event.pointerId);
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (!dragging) {
        return;
      }
      cameraOffsetYaw -= (event.clientX - lastPointerX) * 0.006;
      lastPointerX = event.clientX;
    };

    const handlePointerUp = (event: PointerEvent) => {
      dragging = false;
      if (canvas.hasPointerCapture(event.pointerId)) {
        canvas.releasePointerCapture(event.pointerId);
      }
    };

    const animate = () => {
      const delta = Math.min(0.035, 1 / 60);
      elapsed += delta;
      let cameraYaw = headingYaw + cameraOffsetYaw;
      forward.set(-Math.sin(cameraYaw), 0, -Math.cos(cameraYaw));
      right.set(Math.cos(cameraYaw), 0, -Math.sin(cameraYaw));

      velocity.set(0, 0, 0);
      if (controlsRef.current.forward) velocity.add(forward);
      if (controlsRef.current.backward) velocity.sub(forward);
      if (controlsRef.current.left) velocity.sub(right);
      if (controlsRef.current.right) velocity.add(right);

      const isMoving = velocity.lengthSq() > 0;
      if (isMoving && activeAction !== bounceAction) {
        bounceAction.reset().setLoop(THREE.LoopRepeat, Infinity).play();
        activeAction.crossFadeTo(bounceAction, 0.18, false);
        activeAction = bounceAction;
      } else if (!isMoving && activeAction !== idleAction) {
        idleAction.reset().setLoop(THREE.LoopRepeat, Infinity).play();
        activeAction.crossFadeTo(idleAction, 0.24, false);
        activeAction = idleAction;
      }

      if (isMoving) {
        const movementYaw = Math.atan2(velocity.x, velocity.z);
        const movementCameraYaw = movementYaw + Math.PI;
        const yawDelta = Math.atan2(
          Math.sin(movementCameraYaw - headingYaw),
          Math.cos(movementCameraYaw - headingYaw),
        );
        headingYaw += yawDelta * Math.min(1, delta * 5);
        velocity.normalize().multiplyScalar(8.5 * delta);
        mochi.root.position.add(velocity);
        mochi.root.position.x = THREE.MathUtils.clamp(mochi.root.position.x, -48, 48);
        mochi.root.position.z = THREE.MathUtils.clamp(mochi.root.position.z, -48, 48);
        mochi.root.rotation.y = THREE.MathUtils.lerp(
          mochi.root.rotation.y,
          movementYaw,
          0.16,
        );
      }

      cameraYaw = headingYaw + cameraOffsetYaw;
      forward.set(-Math.sin(cameraYaw), 0, -Math.cos(cameraYaw));

      const targetGroundY = groundHeight(mochi.root.position.x, mochi.root.position.z);
      groundY = THREE.MathUtils.lerp(groundY, targetGroundY, 0.16);
      mochi.root.position.y = groundY;
      mixer.update(delta);

      const nearestZone = ZONES.reduce<(typeof ZONES)[number] | null>((nearest, zone) => {
        const distance = Math.hypot(
          mochi.root.position.x - zone.position.x,
          mochi.root.position.z - zone.position.z,
        );
        if (distance > 10) {
          return nearest;
        }
        if (!nearest || distance < Math.hypot(
          mochi.root.position.x - nearest.position.x,
          mochi.root.position.z - nearest.position.z,
        )) {
          return zone;
        }
        return nearest;
      }, null);

      if (nearbyZoneRef.current !== nearestZone) {
        nearbyZoneRef.current = nearestZone;
        setNearbyZone(nearestZone);
      }

      if (viewModeRef.current === "first-person") {
        targetCamera.copy(mochi.root.position).add(new THREE.Vector3(0, 2.8, 0));
        lookTarget.copy(targetCamera).add(forward.multiplyScalar(10));
      } else {
        targetCamera.copy(mochi.root.position).add(forward.clone().multiplyScalar(-8)).add(new THREE.Vector3(0, 5.2, 0));
        lookTarget.copy(mochi.root.position).add(new THREE.Vector3(0, 1.4, 0));
      }

      camera.position.lerp(targetCamera, 0.095);
      camera.lookAt(lookTarget);
      waterUniforms.uTime.value = elapsed;
      decorGroup.rotation.y += delta * 0.012;

      renderer.render(scene, camera);
      labelRenderer.render(scene, camera);
      animationFrame = window.requestAnimationFrame(animate);
    };

    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    window.addEventListener("blur", resetControls);
    canvas.addEventListener("pointerdown", handlePointerDown);
    canvas.addEventListener("pointermove", handlePointerMove);
    canvas.addEventListener("pointerup", handlePointerUp);
    canvas.addEventListener("pointercancel", handlePointerUp);
    animate();

    return () => {
      if (disposed) {
        return;
      }
      disposed = true;
      window.cancelAnimationFrame(animationFrame);
      window.removeEventListener("resize", resize);
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      window.removeEventListener("blur", resetControls);
      canvas.removeEventListener("pointerdown", handlePointerDown);
      canvas.removeEventListener("pointermove", handlePointerMove);
      canvas.removeEventListener("pointerup", handlePointerUp);
      canvas.removeEventListener("pointercancel", handlePointerUp);
      labelRenderer.domElement.remove();
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh || object instanceof THREE.Sprite) {
          object.geometry?.dispose();
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          materials.forEach((material) => {
            if (material instanceof THREE.SpriteMaterial) {
              material.map?.dispose();
            }
            material.dispose();
          });
        }
      });
      renderer.dispose();
    };
  }, []);

  const setControl = (control: ControlKey, active: boolean) => {
    controlsRef.current[control] = active;
  };

  const enterNearbyZone = () => {
    if (!nearbyZone) {
      return;
    }
    routerRef.current.push(
      `/?phase=${nearbyZone.name.replace("Fase ", "")}&mission=${nearbyZone.missionId}`,
    );
  };

  return (
    <main className="pov-page">
      <canvas ref={canvasRef} className="pov-canvas" aria-label="Peta 3D dengan karakter Mochi" />
      {renderError && (
        <div className="pov-render-error" role="alert">
          {renderError}
        </div>
      )}
      <header className="pov-header">
        <Link className="pov-back" href="/">
          ← Kembali
        </Link>
        <div>
          <span className="pov-eyebrow">Demo animasi POV</span>
          <h1>Jelajah bersama Mochi</h1>
        </div>
        <button className="pov-help-button" onClick={() => setIsHelpOpen((open) => !open)} type="button">
          {isHelpOpen ? "Tutup petunjuk" : "Petunjuk"}
        </button>
      </header>

      {isHelpOpen && (
        <aside className="pov-help">
          <strong>Cara bermain</strong>
          <p>
            Gunakan <kbd>WASD</kbd> atau tombol panah untuk bergerak. Kamera mengikuti arah gerak;
            gunakan <kbd>Q</kbd>/<kbd>E</kbd> atau geser layar untuk mengubah sudut pandang.
          </p>
        </aside>
      )}

      {nearbyZone && (
        <button className="pov-enter-zone" onClick={enterNearbyZone} type="button">
          Tekan <kbd>Enter</kbd> untuk masuk {nearbyZone.name}
        </button>
      )}

      <div className="pov-view-switch" aria-label="Mode kamera">
        <button
          className={viewMode === "follow" ? "is-active" : ""}
          onClick={() => setViewMode("follow")}
          type="button"
        >
          Kamera ikut
        </button>
        <button
          className={viewMode === "first-person" ? "is-active" : ""}
          onClick={() => setViewMode("first-person")}
          type="button"
        >
          POV pertama
        </button>
      </div>

      <div className="pov-controls" aria-label="Kontrol gerak">
        <button
          aria-label="Gerak maju"
          onPointerDown={() => setControl("forward", true)}
          onPointerLeave={() => setControl("forward", false)}
          onPointerUp={() => setControl("forward", false)}
          type="button"
        >
          ↑
        </button>
        <div>
          <button
            aria-label="Gerak kiri"
            onPointerDown={() => setControl("left", true)}
            onPointerLeave={() => setControl("left", false)}
            onPointerUp={() => setControl("left", false)}
            type="button"
          >
            ←
          </button>
          <button
            aria-label="Gerak mundur"
            onPointerDown={() => setControl("backward", true)}
            onPointerLeave={() => setControl("backward", false)}
            onPointerUp={() => setControl("backward", false)}
            type="button"
          >
            ↓
          </button>
          <button
            aria-label="Gerak kanan"
            onPointerDown={() => setControl("right", true)}
            onPointerLeave={() => setControl("right", false)}
            onPointerUp={() => setControl("right", false)}
            type="button"
          >
            →
          </button>
        </div>
      </div>
    </main>
  );
}
