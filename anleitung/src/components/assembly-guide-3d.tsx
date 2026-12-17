"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { STLLoader } from "three/examples/jsm/loaders/STLLoader.js";
import {
  ASSEMBLY_PHASES,
  ASSEMBLY_STEPS,
  AssemblyStepMeta,
} from "@/data/assembly-steps";

const STL_FILES = {
  wanne: "/stl/wanne.stl",
  deckel: "/stl/deckel.stl",
  dichtung: "/stl/dichtung.stl",
  halterung: "/stl/vevor_auslauf_halterung.stl",
  polster: "/stl/vevor_tpu_polster.stl",
  korb: "/stl/vevor_ueberlauf_korb.stl",
  becherdeckel: "/stl/becherdeckel.stl",
} as const;

type StlKey = keyof typeof STL_FILES;

const stlGeometryCache = new Map<StlKey, Promise<THREE.BufferGeometry>>();

function loadRawStlGeometry(key: StlKey): Promise<THREE.BufferGeometry> {
  const existing = stlGeometryCache.get(key);
  if (existing) return existing;

  const loader = new STLLoader();
  const promise = new Promise<THREE.BufferGeometry>((resolve, reject) => {
    loader.load(
      STL_FILES[key],
      (geometry) => {
        geometry.computeVertexNormals();
        geometry.computeBoundingBox();
        resolve(geometry);
      },
      undefined,
      (err) => {
        stlGeometryCache.delete(key);
        reject(err);
      }
    );
  });

  stlGeometryCache.set(key, promise);
  return promise;
}

interface AssemblyActor {
  group: THREE.Object3D;
  context: "box" | "spout" | "complete";
  appearStep: number;
  basePos: THREE.Vector3;
  entryOffset: THREE.Vector3;
  explodeOffset: THREE.Vector3;
  highlightMats: THREE.MeshStandardMaterial[];
  shellMats: { mat: THREE.MeshStandardMaterial; baseOpacity: number }[];
}

function easeOutCubic(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - clamped, 3);
}

function createOledTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#040812";
    ctx.fillRect(0, 0, 256, 128);
    ctx.strokeStyle = "#1e293b";
    ctx.lineWidth = 3;
    ctx.strokeRect(3, 3, 250, 122);

    ctx.fillStyle = "#38bdf8";
    ctx.font = "bold 20px monospace";
    ctx.fillText("AUTO-DISTILL v1.3", 16, 28);

    ctx.fillStyle = "#0ea5e9";
    ctx.fillRect(14, 36, 228, 2);

    ctx.fillStyle = "#f8fafc";
    ctx.font = "bold 34px monospace";
    ctx.fillText("52.4 %vol", 16, 76);

    ctx.fillStyle = "#f59e0b";
    ctx.font = "bold 22px monospace";
    ctx.fillText("280 W  |  21.3 C", 16, 110);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeTube(
  points: [number, number, number][],
  radius: number,
  color: number,
  roughness = 0.55
): THREE.Mesh {
  const curve = new THREE.CatmullRomCurve3(
    points.map(([x, y, z]) => new THREE.Vector3(x, y, z))
  );
  const geo = new THREE.TubeGeometry(curve, 44, radius, 12, false);
  const mat = new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness: 0.12,
  });
  return new THREE.Mesh(geo, mat);
}

export function AssemblyGuide3D() {
  const [stepNum, setStepNum] = useState<number>(1);
  const [explodePct, setExplodePct] = useState<number>(0);
  const [xray, setXray] = useState<boolean>(false);
  const [autoRotate, setAutoRotate] = useState<boolean>(false);
  const [flowActive, setFlowActive] = useState<boolean>(true);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [inView, setInView] = useState<boolean>(false);

  const mountRef = useRef<HTMLDivElement | null>(null);
  const wrapperRef = useRef<HTMLDivElement | null>(null);

  const stepRef = useRef<number>(stepNum);
  const explodeRef = useRef<number>(explodePct / 100);
  const xrayRef = useRef<boolean>(xray);
  const autoRotateRef = useRef<boolean>(autoRotate);
  const flowRef = useRef<boolean>(flowActive);
  const stepStartMsRef = useRef<number>(0);
  const camTweenRef = useRef<{
    active: boolean;
    startMs: number;
    fromPos: THREE.Vector3;
    toPos: THREE.Vector3;
    fromTarget: THREE.Vector3;
    toTarget: THREE.Vector3;
  } | null>(null);

  const currentMeta: AssemblyStepMeta =
    ASSEMBLY_STEPS.find((s) => s.step === stepNum) ?? ASSEMBLY_STEPS[0];

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setInView(true);
          obs.disconnect();
        }
      },
      { rootMargin: "250px" }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    explodeRef.current = explodePct / 100;
  }, [explodePct]);

  useEffect(() => {
    xrayRef.current = xray;
  }, [xray]);

  useEffect(() => {
    autoRotateRef.current = autoRotate;
  }, [autoRotate]);

  useEffect(() => {
    flowRef.current = flowActive;
  }, [flowActive]);

  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);

  const triggerStepTransition = (nextStep: number) => {
    const clamped = Math.max(1, Math.min(ASSEMBLY_STEPS.length, nextStep));
    setStepNum(clamped);
    stepRef.current = clamped;
    stepStartMsRef.current = performance.now();

    const meta = ASSEMBLY_STEPS[clamped - 1];
    const cam = cameraRef.current;
    const ctrls = controlsRef.current;
    if (cam && ctrls && meta) {
      camTweenRef.current = {
        active: true,
        startMs: performance.now(),
        fromPos: cam.position.clone(),
        toPos: new THREE.Vector3(...meta.cameraPos),
        fromTarget: ctrls.target.clone(),
        toTarget: new THREE.Vector3(...meta.cameraTarget),
      };
    }
  };

  const replayStepAnimation = () => {
    stepStartMsRef.current = performance.now();
  };

  useEffect(() => {
    if (!inView) return;
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 720;
    const height = container.clientHeight || 480;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#0f172a");

    const grid = new THREE.GridHelper(560, 28, 0x334155, 0x1e293b);
    grid.position.y = -3;
    scene.add(grid);

    const camera = new THREE.PerspectiveCamera(40, width / height, 2, 2600);
    const initialMeta = ASSEMBLY_STEPS[stepRef.current - 1];
    camera.position.set(...initialMeta.cameraPos);
    cameraRef.current = camera;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true });
    } catch {
      setStatus("error");
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const hemi = new THREE.HemisphereLight(0xfffbeb, 0x1e293b, 1.2);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.35);
    keyLight.position.set(180, 320, 260);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0x93c5fd, 0.65);
    fillLight.position.set(-240, 110, -180);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xfbbf24, 0.35);
    rimLight.position.set(60, -140, 220);
    scene.add(rimLight);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.maxDistance = 1150;
    controls.minDistance = 75;
    controls.target.set(...initialMeta.cameraTarget);
    controls.update();
    controlsRef.current = controls;

    const cancelTweenOnInteract = () => {
      if (camTweenRef.current) {
        camTweenRef.current.active = false;
      }
    };
    controls.addEventListener("start", cancelTweenOnInteract);

    const disposableGeos: THREE.BufferGeometry[] = [];
    const disposableMats: THREE.Material[] = [];
    const disposableTextures: THREE.Texture[] = [];

    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      disposableGeos.push(g);
      return g;
    };
    const trackMat = <T extends THREE.Material>(m: T): T => {
      disposableMats.push(m);
      return m;
    };

    const actors: AssemblyActor[] = [];
    const registerActor = (
      group: THREE.Object3D,
      context: "box" | "spout" | "complete",
      appearStep: number,
      entryOffset: [number, number, number],
      explodeOffset: [number, number, number],
      isShell = false
    ) => {
      const highlightMats: THREE.MeshStandardMaterial[] = [];
      const shellMats: { mat: THREE.MeshStandardMaterial; baseOpacity: number }[] =
        [];
      group.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mat = (obj as THREE.Mesh).material;
          if (mat instanceof THREE.MeshStandardMaterial) {
            highlightMats.push(mat);
            if (isShell) {
              shellMats.push({ mat, baseOpacity: mat.opacity });
            }
          }
        }
      });

      actors.push({
        group,
        context,
        appearStep,
        basePos: group.position.clone(),
        entryOffset: new THREE.Vector3(...entryOffset),
        explodeOffset: new THREE.Vector3(...explodeOffset),
        highlightMats,
        shellMats,
      });
    };

    // Root containers
    const boxWorldRoot = new THREE.Group();
    const boxScadRoot = new THREE.Group();
    boxScadRoot.rotation.x = -Math.PI / 2;
    boxWorldRoot.add(boxScadRoot);
    scene.add(boxWorldRoot);

    const spoutWorldRoot = new THREE.Group();
    spoutWorldRoot.rotation.y = Math.PI;
    const spoutScadRoot = new THREE.Group();
    spoutScadRoot.rotation.x = -Math.PI / 2;
    spoutWorldRoot.add(spoutScadRoot);
    scene.add(spoutWorldRoot);

    const fullRigRoot = new THREE.Group();
    scene.add(fullRigRoot);

    // Dynamic animation handles
    let lidAssemblyGroup: THREE.Group | null = null;
    let sachetGroup: THREE.Group | null = null;
    let plummetBobGroup: THREE.Group | null = null;
    let fanBladesGroup: THREE.Group | null = null;
    const flowDrops: THREE.Mesh[] = [];
    const flowPathCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -13, 0),
      new THREE.Vector3(0, -21, 0),
      new THREE.Vector3(-12, -25, 5),
      new THREE.Vector3(-22, -29, 9),
      new THREE.Vector3(-22, -55, 9),
      new THREE.Vector3(-22, -80, 9),
      new THREE.Vector3(-33, -76, 15),
      new THREE.Vector3(-38, -54, 24),
      new THREE.Vector3(-38, -31, 39),
      new THREE.Vector3(-38, -34, 45),
      new THREE.Vector3(-38, -90, 48),
      new THREE.Vector3(-38, -148, 48),
    ]);

    let cancelled = false;
    setStatus("loading");

    Promise.all([
      loadRawStlGeometry("wanne"),
      loadRawStlGeometry("deckel"),
      loadRawStlGeometry("dichtung"),
      loadRawStlGeometry("halterung"),
      loadRawStlGeometry("polster"),
      loadRawStlGeometry("korb"),
      loadRawStlGeometry("becherdeckel"),
    ])
      .then(
        ([
          geoWanne,
          geoDeckel,
          geoDichtung,
          geoHalterung,
          geoPolster,
          geoKorb,
          geoBecherdeckel,
        ]) => {
          if (cancelled) return;

          const matBrass = trackMat(
            new THREE.MeshStandardMaterial({
              color: 0xd97706,
              metalness: 0.78,
              roughness: 0.26,
            })
          );
          const matStainless = trackMat(
            new THREE.MeshStandardMaterial({
              color: 0xcbd5e1,
              metalness: 0.82,
              roughness: 0.24,
            })
          );
          const matAlu = trackMat(
            new THREE.MeshStandardMaterial({
              color: 0xe2e8f0,
              metalness: 0.68,
              roughness: 0.32,
            })
          );
          const matDarkPlastic = trackMat(
            new THREE.MeshStandardMaterial({
              color: 0x1e293b,
              roughness: 0.55,
              metalness: 0.1,
            })
          );

          // =================================================================
          // TEIL A: ZWEIKAMMER-STEUERGEHÄUSE (Schritte 1–5)
          // =================================================================

          // Step 1a: Wanne STL (Shell)
          const matWanne = trackMat(
            new THREE.MeshStandardMaterial({
              color: 0x334155,
              roughness: 0.44,
              metalness: 0.14,
            })
          );
          const wanneGroup = new THREE.Group();
          wanneGroup.add(new THREE.Mesh(geoWanne, matWanne));
          boxScadRoot.add(wanneGroup);
          registerActor(
            wanneGroup,
            "box",
            1,
            [0, 0, -18],
            [0, 0, -18],
            true
          );

          // Step 1b: 4x M4-Einschmelzgewinde in den Eckpfosten
          const insertsGroup = new THREE.Group();
          const insertGeo = trackGeo(
            new THREE.CylinderGeometry(3.1, 2.9, 5.8, 18)
          );
          insertGeo.rotateX(Math.PI / 2);
          const cornerPts: [number, number][] = [
            [13, 13],
            [197, 13],
            [13, 133],
            [197, 133],
          ];
          for (const [cx, cy] of cornerPts) {
            const ins = new THREE.Mesh(insertGeo, matBrass.clone());
            trackMat(ins.material as THREE.Material);
            ins.position.set(cx, cy, 78.8);
            insertsGroup.add(ins);
          }
          boxScadRoot.add(insertsGroup);
          registerActor(insertsGroup, "box", 1, [0, 0, 32], [0, 0, 18]);

          // Step 1c: Linke PG-Kabelverschraubungen (PG11 + 2x PG9) & rechts GX12-5P
          const glandsLeftGroup = new THREE.Group();
          const pgConfigs: { y: number; r: number; col: number }[] = [
            { y: 34, r: 9.2, col: 0x1e293b },
            { y: 76, r: 7.6, col: 0x334155 },
            { y: 114, r: 7.6, col: 0x334155 },
          ];
          for (const pg of pgConfigs) {
            const bodyGeo = trackGeo(
              new THREE.CylinderGeometry(pg.r, pg.r, 18, 16)
            );
            bodyGeo.rotateZ(Math.PI / 2);
            const domeGeo = trackGeo(
              new THREE.CylinderGeometry(pg.r * 0.78, pg.r * 0.95, 9, 16)
            );
            domeGeo.rotateZ(Math.PI / 2);
            const pgMat = trackMat(
              new THREE.MeshStandardMaterial({
                color: pg.col,
                roughness: 0.45,
                metalness: 0.15,
              })
            );
            const mBody = new THREE.Mesh(bodyGeo, pgMat);
            mBody.position.set(-5, pg.y, 42);
            const mDome = new THREE.Mesh(domeGeo, pgMat);
            mDome.position.set(-15, pg.y, 42);
            glandsLeftGroup.add(mBody, mDome);
          }
          boxScadRoot.add(glandsLeftGroup);
          registerActor(glandsLeftGroup, "box", 1, [-34, 0, 0], [-28, 0, 0]);

          const gx12Group = new THREE.Group();
          const gxGeo = trackGeo(new THREE.CylinderGeometry(6.2, 6.2, 18, 20));
          gxGeo.rotateZ(Math.PI / 2);
          const gxFlangeGeo = trackGeo(
            new THREE.CylinderGeometry(8.6, 8.6, 3.2, 6)
          );
          gxFlangeGeo.rotateZ(Math.PI / 2);
          const gxBody = new THREE.Mesh(gxGeo, matStainless.clone());
          trackMat(gxBody.material as THREE.Material);
          gxBody.position.set(213, 98, 42);
          const gxNut = new THREE.Mesh(gxFlangeGeo, matStainless.clone());
          trackMat(gxNut.material as THREE.Material);
          gxNut.position.set(211.5, 98, 42);
          gx12Group.add(gxBody, gxNut);
          boxScadRoot.add(gx12Group);
          registerActor(gx12Group, "box", 1, [34, 0, 0], [28, 0, 0]);

          // Step 1d: Geerdete 60x40x4 Alu-Kühlplatte außen + Zero-Cross-SSR innen
          const ssrPlateGroup = new THREE.Group();
          const plateGeo = trackGeo(new THREE.BoxGeometry(60, 4, 42));
          const plateMesh = new THREE.Mesh(plateGeo, matAlu.clone());
          trackMat(plateMesh.material as THREE.Material);
          plateMesh.position.set(39, -2.2, 41);
          ssrPlateGroup.add(plateMesh);

          const m3HeadGeo = trackGeo(
            new THREE.CylinderGeometry(2.7, 2.7, 2.4, 14)
          );
          for (const sx of [9, 69]) {
            for (const sz of [20, 62]) {
              const b = new THREE.Mesh(m3HeadGeo, matStainless.clone());
              trackMat(b.material as THREE.Material);
              b.position.set(sx, -4.8, sz);
              ssrPlateGroup.add(b);
            }
          }
          boxScadRoot.add(ssrPlateGroup);
          registerActor(ssrPlateGroup, "box", 1, [0, -34, 0], [0, -28, 0]);

          const ssrInnerGroup = new THREE.Group();
          const ssrBodyGeo = trackGeo(new THREE.BoxGeometry(44, 21, 56));
          const ssrBodyMat = trackMat(
            new THREE.MeshStandardMaterial({
              color: 0xe5e7eb,
              roughness: 0.42,
              metalness: 0.12,
            })
          );
          const ssrMesh = new THREE.Mesh(ssrBodyGeo, ssrBodyMat);
          ssrMesh.position.set(39, 14, 41);
          const ssrLabelGeo = trackGeo(new THREE.BoxGeometry(36, 1.5, 24));
          const ssrLabelMat = trackMat(
            new THREE.MeshStandardMaterial({
              color: 0x0284c7,
              roughness: 0.4,
            })
          );
          const ssrLabel = new THREE.Mesh(ssrLabelGeo, ssrLabelMat);
          ssrLabel.position.set(39, 24.6, 41);
          // PE-Erdungsring an innerer M3-Schraube (grün-gelb)
          const peLugGeo = trackGeo(
            new THREE.CylinderGeometry(4.2, 4.2, 2.0, 16)
          );
          const peMat = trackMat(
            new THREE.MeshStandardMaterial({
              color: 0x84cc16,
              roughness: 0.35,
            })
          );
          const peLug = new THREE.Mesh(peLugGeo, peMat);
          peLug.position.set(69, 4.5, 20);
          ssrInnerGroup.add(ssrMesh, ssrLabel, peLug);
          boxScadRoot.add(ssrInnerGroup);
          registerActor(ssrInnerGroup, "box", 1, [0, 18, 28], [0, 12, 16]);

          // Step 2: 230V-Netzkammer (IRM-10-5, Sicherung 5A, Finder 40.61, WAGO 221)
          const mainsGroup = new THREE.Group();
          // Mean Well IRM-10-5 zwischen Y = 89..115
          const irmGeo = trackGeo(new THREE.BoxGeometry(46, 25.5, 22));
          const irmMat = trackMat(
            new THREE.MeshStandardMaterial({
              color: 0x111827,
              roughness: 0.38,
              metalness: 0.15,
            })
          );
          const irmMesh = new THREE.Mesh(irmGeo, irmMat);
          irmMesh.position.set(41, 102, 14.5);
          const irmTopMat = trackMat(
            new THREE.MeshStandardMaterial({
              color: 0xf59e0b,
              roughness: 0.45,
            })
          );
          const irmSticker = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(34, 16, 0.8)),
            irmTopMat
          );
          irmSticker.position.set(41, 102, 25.8);
          mainsGroup.add(irmMesh, irmSticker);

          // Finder 40.61 Sicherheitsrelais auf blauer Fassung
          const relayBase = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(28, 31, 15)),
            trackMat(
              new THREE.MeshStandardMaterial({
                color: 0x1d4ed8,
                roughness: 0.45,
              })
            )
          );
          relayBase.position.set(54, 58, 11);
          const relayCap = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(25, 28, 22)),
            trackMat(
              new THREE.MeshStandardMaterial({
                color: 0xea580c,
                roughness: 0.3,
                transparent: true,
                opacity: 0.88,
              })
            )
          );
          relayCap.position.set(54, 58, 29);
          mainsGroup.add(relayBase, relayCap);

          // 5A-Feinsicherungshalter
          const fuseHolder = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(6.5, 6.5, 28, 18)),
            matDarkPlastic.clone()
          );
          trackMat(fuseHolder.material as THREE.Material);
          fuseHolder.rotation.x = Math.PI / 2;
          fuseHolder.position.set(22, 42, 18);
          mainsGroup.add(fuseHolder);

          // 3x WAGO 221 Klemmen (grau + orange Hebel)
          for (let i = 0; i < 3; i++) {
            const wy = 60 + i * 9.5;
            const wBody = new THREE.Mesh(
              trackGeo(new THREE.BoxGeometry(18, 8, 11)),
              trackMat(
                new THREE.MeshStandardMaterial({
                  color: 0x94a3b8,
                  roughness: 0.35,
                })
              )
            );
            wBody.position.set(22, wy, 9);
            const wLever = new THREE.Mesh(
              trackGeo(new THREE.BoxGeometry(14, 6.8, 2.5)),
              trackMat(
                new THREE.MeshStandardMaterial({
                  color: 0xf97316,
                  roughness: 0.35,
                })
              )
            );
            wLever.position.set(22, wy, 15.5);
            mainsGroup.add(wBody, wLever);
          }

          // Verdrilltes 5V-Steuerpaar durch die obere Trennwand-Kerbe (X = 78..81)
          const bridgeWire = makeTube(
            [
              [62, 96, 24],
              [70, 75, 68],
              [80, 73, 73],
              [105, 74, 65],
              [124, 78, 16],
            ],
            1.4,
            0xef4444
          );
          trackGeo(bridgeWire.geometry);
          trackMat(bridgeWire.material as THREE.Material);
          mainsGroup.add(bridgeWire);

          boxScadRoot.add(mainsGroup);
          registerActor(mainsGroup, "box", 2, [0, 0, 52], [-18, 0, 32]);

          // Step 3: Logikkammer (ESP32-S3 + 70x50 Treiberplatine + Brücke JP1)
          const logicGroup = new THREE.Group();

          // ESP32-S3-DevKitC-1 N8 vorne (X = 98.5..167.5, Y = 20.5..48.5)
          const espPcb = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(68.5, 27.8, 1.8)),
            trackMat(
              new THREE.MeshStandardMaterial({
                color: 0x0f172a,
                roughness: 0.45,
              })
            )
          );
          espPcb.position.set(133, 34.4, 7.2);
          const espShield = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(18, 18, 3.2)),
            matStainless.clone()
          );
          trackMat(espShield.material as THREE.Material);
          espShield.position.set(114, 34.4, 9.6);
          // Kabelbinder um das ESP32-DevKit
          const zipTie = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(3.2, 31, 6.2)),
            matDarkPlastic.clone()
          );
          trackMat(zipTie.material as THREE.Material);
          zipTie.position.set(142, 34.4, 7.6);
          logicGroup.add(espPcb, espShield, zipTie);

          // 70 x 50 mm Treiber- & Watchdog-Lochrasterplatine hinten (X = 118..188, Y = 68..118)
          const drvPcb = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(69.6, 49.6, 1.8)),
            trackMat(
              new THREE.MeshStandardMaterial({
                color: 0x15803d,
                roughness: 0.5,
              })
            )
          );
          drvPcb.position.set(153, 93, 7.0);
          logicGroup.add(drvPcb);

          // Piezosummer (rund schwarz)
          const buzzer = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(6, 6, 6.5, 20)),
            matDarkPlastic.clone()
          );
          trackMat(buzzer.material as THREE.Material);
          buzzer.rotation.x = Math.PI / 2;
          buzzer.position.set(174, 105, 11);
          logicGroup.add(buzzer);

          // 3x BC337 Transistoren + STWD100 Watchdog-Chip
          for (let t = 0; t < 3; t++) {
            const to92 = new THREE.Mesh(
              trackGeo(new THREE.CylinderGeometry(2.3, 2.3, 4.5, 12)),
              matDarkPlastic.clone()
            );
            trackMat(to92.material as THREE.Material);
            to92.rotation.x = Math.PI / 2;
            to92.position.set(129 + t * 9, 82, 10.2);
            logicGroup.add(to92);
          }
          const wdChip = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(5, 4, 2.2)),
            matDarkPlastic.clone()
          );
          trackMat(wdChip.material as THREE.Material);
          wdChip.position.set(154, 96, 9);
          logicGroup.add(wdChip);

          // Wichtige Steckbrücke JP1 (leuchtend blau hervorgehoben)
          const jp1Cap = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(5.5, 3.2, 6.5)),
            trackMat(
              new THREE.MeshStandardMaterial({
                color: 0x2563eb,
                roughness: 0.3,
              })
            )
          );
          jp1Cap.position.set(164, 78, 11.2);
          logicGroup.add(jp1Cap);

          // GX12 Innenlitzen zur Logikplatine
          const gxInnerWire = makeTube(
            [
              [206, 98, 42],
              [194, 98, 28],
              [182, 95, 12],
            ],
            1.6,
            0x38bdf8
          );
          trackGeo(gxInnerWire.geometry);
          trackMat(gxInnerWire.material as THREE.Material);
          logicGroup.add(gxInnerWire);

          boxScadRoot.add(logicGroup);
          registerActor(logicGroup, "box", 3, [0, 0, 52], [18, 0, 32]);

          // Step 4: Vormontierter Deckel (deckel.stl + PC-Scheibe + OLED + IP65-Taster)
          // In Schritt 4 schwebt diese Gruppe 34 mm über der Wanne, in Schritt 5 senkt sie sich auf Z = 82.2!
          const lidGroup = new THREE.Group();
          lidGroup.position.set(0, 0, 82.2);
          lidAssemblyGroup = lidGroup;

          const matDeckel = trackMat(
            new THREE.MeshStandardMaterial({
              color: 0x475569,
              roughness: 0.42,
              metalness: 0.14,
            })
          );
          const deckelMesh = new THREE.Mesh(geoDeckel, matDeckel);
          lidGroup.add(deckelMesh);

          // 2-mm-Polycarbonatscheibe + leuchtendes 0,96" OLED (X = 116..144, Y = 44..60)
          const oledTex = createOledTexture();
          disposableTextures.push(oledTex);
          const oledScreen = new THREE.Mesh(
            trackGeo(new THREE.PlaneGeometry(27.5, 15.5)),
            trackMat(
              new THREE.MeshBasicMaterial({
                map: oledTex,
              })
            )
          );
          oledScreen.position.set(130, 52, 1.4);
          const pcWindow = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(39, 27, 1.8)),
            trackMat(
              new THREE.MeshStandardMaterial({
                color: 0xe0f2fe,
                transparent: true,
                opacity: 0.35,
                roughness: 0.1,
              })
            )
          );
          pcWindow.position.set(130, 52, 2.3);
          const oledPcb = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(28, 27, 1.6)),
            trackMat(
              new THREE.MeshStandardMaterial({
                color: 0x1e3a8a,
                roughness: 0.5,
              })
            )
          );
          oledPcb.position.set(130, 52, 0.2);
          lidGroup.add(oledPcb, oledScreen, pcWindow);

          // 2x wasserdichte IP65-Taster: START (126, 102) grün & STOP (166, 102) rot
          const btnSpecs: { x: number; col: number }[] = [
            { x: 126, col: 0x16a34a },
            { x: 166, col: 0xdc2626 },
          ];
          for (const b of btnSpecs) {
            const bezel = new THREE.Mesh(
              trackGeo(new THREE.CylinderGeometry(7.6, 8.0, 2.4, 24)),
              matStainless.clone()
            );
            trackMat(bezel.material as THREE.Material);
            bezel.rotation.x = Math.PI / 2;
            bezel.position.set(b.x, 102, 5.1);

            const cap = new THREE.Mesh(
              trackGeo(new THREE.CylinderGeometry(5.2, 5.2, 2.2, 24)),
              trackMat(
                new THREE.MeshStandardMaterial({
                  color: b.col,
                  roughness: 0.32,
                })
              )
            );
            cap.rotation.x = Math.PI / 2;
            cap.position.set(b.x, 102, 6.2);

            const shank = new THREE.Mesh(
              trackGeo(new THREE.CylinderGeometry(5.8, 5.8, 12, 20)),
              matStainless.clone()
            );
            trackMat(shank.material as THREE.Material);
            shank.rotation.x = Math.PI / 2;
            shank.position.set(b.x, 102, -4.5);

            lidGroup.add(bezel, cap, shank);
          }

          boxScadRoot.add(lidGroup);
          registerActor(
            lidGroup,
            "box",
            4,
            [0, 0, 38],
            [0, 0, 56],
            true
          );

          // Step 5: Umlaufende TPU-Dichtung (dichtung.stl) + 4x M4x16 Deckelschrauben
          const gasketGroup = new THREE.Group();
          gasketGroup.position.set(0, 0, 80.0);
          const matDichtung = trackMat(
            new THREE.MeshStandardMaterial({
              color: 0x0ea5e9,
              roughness: 0.65,
              metalness: 0.05,
            })
          );
          gasketGroup.add(new THREE.Mesh(geoDichtung, matDichtung));
          boxScadRoot.add(gasketGroup);
          registerActor(gasketGroup, "box", 5, [0, 0, 26], [0, 0, 28]);

          const lidBoltsGroup = new THREE.Group();
          const m4CapGeo = trackGeo(
            new THREE.CylinderGeometry(3.8, 3.8, 4.0, 18)
          );
          m4CapGeo.rotateX(Math.PI / 2);
          const m4ShaftGeo = trackGeo(
            new THREE.CylinderGeometry(2.0, 2.0, 16.0, 14)
          );
          m4ShaftGeo.rotateX(Math.PI / 2);
          for (const [cx, cy] of cornerPts) {
            const head = new THREE.Mesh(m4CapGeo, matStainless.clone());
            trackMat(head.material as THREE.Material);
            head.position.set(cx, cy, 85.5);
            const shaft = new THREE.Mesh(m4ShaftGeo, matStainless.clone());
            trackMat(shaft.material as THREE.Material);
            shaft.position.set(cx, cy, 76.5);
            lidBoltsGroup.add(head, shaft);
          }
          boxScadRoot.add(lidBoltsGroup);
          registerActor(lidBoltsGroup, "box", 5, [0, 0, 44], [0, 0, 78]);

          // =================================================================
          // TEIL B: VEVOR-AUSLAUF-SENSORKOPF („MINI-PAPAGEI“, Schritte 6–10)
          // =================================================================

          // Referenz: VEVOR Edelstahl-Auslaufblock (36.4 x 42 x 36 mm + Ø 9.5 Röhrchen)
          const vevorSpoutRefGroup = new THREE.Group();
          const spoutBlockMesh = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(36.4, 42.0, 36.0)),
            matStainless.clone()
          );
          trackMat(spoutBlockMesh.material as THREE.Material);
          spoutBlockMesh.position.set(0, 0, 18.0);
          const nozzleMesh = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(4.75, 4.75, 16.0, 24)),
            matStainless.clone()
          );
          trackMat(nozzleMesh.material as THREE.Material);
          nozzleMesh.rotation.x = Math.PI / 2;
          nozzleMesh.position.set(0, 0, -6.0);
          vevorSpoutRefGroup.add(spoutBlockMesh, nozzleMesh);
          spoutScadRoot.add(vevorSpoutRefGroup);
          registerActor(vevorSpoutRefGroup, "spout", 6, [0, 0, 0], [0, 0, 22]);

          // Aktivkohle-Beutel (wird in Schritt 6 sichtbar nach vorne herausgezogen!)
          const carbonSachet = new THREE.Group();
          const sachetMesh = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(26, 28, 10)),
            trackMat(
              new THREE.MeshStandardMaterial({
                color: 0xf8fafc,
                roughness: 0.85,
              })
            )
          );
          const sachetBand = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(26.4, 8, 10.4)),
            trackMat(
              new THREE.MeshStandardMaterial({
                color: 0xef4444,
                roughness: 0.5,
              })
            )
          );
          carbonSachet.add(sachetMesh, sachetBand);
          carbonSachet.position.set(0, 56, 16);
          sachetGroup = carbonSachet;
          spoutScadRoot.add(carbonSachet);

          // Step 6: VEVOR-Auslauf-Klemmhalterung + 2x TPU-Polster + 4x M3-Schrauben
          const clampGroup = new THREE.Group();
          const matHalterung = trackMat(
            new THREE.MeshStandardMaterial({
              color: 0x1d4ed8,
              roughness: 0.42,
              metalness: 0.14,
            })
          );
          clampGroup.add(new THREE.Mesh(geoHalterung, matHalterung));
          spoutScadRoot.add(clampGroup);
          registerActor(
            clampGroup,
            "spout",
            6,
            [0, 0, -48],
            [0, 0, 0],
            true
          );

          const tpuPadsGroup = new THREE.Group();
          const matTpuPad = trackMat(
            new THREE.MeshStandardMaterial({
              color: 0x06b6d4,
              roughness: 0.68,
              metalness: 0.05,
            })
          );
          const padLeft = new THREE.Mesh(geoPolster, matTpuPad);
          padLeft.rotation.set(Math.PI / 2, 0, Math.PI / 2, "ZYX");
          padLeft.position.set(-20.2, -20.0, 1.0);
          const padRight = new THREE.Mesh(geoPolster, matTpuPad.clone());
          trackMat(padRight.material as THREE.Material);
          padRight.rotation.set(Math.PI / 2, 0, Math.PI / 2, "ZYX");
          padRight.position.set(18.2, -20.0, 1.0);
          tpuPadsGroup.add(padLeft, padRight);
          spoutScadRoot.add(tpuPadsGroup);
          registerActor(tpuPadsGroup, "spout", 6, [0, 0, -34], [0, 26, 0]);

          const clampBoltsGroup = new THREE.Group();
          const m3ClampGeo = trackGeo(
            new THREE.CylinderGeometry(2.6, 2.6, 12, 14)
          );
          m3ClampGeo.rotateZ(Math.PI / 2);
          for (const sx of [-26.5, 26.5]) {
            for (const sy of [-8, 10]) {
              const bolt = new THREE.Mesh(m3ClampGeo, matStainless.clone());
              trackMat(bolt.material as THREE.Material);
              bolt.position.set(sx, sy, 14);
              clampBoltsGroup.add(bolt);
            }
          }
          spoutScadRoot.add(clampBoltsGroup);
          registerActor(clampBoltsGroup, "spout", 6, [0, 22, -24], [0, 18, 0]);

          // Step 7: 100-g-Wägezelle (TAL221) + HX711 AD-Wandler unterm Tropfdach
          const loadCellGroup = new THREE.Group();
          const beamMesh = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(27, 10, 6)),
            matAlu.clone()
          );
          trackMat(beamMesh.material as THREE.Material);
          beamMesh.position.set(31.5, 16, 19.2);

          // Weißes DMS-Messfeld oben auf dem Biegebalken
          const gaugePatch = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(9, 7.5, 0.8)),
            trackMat(
              new THREE.MeshStandardMaterial({
                color: 0xf8fafc,
                roughness: 0.6,
              })
            )
          );
          gaugePatch.position.set(31.5, 16, 22.4);

          // 2x M3-Befestigungsschrauben am festen Ende
          for (const bx of [20, 27.5]) {
            const lb = new THREE.Mesh(
              trackGeo(new THREE.CylinderGeometry(2.4, 2.4, 10, 14)),
              matStainless.clone()
            );
            trackMat(lb.material as THREE.Material);
            lb.rotation.x = Math.PI / 2;
            lb.position.set(bx, 16, 18);
            loadCellGroup.add(lb);
          }

          // HX711-Platine geschützt unterm Tropfdach (Z = 14..23 mm, Y = 5.5 mm)
          const hx711Pcb = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(20, 1.6, 9)),
            trackMat(
              new THREE.MeshStandardMaterial({
                color: 0x7e22ce,
                roughness: 0.45,
              })
            )
          );
          hx711Pcb.position.set(34, 5.5, 18.5);

          loadCellGroup.add(beamMesh, gaugePatch, hx711Pcb);
          spoutScadRoot.add(loadCellGroup);
          registerActor(loadCellGroup, "spout", 7, [26, 0, -14], [24, 0, 14]);

          // Step 8: Überlaufkorb (vevor_ueberlauf_korb.stl) + 4x M3x16 + 100-ml-Becherglas
          const basketGroup = new THREE.Group();
          basketGroup.position.set(0, 0, -87.0);
          const matKorb = trackMat(
            new THREE.MeshStandardMaterial({
              color: 0xea580c,
              roughness: 0.44,
              metalness: 0.14,
            })
          );
          basketGroup.add(new THREE.Mesh(geoKorb, matKorb));

          // 4x M3x16 Schrauben auf X = +-21.2 mm
          for (const bx of [-21.2, 21.2]) {
            for (const bz of [74, 65]) {
              const kb = new THREE.Mesh(
                trackGeo(new THREE.CylinderGeometry(2.4, 2.4, 16, 14)),
                matStainless.clone()
              );
              trackMat(kb.material as THREE.Material);
              kb.position.set(bx, -26, bz);
              basketGroup.add(kb);
            }
          }
          spoutScadRoot.add(basketGroup);
          registerActor(
            basketGroup,
            "spout",
            8,
            [0, -24, -36],
            [0, 0, -34],
            true
          );

          // 100-ml-Borosilikat-Becherglas (transparent mit Flüssigkeitsspiegel & Ausgussnase)
          const beakerGroup = new THREE.Group();
          const matGlass = trackMat(
            new THREE.MeshStandardMaterial({
              color: 0xe0f2fe,
              transparent: true,
              opacity: 0.34,
              roughness: 0.08,
              metalness: 0.1,
              depthWrite: false,
            })
          );
          const beakerWall = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(25.2, 25.0, 54.0, 32, 1, true)),
            matGlass
          );
          beakerWall.rotation.x = Math.PI / 2;
          beakerWall.position.set(38, 16, -56.5);

          const beakerBase = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(25.0, 25.0, 2.2, 32)),
            matGlass
          );
          beakerBase.rotation.x = Math.PI / 2;
          beakerBase.position.set(38, 16, -82.5);

          // Ausgussnase nach +Y
          const pourLip = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(4.5, 2.0, 7.0, 16, 1, false, 0, Math.PI)),
            matGlass
          );
          pourLip.position.set(38, 41.5, -31.5);

          // Destillat-Füllung im Becher
          const liquidFill = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(23.6, 23.6, 47.0, 28)),
            trackMat(
              new THREE.MeshStandardMaterial({
                color: 0x7dd3fc,
                transparent: true,
                opacity: 0.24,
                roughness: 0.12,
                depthWrite: false,
              })
            )
          );
          liquidFill.rotation.x = Math.PI / 2;
          liquidFill.position.set(38, 16, -58.5);

          beakerGroup.add(beakerWall, beakerBase, pourLip, liquidFill);
          spoutScadRoot.add(beakerGroup);
          registerActor(beakerGroup, "spout", 8, [0, 0, 44], [0, 0, -18]);

          // Step 9: Becherdeckel (becherdeckel.stl) + Ø 8 mm Silikonschlauch zum Becherboden
          const beakerLidGroup = new THREE.Group();
          beakerLidGroup.position.set(38, 16, -29.5);
          const matBecherdeckel = trackMat(
            new THREE.MeshStandardMaterial({
              color: 0x64748b,
              roughness: 0.42,
              metalness: 0.12,
            })
          );
          beakerLidGroup.add(new THREE.Mesh(geoBecherdeckel, matBecherdeckel));

          // Silikonschlauch Ø 8 mm außen in der Klemmbuchse (-16, -7) relativ zum Deckel
          const siliconeTube = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(4.0, 4.0, 51.0, 20)),
            trackMat(
              new THREE.MeshStandardMaterial({
                color: 0xf1f5f9,
                transparent: true,
                opacity: 0.68,
                roughness: 0.35,
              })
            )
          );
          siliconeTube.rotation.x = Math.PI / 2;
          siliconeTube.position.set(-16, -7, -23.0);
          beakerLidGroup.add(siliconeTube);

          spoutScadRoot.add(beakerLidGroup);
          registerActor(beakerLidGroup, "spout", 9, [0, 0, 38], [0, 0, 20]);

          // Step 10: ~50 ml Glassenkkörper am 0,3-mm-Draht + DS18B20 Edelstahlhülse
          const plummetAndProbeGroup = new THREE.Group();

          const plummetSub = new THREE.Group();
          plummetBobGroup = plummetSub;
          const matPlummetGlass = trackMat(
            new THREE.MeshStandardMaterial({
              color: 0xbae6fd,
              transparent: true,
              opacity: 0.65,
              roughness: 0.08,
              metalness: 0.15,
            })
          );
          const plummetBody = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(11.5, 11.5, 22.0, 24)),
            matPlummetGlass
          );
          plummetBody.rotation.x = Math.PI / 2;
          plummetBody.position.set(38, 16, -60);

          const plummetTop = new THREE.Mesh(
            trackGeo(new THREE.SphereGeometry(11.5, 24, 16)),
            matPlummetGlass
          );
          plummetTop.position.set(38, 16, -49);

          const plummetBot = new THREE.Mesh(
            trackGeo(new THREE.SphereGeometry(11.5, 24, 16)),
            matPlummetGlass
          );
          plummetBot.position.set(38, 16, -71);

          // Tarier-Ballast unten im Senkkörper (hält ihn senkrecht im Destillat)
          const ballast = new THREE.Mesh(
            trackGeo(new THREE.SphereGeometry(7.2, 18, 12)),
            trackMat(
              new THREE.MeshStandardMaterial({
                color: 0xb45309,
                metalness: 0.75,
                roughness: 0.3,
              })
            )
          );
          ballast.position.set(38, 16, -72.5);

          // 0,3-mm-V2A-Aufhängedraht (für Sichtbarkeit im 3D-Viewer leicht verstärkt dargestellt)
          const wireMesh = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(0.45, 0.45, 56.0, 10)),
            matStainless.clone()
          );
          trackMat(wireMesh.material as THREE.Material);
          wireMesh.rotation.x = Math.PI / 2;
          wireMesh.position.set(38, 16, -10.5);

          plummetSub.add(
            plummetBody,
            plummetTop,
            plummetBot,
            ballast,
            wireMesh
          );
          plummetAndProbeGroup.add(plummetSub);

          // Geschlossene Ø 6 x 50 mm DS18B20 Edelstahl-Tauchhülse bei (56, 16)
          const dsProbe = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(3.0, 3.0, 96.0, 20)),
            matStainless.clone()
          );
          trackMat(dsProbe.material as THREE.Material);
          dsProbe.rotation.x = Math.PI / 2;
          dsProbe.position.set(56, 16, -24.0);

          const dsBoot = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(3.8, 3.8, 14.0, 16)),
            matDarkPlastic.clone()
          );
          trackMat(dsBoot.material as THREE.Material);
          dsBoot.rotation.x = Math.PI / 2;
          dsBoot.position.set(56, 16, 28.0);

          plummetAndProbeGroup.add(dsProbe, dsBoot);
          spoutScadRoot.add(plummetAndProbeGroup);
          registerActor(
            plummetAndProbeGroup,
            "spout",
            10,
            [0, 0, 54],
            [0, 0, 42]
          );

          // =================================================================
          // TEIL C: KOMPLETT-ENDVORSCHAU AN DER VEVOR 4L DESTILLE (Schritt 11)
          // =================================================================

          const tableTopY = -220;

          // Arbeitsplatte
          const benchGroup = new THREE.Group();
          const benchBoard = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(720, 14, 460)),
            trackMat(
              new THREE.MeshStandardMaterial({
                color: 0x1e293b,
                roughness: 0.78,
                metalness: 0.08,
              })
            )
          );
          benchBoard.position.set(-105, tableTopY - 7, -45);
          benchGroup.add(benchBoard);
          fullRigRoot.add(benchGroup);
          registerActor(benchGroup, "complete", 11, [0, -25, 0], [0, -18, 0]);

          // Maßstäbliche VEVOR 4L Tischdestille hinter dem Auslaufblock (X = 0, Z = -134)
          const vevorStillGroup = new THREE.Group();
          const boilerX = 0;
          const boilerZ = -134;

          // Unterer schwarzer Gerätesockel
          const baseSkirt = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(96, 99, 34, 44)),
            matDarkPlastic.clone()
          );
          trackMat(baseSkirt.material as THREE.Material);
          baseSkirt.position.set(boilerX, tableTopY + 17, boilerZ);

          // Gebürsteter Edelstahl-Kesselkörper (4 Liter)
          const boilerBody = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(95, 95, 220, 48)),
            trackMat(
              new THREE.MeshStandardMaterial({
                color: 0xd1d5db,
                metalness: 0.84,
                roughness: 0.22,
              })
            )
          );
          boilerBody.position.set(boilerX, tableTopY + 144, boilerZ);

          // Schwarzer Tragegriff rechts am Kessel
          const sideHandle = new THREE.Mesh(
            trackGeo(new THREE.TorusGeometry(42, 6.5, 14, 28, Math.PI)),
            matDarkPlastic.clone()
          );
          trackMat(sideHandle.material as THREE.Material);
          sideHandle.rotation.z = -Math.PI / 2;
          sideHandle.position.set(boilerX + 94, tableTopY + 155, boilerZ);

          // C14-Kaltgerätebuchse unten + frei bleibende Original-Haubenbuchse seitlich am Kessel
          const c14Inlet = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(28, 20, 16)),
            matDarkPlastic.clone()
          );
          trackMat(c14Inlet.material as THREE.Material);
          c14Inlet.position.set(-72, tableTopY + 22, boilerZ - 64);

          const unusedHoodSocket = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(16, 22, 16)),
            matDarkPlastic.clone()
          );
          trackMat(unusedHoodSocket.material as THREE.Material);
          unusedHoodSocket.position.set(-88, tableTopY + 56, boilerZ - 34);

          vevorStillGroup.add(
            baseSkirt,
            boilerBody,
            sideHandle,
            c14Inlet,
            unusedHoodSocket
          );
          fullRigRoot.add(vevorStillGroup);
          registerActor(
            vevorStillGroup,
            "complete",
            11,
            [0, -30, -30],
            [0, 0, -45]
          );

          // VEVOR Kühlhaube oben (mit Lüfterschlitzen, rotierendem Lüfterrad & Auslauf-Dom)
          const vevorHoodGroup = new THREE.Group();
          const matHood = trackMat(
            new THREE.MeshStandardMaterial({
              color: 0xf1f5f9,
              roughness: 0.36,
              metalness: 0.08,
            })
          );
          const hoodCylinder = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(93, 97, 96, 48)),
            matHood
          );
          hoodCylinder.position.set(boilerX, 82, boilerZ);

          const hoodDome = new THREE.Mesh(
            trackGeo(
              new THREE.SphereGeometry(93, 44, 20, 0, Math.PI * 2, 0, Math.PI / 2)
            ),
            matHood.clone()
          );
          trackMat(hoodDome.material as THREE.Material);
          hoodDome.scale.set(1, 0.32, 1);
          hoodDome.position.set(boilerX, 130, boilerZ);

          // Dunkles Lüftergitter oben + rotierende Lüfterflügel darunter
          const grilleDisc = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(64, 68, 5, 36)),
            matDarkPlastic.clone()
          );
          trackMat(grilleDisc.material as THREE.Material);
          grilleDisc.position.set(boilerX, 158, boilerZ);

          const blades = new THREE.Group();
          blades.position.set(boilerX, 154, boilerZ);
          fanBladesGroup = blades;
          for (let b = 0; b < 5; b++) {
            const blade = new THREE.Mesh(
              trackGeo(new THREE.BoxGeometry(52, 2.2, 13)),
              trackMat(
                new THREE.MeshStandardMaterial({
                  color: 0x38bdf8,
                  roughness: 0.4,
                })
              )
            );
            blade.rotation.y = (b * Math.PI * 2) / 5;
            blades.add(blade);
          }

          // Übergangs-Nase von der Kühlhaube zum vorderen Edelstahl-Auslaufblock (0, 0..36, 0)
          const hoodNose = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(44, 34, 118)),
            matHood.clone()
          );
          trackMat(hoodNose.material as THREE.Material);
          hoodNose.position.set(0, 51, -56);

          vevorHoodGroup.add(hoodCylinder, hoodDome, grilleDisc, blades, hoodNose);
          fullRigRoot.add(vevorHoodGroup);
          registerActor(
            vevorHoodGroup,
            "complete",
            11,
            [0, 35, 0],
            [0, 48, -25],
            true
          );

          // Großes Sammelglas (~1,5 L) auf der Arbeitsplatte direkt unter dem Überlauf
          const jarGroup = new THREE.Group();
          const jarGlassMat = trackMat(
            new THREE.MeshStandardMaterial({
              color: 0xe0f2fe,
              transparent: true,
              opacity: 0.32,
              roughness: 0.08,
              metalness: 0.1,
              depthWrite: false,
            })
          );
          const jarWall = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(48, 46, 108, 36, 1, true)),
            jarGlassMat
          );
          jarWall.position.set(-38, tableTopY + 54, 48);
          const jarBase = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(46, 46, 4, 36)),
            jarGlassMat
          );
          jarBase.position.set(-38, tableTopY + 2, 48);
          const jarLiquid = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(44.5, 43.5, 58, 32)),
            trackMat(
              new THREE.MeshStandardMaterial({
                color: 0x38bdf8,
                transparent: true,
                opacity: 0.28,
                roughness: 0.1,
                depthWrite: false,
              })
            )
          );
          jarLiquid.position.set(-38, tableTopY + 31, 48);
          jarGroup.add(jarWall, jarBase, jarLiquid);
          fullRigRoot.add(jarGroup);
          registerActor(jarGroup, "complete", 11, [0, 0, 42], [0, 0, 38]);

          // Alle 4 äußeren Verbindungsleitungen als 3D-Kabel
          // Steuerbox liegt in Schritt 11 bei boxWorldRoot.position = (-355, -220, 45)
          const cablesGroup = new THREE.Group();

          // 1) Geschirmtes GX12-5P-Sensorkabel (rechts an Steuerbox -> hoch zum Auslaufkopf)
          const gxCable = makeTube(
            [
              [-142, tableTopY + 42, -53],
              [-112, tableTopY + 44, -44],
              [-94, -105, -18],
              [-76, -15, 6],
              [-54, 24, 16],
            ],
            2.6,
            0x0284c7
          );
          trackGeo(gxCable.geometry);
          trackMat(gxCable.material as THREE.Material);

          // 2) Ausgang 1 (orange): Geregelter Heizkessel -> endet auf abziehbarem C13-Kaltgerätestecker am VEVOR-Sockel
          const heaterCable = makeTube(
            [
              [-368, tableTopY + 42, -31],
              [-392, tableTopY + 26, -65],
              [-360, tableTopY + 12, -165],
              [-195, tableTopY + 12, -210],
              [-86, tableTopY + 22, -206],
            ],
            3.2,
            0xea580c
          );
          trackGeo(heaterCable.geometry);
          trackMat(heaterCable.material as THREE.Material);

          const c13Plug = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(22, 16, 22)),
            matDarkPlastic.clone()
          );
          trackMat(c13Plug.material as THREE.Material);
          c13Plug.position.set(-76, tableTopY + 22, -202);

          // 3) Ausgang 2 (grün): Dauer-230V -> endet auf Steckkupplung am Tisch,
          //    in die das originale kurze schwarze VEVOR-Haubenkabel eingesteckt wird (kein Abschneiden!)
          const fanCable = makeTube(
            [
              [-368, tableTopY + 42, -69],
              [-396, tableTopY + 28, -108],
              [-330, tableTopY + 12, -182],
              [-176, tableTopY + 12, -188],
            ],
            2.9,
            0x16a34a
          );
          trackGeo(fanCable.geometry);
          trackMat(fanCable.material as THREE.Material);

          // Sichtbare Steckkupplung (grüne Kupplungsbuchse + schwarzer Original-Haubenstecker)
          const fanSocketCoupler = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(8.5, 8.5, 26, 20)),
            trackMat(
              new THREE.MeshStandardMaterial({
                color: 0x16a34a,
                roughness: 0.4,
              })
            )
          );
          fanSocketCoupler.rotation.z = Math.PI / 2;
          fanSocketCoupler.position.set(-164, tableTopY + 12, -188);

          const vevorHoodPlug = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(7.8, 7.8, 22, 20)),
            matDarkPlastic.clone()
          );
          trackMat(vevorHoodPlug.material as THREE.Material);
          vevorHoodPlug.rotation.z = Math.PI / 2;
          vevorHoodPlug.position.set(-142, tableTopY + 12, -188);

          // Originales schwarzes VEVOR-Haubenkabel (bleibt komplett ungeschnitten an der Haube!)
          const origHoodCord = makeTube(
            [
              [-131, tableTopY + 12, -188],
              [-104, tableTopY + 38, -196],
              [-82, -35, -204],
              [-62, 72, -202],
            ],
            2.6,
            0x111827
          );
          trackGeo(origHoodCord.geometry);
          trackMat(origHoodCord.material as THREE.Material);

          // 4) PG11 Netzzuleitung über 30-mA-FI/RCD (vorne links)
          const mainsInCable = makeTube(
            [
              [-368, tableTopY + 42, 11],
              [-405, tableTopY + 26, 22],
              [-436, tableTopY + 10, 38],
            ],
            3.5,
            0x475569
          );
          trackGeo(mainsInCable.geometry);
          trackMat(mainsInCable.material as THREE.Material);

          // Angedeuteter 30-mA-FI-Zwischenstecker links außen auf der Werkbank
          const rcdBlock = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(28, 22, 42)),
            trackMat(
              new THREE.MeshStandardMaterial({
                color: 0xf8fafc,
                roughness: 0.4,
              })
            )
          );
          rcdBlock.position.set(-442, tableTopY + 11, 44);

          cablesGroup.add(
            gxCable,
            heaterCable,
            c13Plug,
            fanCable,
            fanSocketCoupler,
            vevorHoodPlug,
            origHoodCord,
            mainsInCable,
            rcdBlock
          );
          fullRigRoot.add(cablesGroup);
          registerActor(cablesGroup, "complete", 11, [-28, 0, 0], [-20, 0, 0]);

          // Destillat-Tropfen für die Live-Fluss-Animation (entlang flowPathCurve)
          const dropGeo = trackGeo(new THREE.SphereGeometry(2.3, 12, 10));
          const dropMat = trackMat(
            new THREE.MeshStandardMaterial({
              color: 0x38bdf8,
              emissive: 0x0284c7,
              emissiveIntensity: 0.45,
              roughness: 0.1,
            })
          );
          for (let d = 0; d < 14; d++) {
            const drop = new THREE.Mesh(dropGeo, dropMat);
            scene.add(drop);
            flowDrops.push(drop);
          }

          stepStartMsRef.current = performance.now();
          setStatus("ready");
        }
      )
      .catch(() => {
        if (!cancelled) setStatus("error");
      });

    let rafId = 0;
    const animate = () => {
      rafId = window.requestAnimationFrame(animate);
      const now = performance.now();
      const activeStep = stepRef.current;
      const explodeAmt = explodeRef.current;
      const isXray = xrayRef.current;

      // Kamera-Übergang bei Schrittwechsel
      const tween = camTweenRef.current;
      if (tween && tween.active) {
        const u = easeOutCubic((now - tween.startMs) / 620);
        camera.position.lerpVectors(tween.fromPos, tween.toPos, u);
        controls.target.lerpVectors(tween.fromTarget, tween.toTarget, u);
        if (u >= 1) tween.active = false;
      }

      controls.autoRotate = autoRotateRef.current;
      controls.update();

      // Phasen-Sichtbarkeit & Positionierung der Hauptgruppen
      const isBoxPhase = activeStep >= 1 && activeStep <= 5;
      const isSpoutPhase = activeStep >= 6 && activeStep <= 10;
      const isCompletePhase = activeStep === 11;

      boxWorldRoot.visible = isBoxPhase || isCompletePhase;
      spoutWorldRoot.visible = isSpoutPhase || isCompletePhase;
      fullRigRoot.visible = isCompletePhase;

      if (isCompletePhase) {
        boxWorldRoot.position.set(-355, -220, 45);
        grid.position.y = -235;
      } else if (isSpoutPhase) {
        boxWorldRoot.position.set(0, 0, 0);
        grid.position.y = -112;
      } else {
        boxWorldRoot.position.set(0, 0, 0);
        grid.position.y = -3;
      }

      // Einzel-Aktoren aktualisieren (Einbau-Gleiten + Explosion + Röntgen + Highlight)
      const stepElapsed = (now - stepStartMsRef.current) / 680;
      const entryProgress = easeOutCubic(stepElapsed);

      for (const actor of actors) {
        let contextVisible = false;
        if (isCompletePhase) {
          contextVisible = true;
        } else if (isBoxPhase && actor.context === "box") {
          contextVisible = activeStep >= actor.appearStep;
        } else if (isSpoutPhase && actor.context === "spout") {
          contextVisible = activeStep >= actor.appearStep;
        }

        actor.group.visible = contextVisible;
        if (!contextVisible) continue;

        const isNewThisStep = !isCompletePhase && actor.appearStep === activeStep;
        const slideFactor = isNewThisStep ? 1 - entryProgress : 0;

        actor.group.position
          .copy(actor.basePos)
          .addScaledVector(actor.entryOffset, slideFactor)
          .addScaledVector(actor.explodeOffset, explodeAmt);

        // In Schritt 4 schwebt der vormontierte Deckel 34 mm über der Wanne,
        // in Schritt 5 gleitet er sanft von +34 mm auf die Dichtung herunter!
        if (actor.group === lidAssemblyGroup) {
          if (activeStep === 4) {
            actor.group.position.z += 34;
          } else if (activeStep === 5) {
            actor.group.position.z += 34 * (1 - entryProgress);
          }
        }

        // Dezentes Aufleuchten neu eingebauter Teile
        const pulse =
          isNewThisStep && stepElapsed < 2.2
            ? Math.max(0, Math.sin(stepElapsed * Math.PI * 1.4)) * 0.22
            : 0;
        for (const m of actor.highlightMats) {
          m.emissive.setHex(pulse > 0.01 ? 0x2563eb : 0x000000);
          m.emissiveIntensity = pulse;
        }

        // Röntgen-Modus für Gehäusewände, Deckel, Korb & VEVOR-Haube
        for (const s of actor.shellMats) {
          s.mat.transparent = isXray || s.baseOpacity < 1;
          s.mat.opacity = isXray ? 0.26 : s.baseOpacity;
          s.mat.depthWrite = !isXray && s.baseOpacity >= 1;
        }
      }

      // Aktivkohle-Beutel nur in Schritt 6 animiert herausziehen
      if (sachetGroup) {
        sachetGroup.visible = activeStep === 6;
        if (activeStep === 6) {
          const pull = easeOutCubic(Math.min(1, (now - stepStartMsRef.current) / 1100));
          sachetGroup.position.set(0, 8 + pull * 54, 16 + pull * 6);
        }
      }

      // Sanftes Auftriebs-Schweben des Senkkörpers & Lüfterrotation in der Endvorschau
      if (plummetBobGroup) {
        plummetBobGroup.position.z =
          activeStep >= 10 && flowRef.current
            ? Math.sin(now * 0.0032) * 0.85
            : 0;
      }
      if (fanBladesGroup && isCompletePhase) {
        fanBladesGroup.rotation.y = now * 0.008;
      }

      // Destillat-Fluss-Animation (Schritt 10 & 11)
      const showFlow =
        (activeStep === 11 || activeStep === 10) &&
        flowRef.current &&
        explodeAmt < 0.15;
      const maxCurveT = activeStep === 11 ? 1.0 : 0.78;
      for (let i = 0; i < flowDrops.length; i++) {
        const drop = flowDrops[i];
        drop.visible = showFlow;
        if (showFlow) {
          const t =
            (((now * 0.00024 + i / flowDrops.length) % 1) + 1) % 1;
          const scaledT = t * maxCurveT;
          flowPathCurve.getPointAt(scaledT, drop.position);
        }
      }

      renderer.render(scene, camera);
    };
    animate();

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 720;
      const h = container.clientHeight || 480;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", onResize);

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", onResize);
      controls.removeEventListener("start", cancelTweenOnInteract);
      controls.dispose();
      renderer.dispose();
      for (const g of disposableGeos) g.dispose();
      for (const m of disposableMats) m.dispose();
      for (const t of disposableTextures) t.dispose();
      cameraRef.current = null;
      controlsRef.current = null;
    };
  }, [inView]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      triggerStepTransition(stepNum + 1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      triggerStepTransition(stepNum - 1);
    }
  };

  return (
    <div
      ref={wrapperRef}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      className="overflow-hidden rounded-xl border outline-none focus-visible:ring-2"
      style={{
        backgroundColor: "var(--bg-card)",
        borderColor: "var(--rule)",
      }}
    >
      {/* Phasen-Umschalter */}
      <div
        className="flex flex-wrap items-center justify-between gap-2 border-b px-3.5 py-3 sm:px-5"
        style={{ backgroundColor: "var(--bg-subtle)", borderColor: "var(--rule)" }}
      >
        <div className="flex flex-wrap gap-1.5">
          {ASSEMBLY_PHASES.map((p) => {
            const active = currentMeta.phase === p.id;
            const isFinal = p.id === "complete";
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => triggerStepTransition(p.firstStep)}
                className="rounded-lg border px-3 py-1.5 text-left text-xs font-semibold transition cursor-pointer"
                style={{
                  backgroundColor: active
                    ? isFinal
                      ? "var(--amber)"
                      : "var(--copper)"
                    : "var(--bg-card)",
                  borderColor: active
                    ? isFinal
                      ? "var(--amber)"
                      : "var(--copper)"
                    : "var(--rule)",
                  color: active ? "#ffffff" : "var(--ink)",
                }}
              >
                <span>{p.label}</span>
                <span
                  className="ml-1.5 font-mono text-[10px]"
                  style={{ opacity: active ? 0.9 : 0.65 }}
                >
                  ({p.rangeLabel})
                </span>
              </button>
            );
          })}
        </div>

        <span
          className="font-mono text-[11px] font-semibold"
          style={{ color: "var(--ink-faint)" }}
        >
          Schritt {stepNum} von {ASSEMBLY_STEPS.length} · Pfeiltasten ←/→ aktiv
        </span>
      </div>

      {/* 11-Schritte-Fortschrittsleiste */}
      <div
        className="flex gap-1.5 overflow-x-auto border-b px-3.5 py-2.5 sm:px-5"
        style={{ backgroundColor: "var(--bg-card)", borderColor: "var(--rule)" }}
      >
        {ASSEMBLY_STEPS.map((s) => {
          const isCurrent = s.step === stepNum;
          const isDone = s.step < stepNum;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => triggerStepTransition(s.step)}
              className="shrink-0 rounded-md border px-2.5 py-1 font-mono text-[11px] font-medium transition cursor-pointer"
              style={{
                backgroundColor: isCurrent
                  ? s.step === 11
                    ? "var(--amber-soft)"
                    : "var(--copper-soft)"
                  : isDone
                  ? "var(--bg-subtle)"
                  : "var(--bg-card)",
                borderColor: isCurrent
                  ? s.step === 11
                    ? "var(--amber)"
                    : "var(--copper)"
                  : "var(--rule)",
                color: isCurrent
                  ? s.step === 11
                    ? "var(--amber)"
                    : "var(--copper)"
                  : isDone
                  ? "var(--ink)"
                  : "var(--ink-muted)",
              }}
            >
              {isDone ? "✓ " : ""}
              {s.shortTitle}
            </button>
          );
        })}
      </div>

      {/* Hauptbereich: 3D-Bühne links + Schritt-Anleitung rechts */}
      <div className="grid lg:grid-cols-[1.55fr_1fr]">
        <div className="flex flex-col border-b lg:border-b-0 lg:border-r" style={{ borderColor: "var(--rule)" }}>
          <div className="relative h-[410px] sm:h-[500px] w-full bg-[#0f172a]">
            <div ref={mountRef} className="h-full w-full" />

            {/* Status-Badge oben links im 3D-Fenster */}
            <div className="pointer-events-none absolute left-3 top-3 flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-slate-900/85 px-2.5 py-1 font-mono text-[11px] font-semibold text-sky-300 border border-slate-700/80">
                {currentMeta.phaseLabel}
              </span>
              {stepNum === 6 && (
                <span className="rounded-md bg-red-950/90 px-2.5 py-1 font-mono text-[11px] font-semibold text-red-200 border border-red-700/70">
                  Rot markiert: Kohlebeutel herausziehen
                </span>
              )}
            </div>

            {status === "loading" && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center font-mono text-xs text-slate-300">
                Alle 7 CAD-Bauteile & Kaufteile werden für die 3D-Montage geladen…
              </div>
            )}
            {status === "error" && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center px-6 text-center font-mono text-xs text-red-400">
                WebGL-3D-Ansicht konnte im Browser nicht initialisiert werden.
              </div>
            )}

            {/* Untere Overlay-Steuerung im 3D-Fenster */}
            <div className="absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2">
              <span className="hidden sm:inline-block rounded bg-slate-900/85 px-2.5 py-1 font-mono text-[11px] text-slate-300">
                Ziehen: 3D drehen · Mausrad/Pinch: Zoom · Rechtsklick: Verschieben
              </span>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={replayStepAnimation}
                  className="rounded bg-slate-800/90 px-2.5 py-1 font-mono text-[11px] text-white hover:bg-slate-700 cursor-pointer"
                >
                  ↻ Einbau zeigen
                </button>
                <button
                  type="button"
                  onClick={() => setXray((v) => !v)}
                  className="rounded px-2.5 py-1 font-mono text-[11px] font-semibold text-white transition cursor-pointer"
                  style={{
                    backgroundColor: xray ? "#0284c7" : "rgba(30, 41, 59, 0.9)",
                  }}
                >
                  {xray ? "Röntgen: AN" : "Röntgen-Blick"}
                </button>
                {(stepNum === 10 || stepNum === 11) && (
                  <button
                    type="button"
                    onClick={() => setFlowActive((v) => !v)}
                    className="rounded px-2.5 py-1 font-mono text-[11px] font-semibold text-white transition cursor-pointer"
                    style={{
                      backgroundColor: flowActive
                        ? "#0ea5e9"
                        : "rgba(30, 41, 59, 0.9)",
                    }}
                  >
                    {flowActive ? "⏸ Destillat-Fluss" : "▶ Destillat-Fluss"}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setAutoRotate((v) => !v)}
                  className="rounded bg-slate-800/90 px-2.5 py-1 font-mono text-[11px] text-white hover:bg-slate-700 cursor-pointer"
                >
                  {autoRotate ? "⏸ Rotation" : "▶ Rotation"}
                </button>
              </div>
            </div>
          </div>

          {/* Explosions-Schieberegler & Farb-Legende unter dem 3D-Fenster */}
          <div
            className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs"
            style={{ backgroundColor: "var(--bg-subtle)" }}
          >
            <div className="flex items-center gap-3 min-w-[230px] flex-1">
              <label
                htmlFor="explode-slider"
                className="font-mono text-[11px] font-semibold whitespace-nowrap"
                style={{ color: "var(--ink)" }}
              >
                Explosionsansicht: {explodePct} %
              </label>
              <input
                id="explode-slider"
                type="range"
                min={0}
                max={100}
                value={explodePct}
                onChange={(e) => setExplodePct(Number(e.target.value))}
                className="h-1.5 w-full max-w-[220px] accent-[#2F80ED] cursor-pointer"
              />
              {explodePct > 0 && (
                <button
                  type="button"
                  onClick={() => setExplodePct(0)}
                  className="font-mono text-[11px] underline cursor-pointer"
                  style={{ color: "var(--copper)" }}
                >
                  Zusammenfügen
                </button>
              )}
            </div>

            {stepNum === 11 && (
              <div className="flex flex-wrap items-center gap-3 font-mono text-[11px]" style={{ color: "var(--ink-muted)" }}>
                <span>
                  <span className="inline-block h-2 w-2 rounded-full bg-[#0284c7] mr-1" />
                  GX12 Sensor
                </span>
                <span>
                  <span className="inline-block h-2 w-2 rounded-full bg-[#ea580c] mr-1" />
                  Ausgang 1 Kessel
                </span>
                <span>
                  <span className="inline-block h-2 w-2 rounded-full bg-[#16a34a] mr-1" />
                  Ausgang 2 Lüfter
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Rechte Spalte: Konkrete Bau- & Prüfanweisung für den aktiven Schritt */}
        <div className="flex flex-col justify-between p-4 sm:p-5">
          <div className="space-y-3.5">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span
                  className="font-mono text-[11px] font-bold uppercase"
                  style={{
                    color: stepNum === 11 ? "#b45309" : "var(--copper)",
                  }}
                >
                  Montageschritt {currentMeta.step} / {ASSEMBLY_STEPS.length}
                </span>
              </div>
              <h3 className="mt-1 text-base sm:text-lg font-bold leading-snug">
                {currentMeta.title}
              </h3>
              <p
                className="mt-1.5 text-xs sm:text-sm leading-relaxed"
                style={{ color: "var(--ink-muted)" }}
              >
                {currentMeta.summary}
              </p>
            </div>

            {/* Bauteile in diesem Schritt */}
            <div
              className="rounded-lg border p-3 text-xs"
              style={{
                backgroundColor: "var(--bg-subtle)",
                borderColor: "var(--rule)",
              }}
            >
              <div
                className="font-mono text-[11px] font-semibold uppercase"
                style={{ color: "var(--ink-faint)" }}
              >
                Eingesetzte Teile
              </div>
              <ul className="mt-1.5 space-y-1 leading-relaxed">
                {currentMeta.partsUsed.map((part) => (
                  <li key={part} className="flex items-start gap-1.5">
                    <span style={{ color: "var(--copper)" }}>•</span>
                    <span>{part}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Schrauben, Werkzeug & Einbaurichtung */}
            <div
              className="rounded-lg border p-3 text-xs space-y-2 leading-relaxed"
              style={{
                backgroundColor: "var(--bg-subtle)",
                borderColor: "var(--rule)",
              }}
            >
              <div>
                <strong>Schrauben & Hilfsmittel:</strong>{" "}
                <span style={{ color: "var(--ink-muted)" }}>
                  {currentMeta.fastenersAndTools.join(" · ")}
                </span>
              </div>
              <div>
                <strong>Einbaurichtung:</strong>{" "}
                <span style={{ color: "var(--ink-muted)" }}>
                  {currentMeta.directionHint}
                </span>
              </div>
            </div>

            {/* Prüfpunkt */}
            <div
              className="rounded-lg border p-3 text-xs leading-relaxed"
              style={{
                backgroundColor: "var(--moss-soft)",
                borderColor: "var(--moss)",
              }}
            >
              <strong style={{ color: "var(--moss)" }}>Prüfpunkt:</strong>{" "}
              <span>{currentMeta.checkPoint}</span>
            </div>

            {currentMeta.safetyNote && (
              <div
                className="rounded-lg border p-2.5 text-xs leading-relaxed"
                style={{
                  backgroundColor: "var(--danger-soft)",
                  borderColor: "var(--danger)",
                }}
              >
                <strong style={{ color: "var(--danger)" }}>Sicherheit:</strong>{" "}
                <span>{currentMeta.safetyNote}</span>
              </div>
            )}
          </div>

          {/* Vor / Zurück Navigation */}
          <div
            className="mt-5 flex items-center justify-between gap-2.5 border-t pt-3.5"
            style={{ borderColor: "var(--rule)" }}
          >
            <button
              type="button"
              disabled={stepNum <= 1}
              onClick={() => triggerStepTransition(stepNum - 1)}
              className="rounded-lg border px-3.5 py-2 font-mono text-xs font-semibold transition disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              style={{
                backgroundColor: "var(--bg-subtle)",
                borderColor: "var(--rule)",
                color: "var(--ink)",
              }}
            >
              ← Zurück
            </button>

            {stepNum < ASSEMBLY_STEPS.length ? (
              <button
                type="button"
                onClick={() => triggerStepTransition(stepNum + 1)}
                className="flex-1 rounded-lg px-4 py-2 font-mono text-xs font-bold text-white transition hover:opacity-95 cursor-pointer"
                style={{
                  backgroundColor:
                    stepNum === 10 ? "var(--amber)" : "var(--copper)",
                }}
              >
                {stepNum === 10
                  ? "Zur Komplett-Endvorschau an der VEVOR →"
                  : `Weiter zu Schritt ${stepNum + 1} →`}
              </button>
            ) : (
              <a
                href="#inbetriebnahme"
                className="flex-1 rounded-lg px-4 py-2 text-center font-mono text-xs font-bold text-white transition hover:opacity-95"
                style={{ backgroundColor: "var(--moss)" }}
              >
                Weiter zu 08 · Inbetriebnahme & App →
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
