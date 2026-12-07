"use client";

import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { driveAngle, structureState } from "@/lib/choreography";
import { pitchRadius, rootRadius, toothOutline } from "@/lib/gears";
import { smoother, span, stage } from "@/lib/sequence";
import { stageStore } from "@/lib/stage-store";
import { duneHeights, SLAT_W, slatX, WOODS } from "../../stations";
import { rand } from "../../engrave";
import { brassOnce, glass, leather, wood } from "../materials";
import { Pin, StationFrame } from "./frame";

const SLAT_H = 1.3;
const { centreX: CX, span: SPAN, lift: L } = WOODS;

/** Sand-toned wood for the slats. */
const SAND = "#b8925f";

/**
 * The slats' wood. Each slat is sheared so its top follows the dune's local
 * slope (its sides stay upright), and three.js's instancing normal transform
 * does not handle shear, so this material uses the inverse transpose of the
 * instance matrix instead: the bevelled tops then light as slopes, not flats.
 * Packed edge to edge, the slats would read as one board, so each face is
 * darkened toward its long edges: a joint line between neighbours, with no gap.
 */
function slatMaterial() {
  const m = wood(SAND).clone();
  // the grain runs up each slat, along its length
  for (const key of ["map", "bumpMap"] as const) {
    const t = m[key]!.clone();
    t.center.set(0.5, 0.5);
    t.rotation = Math.PI / 2;
    m[key] = t;
  }
  // the instancing block's two lines: divide by the squared column lengths, then multiply by im
  const naive = /transformedNormal \/= vec3\( dot\( im\[ 0 \][^;]*;\s*transformedNormal = im \* transformedNormal;/;
  const chunk = THREE.ShaderChunk.defaultnormal_vertex.replace(naive, "transformedNormal = transpose( inverse( im ) ) * transformedNormal;");
  m.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <defaultnormal_vertex>", chunk)
      .replace("#include <common>", "#include <common>\nvarying float vAcross;")
      .replace("#include <uv_vertex>", "#include <uv_vertex>\nvAcross = uv.x;");
    // box faces run u across the slat's width on its front, back and top: darken toward u = 0 and 1
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying float vAcross;")
      .replace(
        "#include <map_fragment>",
        "#include <map_fragment>\ndiffuseColor.rgb *= mix(0.5, 1.0, smoothstep(0.0, 0.12, min(vAcross, 1.0 - vAcross)));",
      );
  };
  m.customProgramCacheKey = () => "slat-shear";
  return m;
}

// the lift: a pinion rides up a fixed rack; its turn is height over pitch radius
const PINION = { teeth: 14, module: 0.03 };
const RP = pitchRadius(PINION);
const LIFT_LOW = -0.62;
const LIFT_HIGH = 0.3;
const RACK_X = L.x + L.size / 2 + 0.04 + RP;

function flaconGeometry() {
  const body = new THREE.LatheGeometry(
    [
      [0.0, 0],
      [0.13, 0.0],
      [0.16, 0.06],
      [0.17, 0.2],
      [0.15, 0.32],
      [0.08, 0.38],
      [0.05, 0.4],
    ].map(([x, y]) => new THREE.Vector2(x, y)),
    28,
  );
  const wrap = new THREE.CylinderGeometry(0.175, 0.172, 0.2, 28, 1, true);
  wrap.translate(0, 0.17, 0);
  const neck = new THREE.CylinderGeometry(0.04, 0.045, 0.08, 16);
  neck.translate(0, 0.44, 0);
  const cap = new THREE.CylinderGeometry(0.055, 0.05, 0.08, 16);
  cap.translate(0, 0.52, 0);
  return { body, wrap, neck, cap };
}

/**
 * The Caravanserai: two rows of wooden slats rise through their slots, each
 * pushed by a cam on a shaft below, into dune profiles; beside them a
 * leather-wrapped flacon rises on a platform whose pinion climbs a fixed
 * rack.
 */
export function Woods() {
  const slats = useRef<THREE.InstancedMesh>(null);
  const cams = useRef<(THREE.Group | null)[]>([]);
  const platform = useRef<THREE.Group>(null);
  const pinion = useRef<THREE.Group>(null);

  const rows = WOODS.rows;
  const total = rows.reduce((n, r) => n + r.n, 0);
  const geo = useMemo(() => {
    const pinionTooth = new THREE.ExtrudeGeometry(new THREE.Shape(toothOutline(PINION).map(([x, y]) => new THREE.Vector2(x, y))), {
      depth: 0.04,
      bevelEnabled: false,
    });
    const rackTooth = new THREE.BoxGeometry(PINION.module * 2.2, PINION.module * 1.2, 0.04);
    return {
      slat: new THREE.BoxGeometry(SLAT_W, SLAT_H, 0.28),
      cam: new THREE.CylinderGeometry(0.07, 0.07, 0.03, 10),
      pinionTooth,
      pinionBody: new THREE.CylinderGeometry(rootRadius(PINION), rootRadius(PINION), 0.04, 24),
      rackTooth,
      ...flaconGeometry(),
    };
  }, []);
  const mats = useMemo(() => ({ slat: slatMaterial(), brass: brassOnce("#a9844b"), dark: brassOnce("#6e5130") }), []);
  // the dunes are fixed: each slat's height and the slope its top is bevelled to
  const dunes = useMemo(() => rows.map((_, ri) => duneHeights(ri)), [rows]);
  const camRows = useRef<(THREE.InstancedMesh | null)[]>([]);

  const pinionTeeth = useRef<THREE.InstancedMesh>(null);
  const rackTeeth = useRef<THREE.InstancedMesh>(null);
  const RACK_N = 34;
  const rackPitch = Math.PI * PINION.module;
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    // packed edge to edge, each slat still reads as its own board: a slightly different cut of the wood
    const r = rand(71);
    const c = new THREE.Color();
    for (let k = 0; k < total; k++) slats.current!.setColorAt(k, c.setScalar(0.74 + r() * 0.4));
    slats.current!.instanceColor!.needsUpdate = true;
    // a cam under every slat, on its row's shaft
    const turn = new THREE.Matrix4().makeRotationZ(Math.PI / 2);
    camRows.current.forEach((cams, ri) => {
      if (!cams) return;
      for (let j = 0; j < rows[ri].n; j++) cams.setMatrixAt(j, m.makeTranslation(slatX(j), 0.04, 0).multiply(turn));
      cams.instanceMatrix.needsUpdate = true;
    });
    for (let k = 0; k < PINION.teeth; k++) pinionTeeth.current!.setMatrixAt(k, m.makeRotationZ((k / PINION.teeth) * Math.PI * 2));
    pinionTeeth.current!.instanceMatrix.needsUpdate = true;
    for (let k = 0; k < RACK_N; k++) rackTeeth.current!.setMatrixAt(k, m.makeTranslation(0, -0.9 + k * rackPitch, 0));
    rackTeeth.current!.instanceMatrix.needsUpdate = true;
  }, [rackPitch, rows, total]);

  const m = useMemo(() => new THREE.Matrix4(), []);

  useFrame(() => {
    const p = stageStore.getState().progress;
    const s = structureState("woods", p);
    const slide = span(s, 0, 0.68);
    let k = 0;
    rows.forEach((row, ri) => {
      for (let i = 0; i < row.n; i++) {
        const { h, slope } = dunes[ri][i];
        // a wave across the row, back row leading
        const rise = smoother(stage(slide, i, row.n, 0.8));
        const top = -0.02 + (h + 0.02) * rise * (ri === 0 ? 1 : 0.999);
        // shear the slat so its top runs along the dune's slope about its centre; the sides stay upright
        m.makeShear(slope, 0, 0, 0, 0, 0).setPosition(CX + slatX(i), top - SLAT_H / 2, row.z);
        slats.current!.setMatrixAt(k++, m);
      }
    });
    slats.current!.instanceMatrix.needsUpdate = true;
    const drive = driveAngle(p);
    cams.current.forEach((c) => c && (c.rotation.x = drive * 0.4));
    // the lift: height from progress, pinion turn exactly height over pitch radius
    const h = LIFT_LOW + (LIFT_HIGH - LIFT_LOW) * smoother(span(s, 0.5, 1));
    if (platform.current) platform.current.position.y = h;
    if (pinion.current) pinion.current.rotation.z = -(h - LIFT_LOW) / RP;
  });

  return (
    <StationFrame id="woods">
      {/* the slats, packed edge to edge, their tops bevelled to the dune */}
      <instancedMesh ref={slats} args={[geo.slat, mats.slat, total]} castShadow receiveShadow />
      {/* a camshaft under each row, glimpsed through the slots */}
      {rows.map((row, i) => (
        <group key={i} ref={(el) => void (cams.current[i] = el)} position={[CX, -0.75, row.z]}>
          <mesh rotation-z={Math.PI / 2} material={mats.brass}>
            <cylinderGeometry args={[0.025, 0.025, SPAN + 0.2, 8]} />
          </mesh>
          <instancedMesh ref={(el) => void (camRows.current[i] = el)} args={[geo.cam, mats.brass, row.n]} />
        </group>
      ))}

      {/* the lift: platform, column, flacon, and the pinion that climbs the rack */}
      <group ref={platform} position={[L.x, LIFT_LOW, L.z]}>
        <mesh position={[0, -0.02, 0]} material={mats.brass} castShadow receiveShadow>
          <boxGeometry args={[L.size, 0.04, L.size]} />
        </mesh>
        <mesh position={[0, -0.6, 0]} material={mats.dark}>
          <boxGeometry args={[0.12, 1.16, 0.12]} />
        </mesh>
        <group position={[0, 0, 0]}>
          <mesh geometry={geo.body} material={glass()} />
          <mesh geometry={geo.wrap} material={leather()} castShadow />
          <mesh geometry={geo.neck} material={glass()} />
          <mesh geometry={geo.cap} material={mats.brass} castShadow />
        </group>
        {/* the pinion rides on the platform's arm, meshing with the rack */}
        <mesh position={[(RACK_X - L.x) / 2 + 0.02, -0.06, 0]} material={mats.dark}>
          <boxGeometry args={[RACK_X - L.x - 0.02, 0.03, 0.03]} />
        </mesh>
        <group ref={pinion} position={[RACK_X - L.x - RP, -0.06, 0.05]}>
          <mesh geometry={geo.pinionBody} material={mats.brass} rotation-x={Math.PI / 2} position={[0, 0, 0.02]} />
          <instancedMesh ref={pinionTeeth} args={[geo.pinionTooth, mats.brass, PINION.teeth]} castShadow />
        </group>
        <Pin at={[RACK_X - L.x - RP, -0.06, 0.05]} axis="z" length={0.12} r={0.015} />
      </group>
      {/* the fixed rack: a bar standing beside the lift, its teeth facing the pinion */}
      <group position={[RACK_X, 0, L.z + 0.07]}>
        <mesh position={[0.03, -0.2, 0]} material={mats.dark} castShadow>
          <boxGeometry args={[0.04, 1.6, 0.04]} />
        </mesh>
        <instancedMesh ref={rackTeeth} args={[geo.rackTooth, mats.dark, RACK_N]} castShadow />
      </group>
    </StationFrame>
  );
}
