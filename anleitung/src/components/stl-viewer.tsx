"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { STLLoader } from "three/examples/jsm/loaders/STLLoader.js";
import { STL_PARTS, StlPartMeta } from "@/data/hardware";

export function StlViewer() {
  const [selected, setSelected] = useState<StlPartMeta>(STL_PARTS[0]);
  const [wireframe, setWireframe] = useState(false);
  const [autoRotate, setAutoRotate] = useState(true);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [inView, setInView] = useState(false);

  const mountRef = useRef<HTMLDivElement | null>(null);
  const meshRef = useRef<THREE.Mesh | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);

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
      { rootMargin: "200px" }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    if (!inView) return;
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 640;
    const height = container.clientHeight || 380;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#111722");

    const grid = new THREE.GridHelper(240, 24, 0x3b4961, 0x1e293b);
    grid.position.y = -45;
    scene.add(grid);

    const camera = new THREE.PerspectiveCamera(42, width / height, 1, 1500);
    camera.position.set(150, 120, 175);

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

    const ambient = new THREE.HemisphereLight(0xfff7ed, 0x1e293b, 1.15);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.25);
    keyLight.position.set(140, 200, 120);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x60a5fa, 0.55);
    rimLight.position.set(-140, -60, -120);
    scene.add(rimLight);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.autoRotate = autoRotate;
    controls.autoRotateSpeed = 1.1;
    controlsRef.current = controls;

    let cancelled = false;
    setStatus("loading");

    const loader = new STLLoader();
    loader.load(
      selected.file,
      (geometry) => {
        if (cancelled) return;
        geometry.computeVertexNormals();
        geometry.center();
        geometry.computeBoundingBox();

        const box = geometry.boundingBox;
        const size = new THREE.Vector3();
        box?.getSize(size);

        const material = new THREE.MeshStandardMaterial({
          color: new THREE.Color(selected.colorHex),
          roughness: 0.42,
          metalness: 0.14,
          wireframe,
        });

        const mesh = new THREE.Mesh(geometry, material);
        // OpenSCAD nutzt Z nach oben -> in Three.js Y nach oben drehen
        mesh.rotation.x = -Math.PI / 2;
        scene.add(mesh);
        meshRef.current = mesh;

        // Bodenraster passend unter das Objekt setzen
        const maxDim = Math.max(size.x, size.y, size.z, 40);
        grid.position.y = -size.z / 2 - 2;
        const dist = maxDim * 1.65;
        camera.position.set(dist, dist * 0.78, dist * 1.05);
        controls.target.set(0, 0, 0);
        controls.update();

        setStatus("ready");
      },
      undefined,
      () => {
        if (!cancelled) setStatus("error");
      }
    );

    let rafId = 0;
    const animate = () => {
      rafId = window.requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 640;
      const h = container.clientHeight || 380;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", onResize);

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", onResize);
      controls.dispose();
      renderer.dispose();
      meshRef.current = null;
      controlsRef.current = null;
    };
  }, [selected, inView]);

  useEffect(() => {
    if (meshRef.current) {
      const mat = meshRef.current.material as THREE.MeshStandardMaterial;
      mat.wireframe = wireframe;
    }
  }, [wireframe]);

  useEffect(() => {
    if (controlsRef.current) {
      controlsRef.current.autoRotate = autoRotate;
    }
  }, [autoRotate]);

  return (
    <div
      className="overflow-hidden rounded-xl border"
      style={{ backgroundColor: "var(--bg-card)", borderColor: "var(--rule)" }}
    >
      {/* Teile-Auswahlleiste */}
      <div
        className="flex flex-wrap gap-1.5 border-b p-3 sm:p-4"
        style={{ backgroundColor: "var(--bg-subtle)", borderColor: "var(--rule)" }}
      >
        {STL_PARTS.map((p) => {
          const active = selected.id === p.id;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => setSelected(p)}
              className="rounded-lg border px-2.5 py-1.5 text-left text-xs font-medium transition cursor-pointer"
              style={{
                backgroundColor: active ? "var(--copper)" : "var(--bg-card)",
                borderColor: active ? "var(--copper)" : "var(--rule)",
                color: active ? "#ffffff" : "var(--ink)",
              }}
            >
              {p.title}
            </button>
          );
        })}
      </div>

      {/* 3D Canvas + Seitenleiste mit Druckparametern */}
      <div className="grid lg:grid-cols-[1.5fr_1fr]">
        <div className="relative h-[320px] sm:h-[410px] w-full bg-[#111722]">
          <div ref={mountRef} className="h-full w-full" />

          {status === "loading" && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center font-mono text-xs text-slate-300">
              3D-Geometrie wird geladen…
            </div>
          )}
          {status === "error" && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center font-mono text-xs text-red-400">
              STL konnte im Browser nicht geladen werden — Download unten nutzen.
            </div>
          )}

          {/* Steuerelemente im 3D-Fenster */}
          <div className="absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2">
            <span className="rounded bg-slate-900/80 px-2.5 py-1 font-mono text-[11px] text-slate-300">
              1 Finger: Drehen · 2 Finger / Mausrad: Zoom
            </span>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => setAutoRotate((v) => !v)}
                className="rounded bg-slate-800/90 px-2.5 py-1 font-mono text-[11px] text-white hover:bg-slate-700 cursor-pointer"
              >
                {autoRotate ? "⏸ Rotation" : "▶ Rotation"}
              </button>
              <button
                type="button"
                onClick={() => setWireframe((v) => !v)}
                className="rounded bg-slate-800/90 px-2.5 py-1 font-mono text-[11px] text-white hover:bg-slate-700 cursor-pointer"
              >
                {wireframe ? "Fläche" : "Drahtgitter"}
              </button>
            </div>
          </div>
        </div>

        {/* Technische Druckkarte */}
        <div className="flex flex-col justify-between p-4 sm:p-5">
          <div className="space-y-3.5">
            <div>
              <span
                className="font-mono text-[11px] font-semibold uppercase"
                style={{ color: "var(--copper)" }}
              >
                2-Manifold geprüft · OpenSCAD CAD
              </span>
              <h3 className="mt-0.5 text-lg font-bold">{selected.title}</h3>
              <p className="mt-1 text-xs sm:text-sm leading-relaxed" style={{ color: "var(--ink-muted)" }}>
                {selected.purpose}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div
                className="rounded-lg border p-2.5"
                style={{ backgroundColor: "var(--bg-subtle)", borderColor: "var(--rule)" }}
              >
                <div className="font-mono text-[11px]" style={{ color: "var(--ink-faint)" }}>
                  Außenmaße
                </div>
                <div className="mt-0.5 font-mono text-xs font-bold">{selected.dims}</div>
              </div>
              <div
                className="rounded-lg border p-2.5"
                style={{ backgroundColor: "var(--bg-subtle)", borderColor: "var(--rule)" }}
              >
                <div className="font-mono text-[11px]" style={{ color: "var(--ink-faint)" }}>
                  Richt-Druckzeit
                </div>
                <div className="mt-0.5 font-mono text-xs font-bold">{selected.printTime}</div>
              </div>
            </div>

            <div
              className="rounded-lg border p-3 text-xs leading-relaxed"
              style={{ backgroundColor: "var(--bg-subtle)", borderColor: "var(--rule)" }}
            >
              <div>
                <strong>Material:</strong> {selected.material}
              </div>
              <div className="mt-1.5">
                <strong>Druckbett-Lage:</strong> {selected.orientation}
              </div>
            </div>
          </div>

          <div className="mt-5 flex flex-col gap-2 pt-3 border-t" style={{ borderColor: "var(--rule)" }}>
            <a
              href={selected.file}
              download
              className="inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 font-mono text-xs font-bold text-white transition hover:opacity-90"
              style={{ backgroundColor: "var(--copper)" }}
            >
              ⬇ {selected.id}.stl herunterladen
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
