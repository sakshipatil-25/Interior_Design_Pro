"use client";

import { Canvas } from "@react-three/fiber";
import { OrbitControls, PerspectiveCamera, Sky, Grid } from "@react-three/drei";
import * as THREE from "three";


interface WallPoint {
  x: number;
  y: number;
}

interface Wall {
  id: string;
  start: WallPoint;
  end: WallPoint;
  thickness: number;
  height: number;
}

interface RoomObject {
  id: string;
  type: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  color: string;
  label: string;
}

interface PlacedItem {
  id: string;
  type: string;
  x: number;
  y: number;
  rotation: number;
  width: number;
  height: number;
  color: string;
  label: string;
}

interface FloorPlan3DViewProps {
  walls: Wall[];
  rooms: RoomObject[];
  placedItems: PlacedItem[];
  selectedItem: string | null;
  onItemClick: (id: string) => void;
  wallColor?: string;
  floorMaterial?: string;
}

function Wall3D({ wall, color }: { wall: Wall; color: string }) {
  const dx = wall.end.x - wall.start.x;
  const dy = wall.end.y - wall.start.y;
  const length = Math.sqrt(dx * dx + dy * dy);
  const angle = Math.atan2(dy, dx);
  
  const centerX = (wall.start.x + wall.end.x) / 2;
  const centerY = (wall.start.y + wall.end.y) / 2;
  
  const scale = 0.02;
  const wallHeight = wall.height * 0.3;
  const wallThickness = Math.max(wall.thickness * scale, 0.1);
  
  return (
    <mesh
      position={[centerX * scale, wallHeight / 2, centerY * scale]}
      rotation={[0, -angle, 0]}
      castShadow
      receiveShadow
    >
      <boxGeometry args={[length * scale, wallHeight, wallThickness]} />
      <meshStandardMaterial color={color || "#e5e7eb"} roughness={0.8} />
    </mesh>
  );
}

function Room3D({ room, material }: { room: RoomObject; material: string }) {
  const scale = 0.02;
  const x = room.x * scale + (room.width * scale) / 2;
  const z = room.y * scale + (room.height * scale) / 2;
  
  let color = room.color?.startsWith("#") ? room.color : "#cbd5e1";
  let opacity = 0.9;

  if (material === "Wood") color = "#d4a373";
  else if (material === "Tile") color = "#e5e5e5";
  else if (material === "Carpet") color = "#a5a5a5";
  else if (material === "Marble") color = "#ffffff";
  
  if (room.type === "outside") color = "#fef3c7";
  if (room.type === "balcony") {
    color = "#fbbf24";
    opacity = 0.6;
  }

  return (
    <mesh
      position={[x, 0.01, z]}
      rotation={[-Math.PI / 2, 0, 0]}
      receiveShadow
    >
      <planeGeometry args={[room.width * scale, room.height * scale]} />
      <meshStandardMaterial 
        color={color} 
        roughness={0.9}
        transparent
        opacity={opacity}
      />
    </mesh>
  );
}

function Furniture3D({ item, isSelected, onClick }: { item: PlacedItem; isSelected: boolean; onClick: () => void }) {
  const scale = 0.02;
  const x = item.x * scale + (item.width * scale) / 2;
  const z = item.y * scale + (item.height * scale) / 2;
  const rotation = (item.rotation * Math.PI) / 180;
  
  let height = 0.3;
  if (item.type.includes("bed")) height = 0.4;
  if (item.type.includes("table")) height = 0.6;
  if (item.type.includes("sofa")) height = 0.5;
  if (item.type.includes("chair")) height = 0.7;
  if (item.type.includes("wardrobe")) height = 1.5;
  if (item.type.includes("door") || item.type === "single-door") height = 1.8;
  if (item.type.includes("window")) height = 0.8;
  if (item.type.includes("lamp")) height = 1.2;
  if (item.type.includes("stair")) height = 2;
  if (item.type.includes("column")) height = 2.5;
  
  return (
    <group position={[x, 0, z]} rotation={[0, -rotation, 0]} onClick={(e) => { e.stopPropagation(); onClick(); }}>
      <mesh position={[0, height / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[item.width * scale, height, item.height * scale]} />
        <meshStandardMaterial 
          color={item.color} 
          roughness={0.7}
          metalness={0.1}
        />
      </mesh>
      {isSelected && (
        <mesh position={[0, height / 2, 0]}>
          <boxGeometry args={[item.width * scale + 0.1, height + 0.1, item.height * scale + 0.1]} />
          <meshBasicMaterial color="#3b82f6" wireframe opacity={0.5} transparent />
        </mesh>
      )}
    </group>
  );
}

function Scene({ walls, rooms, placedItems, selectedItem, onItemClick, wallColor, floorMaterial }: FloorPlan3DViewProps) {
  return (
    <>
      <PerspectiveCamera makeDefault position={[30, 40, 50]} fov={50} />
      <OrbitControls 
        enablePan 
        enableZoom 
        enableRotate 
        minDistance={5}
        maxDistance={500}
        maxPolarAngle={Math.PI / 2.1}
        target={[0, 0, 0]}
      />

      <ambientLight intensity={0.6} />
      <directionalLight
        position={[200, 300, 200]}
        intensity={1.2}
        castShadow
        shadow-mapSize-width={4096}
        shadow-mapSize-height={4096}
        shadow-camera-far={2000}
        shadow-camera-left={-500}
        shadow-camera-right={500}
        shadow-camera-top={500}
        shadow-camera-bottom={-500}
      />
      <directionalLight position={[-100, 150, -100]} intensity={0.4} />

      <Sky sunPosition={[100, 50, 100]} />

      <Grid
        position={[0, 0, 0]}
        args={[2000, 2000]}
        cellSize={1}
        cellThickness={0.5}
        cellColor="#d1d5db"
        sectionSize={10}
        sectionThickness={1.5}
        sectionColor="#9ca3af"
        fadeDistance={1000}
        fadeStrength={1}
        followCamera={false}
      />

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow>
        <planeGeometry args={[2000, 2000]} />
        <meshStandardMaterial color={floorMaterial === "Marble" ? "#f8fafc" : "#f1f5f9"} roughness={0.95} />
      </mesh>

      {rooms.map((room) => (
        <Room3D key={room.id} room={room} material={floorMaterial || "Wood"} />
      ))}

      {walls.map((wall) => (
        <Wall3D key={wall.id} wall={wall} color={wallColor || "#ffffff"} />
      ))}

      {placedItems.map((item) => (
        <Furniture3D
          key={item.id}
          item={item}
          isSelected={selectedItem === item.id}
          onClick={() => onItemClick(item.id)}
        />
      ))}
    </>
  );
}

export default function FloorPlan3DView(props: FloorPlan3DViewProps) {
  return (
    <div className="w-full h-full bg-gradient-to-b from-sky-100 to-sky-200">
      <Canvas shadows gl={{ antialias: true, alpha: false }}>
        <Scene {...props} />
      </Canvas>
    </div>
  );
}
