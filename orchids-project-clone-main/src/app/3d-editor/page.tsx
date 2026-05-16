"use client";

import { useEffect, useRef, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import * as THREE from "three";
import { ArrowLeft, Move3d, RotateCcw, Download } from "lucide-react";

export default function ThreeDEditorPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const imageUrl = searchParams.get("image") || "";
  const roomType = searchParams.get("room") || "bedroom";
  
  const mountRef = useRef<HTMLDivElement>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!mountRef.current) {
      console.log("Mount ref not ready");
      return;
    }
    
    console.log("Initializing 3D scene...");
    console.log("Image URL:", imageUrl);
    console.log("Room type:", roomType);
    
    try {
      // Setup scene
      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0x0a0a2a);
      scene.fog = new THREE.Fog(0x0a0a2a, 10, 30);
      
      // Setup camera
      const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
      camera.position.set(5, 4, 6);
      camera.lookAt(0, 1.5, 0);
      
      // Setup renderer
      const renderer = new THREE.WebGLRenderer({ antialias: true });
      const width = mountRef.current.clientWidth;
      const height = mountRef.current.clientHeight;
      renderer.setSize(width, height);
      renderer.shadowMap.enabled = true;
      mountRef.current.appendChild(renderer.domElement);
      
      // Lighting
      const ambientLight = new THREE.AmbientLight(0x404060);
      scene.add(ambientLight);
      
      const directionalLight = new THREE.DirectionalLight(0xffffff, 1);
      directionalLight.position.set(5, 10, 7);
      directionalLight.castShadow = true;
      directionalLight.receiveShadow = true;
      scene.add(directionalLight);
      
      const fillLight = new THREE.PointLight(0x4466cc, 0.5);
      fillLight.position.set(-2, 3, 4);
      scene.add(fillLight);
      
      const backLight = new THREE.PointLight(0xffaa66, 0.3);
      backLight.position.set(0, 2, -3);
      scene.add(backLight);
      
      // Grid helper
      const gridHelper = new THREE.GridHelper(12, 20, 0x88aaff, 0x335588);
      gridHelper.position.y = -0.01;
      scene.add(gridHelper);
      
      // Floor
      const floorMaterial = new THREE.MeshStandardMaterial({ color: 0x1a1a3a, roughness: 0.7, metalness: 0.1 });
      const floor = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), floorMaterial);
      floor.rotation.x = -Math.PI / 2;
      floor.position.y = -0.01;
      floor.receiveShadow = true;
      scene.add(floor);
      
      // Walls
      const wallMaterial = new THREE.MeshStandardMaterial({ color: 0x2a2a4a, roughness: 0.8 });
      
      // Back wall
      const backWall = new THREE.Mesh(new THREE.BoxGeometry(10, 5, 0.2), wallMaterial);
      backWall.position.set(0, 2.5, -5);
      backWall.receiveShadow = true;
      scene.add(backWall);
      
      // Left wall
      const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.2, 5, 10), wallMaterial);
      leftWall.position.set(-5, 2.5, 0);
      leftWall.receiveShadow = true;
      scene.add(leftWall);
      
      // Right wall
      const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.2, 5, 10), wallMaterial);
      rightWall.position.set(5, 2.5, 0);
      rightWall.receiveShadow = true;
      scene.add(rightWall);
      
      // Add furniture based on room type
      if (roomType === "living") {
        // Sofa
        const sofaMat = new THREE.MeshStandardMaterial({ color: 0x6b7b8d, roughness: 0.5 });
        const sofaBase = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.6, 1), sofaMat);
        sofaBase.position.set(0, 0.3, -2);
        sofaBase.castShadow = true;
        scene.add(sofaBase);
        
        const sofaBack = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.8, 0.2), sofaMat);
        sofaBack.position.set(0, 0.7, -2.5);
        sofaBack.castShadow = true;
        scene.add(sofaBack);
        
        // Coffee table
        const tableMat = new THREE.MeshStandardMaterial({ color: 0x8b5e3c, roughness: 0.6 });
        const tableTop = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.1, 0.8), tableMat);
        tableTop.position.set(0, 0.4, 0);
        tableTop.castShadow = true;
        scene.add(tableTop);
        
        // TV unit
        const tvMat = new THREE.MeshStandardMaterial({ color: 0x3a4a5a, roughness: 0.4 });
        const tvUnit = new THREE.Mesh(new THREE.BoxGeometry(2, 0.5, 0.4), tvMat);
        tvUnit.position.set(0, 0.25, -3.8);
        tvUnit.castShadow = true;
        scene.add(tvUnit);
      } else {
        // Bedroom furniture
        const bedMat = new THREE.MeshStandardMaterial({ color: 0x7a6b5d, roughness: 0.6 });
        const bedBase = new THREE.Mesh(new THREE.BoxGeometry(2, 0.4, 2.2), bedMat);
        bedBase.position.set(0, 0.2, -1.5);
        bedBase.castShadow = true;
        scene.add(bedBase);
        
        const mattressMat = new THREE.MeshStandardMaterial({ color: 0x9a8b7d, roughness: 0.8 });
        const mattress = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.3, 2), mattressMat);
        mattress.position.set(0, 0.45, -1.5);
        mattress.castShadow = true;
        scene.add(mattress);
        
        // Nightstands
        const nsMat = new THREE.MeshStandardMaterial({ color: 0x6b5b4d, roughness: 0.5 });
        const nightstandLeft = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), nsMat);
        nightstandLeft.position.set(-1.2, 0.25, -1.8);
        nightstandLeft.castShadow = true;
        scene.add(nightstandLeft);
        
        const nightstandRight = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), nsMat);
        nightstandRight.position.set(1.2, 0.25, -1.8);
        nightstandRight.castShadow = true;
        scene.add(nightstandRight);
      }
      
      // Add a picture frame with the generated image if available
      if (imageUrl && imageUrl.startsWith('http')) {
        const textureLoader = new THREE.TextureLoader();
        textureLoader.load(imageUrl, (texture) => {
          const pictureMat = new THREE.MeshStandardMaterial({ map: texture });
          const picture = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.8, 0.1), pictureMat);
          picture.position.set(0, 2, -4.9);
          scene.add(picture);
          console.log("Image loaded successfully");
        }, undefined, (err) => {
          console.error("Failed to load image:", err);
        });
      }
      
      // Controls
      let isDragging = false;
      let lastX = 0;
      let lastY = 0;
      let cameraPhi = 0.8;
      let cameraTheta = 0.5;
      let cameraRadius = 7;
      
      const updateCamera = () => {
        camera.position.x = cameraRadius * Math.sin(cameraPhi) * Math.sin(cameraTheta);
        camera.position.y = cameraRadius * Math.cos(cameraPhi);
        camera.position.z = cameraRadius * Math.sin(cameraPhi) * Math.cos(cameraTheta);
        camera.lookAt(0, 1.5, 0);
      };
      
      const onMouseDown = (e: MouseEvent) => {
        isDragging = true;
        lastX = e.clientX;
        lastY = e.clientY;
      };
      
      const onMouseMove = (e: MouseEvent) => {
        if (!isDragging) return;
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        cameraTheta += dx * 0.01;
        cameraPhi = Math.max(0.2, Math.min(1.5, cameraPhi + dy * 0.01));
        updateCamera();
        lastX = e.clientX;
        lastY = e.clientY;
      };
      
      const onMouseUp = () => {
        isDragging = false;
      };
      
      const onWheel = (e: WheelEvent) => {
        cameraRadius = Math.max(3, Math.min(12, cameraRadius + e.deltaY * 0.01));
        updateCamera();
      };
      
      mountRef.current.addEventListener("mousedown", onMouseDown);
      window.addEventListener("mousemove", onMouseMove);
      window.addEventListener("mouseup", onMouseUp);
      mountRef.current.addEventListener("wheel", onWheel);
      
      // Animation loop
      let animationId: number;
      const animate = () => {
        animationId = requestAnimationFrame(animate);
        renderer.render(scene, camera);
      };
      animate();
      
      // Handle resize
      const handleResize = () => {
        if (!mountRef.current) return;
        const w = mountRef.current.clientWidth;
        const h = mountRef.current.clientHeight;
        renderer.setSize(w, h);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      };
      window.addEventListener("resize", handleResize);
      
      setIsLoading(false);
      
      // Cleanup
      return () => {
        if (mountRef.current) {
          mountRef.current.removeEventListener("mousedown", onMouseDown);
          mountRef.current.removeEventListener("wheel", onWheel);
        }
        window.removeEventListener("mousemove", onMouseMove);
        window.removeEventListener("mouseup", onMouseUp);
        window.removeEventListener("resize", handleResize);
        cancelAnimationFrame(animationId);
        if (mountRef.current && renderer.domElement.parentNode) {
          mountRef.current.removeChild(renderer.domElement);
        }
        renderer.dispose();
      };
    } catch (err) {
      console.error("Error initializing 3D scene:", err);
      setError(err instanceof Error ? err.message : "Unknown error");
      setIsLoading(false);
    }
  }, [imageUrl, roomType]);
  
  const handleResetCamera = () => {
    window.location.reload();
  };
  
  const handleDownloadSnapshot = () => {
    alert("Snapshot feature coming soon!");
  };
  
  return (
    <div className="fixed inset-0 flex flex-col bg-black">
      {/* Header */}
      <div className="absolute top-0 left-0 right-0 z-20 flex items-center justify-between p-4 bg-gradient-to-b from-black/60 to-transparent">
        <button
          onClick={() => router.back()}
          className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span className="text-sm font-medium">Back</span>
        </button>
        
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 px-3 py-2 rounded-lg bg-white/10">
            <Move3d className="w-4 h-4 text-purple-400" />
            <span className="text-sm font-medium text-white">3D Editor</span>
            <span className="text-xs text-purple-400 ml-1 capitalize">{roomType} room</span>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <button
            onClick={handleResetCamera}
            className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors"
            title="Reset Camera"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            onClick={handleDownloadSnapshot}
            className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors"
            title="Download"
          >
            <Download className="w-4 h-4" />
          </button>
        </div>
      </div>
      
      {/* Loading indicator */}
      {isLoading && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/80">
          <div className="flex flex-col items-center gap-4">
            <div className="w-16 h-16 rounded-full border-4 border-purple-500 border-t-transparent animate-spin" />
            <p className="text-white font-medium">Loading 3D Scene...</p>
          </div>
        </div>
      )}
      
      {/* Error message */}
      {error && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/80">
          <div className="bg-red-500/20 border border-red-500 rounded-xl p-6 text-center max-w-md">
            <p className="text-red-400 font-medium mb-2">Error loading 3D scene</p>
            <p className="text-white/60 text-sm">{error}</p>
            <button
              onClick={() => router.back()}
              className="mt-4 px-4 py-2 bg-purple-600 rounded-lg text-white text-sm"
            >
            Go Back
            </button>
        </div>
        </div>
    )}
    
      {/* 3D viewport */}
    <div ref={mountRef} className="w-full h-full" />
    
      {/* Instructions */}
    <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 px-4 py-2 rounded-full bg-black/50 backdrop-blur-sm text-white/70 text-xs">
        🖱️ Drag to rotate · Scroll to zoom
    </div>
    </div>
);
}