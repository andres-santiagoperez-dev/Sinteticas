"use client";

import React, { Suspense, useMemo, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { Environment, OrbitControls, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { Moon, Sun } from "lucide-react";
import { Court, VenueOperationalState } from "@/data/seed";
import { CourtStatus, getCourtStatusAtSlot } from "@/lib/domain";

interface StadiumPreview3DProps {
  venue: VenueOperationalState;
  dateId: string;
  hour: number;
  selectedCourtId?: string | null;
  onSelectCourt?: (court: Court) => void;
}

function toWorld(x: number, y: number, w: number, h: number) {
  const scale = 0.042;
  const cx = (x + w / 2 - 490) * scale;
  const cz = (y + h / 2 - 310) * scale;
  const ww = w * scale;
  const wd = h * scale;
  return { cx, cz, ww, wd };
}

function ClonedModel({
  url,
  position,
  scale = 1,
  rotationY = 0,
}: {
  url: string;
  position: [number, number, number];
  scale?: number;
  rotationY?: number;
}) {
  const gltf = useGLTF(url);
  const cloned = useMemo(() => gltf.scene.clone(true), [gltf.scene]);
  return <primitive object={cloned} position={position} scale={scale} rotation={[0, rotationY, 0]} />;
}

function CourtMesh3D({
  court,
  status,
  selected,
  onSelect,
}: {
  court: Court;
  status: CourtStatus;
  selected: boolean;
  onSelect: () => void;
}) {
  const { cx, cz, ww, wd } = toWorld(court.x, court.y, court.w, court.h);

  const surfaceColor = useMemo(() => {
    if (!court.active || status === "blocked") return "#78350f";
    if (status === "occupied") return "#9f1239";
    if (status === "partial") return "#0369a1";
    if (court.sport === "padel") return "#1d4ed8";
    if (court.sport === "tenis") return "#b45309";
    if (court.sport === "voley") return "#6d28d9";
    return "#15803d";
  }, [court.active, court.sport, status]);

  const borderColor = useMemo(() => {
    if (selected) return "#ffffff";
    if (!court.active || status === "blocked") return "#f59e0b";
    if (status === "occupied") return "#fb7185";
    return "#34d399";
  }, [court.active, selected, status]);

  return (
    <group position={[cx, 0, cz]}>
      {/* Base de cancha */}
      <mesh
        position={[0, 0.08, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onSelect();
        }}
      >
        <boxGeometry args={[ww, 0.16, wd]} />
        <meshStandardMaterial color={surfaceColor} roughness={0.75} metalness={0.05} />
      </mesh>

      {/* Marco perimetral */}
      <mesh position={[0, 0.18, 0]}>
        <boxGeometry args={[ww + 0.16, 0.04, wd + 0.16]} />
        <meshStandardMaterial
          color={borderColor}
          emissive={new THREE.Color(borderColor)}
          emissiveIntensity={selected ? 0.55 : 0.18}
          roughness={0.4}
        />
      </mesh>

      {/* Techo translúcido si la cancha es cubierta */}
      {court.covered && (
        <mesh position={[0, 2.5, 0]}>
          <boxGeometry args={[ww + 0.3, 0.12, wd + 0.3]} />
          <meshStandardMaterial color="#334155" transparent opacity={0.38} roughness={0.5} />
        </mesh>
      )}
    </group>
  );
}

export function StadiumPreview3D({
  venue,
  dateId,
  hour,
  selectedCourtId,
  onSelectCourt,
}: StadiumPreview3DProps) {
  const [nightMode, setNightMode] = useState(hour >= 18);

  return (
    <div className="w-full rounded-xl bg-[#0d1015] border border-white/10 overflow-hidden">
      <div className="px-4 py-2.5 border-b border-white/8 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-medium text-white">
          Vista 3D interactiva · {venue.complex.name}
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setNightMode((prev) => !prev)}
            className="h-7 px-2.5 rounded-md bg-[#14181f] border border-white/10 text-[#a1a6b0] hover:text-white inline-flex items-center gap-1.5 cursor-pointer"
          >
            {nightMode ? <Moon className="w-3.5 h-3.5 text-amber-300" /> : <Sun className="w-3.5 h-3.5 text-amber-300" />}
            {nightMode ? "Iluminación nocturna" : "Luz día"}
          </button>
        </div>
      </div>

      <div className="h-[360px] sm:h-[420px] w-full bg-[#090c11]">
        <Canvas camera={{ position: [0, 24, 24], fov: 42 }}>
          <color attach="background" args={[nightMode ? "#080b10" : "#111927"]} />
          <ambientLight intensity={nightMode ? 0.45 : 1.05} />
          <directionalLight
            position={[18, 28, 16]}
            intensity={nightMode ? 0.9 : 1.75}
            color={nightMode ? "#93c5fd" : "#fff7ed"}
          />
          {nightMode && <pointLight position={[0, 12, 0]} intensity={35} distance={48} color="#fde68a" />}

          <Suspense fallback={null}>
            <Environment preset={nightMode ? "night" : "city"} />

            {/* Piso del complejo */}
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]}>
              <planeGeometry args={[52, 36]} />
              <meshStandardMaterial color={nightMode ? "#0d131a" : "#141d26"} roughness={0.95} />
            </mesh>

            {/* Canchas */}
            {venue.courts.map((court) => {
              const slot = getCourtStatusAtSlot(venue, court.id, dateId, hour);
              return (
                <CourtMesh3D
                  key={court.id}
                  court={court}
                  status={slot.status}
                  selected={selectedCourtId === court.id}
                  onSelect={() => onSelectCourt?.(court)}
                />
              );
            })}

            {/* Postes de iluminación y vegetación del estadio */}
            <ClonedModel url="/models/floodlight-tower.glb" position={[-17, 0, -12]} scale={0.9} rotationY={0.7} />
            <ClonedModel url="/models/floodlight-tower.glb" position={[17, 0, -12]} scale={0.9} rotationY={-0.7} />
            <ClonedModel url="/models/arbol-frondoso.glb" position={[-20, 0, 10]} scale={1.1} />
            <ClonedModel url="/models/arbol-frondoso.glb" position={[20, 0, 10]} scale={1.1} />
          </Suspense>

          <OrbitControls
            makeDefault
            minDistance={12}
            maxDistance={42}
            maxPolarAngle={Math.PI / 2.25}
          />
        </Canvas>
      </div>
    </div>
  );
}

useGLTF.preload("/models/floodlight-tower.glb");
useGLTF.preload("/models/arbol-frondoso.glb");
