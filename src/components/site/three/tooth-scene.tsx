"use client";

import { Component, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  Environment, Lightformer, MeshTransmissionMaterial, PresentationControls, Sparkles, useGLTF,
} from "@react-three/drei";
import { MarchingCubes } from "three/examples/jsm/objects/MarchingCubes.js";
import { fillToothField } from "./tooth-shape";
import { heroPointer } from "./pointer";

const RESOLUTION = 88; // higher = smoother tooth, slower to build (built once)
const TOOTH_HEIGHT = 1.75;

// Builds the tooth geometry from the shape function (marching cubes) and copies only the used part.
function buildToothGeometry() {
  const mc = new MarchingCubes(RESOLUTION, new THREE.MeshBasicMaterial(), false, false, 200_000);
  mc.isolation = 0;
  fillToothField(mc.field, RESOLUTION);
  mc.update();
  const count = mc.count;
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(mc.positionArray.slice(0, count * 3), 3));
  geometry.setAttribute("normal", new THREE.BufferAttribute(mc.normalArray.slice(0, count * 3), 3));
  mc.geometry.dispose();
  (mc.material as THREE.Material).dispose();
  return fitToHeight(geometry);
}

// Centers a geometry and scales it to TOOTH_HEIGHT.
function fitToHeight(geometry: THREE.BufferGeometry) {
  geometry.computeBoundingBox();
  const box = geometry.boundingBox!;
  const center = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());
  geometry.translate(-center.x, -center.y, -center.z);
  geometry.scale(TOOTH_HEIGHT / size.y, TOOTH_HEIGHT / size.y, TOOTH_HEIGHT / size.y);
  geometry.computeBoundingSphere();
  return geometry;
}

// What the glass "sees" through itself: a light gradient with soft vertical light strips.
// Refracted by the tooth, it gives the crystal look (a flat color would look like grey plastic).
function useGlassBackdrop() {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext("2d")!;
    const bg = ctx.createLinearGradient(0, 0, 0, 512);
    bg.addColorStop(0, "#f4f8ff");
    bg.addColorStop(0.5, "#b9cdee");
    bg.addColorStop(1, "#4d6e9e");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 512);
    const strips: [number, number, string][] = [
      [40, 14, "rgba(255,255,255,1)"],
      [110, 8, "rgba(30,60,120,0.7)"],
      [190, 30, "rgba(255,255,255,0.95)"],
      [262, 6, "rgba(20,50,110,0.8)"],
      [330, 18, "rgba(255,255,255,1)"],
      [400, 10, "rgba(40,80,150,0.7)"],
      [470, 24, "rgba(255,255,255,0.95)"],
    ];
    for (const [x, w, color] of strips) {
      const g = ctx.createLinearGradient(x - w, 0, x + w, 0);
      g.addColorStop(0, "rgba(255,255,255,0)");
      g.addColorStop(0.5, color);
      g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = g;
      ctx.fillRect(x - w, 0, w * 2, 512);
    }
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);
  useEffect(() => () => texture.dispose(), [texture]);
  return texture;
}

// Crystal glass: refracts what is behind it, splits light slightly into colors on the edges
// (chromatic aberration) and reflects the studio lights.
function Glass() {
  const width = useThree((s) => s.size.width);
  const small = width < 420;
  const background = useGlassBackdrop();
  return (
    <MeshTransmissionMaterial
      samples={small ? 4 : 8}
      resolution={small ? 256 : 768}
      backside
      backsideThickness={0.5}
      thickness={1.1}
      roughness={0}
      transmission={1}
      ior={1.5}
      chromaticAberration={0.08}
      anisotropy={0.15}
      distortion={0}
      clearcoat={1}
      clearcoatRoughness={0.04}
      color="#ffffff"
      attenuationColor="#ffffff"
      attenuationDistance={3}
      envMapIntensity={2.6}
      background={background}
    />
  );
}

// The tooth built in code (used when there is no model file).
function ProceduralTooth() {
  const geometry = useMemo(() => buildToothGeometry(), []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <mesh geometry={geometry}>
      <Glass />
    </mesh>
  );
}

// Model file settings. Change MODEL_ROTATION if the model is upside down or lying on its side.
const MODEL_ROTATION = new THREE.Euler(0, Math.PI / 2, 0); // widest side to the front
const MODEL_HEIGHT = 2.2; // a real molar is tall and narrow, so it gets more height than the built-in tooth

// Compressed models store coordinates as small integers (-1..1). Convert them to normal numbers,
// otherwise moving/scaling the geometry would clip it at the -1..1 edge.
function toFloat(source: THREE.BufferGeometry) {
  const geometry = source.clone();
  for (const name of ["position", "normal"]) {
    const attr = geometry.getAttribute(name);
    if (!attr || attr.array instanceof Float32Array) continue;
    const out = new Float32Array(attr.count * 3);
    for (let i = 0; i < attr.count; i++) {
      out[i * 3] = attr.getX(i);
      out[i * 3 + 1] = attr.getY(i);
      out[i * 3 + 2] = attr.getZ(i);
    }
    geometry.setAttribute(name, new THREE.BufferAttribute(out, 3));
  }
  return geometry;
}

// A ready-made model (public/models/tooth.glb): all its meshes merged into place, centered, same size.
function ModelTooth({ url }: { url: string }) {
  const { scene } = useGLTF(url, false, true);
  const geometries = useMemo(() => {
    scene.updateMatrixWorld(true);
    const rotation = new THREE.Matrix4().makeRotationFromEuler(MODEL_ROTATION);
    const parts: THREE.BufferGeometry[] = [];
    scene.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (mesh.isMesh) parts.push(toFloat(mesh.geometry).applyMatrix4(mesh.matrixWorld).applyMatrix4(rotation));
    });
    // Fit all parts together (same box for all)
    const box = new THREE.Box3();
    for (const g of parts) {
      g.computeBoundingBox();
      box.union(g.boundingBox!);
    }
    const center = box.getCenter(new THREE.Vector3());
    const scale = MODEL_HEIGHT / box.getSize(new THREE.Vector3()).y;
    for (const g of parts) {
      g.translate(-center.x, -center.y, -center.z);
      g.scale(scale, scale, scale);
      if (!g.attributes.normal) g.computeVertexNormals();
    }
    return parts;
  }, [scene]);
  useEffect(() => () => geometries.forEach((g) => g.dispose()), [geometries]);
  return (
    <>
      {geometries.map((g, i) => (
        <mesh key={i} geometry={g}>
          <Glass />
        </mesh>
      ))}
    </>
  );
}

// If the model file is broken, show the built-in tooth instead of an empty space.
class ModelErrorBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

// Checks that the model file really exists before loading it, so a missing file never causes an error.
// "checking" -> nothing is shown for a moment (no flash of the fallback tooth).
function useModelStatus(url?: string): "none" | "checking" | "ready" {
  const [found, setFound] = useState<{ url: string; ok: boolean } | null>(null);
  useEffect(() => {
    if (!url) return;
    let alive = true;
    fetch(url, { method: "HEAD", cache: "no-store" })
      .then((r) => alive && setFound({ url, ok: r.ok }))
      .catch(() => alive && setFound({ url, ok: false }));
    return () => {
      alive = false;
    };
  }, [url]);
  if (!url) return "none";
  if (found?.url !== url) return "checking";
  return found.ok ? "ready" : "none";
}

// Slow turn back and forth + leaning towards the cursor.
function ToothMotion({ reduceMotion, children }: { reduceMotion: boolean; children: ReactNode }) {
  const spin = useRef<THREE.Group>(null);
  const tilt = useRef<THREE.Group>(null);

  useFrame((state, delta) => {
    if (spin.current && !reduceMotion) {
      // Gentle sway instead of a full spin: the front of the tooth (its best side) stays visible.
      spin.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.45) * 0.55;
      spin.current.position.y = Math.sin(state.clock.elapsedTime * 0.9) * 0.05;
    }
    if (tilt.current) {
      const tx = heroPointer.y * 0.25;
      const ty = heroPointer.x * 0.5;
      tilt.current.rotation.x += (tx - tilt.current.rotation.x) * Math.min(1, delta * 3);
      tilt.current.rotation.y += (ty - tilt.current.rotation.y) * Math.min(1, delta * 3);
    }
  });

  return (
    <group ref={tilt}>
      <group ref={spin}>{children}</group>
    </group>
  );
}

// Thin glowing ring behind the tooth.
function HaloRing({ reduceMotion }: { reduceMotion: boolean }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (ref.current && !reduceMotion) ref.current.rotation.z = Math.sin(state.clock.elapsedTime * 0.3) * 0.15;
  });
  return (
    <group ref={ref} position={[0, 0.05, -0.9]}>
      <mesh>
        <torusGeometry args={[1.55, 0.012, 16, 256]} />
        <meshBasicMaterial color="#8ab8ff" toneMapped={false} />
      </mesh>
      <mesh>
        <torusGeometry args={[1.55, 0.06, 16, 256]} />
        <meshBasicMaterial color="#b9d4ff" transparent opacity={0.18} toneMapped={false} depthWrite={false} />
      </mesh>
    </group>
  );
}

export default function ToothScene({ reduceMotion = false, modelUrl }: { reduceMotion?: boolean; modelUrl?: string }) {
  const model = useModelStatus(modelUrl);
  return (
    <Canvas
      dpr={[1, 1.75]}
      camera={{ position: [0, 0, 5], fov: 32 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      style={{ touchAction: "pan-y" }}
      aria-label="Interactive 3D tooth. Drag to rotate."
      role="img"
    >
      <HaloRing reduceMotion={reduceMotion} />

      <PresentationControls global={false} cursor snap speed={1.4} polar={[-0.5, 0.5]} azimuth={[-Infinity, Infinity]}>
        <ToothMotion reduceMotion={reduceMotion}>
          {model === "ready" && modelUrl ? (
            <ModelErrorBoundary fallback={<ProceduralTooth />}>
              <Suspense fallback={null}>
                <ModelTooth url={modelUrl} />
              </Suspense>
            </ModelErrorBoundary>
          ) : model === "none" ? (
            <ProceduralTooth />
          ) : null}
        </ToothMotion>
      </PresentationControls>

      <Sparkles count={30} scale={[4, 3, 2]} size={2} speed={reduceMotion ? 0 : 0.25} color="#8ab8ff" opacity={0.6} />

      {/* Photo-studio lighting for the glass: dark room with bright softboxes and vertical light strips.
          The contrast is what makes glass look like glass. Built from shapes, no HDR file to download. */}
      <Environment resolution={512} frames={1}>
        <color attach="background" args={["#141c2a"]} />
        <Lightformer form="rect" intensity={3} position={[0, 5, 2]} scale={[10, 3, 1]} rotation-x={Math.PI / 2} />
        <Lightformer form="rect" intensity={4} position={[-4, 0.5, 1]} scale={[0.35, 8, 1]} rotation-y={Math.PI / 2} />
        <Lightformer form="rect" intensity={4} position={[4, 0.5, 1]} scale={[0.35, 8, 1]} rotation-y={-Math.PI / 2} />
        <Lightformer form="rect" intensity={2} position={[-2.5, 0, -4]} scale={[0.2, 8, 1]} />
        <Lightformer form="rect" intensity={2} position={[2.5, 0, -4]} scale={[0.2, 8, 1]} />
        <Lightformer form="rect" intensity={1.2} position={[0, 0, 5]} scale={[6, 4, 1]} color="#dbe8ff" />
        <Lightformer form="ring" intensity={2.5} position={[0, 0, -5]} scale={3} color="#9cc5ff" />
      </Environment>
    </Canvas>
  );
}
