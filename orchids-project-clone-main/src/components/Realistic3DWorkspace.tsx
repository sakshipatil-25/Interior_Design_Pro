"use client";

import { Canvas, useThree } from "@react-three/fiber";
import { OrbitControls, PerspectiveCamera, Sky, ContactShadows } from "@react-three/drei";
import { useEffect, useRef } from "react";
import * as THREE from "three";

interface PlacedFurniture {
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

interface Realistic3DWorkspaceProps {
  placedFurniture: PlacedFurniture[];
  roomWidth: number;
  roomDepth: number;
  selectedItem: string | null;
  onItemClick: (id: string) => void;
}

// Realistic furniture components with proper 3D geometry
function Sofa({ position, rotation, color, isSelected }: any) {
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      {/* Base */}
      <mesh position={[0, 0.2, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.4, 0.4, 1.2]} />
        <meshStandardMaterial color={color} roughness={0.8} metalness={0.1} />
      </mesh>
      {/* Back cushion */}
      <mesh position={[0, 0.7, -0.45]} castShadow receiveShadow>
        <boxGeometry args={[2.4, 1, 0.3]} />
        <meshStandardMaterial color={color} roughness={0.7} metalness={0.1} />
      </mesh>
      {/* Armrest left */}
      <mesh position={[-1.05, 0.5, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.3, 0.6, 1.2]} />
        <meshStandardMaterial color={color} roughness={0.8} metalness={0.1} />
      </mesh>
      {/* Armrest right */}
      <mesh position={[1.05, 0.5, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.3, 0.6, 1.2]} />
        <meshStandardMaterial color={color} roughness={0.8} metalness={0.1} />
      </mesh>
      {/* Seat cushions */}
      <mesh position={[-0.6, 0.45, 0.1]} castShadow receiveShadow>
        <boxGeometry args={[0.7, 0.15, 0.8]} />
        <meshStandardMaterial color={color} roughness={0.6} metalness={0.1} />
      </mesh>
      <mesh position={[0.6, 0.45, 0.1]} castShadow receiveShadow>
        <boxGeometry args={[0.7, 0.15, 0.8]} />
        <meshStandardMaterial color={color} roughness={0.6} metalness={0.1} />
      </mesh>
      {isSelected && (
        <mesh position={[0, 0.5, 0]}>
          <boxGeometry args={[2.6, 1.4, 1.4]} />
          <meshBasicMaterial color="#3b82f6" wireframe opacity={0.3} transparent />
        </mesh>
      )}
    </group>
  );
}

function Bed({ position, rotation, color, size = "queen", isSelected }: any) {
  const bedWidth = size === "king" ? 2.4 : size === "queen" ? 2.0 : 1.2;
  const bedLength = size === "single" ? 2.0 : 2.8;
  
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      {/* Mattress */}
      <mesh position={[0, 0.35, 0]} castShadow receiveShadow>
        <boxGeometry args={[bedWidth, 0.3, bedLength]} />
        <meshStandardMaterial color="#f8f8f8" roughness={0.7} />
      </mesh>
      {/* Bed frame */}
      <mesh position={[0, 0.15, 0]} castShadow receiveShadow>
        <boxGeometry args={[bedWidth + 0.1, 0.2, bedLength + 0.1]} />
        <meshStandardMaterial color={color} roughness={0.9} metalness={0.1} />
      </mesh>
      {/* Headboard */}
      <mesh position={[0, 0.7, -bedLength / 2]} castShadow receiveShadow>
        <boxGeometry args={[bedWidth, 1, 0.1]} />
        <meshStandardMaterial color={color} roughness={0.8} metalness={0.1} />
      </mesh>
      {/* Pillows */}
      <mesh position={[-bedWidth / 4, 0.55, -bedLength / 3]} castShadow receiveShadow>
        <boxGeometry args={[0.4, 0.15, 0.3]} />
        <meshStandardMaterial color="#ffffff" roughness={0.9} />
      </mesh>
      <mesh position={[bedWidth / 4, 0.55, -bedLength / 3]} castShadow receiveShadow>
        <boxGeometry args={[0.4, 0.15, 0.3]} />
        <meshStandardMaterial color="#ffffff" roughness={0.9} />
      </mesh>
      {isSelected && (
        <mesh position={[0, 0.6, 0]}>
          <boxGeometry args={[bedWidth + 0.3, 1.4, bedLength + 0.3]} />
          <meshBasicMaterial color="#3b82f6" wireframe opacity={0.3} transparent />
        </mesh>
      )}
    </group>
  );
}

function Table({ position, rotation, color, type = "coffee", isSelected }: any) {
  const tableWidth = type === "dining" ? 2.0 : type === "coffee" ? 1.6 : 0.7;
  const tableDepth = type === "dining" ? 1.2 : type === "coffee" ? 1.0 : 0.7;
  const tableHeight = type === "dining" ? 0.75 : type === "coffee" ? 0.4 : 0.5;
  
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      {/* Table top */}
      <mesh position={[0, tableHeight, 0]} castShadow receiveShadow>
        <boxGeometry args={[tableWidth, 0.05, tableDepth]} />
        <meshStandardMaterial color={color} roughness={0.6} metalness={0.2} />
      </mesh>
      {/* Legs */}
      {[
        [-tableWidth / 2 + 0.05, -tableDepth / 2 + 0.05],
        [tableWidth / 2 - 0.05, -tableDepth / 2 + 0.05],
        [-tableWidth / 2 + 0.05, tableDepth / 2 - 0.05],
        [tableWidth / 2 - 0.05, tableDepth / 2 - 0.05],
      ].map(([x, z], i) => (
        <mesh key={i} position={[x, tableHeight / 2, z]} castShadow receiveShadow>
          <cylinderGeometry args={[0.03, 0.03, tableHeight, 8]} />
          <meshStandardMaterial color={color} roughness={0.8} metalness={0.2} />
        </mesh>
      ))}
      {isSelected && (
        <mesh position={[0, tableHeight / 2, 0]}>
          <boxGeometry args={[tableWidth + 0.2, tableHeight + 0.2, tableDepth + 0.2]} />
          <meshBasicMaterial color="#3b82f6" wireframe opacity={0.3} transparent />
        </mesh>
      )}
    </group>
  );
}

function Chair({ position, rotation, color, isSelected }: any) {
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      {/* Seat */}
      <mesh position={[0, 0.4, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.45, 0.08, 0.45]} />
        <meshStandardMaterial color={color} roughness={0.8} />
      </mesh>
      {/* Backrest */}
      <mesh position={[0, 0.65, -0.18]} castShadow receiveShadow>
        <boxGeometry args={[0.45, 0.5, 0.08]} />
        <meshStandardMaterial color={color} roughness={0.8} />
      </mesh>
      {/* Legs */}
      {[
        [-0.15, -0.15],
        [0.15, -0.15],
        [-0.15, 0.15],
        [0.15, 0.15],
      ].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.2, z]} castShadow receiveShadow>
          <cylinderGeometry args={[0.02, 0.02, 0.4, 8]} />
          <meshStandardMaterial color={color} roughness={0.9} />
        </mesh>
      ))}
      {isSelected && (
        <mesh position={[0, 0.5, 0]}>
          <boxGeometry args={[0.6, 1.1, 0.6]} />
          <meshBasicMaterial color="#3b82f6" wireframe opacity={0.3} transparent />
        </mesh>
      )}
    </group>
  );
}

function Lamp({ position, rotation, isSelected }: any) {
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      {/* Base */}
      <mesh position={[0, 0.05, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.08, 0.1, 0.1, 16]} />
        <meshStandardMaterial color="#4a4a4a" metalness={0.6} roughness={0.4} />
      </mesh>
      {/* Pole */}
      <mesh position={[0, 0.5, 0]} castShadow>
        <cylinderGeometry args={[0.015, 0.015, 0.9, 8]} />
        <meshStandardMaterial color="#4a4a4a" metalness={0.5} roughness={0.5} />
      </mesh>
      {/* Lampshade */}
      <mesh position={[0, 1.0, 0]} castShadow receiveShadow>
        <coneGeometry args={[0.15, 0.2, 16]} />
        <meshStandardMaterial color="#f5e6d3" roughness={0.9} side={THREE.DoubleSide} />
      </mesh>
      {/* Light */}
      <pointLight position={[0, 0.95, 0]} intensity={50} distance={3} color="#fff8e7" castShadow />
      {isSelected && (
        <mesh position={[0, 0.5, 0]}>
          <cylinderGeometry args={[0.25, 0.25, 1.2, 8]} />
          <meshBasicMaterial color="#3b82f6" wireframe opacity={0.3} transparent />
        </mesh>
      )}
    </group>
  );
}

function Rug({ position, rotation, color, size = "large", isSelected }: any) {
  const rugWidth = size === "large" ? 2.0 : 1.2;
  const rugDepth = size === "large" ? 1.6 : 1.0;
  
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      <mesh position={[0, 0.01, 0]} receiveShadow rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[rugWidth, rugDepth]} />
        <meshStandardMaterial color={color} roughness={0.95} />
      </mesh>
      {isSelected && (
        <mesh position={[0, 0.05, 0]}>
          <boxGeometry args={[rugWidth + 0.1, 0.1, rugDepth + 0.1]} />
          <meshBasicMaterial color="#3b82f6" wireframe opacity={0.3} transparent />
        </mesh>
      )}
    </group>
  );
}

function Plant({ position, rotation, isSelected }: any) {
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      {/* Pot */}
      <mesh position={[0, 0.15, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.12, 0.1, 0.3, 16]} />
        <meshStandardMaterial color="#8b4513" roughness={0.8} />
      </mesh>
      {/* Plant leaves */}
      {[0, Math.PI / 3, (2 * Math.PI) / 3, Math.PI, (4 * Math.PI) / 3, (5 * Math.PI) / 3].map((angle, i) => (
        <mesh
          key={i}
          position={[Math.sin(angle) * 0.08, 0.35 + i * 0.05, Math.cos(angle) * 0.08]}
          rotation={[Math.PI / 6, angle, 0]}
          castShadow
        >
          <coneGeometry args={[0.08, 0.25, 8]} />
          <meshStandardMaterial color="#2d5016" roughness={0.9} />
        </mesh>
      ))}
      {isSelected && (
        <mesh position={[0, 0.3, 0]}>
          <cylinderGeometry args={[0.25, 0.25, 0.7, 8]} />
          <meshBasicMaterial color="#3b82f6" wireframe opacity={0.3} transparent />
        </mesh>
      )}
    </group>
  );
}

function Wall({ position, dimensions, rotation }: any) {
  return (
    <mesh position={position} rotation={rotation} receiveShadow>
      <boxGeometry args={dimensions} />
      <meshStandardMaterial color="#e8e8e8" roughness={0.9} />
    </mesh>
  );
}

function Door({ position, rotation }: any) {
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[1.0, 2.0, 0.05]} />
        <meshStandardMaterial color="#8b4513" roughness={0.6} metalness={0.1} />
      </mesh>
      {/* Door handle */}
      <mesh position={[0.35, 0, 0.05]} castShadow>
        <sphereGeometry args={[0.03, 16, 16]} />
        <meshStandardMaterial color="#c0c0c0" metalness={0.9} roughness={0.1} />
      </mesh>
    </group>
  );
}

function Window({ position, rotation }: any) {
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[1.2, 1.2, 0.05]} />
        <meshStandardMaterial color="#87ceeb" transparent opacity={0.3} roughness={0.1} metalness={0.9} />
      </mesh>
      {/* Window frame */}
      <mesh>
        <boxGeometry args={[1.25, 1.25, 0.08]} />
        <meshStandardMaterial color="#ffffff" roughness={0.7} wireframe />
      </mesh>
    </group>
  );
}

// Main furniture renderer
function FurnitureObject({ item, isSelected, onClick }: any) {
  const furnitureRef = useRef<THREE.Group>(null);
  
  // Convert 2D coordinates to 3D
  const x = (item.x / 100) * 10 - 5;
  const z = (item.y / 100) * 10 - 5;
  const rotationY = (item.rotation * Math.PI) / 180;

  const handleClick = (e: any) => {
    e.stopPropagation();
    onClick(item.id);
  };

  // Map furniture types to 3D components
  const renderFurniture = () => {
    const props = {
      position: [x, 0, z],
      rotation: rotationY,
      color: item.color,
      isSelected,
    };

    // Sofas and seating
    if (item.type.includes("sofa") || item.type.includes("loveseat")) {
      return <Sofa {...props} />;
    }
    
    // Beds
    if (item.type.includes("bed")) {
      const size = item.type.includes("king") ? "king" : item.type.includes("queen") ? "queen" : "single";
      return <Bed {...props} size={size} />;
    }
    
    // Tables
    if (item.type.includes("table") || item.type.includes("desk") || item.type.includes("nightstand") || item.type.includes("vanity")) {
      const type = item.type.includes("dining") ? "dining" : item.type.includes("coffee") ? "coffee" : "side";
      return <Table {...props} type={type} />;
    }
    
    // Chairs
    if (item.type.includes("chair") || item.type.includes("stool")) {
      return <Chair {...props} />;
    }
    
    // Lamps
    if (item.type.includes("lamp")) {
      return <Lamp {...props} />;
    }
    
    // Rugs
    if (item.type.includes("rug")) {
      const size = item.type.includes("area") ? "large" : "small";
      return <Rug {...props} size={size} />;
    }
    
    // Plants
    if (item.type.includes("plant")) {
      return <Plant {...props} />;
    }
    
    // Walls
    if (item.type.includes("wall-horizontal")) {
      return <Wall position={[x, 1, z]} dimensions={[4, 2, 0.1]} rotation={[0, rotationY, 0]} />;
    }
    
    if (item.type.includes("wall-vertical")) {
      return <Wall position={[x, 1, z]} dimensions={[0.1, 2, 4]} rotation={[0, rotationY, 0]} />;
    }
    
    // Doors
    if (item.type.includes("door")) {
      return <Door position={[x, 1, z]} rotation={rotationY} />;
    }
    
    // Windows
    if (item.type.includes("window")) {
      return <Window position={[x, 1.5, z]} rotation={rotationY} />;
    }
    
    // Default fallback - generic box
    return (
      <group position={[x, 0, z]} rotation={[0, rotationY, 0]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[item.width / 100, 0.5, item.height / 100]} />
          <meshStandardMaterial color={item.color} roughness={0.8} />
        </mesh>
        {isSelected && (
          <mesh position={[0, 0.25, 0]}>
            <boxGeometry args={[item.width / 100 + 0.1, 0.7, item.height / 100 + 0.1]} />
            <meshBasicMaterial color="#3b82f6" wireframe opacity={0.3} transparent />
          </mesh>
        )}
      </group>
    );
  };

  return (
    <group ref={furnitureRef} onClick={handleClick}>
      {renderFurniture()}
    </group>
  );
}

function Scene({ placedFurniture, roomWidth, roomDepth, selectedItem, onItemClick }: Realistic3DWorkspaceProps) {
  return (
    <>
      {/* Camera */}
      <PerspectiveCamera makeDefault position={[8, 6, 8]} fov={60} />
      
      {/* Controls */}
      <OrbitControls 
        enablePan 
        enableZoom 
        enableRotate 
        minDistance={3}
        maxDistance={20}
        maxPolarAngle={Math.PI / 2.2}
      />

      {/* Lighting */}
      <ambientLight intensity={0.4} />
      <directionalLight
        position={[10, 10, 5]}
        intensity={1}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-far={50}
        shadow-camera-left={-10}
        shadow-camera-right={10}
        shadow-camera-top={10}
        shadow-camera-bottom={-10}
      />
      <directionalLight position={[-5, 5, -5]} intensity={0.3} />
      <pointLight position={[0, 3, 0]} intensity={0.5} />

      {/* Sky */}
      <Sky sunPosition={[100, 20, 100]} />

      {/* Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[20, 20]} />
        <meshStandardMaterial color="#d4c4a8" roughness={0.9} />
      </mesh>

      {/* Room floor highlight */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.001, 0]} receiveShadow>
        <planeGeometry args={[10, 10]} />
        <meshStandardMaterial color="#f0e6d2" roughness={0.95} />
      </mesh>

      {/* Contact shadows for realism */}
      <ContactShadows
        position={[0, 0.01, 0]}
        opacity={0.4}
        scale={20}
        blur={2}
        far={4}
      />

      {/* Room walls */}
      <group>
        {/* Back wall */}
        <mesh position={[0, 1.5, -5]} receiveShadow>
          <boxGeometry args={[10, 3, 0.1]} />
          <meshStandardMaterial color="#f5f5f5" roughness={0.9} />
        </mesh>
        {/* Left wall */}
        <mesh position={[-5, 1.5, 0]} receiveShadow>
          <boxGeometry args={[0.1, 3, 10]} />
          <meshStandardMaterial color="#f5f5f5" roughness={0.9} />
        </mesh>
      </group>

      {/* Placed furniture */}
      {placedFurniture.map((item) => (
        <FurnitureObject
          key={item.id}
          item={item}
          isSelected={selectedItem === item.id}
          onClick={onItemClick}
        />
      ))}
    </>
  );
}

export default function Realistic3DWorkspace(props: Realistic3DWorkspaceProps) {
  return (
    <div className="w-full h-full">
      <Canvas shadows gl={{ antialias: true, alpha: false }}>
        <Scene {...props} />
      </Canvas>
    </div>
  );
}
