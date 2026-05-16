"use client";

import { useCallback, useEffect, useRef, useState } from "react";

// ─── Types ────────────────────────────────────────────────────────────────────
type ViewMode = "2D" | "3D";
type LeftTab = "Build" | "Decorate" | "AI Decor" | "Customize" | "My";
type LeftPanel = "CreateRoom" | "Decorate" | "AIDecor" | "Customize" | "My";
type DrawMode =
  | null
  | "DrawStraightWalls"
  | "DrawRooms"
  | "DrawArcWalls"
  | "OutsideArea"
  | "SingleDoor"
  | "DoubleDoor"
  | "UnequalDoubleDoor"
  | "SlidingDoor"
  | "PocketDoor"
  | "DoorOpening"
  | "Window"
  | "FrenchWindow"
  | "CornerBayWindow"
  | "CornerWindow"
  | "BayWindow"
  | "ArcWindow"
  | "AutoAddRoof"
  | "CustomizeRoof"
  | "Stair"
  | "Step"
  | "DormerWindow"
  | "Fence"
  | "DrawRoomsR"
  | "DrawRoomsL"
  | "DrawRoomsT"
  | "Patio"
  | "Deck"
  | "Garden"
  | "Pool"
  | "Camera"
  | "PlaceFurniture";

type RightPanel = "LayerSettings" | "WallSettings" | "Property" | "DrawWalls" | "SingleDoor" | "NormalWindow";

interface Point { x: number; y: number; }

interface WallSegment {
  id: string;
  x1: number; y1: number;
  x2: number; y2: number;
  thickness: number;
  color?: string;
  roomId?: string;
  isArc?: boolean;
  arcCx?: number;
  arcCy?: number;
}

interface DoorWindow {
  id: string;
  type: "door" | "doubleDoor" | "slidingDoor" | "window" | "frenchWindow" | "cornerBay" | "cornerWindow" | "bayWindow" | "arcWindow" | "doorOpening";
  x: number; y: number;
  width: number;
  height: number;
  rotation: number;
  wallId?: string;
  tOnWall?: number;
}

interface Room {
  id: string;
  name: string;
  wallIds: string[];
  area: number;
  color: string;
}

interface Roof {
  id: string;
  type: "gable" | "hip" | "flat" | "arc";
  wallIds: string[];
  height: number;
  color: string;
}

interface OutsideArea {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  type: "patio" | "deck" | "garden" | "pool" | "lawn";
}

interface StairElement {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  steps: number;
}

interface Furniture {
  id: string;
  type: string;
  image: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
}

interface FloorElement {
  walls: WallSegment[];
  doors: DoorWindow[];
  rooms: Room[];
  roofs: Roof[];
  outsideAreas: OutsideArea[];
  stairs: StairElement[];
  furnitures: Furniture[];
}

// ─── Constants ────────────────────────────────────────────────────────────────
const GRID_SIZE = 40;
const WALL_THICKNESS = 14;
const SNAP_RADIUS = GRID_SIZE * 0.6;
const ROOM_COLORS = ["#C8A96E", "#D4B483", "#B8956A", "#C9A87C", "#D6B98C", "#BFA06B"];

// ─── Utilities ────────────────────────────────────────────────────────────────
function snapToGrid(val: number, snap = GRID_SIZE): number {
  return Math.round(val / snap) * snap;
}
function distance(p1: Point, p2: Point): number {
  return Math.sqrt((p2.x - p1.x) ** 2 + (p2.y - p1.y) ** 2);
}
function pxToFeetInches(px: number): string {
  const totalInches = Math.round((px / GRID_SIZE) * 12);
  const feet = Math.floor(totalInches / 12);
  const inches = totalInches % 12;
  return inches === 0 ? `${feet}'` : `${feet}' ${inches}"`;
}
function pxToSqFt(w: number, h: number): number {
  const wFt = (w / GRID_SIZE);
  const hFt = (h / GRID_SIZE);
  return Math.round(wFt * hFt * 10) / 10;
}
function ptToSegmentDist(p: Point, a: Point, b: Point): number {
  const dx = b.x - a.x, dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return distance(p, a);
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq));
  return distance(p, { x: a.x + t * dx, y: a.y + t * dy });
}
function projectOnSegment(p: Point, a: Point, b: Point): number {
  const dx = b.x - a.x, dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return 0;
  return Math.max(0.05, Math.min(0.95, ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq));
}
function snapToExistingPoints(pt: Point, walls: WallSegment[]): Point {
  for (const w of walls) {
    if (distance(pt, { x: w.x1, y: w.y1 }) < SNAP_RADIUS) return { x: w.x1, y: w.y1 };
    if (distance(pt, { x: w.x2, y: w.y2 }) < SNAP_RADIUS) return { x: w.x2, y: w.y2 };
  }
  return pt;
}
function uid(): string { return Math.random().toString(36).slice(2, 9); }

function arcWallPath(x1: number, y1: number, x2: number, y2: number, cx: number, cy: number, T: number): string {
  const dx = x2 - x1, dy = y2 - y1;
  const len = Math.sqrt(dx * dx + dy * dy) || 1;
  const nx = -dy / len, ny = dx / len;
  const ocx = cx + nx * T, ocy = cy + ny * T;
  const icx = cx - nx * T, icy = cy - ny * T;
  return [
    `M ${x1 + nx * T} ${y1 + ny * T}`,
    `Q ${ocx} ${ocy} ${x2 + nx * T} ${y2 + ny * T}`,
    `L ${x2 - nx * T} ${y2 - ny * T}`,
    `Q ${icx} ${icy} ${x1 - nx * T} ${y1 - ny * T}`,
    `Z`,
  ].join(" ");
}

function detectRooms(walls: WallSegment[]): { points: Point[]; wallIds: string[]; area: number }[] {
  if (walls.length < 3) return [];
  const ptKey = (p: Point) => `${Math.round(p.x)},${Math.round(p.y)}`;
  const wallsByEndpoint: Map<string, string[]> = new Map();
  for (const w of walls) {
    const k1 = ptKey({ x: w.x1, y: w.y1 });
    const k2 = ptKey({ x: w.x2, y: w.y2 });
    if (!wallsByEndpoint.has(k1)) wallsByEndpoint.set(k1, []);
    if (!wallsByEndpoint.has(k2)) wallsByEndpoint.set(k2, []);
    wallsByEndpoint.get(k1)!.push(w.id);
    wallsByEndpoint.get(k2)!.push(w.id);
  }
  const rooms: { points: Point[]; wallIds: string[]; area: number }[] = [];
  const wallMap = new Map(walls.map(w => [w.id, w]));
  const junctions: Map<string, { pt: Point; wallIds: string[] }> = new Map();
  for (const [key, wids] of wallsByEndpoint.entries()) {
    if (wids.length >= 2) {
      const [x, y] = key.split(",").map(Number);
      junctions.set(key, { pt: { x, y }, wallIds: wids });
    }
  }
  const visited = new Set<string>();
  for (const [startKey, startJunc] of junctions.entries()) {
    for (const startWallId of startJunc.wallIds) {
      if (visited.has(startWallId)) continue;
      const loop: { wallId: string; pt: Point }[] = [];
      let curKey = startKey;
      let curWallId = startWallId;
      const loopWalls = new Set<string>();
      for (let step = 0; step < 20; step++) {
        const wall = wallMap.get(curWallId);
        if (!wall) break;
        loopWalls.add(curWallId);
        const nextPtKey = ptKey({ x: wall.x1, y: wall.y1 }) === curKey
          ? ptKey({ x: wall.x2, y: wall.y2 })
          : ptKey({ x: wall.x1, y: wall.y1 });
        const nextPt = nextPtKey === ptKey({ x: wall.x1, y: wall.y1 })
          ? { x: wall.x1, y: wall.y1 }
          : { x: wall.x2, y: wall.y2 };
        loop.push({ wallId: curWallId, pt: nextPt });
        if (nextPtKey === startKey && step >= 2) {
          const points = loop.map(l => l.pt);
          let area = 0;
          for (let i = 0; i < points.length; i++) {
            const j = (i + 1) % points.length;
            area += points[i].x * points[j].y;
            area -= points[j].x * points[i].y;
          }
          area = Math.abs(area) / 2;
          const areaFt = (area / (GRID_SIZE * GRID_SIZE));
          if (areaFt > 4) {
            rooms.push({ points, wallIds: [...loopWalls], area: Math.round(areaFt * 10) / 10 });
            loopWalls.forEach(id => visited.add(id));
          }
          break;
        }
        const nextJunc = junctions.get(nextPtKey);
        if (!nextJunc) break;
        const nextWalls = nextJunc.wallIds.filter(id => id !== curWallId && !loopWalls.has(id));
        if (nextWalls.length === 0) break;
        curKey = nextPtKey;
        curWallId = nextWalls[0];
      }
    }
  }
  const unique: typeof rooms = [];
  for (const r of rooms) {
    const key = [...r.wallIds].sort().join(",");
    if (!unique.some(u => [...u.wallIds].sort().join(",") === key)) unique.push(r);
  }
  return unique;
}

// ─── Icons ────────────────────────────────────────────────────────────────────
const Icons = {
  Logo: () => (
    <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
      <rect width="8" height="8" fill="#FF6B35" rx="1" />
      <rect x="10" width="8" height="8" fill="#FFB347" rx="1" />
      <rect y="10" width="8" height="8" fill="#4CAF50" rx="1" />
      <rect x="10" y="10" width="8" height="8" fill="#2196F3" rx="1" />
      <rect x="20" width="8" height="18" fill="#9C27B0" rx="1" />
    </svg>
  ),
  File: () => <svg width="20" height="20" viewBox="0 0 20 20" fill="none"><path d="M4 2h8l4 4v12H4V2z" stroke="currentColor" strokeWidth="1.5" fill="none" /><path d="M12 2v4h4" stroke="currentColor" strokeWidth="1.5" /></svg>,
  Save: () => <svg width="20" height="20" viewBox="0 0 20 20" fill="none"><rect x="3" y="3" width="14" height="14" rx="1" stroke="currentColor" strokeWidth="1.5" fill="none" /><rect x="6" y="3" width="8" height="6" stroke="currentColor" strokeWidth="1.5" fill="none" /><rect x="5" y="11" width="10" height="5" stroke="currentColor" strokeWidth="1.5" fill="none" /></svg>,
  Undo: () => <svg width="20" height="20" viewBox="0 0 20 20" fill="none"><path d="M4 8H13a4 4 0 010 8H8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /><path d="M7 5L4 8l3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>,
  Redo: () => <svg width="20" height="20" viewBox="0 0 20 20" fill="none"><path d="M16 8H7a4 4 0 000 8h5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /><path d="M13 5l3 3-3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>,
  Clear: () => <svg width="20" height="20" viewBox="0 0 20 20" fill="none"><path d="M3 6h14M8 6V4h4v2M17 6l-1 12H4L3 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>,
  Construction: () => <svg width="20" height="20" viewBox="0 0 20 20" fill="none"><rect x="2" y="2" width="7" height="7" stroke="currentColor" strokeWidth="1.5" fill="none" /><rect x="11" y="2" width="7" height="7" stroke="currentColor" strokeWidth="1.5" fill="none" /><rect x="2" y="11" width="7" height="7" stroke="currentColor" strokeWidth="1.5" fill="none" /><rect x="11" y="11" width="7" height="7" stroke="currentColor" strokeWidth="1.5" fill="none" /></svg>,
  Tools: () => <svg width="20" height="20" viewBox="0 0 20 20" fill="none"><path d="M12 3a5 5 0 014.5 7.2L17 11l-6 6-1-.5A5 5 0 013 12.5L9 6.5 12 3z" stroke="currentColor" strokeWidth="1.5" fill="none" /><path d="M9 6.5l4.5 4.5" stroke="currentColor" strokeWidth="1.5" /></svg>,
  View: () => <svg width="20" height="20" viewBox="0 0 20 20" fill="none"><circle cx="10" cy="10" r="3" stroke="currentColor" strokeWidth="1.5" fill="none" /><path d="M2 10s3-6 8-6 8 6 8 6-3 6-8 6-8-6-8-6z" stroke="currentColor" strokeWidth="1.5" fill="none" /></svg>,
  AITools: () => <svg width="20" height="20" viewBox="0 0 20 20" fill="none"><text x="2" y="15" fontSize="11" fontWeight="bold" fill="currentColor">Ai</text><path d="M14 4l1.5 3L19 8.5 15.5 10 14 13.5 12.5 10 9 8.5 12.5 7z" fill="currentColor" /></svg>,
  Export: () => <svg width="20" height="20" viewBox="0 0 20 20" fill="none"><path d="M10 3v10M6 9l4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /><path d="M3 15v2h14v-2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>,
  Images: () => <svg width="20" height="20" viewBox="0 0 20 20" fill="none"><rect x="2" y="4" width="16" height="12" rx="1" stroke="currentColor" strokeWidth="1.5" fill="none" /><circle cx="7" cy="8" r="1.5" stroke="currentColor" strokeWidth="1.5" fill="none" /><path d="M2 14l4-4 3 3 3-3 6 5" stroke="currentColor" strokeWidth="1.5" /></svg>,
  Render: () => <svg width="22" height="22" viewBox="0 0 22 22" fill="none"><circle cx="11" cy="11" r="9" fill="#FF4444" /><circle cx="8" cy="9" r="2" fill="white" opacity="0.6" /><path d="M6 14c1-2 4-3 5-1" stroke="white" strokeWidth="1.5" strokeLinecap="round" /></svg>,
  DrawWalls: () => <svg width="36" height="36" viewBox="0 0 36 36" fill="none"><rect x="4" y="14" width="4" height="20" fill="currentColor" opacity="0.8" /><rect x="8" y="14" width="20" height="4" fill="currentColor" opacity="0.5" /></svg>,
  DrawRooms: () => <svg width="36" height="36" viewBox="0 0 36 36" fill="none"><rect x="4" y="4" width="28" height="28" stroke="currentColor" strokeWidth="3" fill="none" /><rect x="8" y="8" width="20" height="20" fill="currentColor" opacity="0.1" /></svg>,
  DrawArcWalls: () => <svg width="36" height="36" viewBox="0 0 36 36" fill="none"><path d="M6 28 Q18 4 30 28" stroke="currentColor" strokeWidth="2.5" fill="none" /><path d="M6 28 Q18 8 30 28" stroke="currentColor" strokeWidth="2.5" fill="none" strokeDasharray="3 2" opacity="0.4" /></svg>,
  OutsideArea: () => <svg width="36" height="36" viewBox="0 0 36 36" fill="none"><rect x="4" y="4" width="28" height="28" stroke="#4CAF50" strokeWidth="2" strokeDasharray="4 2" fill="#4CAF5022" /><rect x="10" y="10" width="16" height="16" stroke="#4CAF50" strokeWidth="2" fill="none" /></svg>,
  Patio: () => <svg width="36" height="36" viewBox="0 0 36 36" fill="none"><rect x="6" y="10" width="24" height="16" rx="2" stroke="#8B7355" strokeWidth="2" fill="#D2B48C22" /><line x1="10" y1="14" x2="26" y2="14" stroke="#8B7355" strokeWidth="1" /></svg>,
  Deck: () => <svg width="36" height="36" viewBox="0 0 36 36" fill="none"><rect x="6" y="10" width="24" height="16" rx="1" stroke="#A0522D" strokeWidth="2" fill="#DEB88722" /><line x1="6" y1="18" x2="30" y2="18" stroke="#A0522D" strokeWidth="1.5" /></svg>,
  Garden: () => <svg width="36" height="36" viewBox="0 0 36 36" fill="none"><rect x="6" y="8" width="24" height="20" rx="3" stroke="#2E8B57" strokeWidth="2" fill="#3CB37122" /><circle cx="15" cy="16" r="3" stroke="#2E8B57" strokeWidth="1.5" fill="#90EE9022" /><circle cx="24" cy="20" r="3" stroke="#2E8B57" strokeWidth="1.5" fill="#90EE9022" /></svg>,
  Pool: () => <svg width="36" height="36" viewBox="0 0 36 36" fill="none"><rect x="6" y="12" width="24" height="12" rx="6" stroke="#1E90FF" strokeWidth="2" fill="#1E90FF22" /><path d="M8 18 Q18 22 28 18" stroke="#1E90FF" strokeWidth="1.5" fill="none" /></svg>,
  SingleDoor: () => <svg width="36" height="36" viewBox="0 0 36 36" fill="none"><rect x="4" y="6" width="4" height="24" fill="currentColor" /><rect x="28" y="6" width="4" height="24" fill="currentColor" /><path d="M8 6 Q8 28 28 28" stroke="currentColor" strokeWidth="1.5" fill="none" strokeDasharray="3 2" /><rect x="8" y="6" width="20" height="4" fill="currentColor" opacity="0.6" /></svg>,
  DoubleDoor: () => <svg width="36" height="36" viewBox="0 0 36 36" fill="none"><rect x="4" y="6" width="4" height="24" fill="currentColor" /><rect x="28" y="6" width="4" height="24" fill="currentColor" /><path d="M12 6 Q12 28 28 28" stroke="currentColor" strokeWidth="1" strokeDasharray="2 2" fill="none" /><path d="M8 6 Q8 28 24 28" stroke="currentColor" strokeWidth="1" strokeDasharray="2 2" fill="none" /></svg>,
  SlidingDoor: () => <svg width="36" height="36" viewBox="0 0 36 36" fill="none"><rect x="4" y="6" width="28" height="24" stroke="currentColor" strokeWidth="1.5" fill="none" /><line x1="18" y1="6" x2="18" y2="30" stroke="currentColor" strokeWidth="1.5" /></svg>,
  PocketDoor: () => <svg width="36" height="36" viewBox="0 0 36 36" fill="none"><rect x="4" y="6" width="8" height="24" fill="currentColor" opacity="0.5" /><rect x="12" y="6" width="20" height="4" fill="currentColor" opacity="0.6" /></svg>,
  UnequalDoubleDoor: () => <svg width="36" height="36" viewBox="0 0 36 36" fill="none"><rect x="4" y="6" width="4" height="24" fill="currentColor" /><rect x="28" y="6" width="4" height="24" fill="currentColor" /><path d="M12 6 Q12 28 28 28" stroke="currentColor" strokeWidth="1" strokeDasharray="2 2" fill="none" /></svg>,
  DoorOpening: () => <svg width="36" height="36" viewBox="0 0 36 36" fill="none"><rect x="4" y="8" width="28" height="4" fill="currentColor" /><rect x="4" y="24" width="28" height="4" fill="currentColor" /><rect x="8" y="12" width="4" height="12" fill="currentColor" opacity="0.6" /><rect x="24" y="12" width="4" height="12" fill="currentColor" opacity="0.6" /></svg>,
  Window: () => <svg width="36" height="36" viewBox="0 0 36 36" fill="none"><rect x="4" y="14" width="28" height="8" stroke="currentColor" strokeWidth="2" fill="none" /><line x1="18" y1="14" x2="18" y2="22" stroke="currentColor" strokeWidth="1.5" /><rect x="4" y="13" width="28" height="2" fill="currentColor" /><rect x="4" y="21" width="28" height="2" fill="currentColor" /></svg>,
  FrenchWindow: () => <svg width="36" height="36" viewBox="0 0 36 36" fill="none"><rect x="4" y="6" width="28" height="24" stroke="currentColor" strokeWidth="1.5" fill="none" /><line x1="18" y1="6" x2="18" y2="30" stroke="currentColor" strokeWidth="1.5" /></svg>,
  CornerBay: () => <svg width="36" height="36" viewBox="0 0 36 36" fill="none"><path d="M4 28 L4 8 L18 4 L32 8 L32 28" stroke="currentColor" strokeWidth="2" fill="none" /><path d="M4 8 L18 12 L32 8" stroke="currentColor" strokeWidth="1.5" /></svg>,
  CornerWindow: () => <svg width="36" height="36" viewBox="0 0 36 36" fill="none"><path d="M4 28 L4 12 L18 8 L32 12 L32 28" stroke="currentColor" strokeWidth="2" fill="none" /><rect x="10" y="16" width="16" height="12" stroke="currentColor" strokeWidth="1.5" fill="none" /></svg>,
  BayWindow: () => <svg width="36" height="36" viewBox="0 0 36 36" fill="none"><path d="M4 28 L4 16 L10 10 L26 10 L32 16 L32 28" stroke="currentColor" strokeWidth="2" fill="none" /><rect x="8" y="16" width="20" height="12" stroke="currentColor" strokeWidth="1.5" fill="none" /></svg>,
  ArcWindow: () => <svg width="36" height="36" viewBox="0 0 36 36" fill="none"><path d="M6 28 L6 18 Q18 6 30 18 L30 28" stroke="currentColor" strokeWidth="2" fill="none" /></svg>,
  AutoRoof: () => <svg width="36" height="36" viewBox="0 0 36 36" fill="none"><path d="M4 22 L18 6 L32 22 L32 30 L4 30 Z" stroke="currentColor" strokeWidth="2" fill="none" /></svg>,
  CustomizeRoof: () => <svg width="36" height="36" viewBox="0 0 36 36" fill="none"><path d="M4 22 L18 6 L32 22" stroke="currentColor" strokeWidth="2" fill="none" /><rect x="8" y="22" width="8" height="8" stroke="currentColor" strokeWidth="1.5" fill="none" /><rect x="20" y="22" width="8" height="8" stroke="currentColor" strokeWidth="1.5" fill="none" /></svg>,
  Stair: () => <svg width="36" height="36" viewBox="0 0 36 36" fill="none"><path d="M4 32 L4 24 L12 24 L12 16 L20 16 L20 8 L32 8 L32 32 Z" stroke="currentColor" strokeWidth="2" fill="none" /></svg>,
  Step: () => <svg width="36" height="36" viewBox="0 0 36 36" fill="none"><rect x="4" y="26" width="28" height="4" stroke="currentColor" strokeWidth="1.5" fill="none" /><rect x="8" y="20" width="24" height="4" stroke="currentColor" strokeWidth="1.5" fill="none" /></svg>,
  DormWin: () => <svg width="36" height="36" viewBox="0 0 36 36" fill="none"><path d="M4 28L18 12 32 28" stroke="currentColor" strokeWidth="2" fill="none" /><rect x="10" y="20" width="16" height="10" stroke="currentColor" strokeWidth="1.5" fill="none" /></svg>,
  Fence: () => <svg width="36" height="36" viewBox="0 0 36 36" fill="none"><rect x="2" y="14" width="6" height="16" stroke="currentColor" strokeWidth="1.5" fill="none" /><rect x="10" y="14" width="6" height="16" stroke="currentColor" strokeWidth="1.5" fill="none" /><rect x="18" y="14" width="6" height="16" stroke="currentColor" strokeWidth="1.5" fill="none" /><rect x="26" y="14" width="6" height="16" stroke="currentColor" strokeWidth="1.5" fill="none" /><line x1="2" y1="20" x2="32" y2="20" stroke="currentColor" strokeWidth="2" /></svg>,
  Build: () => <svg width="22" height="22" viewBox="0 0 22 22" fill="none"><rect x="2" y="12" width="18" height="8" rx="1" stroke="currentColor" strokeWidth="1.5" fill="none" /><path d="M5 12V8M11 12V6M17 12V9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /><path d="M2 8h18" stroke="currentColor" strokeWidth="1.5" /></svg>,
  Decorate: () => <svg width="22" height="22" viewBox="0 0 22 22" fill="none"><path d="M11 2l2 6h6l-5 4 2 6-5-4-5 4 2-6L3 8h6z" stroke="currentColor" strokeWidth="1.5" fill="none" /></svg>,
  AIDecorIcon: () => <svg width="22" height="22" viewBox="0 0 22 22" fill="none"><circle cx="11" cy="11" r="8" stroke="currentColor" strokeWidth="1.5" fill="none" /><text x="6" y="15" fontSize="9" fontWeight="bold" fill="currentColor">AI</text></svg>,
  Customize: () => <svg width="22" height="22" viewBox="0 0 22 22" fill="none"><circle cx="11" cy="11" r="3" stroke="currentColor" strokeWidth="1.5" fill="none" /><path d="M11 2v3M11 17v3M2 11h3M17 11h3M4.2 4.2l2.1 2.1M15.7 15.7l2.1 2.1M4.2 17.8l2.1-2.1M15.7 6.3l2.1-2.1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>,
  MyIcon: () => <svg width="22" height="22" viewBox="0 0 22 22" fill="none"><circle cx="11" cy="8" r="4" stroke="currentColor" strokeWidth="1.5" fill="none" /><path d="M3 20c0-4.4 3.6-8 8-8s8 3.6 8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" fill="none" /></svg>,
  ChevronRight: () => <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M5 3l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>,
  ChevronDown: () => <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M3 5l4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>,
  ChevronUp: () => <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M3 9l4-4 4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>,
  Search: () => <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><circle cx="7" cy="7" r="5" stroke="currentColor" strokeWidth="1.5" fill="none" /><path d="M11 11l3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>,
  ZoomIn: () => <svg width="18" height="18" viewBox="0 0 18 18" fill="none"><circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.5" fill="none" /><path d="M8 5v6M5 8h6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /><path d="M13 13l3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>,
  ZoomOut: () => <svg width="18" height="18" viewBox="0 0 18 18" fill="none"><circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.5" fill="none" /><path d="M5 8h6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /><path d="M13 13l3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>,
  Lock: () => <svg width="18" height="18" viewBox="0 0 18 18" fill="none"><rect x="3" y="8" width="12" height="9" rx="1" stroke="currentColor" strokeWidth="1.5" fill="none" /><path d="M6 8V6a3 3 0 016 0v2" stroke="currentColor" strokeWidth="1.5" /></svg>,
  AddFloor: () => <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M8 2v12M2 8h12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>,
  Expand: () => <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M2 5V2h3M9 2h3v3M12 9v3H9M5 12H2V9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>,
  Settings: () => <svg width="18" height="18" viewBox="0 0 18 18" fill="none"><circle cx="9" cy="9" r="3" stroke="currentColor" strokeWidth="1.5" fill="none" /><path d="M9 1v2M9 15v2M1 9h2M15 9h2M3.5 3.5l1.4 1.4M13.1 13.1l1.4 1.4M3.5 14.5l1.4-1.4M13.1 4.9l1.4-1.4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>,
  Maximize: () => <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M1 5V1h4M9 1h4v4M13 9v4H9M5 13H1V9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>,
  Compass: () => (
    <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
      <circle cx="16" cy="16" r="14" stroke="#bbb" strokeWidth="1" fill="white" fillOpacity="0.8" />
      <path d="M16 5l2.5 9-2.5 2-2.5-2z" fill="#e44" />
      <path d="M16 27l-2.5-9 2.5-2 2.5 2z" fill="#aaa" />
      <text x="14" y="13" fontSize="5" fill="#e44" fontWeight="bold">N</text>
      <circle cx="16" cy="16" r="2" fill="#555" />
    </svg>
  ),
  Toggle3D: () => <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M2 12l6-8 6 8H2z" stroke="currentColor" strokeWidth="1.2" fill="none" /><path d="M8 4l4 8H4z" fill="currentColor" opacity="0.15" /></svg>,
  DrawRoomsR: () => <svg width="36" height="36" viewBox="0 0 36 36" fill="none">
    <rect x="4" y="4" width="28" height="28" stroke="currentColor" strokeWidth="2.5" fill="none" />
    <rect x="8" y="8" width="20" height="20" fill="currentColor" opacity="0.15" />
    <text x="18" y="22" textAnchor="middle" fontSize="11" fontWeight="bold" fill="currentColor">R</text>
  </svg>,
  DrawRoomsL: () => <svg width="36" height="36" viewBox="0 0 36 36" fill="none">
    <path d="M4 4 L4 32 L22 32 L22 20 L18 20 L18 4 Z" stroke="currentColor" strokeWidth="2.5" fill="none" />
    <path d="M6 6 L6 30 L20 30 L20 22 L16 22 L16 6 Z" fill="currentColor" opacity="0.15" />
    <text x="11" y="22" textAnchor="middle" fontSize="11" fontWeight="bold" fill="currentColor">L</text>
  </svg>,
  DrawRoomsT: () => <svg width="36" height="36" viewBox="0 0 36 36" fill="none">
    <path d="M4 4 L32 4 L32 16 L22 16 L22 32 L14 32 L14 16 L4 16 Z" stroke="currentColor" strokeWidth="2.5" fill="none" />
    <path d="M6 6 L30 6 L30 14 L20 14 L20 30 L16 30 L16 14 L6 14 Z" fill="currentColor" opacity="0.15" />
    <text x="18" y="12" textAnchor="middle" fontSize="11" fontWeight="bold" fill="currentColor">T</text>
  </svg>,
  Railing: () => <svg width="36" height="36" viewBox="0 0 36 36" fill="none"><line x1="4" y1="18" x2="32" y2="18" stroke="currentColor" strokeWidth="3" />{[8, 14, 20, 26].map((x) => <line key={x} x1={x} y1="18" x2={x} y2="30" stroke="currentColor" strokeWidth="2" />)}</svg>,
  Delete: () => <svg width="18" height="18" viewBox="0 0 18 18" fill="none"><path d="M3 5h12M7 5V3h4v2M14 5l-1 10H5L4 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>,
  Move: () => <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M7 1v12M1 7h12" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" /></svg>,
  Pan: () => <svg width="18" height="18" viewBox="0 0 18 18" fill="none"><path d="M9 2v14M2 9h14M9 2l-2 3M9 2l2 3M9 16l-2-3M9 16l2-3M2 9l3-2M2 9l3 2M16 9l-3-2M16 9l-3 2" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" /></svg>,
  Camera: () => <svg width="20" height="20" viewBox="0 0 20 20" fill="none"><path d="M2 6h16v10H2z" stroke="currentColor" strokeWidth="1.5" fill="none" rx="1" /><circle cx="10" cy="11" r="3" stroke="currentColor" strokeWidth="1.5" fill="none" /><path d="M7 6l1.5-2h3L13 6" stroke="currentColor" strokeWidth="1.5" /></svg>,
  Orbit: () => <svg width="18" height="18" viewBox="0 0 18 18" fill="none"><ellipse cx="9" cy="9" rx="7" ry="3.5" stroke="currentColor" strokeWidth="1.3" fill="none" /><ellipse cx="9" cy="9" rx="3.5" ry="7" stroke="currentColor" strokeWidth="1.3" fill="none" /><circle cx="9" cy="9" r="1.5" fill="currentColor" /></svg>,
  Grass: () => <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M2 14 L8 2 L14 14" stroke="#4CAF50" strokeWidth="1.5" fill="none" /><line x1="4" y1="14" x2="12" y2="14" stroke="#4CAF50" strokeWidth="1.5" /></svg>,
};

// ─── Sub-components ───────────────────────────────────────────────────────────
function ToolbarButton({ icon, label, onClick, active = false, disabled = false, badge, special }: {
  icon: React.ReactNode; label: string; onClick?: () => void; active?: boolean; disabled?: boolean; badge?: string; special?: boolean;
}) {
  return (
    <button onClick={onClick} disabled={disabled}
      className={`relative flex flex-col items-center gap-0.5 px-2 py-1.5 rounded-md text-xs transition-all duration-150 select-none
        ${special ? "bg-red-500 text-white hover:bg-red-600 px-3" : ""}
        ${!special && active ? "bg-blue-50 text-blue-600" : ""}
        ${!special && !active && !disabled ? "text-gray-600 hover:bg-gray-100 hover:text-gray-900" : ""}
        ${disabled ? "text-gray-300 cursor-not-allowed" : "cursor-pointer"}`}>
      {badge && <span className="absolute -top-0.5 -right-0.5 bg-blue-500 text-white text-[8px] px-1 rounded-full leading-tight font-bold z-10">{badge}</span>}
      <span className={disabled ? "opacity-30" : ""}>{icon}</span>
      <span className={`font-medium ${disabled ? "opacity-30" : ""}`}>{label}</span>
    </button>
  );
}

function SectionHeader({ children }: { children: React.ReactNode }) {
  return <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide px-3 py-2 mt-2">{children}</div>;
}

function ToolItem({ icon, label, onClick, active, badge, subOptions }: {
  icon: React.ReactNode; label: string; onClick?: () => void; active?: boolean; badge?: string;
  subOptions?: { label: string; icon?: React.ReactNode; onClick: () => void }[];
}) {
  const [showDropdown, setShowDropdown] = useState(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const handleMouseEnter = () => { if (timeoutRef.current) clearTimeout(timeoutRef.current); setShowDropdown(true); };
  const handleMouseLeave = () => { timeoutRef.current = setTimeout(() => setShowDropdown(false), 200); };
  return (
    <div className="relative" onMouseEnter={handleMouseEnter} onMouseLeave={handleMouseLeave}>
      <button onClick={onClick}
        className={`relative flex flex-col items-center gap-1 p-2 rounded-lg text-[11px] text-center transition-all duration-150 border w-full
          ${active ? "border-blue-400 bg-blue-50 text-blue-700" : "border-gray-200 bg-white text-gray-600 hover:border-gray-300 hover:bg-gray-50"}`}>
        {badge && <span className="absolute -top-1.5 -right-1.5 bg-red-500 text-white text-[8px] px-1 rounded font-bold">{badge}</span>}
        <span className="text-gray-700">{icon}</span>
        <span className="leading-tight">{label}</span>
        {subOptions && subOptions.length > 0 && <span className="absolute bottom-1 right-1 text-[8px] text-gray-400">▼</span>}
      </button>
      {showDropdown && subOptions && subOptions.length > 0 && (
        <div className="absolute left-0 top-full mt-1 bg-white border border-gray-200 rounded-lg shadow-xl z-50 min-w-[200px] py-1">
          {subOptions.map((opt, idx) => (
            <button key={idx} onClick={() => { opt.onClick(); setShowDropdown(false); }}
              className="w-full px-3 py-2 text-left text-xs hover:bg-blue-50 flex items-center gap-2 transition-colors">
              {opt.icon && <span className="text-gray-500 w-6 flex-shrink-0">{opt.icon}</span>}
              <span>{opt.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button onClick={() => onChange(!checked)}
      className={`relative w-10 h-5 rounded-full transition-colors ${checked ? "bg-blue-500" : "bg-gray-300"}`}>
      <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${checked ? "translate-x-5" : "translate-x-0.5"}`} />
    </button>
  );
}

function Slider({ value, onChange, min = 0, max = 100, step = 1 }: {
  value: number; onChange: (v: number) => void; min?: number; max?: number; step?: number;
}) {
  return (
    <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))}
      className="w-full h-1.5 bg-gray-200 rounded-full appearance-none cursor-pointer accent-blue-500" />
  );
}

// ─── Enhanced 3D Canvas with realistic rendering ──────────────────────────────
function ThreeDCanvas({ walls, doors, wallHeight, roofs, isFullScreen, outsideAreas, furnitures }: {
  walls: WallSegment[]; doors: DoorWindow[]; wallHeight: number; roofs?: Roof[]; isFullScreen?: boolean; outsideAreas?: OutsideArea[]; furnitures?: Furniture[];
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const camRef = useRef({ azimuth: 0.65, elevation: 0.42, zoom: isFullScreen ? 1.4 : 0.85, panX: 0, panY: 0 });
  const isDragging = useRef(false);
  const lastMouse = useRef({ x: 0, y: 0 });
  const isPanning = useRef(false);
  const targetCam = useRef({ ...camRef.current });
  const frameRef = useRef(0);
  const imgCache = useRef<Record<string, HTMLImageElement>>({});

  useEffect(() => {
    camRef.current.zoom = isFullScreen ? 1.4 : 0.85;
    targetCam.current.zoom = isFullScreen ? 1.4 : 0.85;
  }, [isFullScreen]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const W = canvas.width, H = canvas.height;

    const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

    const drawWoodGrain = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, isHorizontal: boolean = true) => {
      ctx.save();
      ctx.globalAlpha = 0.15;
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        if (isHorizontal) {
          const lineY = y + (i / 5) * h;
          ctx.moveTo(x, lineY);
          ctx.lineTo(x + w, lineY);
        } else {
          const lineX = x + (i / 5) * w;
          ctx.moveTo(lineX, y);
          ctx.lineTo(lineX, y + h);
        }
        ctx.strokeStyle = "#5C3317";
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      ctx.restore();
    };

    const drawGlass = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) => {
      const grad = ctx.createLinearGradient(x, y, x + w * 0.7, y + h * 0.7);
      grad.addColorStop(0, "rgba(180, 220, 250, 0.85)");
      grad.addColorStop(0.4, "rgba(200, 235, 255, 0.9)");
      grad.addColorStop(0.7, "rgba(150, 200, 235, 0.8)");
      grad.addColorStop(1, "rgba(100, 170, 210, 0.85)");
      ctx.fillStyle = grad;
      ctx.fillRect(x, y, w, h);
      ctx.save();
      ctx.globalAlpha = 0.4;
      ctx.beginPath();
      ctx.moveTo(x + w * 0.1, y + h * 0.05);
      ctx.lineTo(x + w * 0.35, y + h * 0.05);
      ctx.lineTo(x + w * 0.25, y + h * 0.35);
      ctx.lineTo(x + w * 0.05, y + h * 0.35);
      ctx.closePath();
      ctx.fillStyle = "white";
      ctx.fill();
      ctx.restore();
    };

    function draw() {
      frameRef.current++;
      const cam = camRef.current;
      const tgt = targetCam.current;
      cam.azimuth = lerp(cam.azimuth, tgt.azimuth, 0.12);
      cam.elevation = lerp(cam.elevation, tgt.elevation, 0.12);
      cam.zoom = lerp(cam.zoom, tgt.zoom, 0.10);
      cam.panX = lerp(cam.panX, tgt.panX, 0.12);
      cam.panY = lerp(cam.panY, tgt.panY, 0.12);

      ctx.clearRect(0, 0, W, H);

      const skyGrad = ctx.createLinearGradient(0, 0, 0, H * 0.65);
      skyGrad.addColorStop(0, "#4A7BB5");
      skyGrad.addColorStop(0.3, "#7BAFD0");
      skyGrad.addColorStop(0.6, "#B0D0E8");
      skyGrad.addColorStop(1, "#D8E8F2");
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, W, H);

      ctx.save();
      ctx.globalAlpha = 0.15;
      ctx.beginPath();
      ctx.arc(W - 80, 60, 60, 0, Math.PI * 2);
      ctx.fillStyle = "white";
      ctx.fill();
      ctx.restore();

      if (walls.length === 0) {
        ctx.fillStyle = "#fff";
        ctx.font = `${isFullScreen ? 16 : 11}px -apple-system, sans-serif`;
        ctx.textAlign = "center";
        ctx.fillText("Draw walls in 2D to see 3D preview", W / 2, H / 2);
        animRef.current = requestAnimationFrame(draw);
        return;
      }

      const SCALE = isFullScreen ? 0.15 : 0.075;
      const allX = walls.flatMap(w => [w.x1, w.x2]);
      const allY = walls.flatMap(w => [w.y1, w.y2]);
      const centerX = ((Math.min(...allX) + Math.max(...allX)) / 2) * SCALE;
      const centerZ = ((Math.min(...allY) + Math.max(...allY)) / 2) * SCALE;

      function project(wx: number, wy: number, wz: number): { px: number; py: number; depth: number } {
        const az = cam.azimuth, el = cam.elevation;
        const cosA = Math.cos(az), sinA = Math.sin(az);
        const tx = wx * cosA + wz * sinA;
        const tz = -wx * sinA + wz * cosA;
        const cosE = Math.cos(el), sinE = Math.sin(el);
        const ty = wy * cosE - tz * sinE;
        const ttz = wy * sinE + tz * cosE;
        const z = cam.zoom;
        return { px: W / 2 + tx * z + cam.panX, py: H / 2 - ty * z + cam.panY, depth: ttz };
      }

      function proj(wx: number, wy_px: number, wz: number) {
        return project(wx * SCALE - centerX, wy_px, wz * SCALE - centerZ);
      }

      const minX = Math.min(...allX), maxX = Math.max(...allX);
      const minZ = Math.min(...allY), maxZ = Math.max(...allY);
      const groundPad = 200;

      const grassCorners = [
        proj(minX - groundPad, 0, minZ - groundPad),
        proj(maxX + groundPad, 0, minZ - groundPad),
        proj(maxX + groundPad, 0, maxZ + groundPad),
        proj(minX - groundPad, 0, maxZ + groundPad),
      ];
      ctx.beginPath();
      ctx.moveTo(grassCorners[0].px, grassCorners[0].py);
      grassCorners.slice(1).forEach(c => ctx.lineTo(c.px, c.py));
      ctx.closePath();
      const gg = ctx.createLinearGradient(grassCorners[0].px, grassCorners[0].py, grassCorners[2].px, grassCorners[2].py);
      gg.addColorStop(0, "#3d7a25");
      gg.addColorStop(0.3, "#5ea832");
      gg.addColorStop(0.6, "#72bf42");
      gg.addColorStop(1, "#2d6318");
      ctx.fillStyle = gg;
      ctx.fill();

      ctx.save();
      ctx.clip();
      ctx.globalAlpha = 0.15;
      for (let i = 0; i < 200; i++) {
        const rx = minX - groundPad + Math.random() * (maxX - minX + groundPad * 2);
        const rz = minZ - groundPad + Math.random() * (maxZ - minZ + groundPad * 2);
        const rp = proj(rx, 0, rz);
        ctx.beginPath();
        ctx.moveTo(rp.px, rp.py);
        ctx.lineTo(rp.px - 2, rp.py - 5);
        ctx.lineTo(rp.px + 2, rp.py - 5);
        ctx.fillStyle = i % 3 === 0 ? "#266010" : "#4a8e28";
        ctx.fill();
      }
      ctx.restore();

      ctx.save();
      ctx.globalAlpha = 0.06;
      ctx.strokeStyle = "#1a4a08";
      ctx.lineWidth = 0.8;
      const gs = 80;
      for (let gx = Math.floor(minX / gs) * gs - groundPad; gx <= maxX + groundPad; gx += gs) {
        const a = proj(gx, 0, minZ - groundPad), b = proj(gx, 0, maxZ + groundPad);
        ctx.beginPath(); ctx.moveTo(a.px, a.py); ctx.lineTo(b.px, b.py); ctx.stroke();
      }
      for (let gz = Math.floor(minZ / gs) * gs - groundPad; gz <= maxZ + groundPad; gz += gs) {
        const a = proj(minX - groundPad, 0, gz), b = proj(maxX + groundPad, 0, gz);
        ctx.beginPath(); ctx.moveTo(a.px, a.py); ctx.lineTo(b.px, b.py); ctx.stroke();
      }
      ctx.restore();

      const floorCorners = [
        proj(minX - 8, 0, minZ - 8),
        proj(maxX + 8, 0, minZ - 8),
        proj(maxX + 8, 0, maxZ + 8),
        proj(minX - 8, 0, maxZ + 8),
      ];
      ctx.beginPath();
      ctx.moveTo(floorCorners[0].px, floorCorners[0].py);
      floorCorners.slice(1).forEach(c => ctx.lineTo(c.px, c.py));
      ctx.closePath();
      const floorGrad = ctx.createLinearGradient(floorCorners[0].px, floorCorners[0].py, floorCorners[2].px, floorCorners[2].py);
      floorGrad.addColorStop(0, "#C8BFB0");
      floorGrad.addColorStop(1, "#B0A898");
      ctx.fillStyle = floorGrad;
      ctx.fill();
      ctx.strokeStyle = "#A09888";
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.save();
      ctx.globalAlpha = 0.1;
      ctx.strokeStyle = "#7A6E5A";
      ctx.lineWidth = 0.5;
      const ts = 80;
      for (let gx2 = Math.floor(minX / ts) * ts; gx2 <= maxX + ts; gx2 += ts) {
        const a = proj(gx2, 0, minZ - 8), b = proj(gx2, 0, maxZ + 8);
        ctx.beginPath(); ctx.moveTo(a.px, a.py); ctx.lineTo(b.px, b.py); ctx.stroke();
      }
      for (let gz2 = Math.floor(minZ / ts) * ts; gz2 <= maxZ + ts; gz2 += ts) {
        const a = proj(minX - 8, 0, gz2), b = proj(maxX + 8, 0, gz2);
        ctx.beginPath(); ctx.moveTo(a.px, a.py); ctx.lineTo(b.px, b.py); ctx.stroke();
      }
      ctx.restore();

      if (outsideAreas && outsideAreas.length > 0) {
        outsideAreas.forEach(area => {
          const oc = [
            proj(area.x, 1, area.y),
            proj(area.x + area.width, 1, area.y),
            proj(area.x + area.width, 1, area.y + area.height),
            proj(area.x, 1, area.y + area.height),
          ];
          ctx.beginPath();
          ctx.moveTo(oc[0].px, oc[0].py);
          oc.slice(1).forEach(c => ctx.lineTo(c.px, c.py));
          ctx.closePath();

          let fillColor = "rgba(80,180,60,0.55)";
          let strokeColor = "#3a9020";
          if (area.type === "patio") {
            fillColor = "rgba(210,180,140,0.7)";
            strokeColor = "#A08560";
          } else if (area.type === "deck") {
            fillColor = "rgba(160,120,80,0.65)";
            strokeColor = "#8B6340";
          } else if (area.type === "pool") {
            fillColor = "rgba(30,144,255,0.5)";
            strokeColor = "#1E66CC";
          }

          ctx.fillStyle = fillColor;
          ctx.fill();
          ctx.strokeStyle = strokeColor;
          ctx.lineWidth = 1.5;
          ctx.stroke();

          if (area.type === "garden" || area.type === "lawn") {
            ctx.save();
            ctx.globalAlpha = 0.3;
            for (let i = 0; i < 30; i++) {
              const fx = area.x + 15 + Math.random() * (area.width - 30);
              const fz = area.y + 15 + Math.random() * (area.height - 30);
              const fp = proj(fx, 1, fz);
              ctx.beginPath();
              ctx.arc(fp.px, fp.py, 2, 0, Math.PI * 2);
              ctx.fillStyle = i % 2 === 0 ? "#FF6B6B" : "#FFD93D";
              ctx.fill();
            }
            ctx.restore();
          }

          if (area.type === "pool") {
            ctx.save();
            ctx.globalAlpha = 0.3;
            for (let i = 0; i < 8; i++) {
              const wx = area.x + area.width / 2 + (i - 4) * 15;
              const wz = area.y + area.height / 2;
              const wp = proj(wx, 1, wz);
              ctx.beginPath();
              ctx.ellipse(wp.px, wp.py, 12, 4, 0, 0, Math.PI * 2);
              ctx.fillStyle = "#87CEEB";
              ctx.fill();
            }
            ctx.restore();
          }
        });
      }

      const WH = (wallHeight / 12) * GRID_SIZE * SCALE;

      const az = cam.azimuth;
      const sortedWalls = [...walls].sort((a, b) => {
        const amx = (a.x1 + a.x2) / 2, amz = (a.y1 + a.y2) / 2;
        const bmx = (b.x1 + b.x2) / 2, bmz = (b.y1 + b.y2) / 2;
        return (amx * Math.sin(-az) + amz * Math.cos(-az)) - (bmx * Math.sin(-az) + bmz * Math.cos(-az));
      });

      sortedWalls.forEach(wall => {
        const dx = wall.x2 - wall.x1, dz = wall.y2 - wall.y1;
        const len = Math.sqrt(dx * dx + dz * dz);
        if (len < 1) return;
        const T = WALL_THICKNESS * 0.55;
        const nx2 = -dz / len * T, nz2 = dx / len * T;
        const wallAngle = Math.atan2(dz, dx);
        const dotFront = Math.cos(az - wallAngle - Math.PI / 2);

        const pts = {
          bl1: proj(wall.x1 + nx2, 0, wall.y1 + nz2),
          br1: proj(wall.x1 - nx2, 0, wall.y1 - nz2),
          br2: proj(wall.x2 - nx2, 0, wall.y2 - nz2),
          bl2: proj(wall.x2 + nx2, 0, wall.y2 + nz2),
          tl1: proj(wall.x1 + nx2, WH, wall.y1 + nz2),
          tr1: proj(wall.x1 - nx2, WH, wall.y1 - nz2),
          tr2: proj(wall.x2 - nx2, WH, wall.y2 - nz2),
          tl2: proj(wall.x2 + nx2, WH, wall.y2 + nz2),
        };

        if (dotFront > 0) {
          ctx.beginPath();
          ctx.moveTo(pts.bl1.px, pts.bl1.py);
          ctx.lineTo(pts.bl2.px, pts.bl2.py);
          ctx.lineTo(pts.tl2.px, pts.tl2.py);
          ctx.lineTo(pts.tl1.px, pts.tl1.py);
          ctx.closePath();
          const wallGrad = ctx.createLinearGradient(pts.bl1.px, pts.bl1.py, pts.tl1.px, pts.tl1.py);
          wallGrad.addColorStop(0, "#E0D8CC");
          wallGrad.addColorStop(0.5, "#F0EAE0");
          wallGrad.addColorStop(1, "#F8F4EC");
          ctx.fillStyle = wallGrad;
          ctx.fill();
          ctx.strokeStyle = "#C0B8A8";
          ctx.lineWidth = 0.8;
          ctx.stroke();

          ctx.save();
          ctx.globalAlpha = 0.08;
          for (let i = 0; i < 80; i++) {
            const tx = pts.bl1.px + Math.random() * (pts.bl2.px - pts.bl1.px);
            const ty = pts.bl1.py + Math.random() * (pts.tl1.py - pts.bl1.py);
            ctx.beginPath();
            ctx.arc(tx, ty, 1, 0, Math.PI * 2);
            ctx.fillStyle = "#8A7D6C";
            ctx.fill();
          }
          ctx.restore();
        } else {
          ctx.beginPath();
          ctx.moveTo(pts.br1.px, pts.br1.py);
          ctx.lineTo(pts.br2.px, pts.br2.py);
          ctx.lineTo(pts.tr2.px, pts.tr2.py);
          ctx.lineTo(pts.tr1.px, pts.tr1.py);
          ctx.closePath();
          ctx.fillStyle = "#D0C8B8";
          ctx.fill();
          ctx.strokeStyle = "#B0A898";
          ctx.lineWidth = 0.8;
          ctx.stroke();
        }

        ctx.beginPath();
        ctx.moveTo(pts.tl1.px, pts.tl1.py);
        ctx.lineTo(pts.tl2.px, pts.tl2.py);
        ctx.lineTo(pts.tr2.px, pts.tr2.py);
        ctx.lineTo(pts.tr1.px, pts.tr1.py);
        ctx.closePath();
        const topGrad = ctx.createLinearGradient(pts.tl1.px, pts.tl1.py, pts.tr2.px, pts.tr2.py);
        topGrad.addColorStop(0, "#F5F0E5");
        topGrad.addColorStop(1, "#E0D5C5");
        ctx.fillStyle = topGrad;
        ctx.fill();
        ctx.strokeStyle = "#B8B0A0";
        ctx.lineWidth = 0.6;
        ctx.stroke();

        ctx.save();
        ctx.globalAlpha = 0.2;
        ctx.fillStyle = "#2a1a08";
        ctx.beginPath();
        ctx.moveTo(pts.bl1.px, pts.bl1.py);
        ctx.lineTo(pts.bl2.px, pts.bl2.py);
        ctx.lineTo(pts.br2.px, pts.br2.py);
        ctx.lineTo(pts.br1.px, pts.br1.py);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      });

      doors.forEach(door => {
        const wall = walls.find(w => w.id === door.wallId);
        if (!wall) return;
        const t = door.tOnWall ?? 0.5;
        const wcx = wall.x1 + (wall.x2 - wall.x1) * t;
        const wcz = wall.y1 + (wall.y2 - wall.y1) * t;
        const dx = wall.x2 - wall.x1, dz = wall.y2 - wall.y1;
        const len = Math.sqrt(dx * dx + dz * dz);
        const ux = dx / len, uz = dz / len;
        const hw = door.width / 2;
        const isDoorType = door.type === "door" || door.type === "doubleDoor" || door.type === "slidingDoor" || door.type === "doorOpening";
        const dh = isDoorType ? WH * 0.85 : WH * 0.5;
        const elev = isDoorType ? 0 : WH * 0.22;

        const T2 = WALL_THICKNESS * 0.56;
        const nx3 = -dz / len * T2, nz3 = dx / len * T2;
        const wallAngle2 = Math.atan2(dz, dx);
        const dotFront2 = Math.cos(az - wallAngle2 - Math.PI / 2);
        const nx4 = dotFront2 > 0 ? nx3 : -nx3;
        const nz4 = dotFront2 > 0 ? nz3 : -nz3;

        const A = proj(wcx - ux * hw + nx4, elev, wcz - uz * hw + nz4);
        const B = proj(wcx + ux * hw + nx4, elev, wcz + uz * hw + nz4);
        const C = proj(wcx + ux * hw + nx4, elev + dh, wcz + uz * hw + nz4);
        const D = proj(wcx - ux * hw + nx4, elev + dh, wcz - uz * hw + nz4);

        ctx.beginPath();
        ctx.moveTo(A.px, A.py);
        ctx.lineTo(B.px, B.py);
        ctx.lineTo(C.px, C.py);
        ctx.lineTo(D.px, D.py);
        ctx.closePath();

        const interp = (p1: any, p2: any, p3: any, p4: any, u: number, v: number) => {
          const pBottom = { px: p1.px + (p2.px - p1.px) * u, py: p1.py + (p2.py - p1.py) * u };
          const pTop = { px: p4.px + (p3.px - p4.px) * u, py: p4.py + (p3.py - p4.py) * u };
          return { px: pBottom.px + (pTop.px - pBottom.px) * v, py: pBottom.py + (pTop.py - pBottom.py) * v };
        };

        const drawPanel = (u1: number, u2: number, v1: number, v2: number, fill: string) => {
          const p1 = interp(A, B, C, D, u1, v1);
          const p2 = interp(A, B, C, D, u2, v1);
          const p3 = interp(A, B, C, D, u2, v2);
          const p4 = interp(A, B, C, D, u1, v2);
          ctx.beginPath(); ctx.moveTo(p1.px, p1.py); ctx.lineTo(p2.px, p2.py); ctx.lineTo(p3.px, p3.py); ctx.lineTo(p4.px, p4.py); ctx.closePath();
          ctx.fillStyle = fill; ctx.fill();
        };

        if (isDoorType) {
          if (door.type === "doorOpening") {
            ctx.fillStyle = "rgba(60,50,40,0.3)";
            ctx.fill();
          } else if (door.type === "slidingDoor") {
            drawGlass(ctx, Math.min(A.px, B.px), Math.min(A.py, D.py), Math.abs(B.px - A.px), Math.abs(D.py - A.py));
            ctx.strokeStyle = "#8899AA";
            ctx.lineWidth = 2;
            ctx.stroke();
            // Draw realistic frame
            ctx.strokeStyle = "#556677";
            ctx.lineWidth = 4;
            ctx.beginPath(); ctx.moveTo(A.px, A.py); ctx.lineTo(B.px, B.py); ctx.lineTo(C.px, C.py); ctx.lineTo(D.px, D.py); ctx.closePath(); ctx.stroke();
          } else {
            ctx.fillStyle = "#6B4320"; // Realistic dark wood base
            ctx.fill();
            ctx.strokeStyle = "#4A2B12";
            ctx.lineWidth = 2;
            ctx.stroke();
            // Draw realistic panels
            drawPanel(0.15, 0.85, 0.1, 0.45, "rgba(0,0,0,0.2)");
            drawPanel(0.18, 0.82, 0.12, 0.43, "rgba(255,255,255,0.08)");
            drawPanel(0.15, 0.85, 0.5, 0.9, "rgba(0,0,0,0.2)");
            drawPanel(0.18, 0.82, 0.52, 0.88, "rgba(255,255,255,0.08)");

            // Draw Doorknob
            const kb = interp(A, B, C, D, 0.85, 0.45);
            ctx.beginPath();
            ctx.arc(kb.px, kb.py, Math.max(2, 4 * cam.zoom), 0, Math.PI * 2);
            const kbGrad = ctx.createRadialGradient(kb.px - 1, kb.py - 1, 0, kb.px, kb.py, 4);
            kbGrad.addColorStop(0, "#fff");
            kbGrad.addColorStop(0.5, "#d4af37"); // Gold/brass
            kbGrad.addColorStop(1, "#8a6e1c");
            ctx.fillStyle = kbGrad;
            ctx.fill();
            ctx.strokeStyle = "#5c4912";
            ctx.lineWidth = 0.5;
            ctx.stroke();
          }
        } else {
          // Realistic Window
          drawGlass(ctx, Math.min(A.px, B.px), Math.min(A.py, D.py), Math.abs(B.px - A.px), Math.abs(D.py - A.py));

          ctx.strokeStyle = "#F0F0F0"; // White UPVC frame
          ctx.lineWidth = 3 * cam.zoom;
          ctx.beginPath(); ctx.moveTo(A.px, A.py); ctx.lineTo(B.px, B.py); ctx.lineTo(C.px, C.py); ctx.lineTo(D.px, D.py); ctx.closePath(); ctx.stroke();

          // Inner mullions
          const m1 = interp(A, B, C, D, 0.5, 0); const m2 = interp(A, B, C, D, 0.5, 1);
          const m3 = interp(A, B, C, D, 0, 0.5); const m4 = interp(A, B, C, D, 1, 0.5);
          ctx.beginPath(); ctx.moveTo(m1.px, m1.py); ctx.lineTo(m2.px, m2.py); ctx.moveTo(m3.px, m3.py); ctx.lineTo(m4.px, m4.py);
          ctx.strokeStyle = "#E0E0E0";
          ctx.lineWidth = 2 * cam.zoom;
          ctx.stroke();

          // Added glare
          const g1 = interp(A, B, C, D, 0.1, 0.9);
          const g2 = interp(A, B, C, D, 0.4, 0.1);
          const g3 = interp(A, B, C, D, 0.5, 0.1);
          const g4 = interp(A, B, C, D, 0.2, 0.9);
          ctx.beginPath(); ctx.moveTo(g1.px, g1.py); ctx.lineTo(g2.px, g2.py); ctx.lineTo(g3.px, g3.py); ctx.lineTo(g4.px, g4.py); ctx.closePath();
          ctx.fillStyle = "rgba(255,255,255,0.4)";
          ctx.fill();
        }
      });

      // Render Furnitures (Billboarding)
      if (furnitures && furnitures.length > 0) {
        const furnList = furnitures.map(f => {
          const p = proj(f.x * SCALE - centerX, 0, f.y * SCALE - centerZ);
          return { ...f, px: p.px, py: p.py, depth: p.depth };
        }).sort((a, b) => b.depth - a.depth);

        furnList.forEach(f => {
          if (!imgCache.current[f.image]) {
            const img = new Image();
            img.crossOrigin = "Anonymous";
            img.src = f.image;
            img.onload = () => { if (frameRef.current > 0) animRef.current = requestAnimationFrame(draw); };
            imgCache.current[f.image] = img;
          } else {
            const img = imgCache.current[f.image];
            if (img.complete && img.naturalWidth) {
              // f.width / 12 scales it to world units (feet to screen)
              const fw = ((f.width / 12) * GRID_SIZE * SCALE * cam.zoom * 2);
              const fh = ((f.height / 12) * GRID_SIZE * SCALE * cam.zoom * 2);
              ctx.drawImage(img, f.px - fw / 2, f.py - fh, fw, fh);
            }
          }
        });
      }

      if (roofs && roofs.length > 0) {
        const roofH = WH * 0.7;
        const midX = (minX + maxX) / 2, midZ = (minZ + maxZ) / 2;
        const pad = 15;
        roofs.forEach(roof => {
          const corners = [
            proj(minX - pad, WH, minZ - pad),
            proj(maxX + pad, WH, minZ - pad),
            proj(maxX + pad, WH, maxZ + pad),
            proj(minX - pad, WH, maxZ + pad),
          ];
          if (roof.type === "gable") {
            const rA = proj(midX, WH + roofH, minZ - pad);
            const rB = proj(midX, WH + roofH, maxZ + pad);
            [[corners[0], rA, rB, corners[3], "#8B5530"], [corners[1], rA, rB, corners[2], "#7A4520"]].forEach(([a, p, q, b, col]) => {
              ctx.beginPath();
              ctx.moveTo((a as { px: number; py: number }).px, (a as { px: number; py: number }).py);
              ctx.lineTo((p as { px: number; py: number }).px, (p as { px: number; py: number }).py);
              ctx.lineTo((q as { px: number; py: number }).px, (q as { px: number; py: number }).py);
              ctx.lineTo((b as { px: number; py: number }).px, (b as { px: number; py: number }).py);
              ctx.closePath();
              ctx.fillStyle = col as string;
              ctx.fill();
              ctx.strokeStyle = "#5A3015";
              ctx.lineWidth = 1.2;
              ctx.stroke();
            });
          } else {
            const peak = proj(midX, WH + roofH, midZ);
            ["#9B6030", "#8A5025", "#9B6030", "#7A4015"].forEach((col, i) => {
              const a = corners[i], b = corners[(i + 1) % 4];
              ctx.beginPath();
              ctx.moveTo(a.px, a.py);
              ctx.lineTo(peak.px, peak.py);
              ctx.lineTo(b.px, b.py);
              ctx.closePath();
              ctx.fillStyle = col;
              ctx.fill();
              ctx.strokeStyle = "#5A3015";
              ctx.lineWidth = 1;
              ctx.stroke();
            });
          }
          ctx.save();
          ctx.globalAlpha = 0.15;
          ctx.fillStyle = "#1a0a00";
          ctx.beginPath();
          ctx.moveTo(corners[0].px, corners[0].py);
          corners.slice(1).forEach(c => ctx.lineTo(c.px, c.py));
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        });
      }

      ctx.save();
      ctx.globalAlpha = 0.06;
      ctx.fillStyle = "#1a1a00";
      const shadowShift = 18;
      const shadowCorners = [
        proj(minX - 8, 0, minZ - 8 + shadowShift),
        proj(maxX + 8, 0, minZ - 8 + shadowShift),
        proj(maxX + 8, 0, maxZ + 8 + shadowShift),
        proj(minX - 8, 0, maxZ + 8 + shadowShift),
      ];
      ctx.beginPath();
      ctx.moveTo(shadowCorners[0].px, shadowCorners[0].py);
      shadowCorners.slice(1).forEach(c => ctx.lineTo(c.px, c.py));
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      animRef.current = requestAnimationFrame(draw);
    }

    animRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animRef.current);
  }, [walls, doors, wallHeight, roofs, isFullScreen, outsideAreas]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const onDown = (e: MouseEvent) => {
      if (e.button === 1 || (e.button === 0 && e.altKey)) {
        isPanning.current = true;
      } else {
        isDragging.current = true;
      }
      lastMouse.current = { x: e.clientX, y: e.clientY };
    };
    const onUp = () => { isDragging.current = false; isPanning.current = false; };
    const onMove = (e: MouseEvent) => {
      const dx = e.clientX - lastMouse.current.x;
      const dy = e.clientY - lastMouse.current.y;
      if (isPanning.current) {
        targetCam.current.panX += dx;
        targetCam.current.panY += dy;
      } else if (isDragging.current) {
        targetCam.current.azimuth += dx * 0.007;
        targetCam.current.elevation = Math.max(0.05, Math.min(Math.PI * 0.48, targetCam.current.elevation + dy * 0.006));
      }
      lastMouse.current = { x: e.clientX, y: e.clientY };
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const factor = e.deltaY > 0 ? 0.92 : 1.09;
      targetCam.current.zoom = Math.max(0.15, Math.min(10, targetCam.current.zoom * factor));
    };
    canvas.addEventListener("mousedown", onDown);
    window.addEventListener("mouseup", onUp);
    window.addEventListener("mousemove", onMove);
    canvas.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      canvas.removeEventListener("mousedown", onDown);
      window.removeEventListener("mouseup", onUp);
      window.removeEventListener("mousemove", onMove);
      canvas.removeEventListener("wheel", onWheel);
    };
  }, []);

  const resetCamera = () => {
    targetCam.current = { azimuth: 0.65, elevation: 0.42, zoom: isFullScreen ? 1.4 : 0.85, panX: 0, panY: 0 };
  };

  return (
    <div className="relative w-full h-full">
      <canvas ref={canvasRef}
        width={isFullScreen ? 1600 : 220}
        height={isFullScreen ? 900 : 138}
        style={{ width: "100%", height: "100%", cursor: "grab", display: "block" }} />
      {isFullScreen && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2">
          <button onClick={resetCamera} className="bg-white/90 text-gray-700 text-xs px-3 py-1.5 rounded-lg shadow border border-gray-200 hover:bg-white">⟳ Reset Camera</button>
          <button onClick={() => { targetCam.current.elevation = Math.max(0.05, targetCam.current.elevation - 0.15); }} className="bg-white/90 text-gray-700 text-xs px-3 py-1.5 rounded-lg shadow border border-gray-200 hover:bg-white">↑ Tilt Up</button>
          <button onClick={() => { targetCam.current.elevation = Math.min(Math.PI * 0.48, targetCam.current.elevation + 0.15); }} className="bg-white/90 text-gray-700 text-xs px-3 py-1.5 rounded-lg shadow border border-gray-200 hover:bg-white">↓ Tilt Down</button>
          <button onClick={() => { targetCam.current.zoom *= 1.2; }} className="bg-white/90 text-gray-700 text-xs px-3 py-1.5 rounded-lg shadow border border-gray-200 hover:bg-white">+ Zoom</button>
          <button onClick={() => { targetCam.current.zoom *= 0.83; }} className="bg-white/90 text-gray-700 text-xs px-3 py-1.5 rounded-lg shadow border border-gray-200 hover:bg-white">− Zoom</button>
        </div>
      )}
    </div>
  );
}

// ─── Context Menu ─────────────────────────────────────────────────────────────
function ContextMenu({ x, y, items, onClose }: {
  x: number; y: number;
  items: { label: string; onClick: () => void; danger?: boolean; icon?: React.ReactNode }[];
  onClose: () => void;
}) {
  useEffect(() => {
    const h = () => onClose();
    window.addEventListener("mousedown", h);
    return () => window.removeEventListener("mousedown", h);
  }, [onClose]);
  return (
    <div className="fixed z-50 bg-white rounded-xl shadow-2xl border border-gray-100 py-1 min-w-[180px] overflow-hidden"
      style={{ left: x, top: y }} onMouseDown={e => e.stopPropagation()}>
      {items.map((item, i) => (
        <button key={i} onClick={() => { item.onClick(); onClose(); }}
          className={`w-full text-left px-4 py-2 text-xs hover:bg-gray-50 flex items-center gap-2 transition-colors ${item.danger ? "text-red-500 hover:bg-red-50" : "text-gray-700"}`}>
          {item.icon && <span className="text-gray-400">{item.icon}</span>}
          {item.label}
        </button>
      ))}
    </div>
  );
}

// ─── Room Fill Labels ─────────────────────────────────────────────────────────
function RoomFillsAndLabels({ walls, rooms, selectedElement, onSelectRoom, zoomScale }: {
  walls: WallSegment[];
  rooms: { points: Point[]; wallIds: string[]; area: number; colorIndex: number }[];
  selectedElement: string | null;
  onSelectRoom: (id: string) => void;
  zoomScale: number;
}) {
  return (
    <>
      {rooms.map((room, idx) => {
        if (room.points.length < 3) return null;
        const color = ROOM_COLORS[room.colorIndex % ROOM_COLORS.length];
        const cx = room.points.reduce((s, p) => s + p.x, 0) / room.points.length;
        const cy = room.points.reduce((s, p) => s + p.y, 0) / room.points.length;
        const pathD = room.points.map((p, i) => `${i === 0 ? "M" : "L"}${p.x},${p.y}`).join(" ") + " Z";
        const labelSize = Math.max(10, 13 / zoomScale);
        const subSize = Math.max(8, 10 / zoomScale);
        return (
          <g key={idx}>
            <path d={pathD} fill={color} fillOpacity={0.55} stroke="none" />
            <g transform={`translate(${cx},${cy})`}>
              <text textAnchor="middle" fontSize={labelSize} dy={-labelSize * 0.6} fill="#3a2a10" fontFamily="sans-serif" fontWeight="600" style={{ pointerEvents: "none" }}>Unnamed</text>
              <text textAnchor="middle" fontSize={subSize} dy={subSize * 0.6} fill="#6b4c1a" fontFamily="sans-serif" style={{ pointerEvents: "none" }}>{room.area.toFixed(2)} ft²</text>
            </g>
          </g>
        );
      })}
    </>
  );
}

function OutsideAreaRenderer({ areas, zoomScale }: { areas: OutsideArea[]; zoomScale: number }) {
  const getAreaStyle = (type: string) => {
    switch (type) {
      case "patio": return { fill: "#D2B48C", stroke: "#A08560", fillOpacity: 0.4 };
      case "deck": return { fill: "#DEB887", stroke: "#8B6340", fillOpacity: 0.45 };
      case "garden": return { fill: "#3CB371", stroke: "#2E8B57", fillOpacity: 0.35 };
      case "pool": return { fill: "#1E90FF", stroke: "#1E66CC", fillOpacity: 0.35 };
      default: return { fill: "#4CAF50", stroke: "#388E3C", fillOpacity: 0.35 };
    }
  };

  return (
    <>
      {areas.map(area => {
        const style = getAreaStyle(area.type);
        const cx = area.x + area.width / 2, cy = area.y + area.height / 2;
        const sqft = pxToSqFt(area.width, area.height);
        const labelSize = Math.max(10, 13 / zoomScale), subSize = Math.max(8, 10 / zoomScale);

        return (
          <g key={area.id}>
            <rect x={area.x} y={area.y} width={area.width} height={area.height} fill={style.fill} fillOpacity={style.fillOpacity} />
            <rect x={area.x} y={area.y} width={area.width} height={area.height} fill="none" stroke={style.stroke} strokeWidth={2 / zoomScale} strokeDasharray={`${8 / zoomScale} ${4 / zoomScale}`} />
            <g transform={`translate(${cx},${cy})`}>
              <rect x={-50 / zoomScale} y={-labelSize * 1.5} width={100 / zoomScale} height={labelSize * 3} rx={3 / zoomScale} fill="white" fillOpacity={0.85} />
              <text textAnchor="middle" fontSize={labelSize} dy={-2} fill={style.stroke} fontFamily="sans-serif" fontWeight="700" style={{ pointerEvents: "none" }}>
                {area.type.charAt(0).toUpperCase() + area.type.slice(1)}
              </text>
              <text textAnchor="middle" fontSize={subSize} dy={subSize + 2} fill={style.stroke} fontFamily="sans-serif" style={{ pointerEvents: "none" }}>{sqft.toFixed(2)} ft²</text>
            </g>
          </g>
        );
      })}
    </>
  );
}

function StairRenderer({ stairs, selectedElement, zoomScale }: { stairs: StairElement[]; selectedElement: string | null; zoomScale: number }) {
  return (
    <>
      {stairs.map(stair => {
        const selected = selectedElement === stair.id;
        const stepH = stair.height / stair.steps;
        return (
          <g key={stair.id} transform={`translate(${stair.x},${stair.y}) rotate(${stair.rotation},${stair.width / 2},${stair.height / 2})`}>
            <rect width={stair.width} height={stair.height} fill={selected ? "#DBEAFE" : "#E8E4D8"} stroke={selected ? "#2563EB" : "#9E9B96"} strokeWidth={selected ? 2 / zoomScale : 1.5 / zoomScale} rx={2 / zoomScale} />
            {Array.from({ length: stair.steps - 1 }, (_, i) => <line key={i} x1={0} y1={(i + 1) * stepH} x2={stair.width} y2={(i + 1) * stepH} stroke={selected ? "#2563EB" : "#8B7B5E"} strokeWidth={1.5 / zoomScale} />)}
            <path d={`M ${stair.width / 2} ${stair.height - 8 / zoomScale} L ${stair.width / 2} ${8 / zoomScale} L ${stair.width / 2 - 6 / zoomScale} ${18 / zoomScale} M ${stair.width / 2} ${8 / zoomScale} L ${stair.width / 2 + 6 / zoomScale} ${18 / zoomScale}`} stroke={selected ? "#2563EB" : "#6B5E4A"} strokeWidth={1.5 / zoomScale} fill="none" strokeLinecap="round" />
            <text x={stair.width / 2} y={stair.height / 2 + 4 / zoomScale} textAnchor="middle" fontSize={10 / zoomScale} fill={selected ? "#1D4ED8" : "#5a4a2a"} fontFamily="sans-serif" fontWeight="600" style={{ pointerEvents: "none" }}>UP</text>
          </g>
        );
      })}
    </>
  );
}

// ─── Main Component ────────────────────────────────────────────────────────────
export default function AIWorkspacePage() {
  const [elements, setElements] = useState<FloorElement>({ walls: [], doors: [], rooms: [], roofs: [], outsideAreas: [], stairs: [] });
  const [undoStack, setUndoStack] = useState<FloorElement[]>([]);
  const [redoStack, setRedoStack] = useState<FloorElement[]>([]);

  const [viewMode, setViewMode] = useState<ViewMode>("2D");
  const [show3DFull, setShow3DFull] = useState(false);
  const [leftTab, setLeftTab] = useState<LeftTab>("Build");
  const [leftPanel, setLeftPanel] = useState<LeftPanel>("CreateRoom");
  const [drawMode, setDrawMode] = useState<DrawMode>(null);
  const [rightPanel, setRightPanel] = useState<RightPanel>("LayerSettings");
  const [zoom, setZoom] = useState(50);
  const [currentFloor, setCurrentFloor] = useState(1);
  const [lockWalls, setLockWalls] = useState(false);
  const [ortho, setOrtho] = useState(true);
  const [wallHeight, setWallHeight] = useState(110);
  const [wallThickness, setWallThickness] = useState(12);
  const [selectedElement, setSelectedElement] = useState<string | null>(null);
  const [projectName, setProjectName] = useState("Project Name");
  const [editingName, setEditingName] = useState(false);
  const [showAIPlanner, setShowAIPlanner] = useState(false);
  const [showCreateDesign, setShowCreateDesign] = useState(false);
  const [showWelcome, setShowWelcome] = useState(true);
  const [welcomeSlide, setWelcomeSlide] = useState(0);
  const [showMinimap, setShowMinimap] = useState(true);
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; items: { label: string; onClick: () => void; danger?: boolean; icon?: React.ReactNode }[] } | null>(null);
  const [nearestWallHighlight, setNearestWallHighlight] = useState<string | null>(null);
  const [currentOutsideType, setCurrentOutsideType] = useState<OutsideArea["type"]>("lawn");

  const [isDrawingRoom, setIsDrawingRoom] = useState(false);
  const [roomStart, setRoomStart] = useState<Point | null>(null);
  const [roomCurrent, setRoomCurrent] = useState<Point | null>(null);

  const [isDrawingOutside, setIsDrawingOutside] = useState(false);
  const [outsideStart, setOutsideStart] = useState<Point | null>(null);
  const [outsideCurrent, setOutsideCurrent] = useState<Point | null>(null);

  const [arcPhase, setArcPhase] = useState<0 | 1 | 2>(0);
  const [arcStart, setArcStart] = useState<Point | null>(null);
  const [arcEnd, setArcEnd] = useState<Point | null>(null);
  const [arcControl, setArcControl] = useState<Point | null>(null);

  const [isDrawing, setIsDrawing] = useState(false);
  const [drawStart, setDrawStart] = useState<Point | null>(null);
  const [drawCurrent, setDrawCurrent] = useState<Point | null>(null);
  const [canvasOffset, setCanvasOffset] = useState({ x: 80, y: 60 });

  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState<Point | null>(null);
  const [spaceHeld, setSpaceHeld] = useState(false);

  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [draggingOffset, setDraggingOffset] = useState<Point>({ x: 0, y: 0 });
  const [draggingEndpoint, setDraggingEndpoint] = useState<{ wallId: string; end: "start" | "end" } | null>(null);
  const [draggingDoor, setDraggingDoor] = useState<{ id: string; side: "left" | "right" } | null>(null);

  const [detectedRooms, setDetectedRooms] = useState<{ points: Point[]; wallIds: string[]; area: number; colorIndex: number }[]>([]);
  const [aiRooms, setAiRooms] = useState({ bedroom: 2, bathroom: 1 });
  const [aiKitchen, setAiKitchen] = useState<"Open" | "Closed">("Open");
  const [aiSize, setAiSize] = useState("Medium (1000–2000 sq ft)");

  const [showFlatRooms, setShowFlatRooms] = useState(false);
  const [flatType, setFlatType] = useState("1bhk");

  const [showTemplatesModal, setShowTemplatesModal] = useState(false);
  const [templatePage, setTemplatePage] = useState(1);
  const [showRoomScanner, setShowRoomScanner] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);
  const [isImporting, setIsImporting] = useState(false);

  const [cameraPos, setCameraPos] = useState<{ x: number; y: number; angle: number } | null>(null);
  const [activeFurniture, setActiveFurniture] = useState<{ id: string; image: string; type: string; width: number; height: number } | null>(null);

  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
  const [liveDoorPos, setLiveDoorPos] = useState<{ id: string; tOnWall: number } | null>(null);

  const canvasWrapperRef = useRef<HTMLDivElement>(null);
  const zoomScale = zoom / 50;
  const gridStep = GRID_SIZE * zoomScale;

  useEffect(() => {
    const rooms = detectRooms(elements.walls);
    setDetectedRooms(rooms.map((r, i) => ({ ...r, colorIndex: i })));
  }, [elements.walls]);

  useEffect(() => {
    if (showRoomScanner) {
      setScanProgress(0);
      const interval = setInterval(() => {
        setScanProgress(p => {
          if (p >= 100) {
            clearInterval(interval);
            setTimeout(() => {
              setShowRoomScanner(false);
              generateAIFloorPlan(); // Generate mock room upon complete
            }, 500);
            return 100;
          }
          return p + Math.floor(Math.random() * 5) + 1;
        });
      }, 100);
      return () => clearInterval(interval);
    }
  }, [showRoomScanner]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === "Space" && !(e.target instanceof HTMLInputElement) && !(e.target instanceof HTMLSelectElement)) {
        e.preventDefault(); setSpaceHeld(true);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => { if (e.code === "Space") setSpaceHeld(false); };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => { window.removeEventListener("keydown", onKeyDown); window.removeEventListener("keyup", onKeyUp); };
  }, []);

  const saveUndo = useCallback(() => {
    setUndoStack(prev => [...prev.slice(-30), JSON.parse(JSON.stringify(elements))]);
    setRedoStack([]);
  }, [elements]);

  const handleUndo = useCallback(() => {
    if (undoStack.length === 0) return;
    const prev = undoStack[undoStack.length - 1];
    setRedoStack(r => [...r, JSON.parse(JSON.stringify(elements))]);
    setElements(JSON.parse(JSON.stringify(prev)));
    setUndoStack(s => s.slice(0, -1));
    setSelectedElement(null);
  }, [undoStack, elements]);

  const handleRedo = useCallback(() => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setUndoStack(s => [...s, JSON.parse(JSON.stringify(elements))]);
    setElements(JSON.parse(JSON.stringify(next)));
    setRedoStack(s => s.slice(0, -1));
    setSelectedElement(null);
  }, [redoStack, elements]);

  const handleClear = useCallback(() => {
    saveUndo();
    setElements({ walls: [], doors: [], rooms: [], roofs: [], outsideAreas: [], stairs: [] });
    setSelectedElement(null);
    setIsDrawing(false); setDrawStart(null); setDrawCurrent(null);
    setIsDrawingRoom(false); setRoomStart(null); setRoomCurrent(null);
    setIsDrawingOutside(false); setOutsideStart(null); setOutsideCurrent(null);
    setArcPhase(0); setArcStart(null); setArcEnd(null); setArcControl(null);
  }, [saveUndo]);

  const getCanvasPoint = useCallback((e: React.MouseEvent | MouseEvent): Point => {
    const rect = canvasWrapperRef.current!.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left - canvasOffset.x) / zoomScale,
      y: (e.clientY - rect.top - canvasOffset.y) / zoomScale,
    };
  }, [canvasOffset, zoomScale]);

  const applySnap = useCallback((pt: Point): Point => {
    const snapped = { x: snapToGrid(pt.x), y: snapToGrid(pt.y) };
    return snapToExistingPoints(snapped, elements.walls);
  }, [elements.walls]);

  const applyOrtho = useCallback((start: Point, current: Point): Point => {
    if (!ortho) return current;
    const dx = Math.abs(current.x - start.x), dy = Math.abs(current.y - start.y);
    if (dx > dy) return { x: current.x, y: start.y };
    return { x: start.x, y: current.y };
  }, [ortho]);

  const findNearestWall = useCallback((pt: Point, maxDist = 30): WallSegment | null => {
    let best: WallSegment | null = null, bestDist = maxDist;
    for (const w of elements.walls) {
      const d = ptToSegmentDist(pt, { x: w.x1, y: w.y1 }, { x: w.x2, y: w.y2 });
      if (d < bestDist) { bestDist = d; best = w; }
    }
    return best;
  }, [elements.walls]);

  const deleteSelected = useCallback(() => {
    if (!selectedElement) return;
    saveUndo();
    setElements(prev => ({
      ...prev,
      walls: prev.walls.filter(w => w.id !== selectedElement),
      doors: prev.doors.filter(d => d.id !== selectedElement && d.wallId !== selectedElement),
      outsideAreas: prev.outsideAreas.filter(a => a.id !== selectedElement),
      stairs: prev.stairs.filter(s => s.id !== selectedElement),
    }));
    setSelectedElement(null);
  }, [selectedElement, saveUndo]);

  const addRectRoom = useCallback((start: Point, end: Point) => {
    const x1 = Math.min(start.x, end.x), y1 = Math.min(start.y, end.y);
    const x2 = Math.max(start.x, end.x), y2 = Math.max(start.y, end.y);
    if (Math.abs(x2 - x1) < GRID_SIZE || Math.abs(y2 - y1) < GRID_SIZE) return;
    saveUndo();
    const rid = uid();
    const newWalls: WallSegment[] = [
      { id: `wall-${uid()}`, x1, y1, x2, y2: y1, thickness: wallThickness, roomId: rid },
      { id: `wall-${uid()}`, x1: x2, y1, x2, y2, thickness: wallThickness, roomId: rid },
      { id: `wall-${uid()}`, x1: x2, y1: y2, x2: x1, y2, thickness: wallThickness, roomId: rid },
      { id: `wall-${uid()}`, x1, y1: y2, x2: x1, y2: y1, thickness: wallThickness, roomId: rid },
    ];
    setElements(prev => ({ ...prev, walls: [...prev.walls, ...newWalls] }));
  }, [saveUndo, wallThickness]);

  const addLRoom = useCallback((start: Point, end: Point) => {
    const x1 = Math.min(start.x, end.x), y1 = Math.min(start.y, end.y);
    const x2 = Math.max(start.x, end.x), y2 = Math.max(start.y, end.y);
    if (Math.abs(x2 - x1) < GRID_SIZE * 2 || Math.abs(y2 - y1) < GRID_SIZE * 2) return;
    saveUndo();
    const rid = uid();
    const mx = snapToGrid(x1 + (x2 - x1) * 0.5);
    const my = snapToGrid(y1 + (y2 - y1) * 0.5);
    const corners: Point[] = [
      { x: x1, y: y1 }, { x: x2, y: y1 }, { x: x2, y: my },
      { x: mx, y: my }, { x: mx, y: y2 }, { x: x1, y: y2 },
    ];
    const newWalls: WallSegment[] = corners.map((c, i) => {
      const next = corners[(i + 1) % corners.length];
      return { id: `wall-${uid()}`, x1: c.x, y1: c.y, x2: next.x, y2: next.y, thickness: wallThickness, roomId: rid };
    });
    setElements(prev => ({ ...prev, walls: [...prev.walls, ...newWalls] }));
  }, [saveUndo, wallThickness]);

  const addTRoom = useCallback((start: Point, end: Point) => {
    const x1 = Math.min(start.x, end.x), y1 = Math.min(start.y, end.y);
    const x2 = Math.max(start.x, end.x), y2 = Math.max(start.y, end.y);
    if (Math.abs(x2 - x1) < GRID_SIZE * 3 || Math.abs(y2 - y1) < GRID_SIZE * 2) return;
    saveUndo();
    const rid = uid();
    const w = x2 - x1, h = y2 - y1;
    const stemW = snapToGrid(w * 0.35);
    const barH = snapToGrid(h * 0.4);
    const stemX1 = snapToGrid(x1 + (w - stemW) / 2);
    const stemX2 = stemX1 + stemW;
    const barY = y1 + barH;
    const corners: Point[] = [
      { x: x1, y: y1 }, { x: x2, y: y1 }, { x: x2, y: barY },
      { x: stemX2, y: barY }, { x: stemX2, y: y2 }, { x: stemX1, y: y2 },
      { x: stemX1, y: barY }, { x: x1, y: barY },
    ];
    const newWalls: WallSegment[] = corners.map((c, i) => {
      const next = corners[(i + 1) % corners.length];
      return { id: `wall-${uid()}`, x1: c.x, y1: c.y, x2: next.x, y2: next.y, thickness: wallThickness, roomId: rid };
    });
    setElements(prev => ({ ...prev, walls: [...prev.walls, ...newWalls] }));
  }, [saveUndo, wallThickness]);

  const addOutsideArea = useCallback((start: Point, end: Point, type: OutsideArea["type"] = "lawn") => {
    const x = Math.min(start.x, end.x), y = Math.min(start.y, end.y);
    const w = Math.abs(end.x - start.x), h = Math.abs(end.y - start.y);
    if (w < GRID_SIZE || h < GRID_SIZE) return;
    saveUndo();
    setElements(prev => ({ ...prev, outsideAreas: [...prev.outsideAreas, { id: `outside-${uid()}`, x, y, width: w, height: h, type }] }));
  }, [saveUndo]);

  const addStair = useCallback((pt: Point) => {
    saveUndo();
    const snapped = { x: snapToGrid(pt.x) - GRID_SIZE * 1.5, y: snapToGrid(pt.y) - GRID_SIZE * 2 };
    const newStair: StairElement = { id: `stair-${uid()}`, x: snapped.x, y: snapped.y, width: GRID_SIZE * 3, height: GRID_SIZE * 4, rotation: 0, steps: 8 };
    setElements(prev => ({ ...prev, stairs: [...prev.stairs, newStair] }));
    setSelectedElement(newStair.id);
    setDrawMode(null);
  }, [saveUndo]);

  const addRoof = useCallback((type: "gable" | "hip" = "hip") => {
    if (elements.walls.length < 3) return;
    saveUndo();
    setElements(prev => ({ ...prev, roofs: [{ id: `roof-${uid()}`, type, wallIds: prev.walls.map(w => w.id), height: 80, color: "#7A4A28" }] }));
  }, [elements.walls, saveUndo]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
      if (e.key === "Escape") {
        setIsDrawing(false); setDrawStart(null); setDrawCurrent(null); setDrawMode(null); setSelectedElement(null);
        setDraggingId(null); setDraggingEndpoint(null);
        setIsDrawingRoom(false); setRoomStart(null); setRoomCurrent(null);
        setIsDrawingOutside(false); setOutsideStart(null); setOutsideCurrent(null);
        setArcPhase(0); setArcStart(null); setArcEnd(null); setArcControl(null);
      }
      if ((e.ctrlKey || e.metaKey) && e.key === "z" && !e.shiftKey) { e.preventDefault(); handleUndo(); }
      if ((e.ctrlKey || e.metaKey) && (e.key === "y" || (e.shiftKey && e.key === "z"))) { e.preventDefault(); handleRedo(); }
      if (e.key === "Delete" || e.key === "Backspace") deleteSelected();
      if (e.key === "w" || e.key === "W") selectDrawMode("DrawStraightWalls");
      if (e.key === "a" || e.key === "A") selectDrawMode("DrawArcWalls");
      if (e.key === "d" || e.key === "D") selectDrawMode("SingleDoor");
      if (e.key === "r" || e.key === "R") selectDrawMode("DrawRooms");
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [handleUndo, handleRedo, deleteSelected]);

  useEffect(() => {
    const el = canvasWrapperRef.current;
    if (!el) return;
    const handler = (e: WheelEvent) => {
      e.preventDefault();
      setZoom(z => Math.min(200, Math.max(10, z - e.deltaY * 0.05)));
    };
    el.addEventListener("wheel", handler, { passive: false });
    return () => el.removeEventListener("wheel", handler);
  }, []);

  const handleCanvasMouseDown = useCallback((e: React.MouseEvent) => {
    if (e.button === 2) return;
    const pt = getCanvasPoint(e);

    if (e.button === 1 || spaceHeld) {
      e.preventDefault();
      setIsPanning(true);
      setPanStart({ x: e.clientX - canvasOffset.x, y: e.clientY - canvasOffset.y });
      return;
    }

    if (drawMode === "DrawRooms" || drawMode === "DrawRoomsR" || drawMode === "DrawRoomsL" || drawMode === "DrawRoomsT") {
      const snapped = applySnap(pt);
      setIsDrawingRoom(true); setRoomStart(snapped); setRoomCurrent(snapped);
      return;
    }

    if (drawMode === "OutsideArea") {
      const snapped = applySnap(pt);
      setIsDrawingOutside(true); setOutsideStart(snapped); setOutsideCurrent(snapped);
      return;
    }

    if (drawMode === "Patio" || drawMode === "Deck" || drawMode === "Garden" || drawMode === "Pool") {
      const snapped = applySnap(pt);
      setCurrentOutsideType(drawMode as OutsideArea["type"]);
      setIsDrawingOutside(true); setOutsideStart(snapped); setOutsideCurrent(snapped);
      return;
    }

    if (drawMode === "Stair" || drawMode === "Step") { addStair(pt); return; }
    if (drawMode === "AutoAddRoof") { addRoof("hip"); setDrawMode(null); return; }
    if (drawMode === "CustomizeRoof") { addRoof("gable"); setDrawMode(null); return; }

    if (drawMode === "DrawArcWalls") {
      const snapped = applySnap(pt);
      if (arcPhase === 0) {
        setArcStart(snapped); setArcControl(snapped); setArcPhase(1);
      } else if (arcPhase === 1 && arcStart) {
        setArcEnd(snapped); setArcControl(snapped); setArcPhase(2);
      } else if (arcPhase === 2 && arcStart && arcEnd) {
        const ctrl = arcControl ?? { x: (arcStart.x + arcEnd.x) / 2, y: Math.min(arcStart.y, arcEnd.y) - GRID_SIZE * 2 };
        saveUndo();
        const newWall: WallSegment = {
          id: `wall-${uid()}`, x1: arcStart.x, y1: arcStart.y, x2: arcEnd.x, y2: arcEnd.y,
          thickness: wallThickness, isArc: true, arcCx: ctrl.x, arcCy: ctrl.y,
        };
        setElements(prev => ({ ...prev, walls: [...prev.walls, newWall] }));
        setArcStart(arcEnd); setArcEnd(null); setArcControl(arcEnd); setArcPhase(1);
      }
      return;
    }

    if (selectedElement && !draggingEndpoint) {
      const selWall = elements.walls.find(w => w.id === selectedElement);
      if (selWall) {
        const hr = 10 / zoomScale;
        if (distance(pt, { x: selWall.x1, y: selWall.y1 }) < hr) { e.stopPropagation(); saveUndo(); setDraggingEndpoint({ wallId: selWall.id, end: "start" }); return; }
        if (distance(pt, { x: selWall.x2, y: selWall.y2 }) < hr) { e.stopPropagation(); saveUndo(); setDraggingEndpoint({ wallId: selWall.id, end: "end" }); return; }
      }
    }

    if (selectedElement) {
      const selDoor = elements.doors.find(d => d.id === selectedElement);
      if (selDoor) {
        const wall = elements.walls.find(w => w.id === selDoor.wallId);
        if (wall) {
          const t = selDoor.tOnWall ?? 0.5;
          const cx = wall.x1 + (wall.x2 - wall.x1) * t, cy = wall.y1 + (wall.y2 - wall.y1) * t;
          const dx = wall.x2 - wall.x1, dy = wall.y2 - wall.y1;
          const len = Math.sqrt(dx * dx + dy * dy);
          const ux = dx / len, uy = dy / len;
          const hw = selDoor.width / 2, hr = 10 / zoomScale;
          if (distance(pt, { x: cx - ux * hw, y: cy - uy * hw }) < hr) { saveUndo(); setDraggingDoor({ id: selDoor.id, side: "left" }); return; }
          if (distance(pt, { x: cx + ux * hw, y: cy + uy * hw }) < hr) { saveUndo(); setDraggingDoor({ id: selDoor.id, side: "right" }); return; }
        }
      }
    }

    if (!drawMode) {
      const clickedStair = elements.stairs.find(s => pt.x >= s.x && pt.x <= s.x + s.width && pt.y >= s.y && pt.y <= s.y + s.height);
      if (clickedStair) { setSelectedElement(clickedStair.id); saveUndo(); setDraggingId(clickedStair.id); setDraggingOffset({ x: pt.x - clickedStair.x, y: pt.y - clickedStair.y }); return; }

      const clickedWall = elements.walls.find(w => ptToSegmentDist(pt, { x: w.x1, y: w.y1 }, { x: w.x2, y: w.y2 }) < 10 / zoomScale);
      if (clickedWall) {
        setSelectedElement(clickedWall.id); setRightPanel("WallSettings"); saveUndo();
        setDraggingId(clickedWall.id);
        setDraggingOffset({ x: pt.x - (clickedWall.x1 + clickedWall.x2) / 2, y: pt.y - (clickedWall.y1 + clickedWall.y2) / 2 });
        return;
      }

      const clickedDoor = elements.doors.find(d => {
        const wall = elements.walls.find(w => w.id === d.wallId);
        if (!wall) return false;
        const t = d.tOnWall ?? 0.5;
        const cx = wall.x1 + (wall.x2 - wall.x1) * t, cy = wall.y1 + (wall.y2 - wall.y1) * t;
        return distance(pt, { x: cx, y: cy }) < d.width / 2 + 8 / zoomScale;
      });
      if (clickedDoor) {
        setSelectedElement(clickedDoor.id);
        const isDoor = clickedDoor.type === "door" || clickedDoor.type === "doubleDoor" || clickedDoor.type === "slidingDoor" || clickedDoor.type === "doorOpening";
        setRightPanel(isDoor ? "SingleDoor" : "NormalWindow");
        saveUndo();
        setDraggingId(clickedDoor.id);
        setDraggingOffset({ x: pt.x, y: pt.y });
        return;
      }

      setIsPanning(true);
      setPanStart({ x: e.clientX - canvasOffset.x, y: e.clientY - canvasOffset.y });
      setSelectedElement(null);
      return;
    }

    if (drawMode === "DrawStraightWalls") {
      const snapped = applySnap(pt);
      if (!isDrawing) {
        setIsDrawing(true); setDrawStart(snapped); setDrawCurrent(snapped);
      } else if (drawStart) {
        const end = applyOrtho(drawStart, applySnap(pt));
        if (distance(drawStart, end) < GRID_SIZE / 2) return;
        saveUndo();
        const newWall: WallSegment = { id: `wall-${uid()}`, x1: drawStart.x, y1: drawStart.y, x2: end.x, y2: end.y, thickness: wallThickness };
        setElements(prev => ({ ...prev, walls: [...prev.walls, newWall] }));
        setDrawStart(end); setDrawCurrent(end);
        setRightPanel("DrawWalls");
      }
      return;
    }

    if (["SingleDoor", "DoubleDoor", "UnequalDoubleDoor", "SlidingDoor", "PocketDoor", "DoorOpening"].includes(drawMode)) {
      const wall = findNearestWall(pt, 50 / zoomScale);
      if (!wall) return;
      saveUndo();
      const t = projectOnSegment(pt, { x: wall.x1, y: wall.y1 }, { x: wall.x2, y: wall.y2 });
      const typeMap: Record<string, DoorWindow["type"]> = { SingleDoor: "door", DoubleDoor: "doubleDoor", UnequalDoubleDoor: "doubleDoor", SlidingDoor: "slidingDoor", PocketDoor: "door", DoorOpening: "doorOpening" };
      const newDoor: DoorWindow = { id: `door-${uid()}`, type: typeMap[drawMode] || "door", x: 0, y: 0, width: drawMode === "DoubleDoor" || drawMode === "UnequalDoubleDoor" ? 72 : 36, height: 80, rotation: 0, wallId: wall.id, tOnWall: t };
      setElements(prev => ({ ...prev, doors: [...prev.doors, newDoor] }));
      setSelectedElement(newDoor.id); setRightPanel("SingleDoor");
      return;
    }

    if (["Window", "FrenchWindow", "CornerBayWindow", "CornerWindow", "BayWindow", "ArcWindow"].includes(drawMode)) {
      const wall = findNearestWall(pt, 50 / zoomScale);
      if (!wall) return;
      saveUndo();
      const t = projectOnSegment(pt, { x: wall.x1, y: wall.y1 }, { x: wall.x2, y: wall.y2 });
      const typeMap: Record<string, DoorWindow["type"]> = { Window: "window", FrenchWindow: "frenchWindow", CornerBayWindow: "cornerBay", CornerWindow: "cornerWindow", BayWindow: "bayWindow", ArcWindow: "arcWindow" };
      const newWin: DoorWindow = { id: `window-${uid()}`, type: typeMap[drawMode] || "window", x: 0, y: 0, width: drawMode === "CornerBayWindow" ? 64 : 48, height: 48, rotation: 0, wallId: wall.id, tOnWall: t };
      setElements(prev => ({ ...prev, doors: [...prev.doors, newWin] }));
      setSelectedElement(newWin.id); setRightPanel("NormalWindow");
      return;
    }
  }, [drawMode, isDrawing, drawStart, elements, canvasOffset, zoomScale, getCanvasPoint, applySnap,
    applyOrtho, findNearestWall, saveUndo, selectedElement, draggingEndpoint, wallThickness, addRoof,
    addStair, arcPhase, arcStart, arcEnd, arcControl, spaceHeld, currentOutsideType]);

  const handleCanvasMouseMove = useCallback((e: React.MouseEvent) => {
    if (isPanning && panStart) {
      setCanvasOffset({ x: e.clientX - panStart.x, y: e.clientY - panStart.y });
      return;
    }
    const pt = getCanvasPoint(e);

    if (draggingEndpoint) {
      const snapped = applySnap(pt);
      setElements(prev => ({
        ...prev,
        walls: prev.walls.map(w => {
          if (w.id !== draggingEndpoint.wallId) return w;
          return draggingEndpoint.end === "start" ? { ...w, x1: snapped.x, y1: snapped.y } : { ...w, x2: snapped.x, y2: snapped.y };
        }),
      }));
      return;
    }

    if (draggingId) {
      const stair = elements.stairs.find(s => s.id === draggingId);
      if (stair) {
        setElements(prev => ({ ...prev, stairs: prev.stairs.map(s => s.id !== draggingId ? s : { ...s, x: snapToGrid(pt.x - draggingOffset.x), y: snapToGrid(pt.y - draggingOffset.y) }) }));
        return;
      }

      const door = elements.doors.find(d => d.id === draggingId);
      if (door) {
        const wall = elements.walls.find(w => w.id === door.wallId);
        if (wall) {
          const t = projectOnSegment(pt, { x: wall.x1, y: wall.y1 }, { x: wall.x2, y: wall.y2 });
          setElements(prev => ({ ...prev, doors: prev.doors.map(d => d.id === draggingId ? { ...d, tOnWall: t } : d) }));
          setLiveDoorPos({ id: draggingId, tOnWall: t });
          return;
        }
      }

      const wall = elements.walls.find(w => w.id === draggingId);
      if (!wall) return;
      const snappedX = snapToGrid(pt.x - draggingOffset.x), snappedY = snapToGrid(pt.y - draggingOffset.y);
      const dx = snappedX - (wall.x1 + wall.x2) / 2, dy = snappedY - (wall.y1 + wall.y2) / 2;
      setElements(prev => ({ ...prev, walls: prev.walls.map(w => w.id !== draggingId ? w : { ...w, x1: w.x1 + dx, y1: w.y1 + dy, x2: w.x2 + dx, y2: w.y2 + dy }) }));
      return;
    }

    if (draggingDoor) {
      const door = elements.doors.find(d => d.id === draggingDoor.id);
      const wall = door ? elements.walls.find(w => w.id === door.wallId) : null;
      if (!door || !wall) return;
      const t = door.tOnWall ?? 0.5;
      const cx = wall.x1 + (wall.x2 - wall.x1) * t, cy = wall.y1 + (wall.y2 - wall.y1) * t;
      const newWidth = Math.max(24, Math.min(120, distance(pt, { x: cx, y: cy }) * 2));
      setElements(prev => ({ ...prev, doors: prev.doors.map(d => d.id === draggingDoor.id ? { ...d, width: newWidth } : d) }));
      return;
    }

    if (drawMode === "DrawArcWalls") {
      const snapped = applySnap(pt);
      setArcControl(snapped);
      return;
    }

    if (isDrawingOutside && outsideStart) { setOutsideCurrent(applySnap(pt)); return; }
    if (isDrawingRoom && roomStart) { setRoomCurrent(applySnap(pt)); return; }
    if (drawMode === "DrawStraightWalls" && isDrawing && drawStart) {
      setDrawCurrent(applyOrtho(drawStart, applySnap(pt)));
    }

    if (["SingleDoor", "DoubleDoor", "UnequalDoubleDoor", "SlidingDoor", "PocketDoor", "DoorOpening", "Window", "FrenchWindow", "CornerBayWindow", "CornerWindow", "BayWindow", "ArcWindow"].includes(drawMode || "")) {
      const wall = findNearestWall(pt, 50 / zoomScale);
      setNearestWallHighlight(wall ? wall.id : null);
    } else {
      setNearestWallHighlight(null);
    }
  }, [isPanning, panStart, draggingEndpoint, draggingId, draggingDoor, drawMode, isDrawing, drawStart,
    isDrawingRoom, roomStart, isDrawingOutside, outsideStart, elements, getCanvasPoint, applySnap,
    applyOrtho, findNearestWall, zoomScale, draggingOffset]);

  const handleCanvasMouseUp = useCallback((e: React.MouseEvent) => {
    setIsPanning(false); setPanStart(null);

    if (draggingId) {
      const door = elements.doors.find(d => d.id === draggingId);
      if (door) { setLiveDoorPos(null); }
    }

    setDraggingId(null); setDraggingEndpoint(null); setDraggingDoor(null);

    if (isDrawingOutside && outsideStart) {
      addOutsideArea(outsideStart, applySnap(getCanvasPoint(e)), currentOutsideType);
      setIsDrawingOutside(false); setOutsideStart(null); setOutsideCurrent(null);
    }

    if (isDrawingRoom && roomStart) {
      const pt = getCanvasPoint(e);
      const snapped = applySnap(pt);
      if (drawMode === "DrawRoomsL") addLRoom(roomStart, snapped);
      else if (drawMode === "DrawRoomsT") addTRoom(roomStart, snapped);
      else addRectRoom(roomStart, snapped);
      setIsDrawingRoom(false); setRoomStart(null); setRoomCurrent(null);
    }
  }, [isDrawingOutside, outsideStart, isDrawingRoom, roomStart, drawMode, getCanvasPoint, applySnap,
    addOutsideArea, addRectRoom, addLRoom, addTRoom, draggingId, elements.doors, currentOutsideType]);

  const handleCanvasDoubleClick = useCallback(() => {
    if (isDrawing) { setIsDrawing(false); setDrawStart(null); setDrawCurrent(null); }
    if (drawMode === "DrawArcWalls") { setArcPhase(0); setArcStart(null); setArcEnd(null); setArcControl(null); }
  }, [isDrawing, drawMode]);

  const handleCanvasRightClick = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    const pt = getCanvasPoint(e);
    const clickedWall = elements.walls.find(w => ptToSegmentDist(pt, { x: w.x1, y: w.y1 }, { x: w.x2, y: w.y2 }) < 12 / zoomScale);
    const clickedDoor = elements.doors.find(d => {
      const wall = elements.walls.find(w => w.id === d.wallId);
      if (!wall) return false;
      const t = d.tOnWall ?? 0.5;
      const cx = wall.x1 + (wall.x2 - wall.x1) * t, cy = wall.y1 + (wall.y2 - wall.y1) * t;
      return distance(pt, { x: cx, y: cy }) < d.width / 2 + 10 / zoomScale;
    });
    const clickedOutside = elements.outsideAreas.find(a => pt.x >= a.x && pt.x <= a.x + a.width && pt.y >= a.y && pt.y <= a.y + a.height);
    const items: { label: string; onClick: () => void; danger?: boolean; icon?: React.ReactNode }[] = [];

    if (clickedDoor) {
      items.push({ label: "Select", icon: <Icons.Move />, onClick: () => setSelectedElement(clickedDoor.id) });
      items.push({ label: "Rotate 90°", icon: <span>↻</span>, onClick: () => setElements(prev => ({ ...prev, doors: prev.doors.map(d => d.id === clickedDoor.id ? { ...d, rotation: (d.rotation + 90) % 360 } : d) })) });
      items.push({ label: "Delete", danger: true, icon: <Icons.Delete />, onClick: () => { saveUndo(); setElements(prev => ({ ...prev, doors: prev.doors.filter(d => d.id !== clickedDoor.id) })); } });
    } else if (clickedOutside) {
      items.push({ label: "Select Area", icon: <Icons.Move />, onClick: () => setSelectedElement(clickedOutside.id) });
      items.push({
        label: "Change Type", icon: <Icons.Grass />, onClick: () => {
          const types: OutsideArea["type"][] = ["lawn", "patio", "deck", "garden", "pool"];
          const currentIdx = types.indexOf(clickedOutside.type);
          const newType = types[(currentIdx + 1) % types.length];
          setElements(prev => ({ ...prev, outsideAreas: prev.outsideAreas.map(a => a.id === clickedOutside.id ? { ...a, type: newType } : a) }));
        }
      });
      items.push({ label: "Delete", danger: true, icon: <Icons.Delete />, onClick: () => { saveUndo(); setElements(prev => ({ ...prev, outsideAreas: prev.outsideAreas.filter(a => a.id !== clickedOutside.id) })); } });
    } else if (clickedWall) {
      items.push({ label: "Select Wall", icon: <Icons.Move />, onClick: () => { setSelectedElement(clickedWall.id); setRightPanel("WallSettings"); } });
      items.push({ label: "Add Door", icon: <Icons.SingleDoor />, onClick: () => { saveUndo(); const t = projectOnSegment(pt, { x: clickedWall.x1, y: clickedWall.y1 }, { x: clickedWall.x2, y: clickedWall.y2 }); setElements(prev => ({ ...prev, doors: [...prev.doors, { id: `door-${uid()}`, type: "door", x: 0, y: 0, width: 36, height: 80, rotation: 0, wallId: clickedWall.id, tOnWall: t }] })); } });
      items.push({ label: "Add Window", icon: <Icons.Window />, onClick: () => { saveUndo(); const t = projectOnSegment(pt, { x: clickedWall.x1, y: clickedWall.y1 }, { x: clickedWall.x2, y: clickedWall.y2 }); setElements(prev => ({ ...prev, doors: [...prev.doors, { id: `window-${uid()}`, type: "window", x: 0, y: 0, width: 48, height: 48, rotation: 0, wallId: clickedWall.id, tOnWall: t }] })); } });
      items.push({ label: "Delete Wall", danger: true, icon: <Icons.Delete />, onClick: () => { saveUndo(); setElements(prev => ({ ...prev, walls: prev.walls.filter(w => w.id !== clickedWall.id), doors: prev.doors.filter(d => d.wallId !== clickedWall.id), rooms: prev.rooms, roofs: prev.roofs, outsideAreas: prev.outsideAreas, stairs: prev.stairs })); } });
    } else {
      items.push({ label: "Draw Walls (W)", icon: <Icons.DrawWalls />, onClick: () => selectDrawMode("DrawStraightWalls") });
      items.push({ label: "Draw Arc Walls (A)", icon: <Icons.DrawArcWalls />, onClick: () => selectDrawMode("DrawArcWalls") });
      items.push({ label: "Draw Room (R)", icon: <Icons.DrawRooms />, onClick: () => selectDrawMode("DrawRooms") });
      if (isDrawing) items.push({ label: "Finish Drawing (Esc)", onClick: () => { setIsDrawing(false); setDrawStart(null); setDrawCurrent(null); } });
      if (elements.walls.length >= 3) { items.push({ label: "Add Hip Roof", icon: <Icons.AutoRoof />, onClick: () => addRoof("hip") }); items.push({ label: "Add Gable Roof", icon: <Icons.AutoRoof />, onClick: () => addRoof("gable") }); }
      if (elements.walls.length > 0 || elements.doors.length > 0 || elements.outsideAreas.length > 0) items.push({ label: "Clear All", danger: true, onClick: handleClear });
    }
    setContextMenu({ x: e.clientX, y: e.clientY, items });
  }, [getCanvasPoint, elements, zoomScale, saveUndo, handleClear, isDrawing, addRoof]);

  const selectDrawMode = (mode: DrawMode) => {
    setDrawMode(mode);
    setIsDrawing(false); setDrawStart(null); setDrawCurrent(null); setSelectedElement(null);
    setIsDrawingRoom(false); setRoomStart(null); setRoomCurrent(null);
    setIsDrawingOutside(false); setOutsideStart(null); setOutsideCurrent(null);
    setArcPhase(0); setArcStart(null); setArcEnd(null); setArcControl(null);
    if (mode === "DrawStraightWalls" || mode === "DrawArcWalls") setRightPanel("DrawWalls");
    else if (["DrawRooms", "DrawRoomsR", "DrawRoomsL", "DrawRoomsT", "OutsideArea", "Patio", "Deck", "Garden", "Pool"].includes(mode || "")) setRightPanel("DrawWalls");
    else if (["SingleDoor", "DoubleDoor", "UnequalDoubleDoor", "SlidingDoor", "PocketDoor", "DoorOpening"].includes(mode || "")) setRightPanel("SingleDoor");
    else if (["Window", "FrenchWindow", "CornerBayWindow", "CornerWindow", "BayWindow", "ArcWindow"].includes(mode || "")) setRightPanel("NormalWindow");
    else setRightPanel("LayerSettings");
    if (mode === "AutoAddRoof") { addRoof("hip"); setDrawMode(null); }
    else if (mode === "CustomizeRoof") { addRoof("gable"); setDrawMode(null); }
  };

  const handleLeftTab = (tab: LeftTab) => {
    setLeftTab(tab);
    if (tab === "Build") setLeftPanel("CreateRoom");
    else if (tab === "Decorate") setLeftPanel("Decorate");
    else if (tab === "AI Decor") setLeftPanel("AIDecor");
    else if (tab === "Customize") setLeftPanel("Customize");
    else if (tab === "My") setLeftPanel("My");
  };

  // ── Render wall ────────────────────────────────────────────────────────
  const renderWall = (wall: WallSegment) => {
    const dx = wall.x2 - wall.x1, dy = wall.y2 - wall.y1;
    const len = Math.sqrt(dx * dx + dy * dy);
    if (len < 1) return null;
    const selected = selectedElement === wall.id;
    const highlighted = nearestWallHighlight === wall.id;
    const T = WALL_THICKNESS;
    const handleR = 9 / zoomScale;

    if (wall.isArc && wall.arcCx !== undefined && wall.arcCy !== undefined) {
      const cx = wall.arcCx, cy = wall.arcCy;
      const outerPath = arcWallPath(wall.x1, wall.y1, wall.x2, wall.y2, cx, cy, T + 1);
      const innerFill = arcWallPath(wall.x1, wall.y1, wall.x2, wall.y2, cx, cy, T);
      return (
        <g key={wall.id}
          onClick={ev => { if (!drawMode) { ev.stopPropagation(); setSelectedElement(wall.id); setRightPanel("WallSettings"); } }}
          style={{ cursor: drawMode ? "crosshair" : "pointer" }}>
          <path d={outerPath} fill={selected ? "#93C5FD" : highlighted ? "#FCD34D" : "#B0ADA6"} />
          <path d={innerFill} fill={selected ? "#DBEAFE" : highlighted ? "#FEF9C3" : "#CCCAC3"} />
          {selected && <path d={innerFill} fill="none" stroke="#2563eb" strokeWidth={2 / zoomScale} strokeDasharray={`${6 / zoomScale} ${3 / zoomScale}`} />}
          <text x={(wall.x1 + wall.x2) / 2 + (cx - (wall.x1 + wall.x2) / 2) * 0.3}
            y={(wall.y1 + wall.y2) / 2 + (cy - (wall.y1 + wall.y2) / 2) * 0.3}
            textAnchor="middle" fontSize={10 / zoomScale} fill={selected ? "#1D4ED8" : "#555"} fontFamily="monospace" fontWeight="700"
            style={{ pointerEvents: "none" }}>{pxToFeetInches(len)}</text>
          <circle cx={wall.x1} cy={wall.y1} r={T * 0.8} fill={selected ? "#2563eb" : "#9E9B96"} stroke="white" strokeWidth={1.5 / zoomScale} />
          <circle cx={wall.x2} cy={wall.y2} r={T * 0.8} fill={selected ? "#2563eb" : "#9E9B96"} stroke="white" strokeWidth={1.5 / zoomScale} />
          {selected && (
            <>
              <circle cx={wall.x1} cy={wall.y1} r={handleR} fill="white" stroke="#2563eb" strokeWidth={2.5 / zoomScale} style={{ cursor: "move" }} onMouseDown={ev => { ev.stopPropagation(); saveUndo(); setDraggingEndpoint({ wallId: wall.id, end: "start" }); }} />
              <circle cx={wall.x2} cy={wall.y2} r={handleR} fill="white" stroke="#2563eb" strokeWidth={2.5 / zoomScale} style={{ cursor: "move" }} onMouseDown={ev => { ev.stopPropagation(); saveUndo(); setDraggingEndpoint({ wallId: wall.id, end: "end" }); }} />
              <circle cx={cx} cy={cy} r={handleR * 0.8} fill="#F59E0B" stroke="white" strokeWidth={2 / zoomScale} style={{ cursor: "move" }}
                onMouseDown={ev => {
                  ev.stopPropagation(); saveUndo();
                  const onMove = (e2: MouseEvent) => {
                    const r2 = canvasWrapperRef.current!.getBoundingClientRect();
                    const np = { x: (e2.clientX - r2.left - canvasOffset.x) / zoomScale, y: (e2.clientY - r2.top - canvasOffset.y) / zoomScale };
                    setElements(prev => ({ ...prev, walls: prev.walls.map(w => w.id !== wall.id ? w : { ...w, arcCx: np.x, arcCy: np.y }) }));
                  };
                  const onUp = () => { window.removeEventListener("mousemove", onMove); window.removeEventListener("mouseup", onUp); };
                  window.addEventListener("mousemove", onMove); window.addEventListener("mouseup", onUp);
                }} />
              <line x1={cx} y1={cy} x2={wall.x1} y2={wall.y1} stroke="#F59E0B" strokeWidth={1 / zoomScale} strokeDasharray={`${4 / zoomScale} ${2 / zoomScale}`} opacity={0.6} />
              <line x1={cx} y1={cy} x2={wall.x2} y2={wall.y2} stroke="#F59E0B" strokeWidth={1 / zoomScale} strokeDasharray={`${4 / zoomScale} ${2 / zoomScale}`} opacity={0.6} />
            </>
          )}
        </g>
      );
    }

    const nx = -dy / len, ny = dx / len;
    const p1x = wall.x1 + nx * T, p1y = wall.y1 + ny * T;
    const p2x = wall.x2 + nx * T, p2y = wall.y2 + ny * T;
    const p3x = wall.x2 - nx * T, p3y = wall.y2 - ny * T;
    const p4x = wall.x1 - nx * T, p4y = wall.y1 - ny * T;
    const mx = (wall.x1 + wall.x2) / 2, my = (wall.y1 + wall.y2) / 2;
    const angle = Math.atan2(dy, dx) * 180 / Math.PI;
    const labelAngle = angle > 90 || angle < -90 ? angle + 180 : angle;
    const lx = mx + nx * (T + 16 / zoomScale), ly = my + ny * (T + 16 / zoomScale);

    return (
      <g key={wall.id}
        onClick={e => { if (!drawMode) { e.stopPropagation(); setSelectedElement(wall.id); setRightPanel("WallSettings"); } }}
        style={{ cursor: drawMode ? "crosshair" : "pointer" }}>
        <line x1={wall.x1} y1={wall.y1} x2={wall.x2} y2={wall.y2} stroke="transparent" strokeWidth={(T * 2 + 20) / zoomScale} />
        <polygon points={`${p1x + nx},${p1y + ny} ${p2x + nx},${p2y + ny} ${p3x - nx},${p3y - ny} ${p4x - nx},${p4y - ny}`} fill={selected ? "#93C5FD" : highlighted ? "#FCD34D" : "#B0ADA6"} />
        <polygon points={`${p1x},${p1y} ${p2x},${p2y} ${p3x},${p3y} ${p4x},${p4y}`} fill={selected ? "#DBEAFE" : highlighted ? "#FEF9C3" : "#CCCAC3"} />
        <line x1={p1x * 0.6 + p4x * 0.4} y1={p1y * 0.6 + p4y * 0.4} x2={p2x * 0.6 + p3x * 0.4} y2={p2y * 0.6 + p3y * 0.4} stroke="rgba(255,255,255,0.5)" strokeWidth={T * 0.55} strokeLinecap="round" />
        {selected && <polygon points={`${p1x},${p1y} ${p2x},${p2y} ${p3x},${p3y} ${p4x},${p4y}`} fill="none" stroke="#2563eb" strokeWidth={2 / zoomScale} strokeDasharray={`${6 / zoomScale} ${3 / zoomScale}`} />}
        {len > GRID_SIZE && (
          <g transform={`translate(${lx},${ly}) rotate(${labelAngle})`}>
            <rect x={-28 / zoomScale} y={-10 / zoomScale} width={56 / zoomScale} height={15 / zoomScale} rx={3 / zoomScale} fill="white" opacity={0.95} stroke={selected ? "#93C5FD" : "#DDD"} strokeWidth={0.5 / zoomScale} />
            <text textAnchor="middle" fontSize={10 / zoomScale} dy={4 / zoomScale} fill={selected ? "#1D4ED8" : "#444"} fontFamily="monospace" fontWeight="700">{pxToFeetInches(len)}</text>
          </g>
        )}
        <circle cx={wall.x1} cy={wall.y1} r={T * 0.8} fill={selected ? "#2563eb" : "#9E9B96"} stroke="white" strokeWidth={1.5 / zoomScale} />
        <circle cx={wall.x2} cy={wall.y2} r={T * 0.8} fill={selected ? "#2563eb" : "#9E9B96"} stroke="white" strokeWidth={1.5 / zoomScale} />
        {selected && (
          <>
            <circle cx={wall.x1} cy={wall.y1} r={handleR} fill="white" stroke="#2563eb" strokeWidth={2.5 / zoomScale} style={{ cursor: "move" }} onMouseDown={ev => { ev.stopPropagation(); saveUndo(); setDraggingEndpoint({ wallId: wall.id, end: "start" }); }} />
            <circle cx={wall.x2} cy={wall.y2} r={handleR} fill="white" stroke="#2563eb" strokeWidth={2.5 / zoomScale} style={{ cursor: "move" }} onMouseDown={ev => { ev.stopPropagation(); saveUndo(); setDraggingEndpoint({ wallId: wall.id, end: "end" }); }} />
          </>
        )}
      </g>
    );
  };

  // ── Render door/window ─────────────────────────────────────────────────
  const renderDoorWindow = (door: DoorWindow) => {
    const wall = elements.walls.find(w => w.id === door.wallId);
    if (!wall) return null;
    const t = door.tOnWall ?? 0.5;
    const cx = wall.x1 + (wall.x2 - wall.x1) * t, cy = wall.y1 + (wall.y2 - wall.y1) * t;
    const dx = wall.x2 - wall.x1, dy = wall.y2 - wall.y1;
    const len = Math.sqrt(dx * dx + dy * dy);
    const angle = Math.atan2(dy, dx) * 180 / Math.PI;
    const hw = door.width / 2, T = WALL_THICKNESS;
    const selected = selectedElement === door.id;
    const isDoor = door.type === "door" || door.type === "doubleDoor" || door.type === "slidingDoor" || door.type === "doorOpening";
    const handleR = 9 / zoomScale;
    const isBeingDragged = draggingId === door.id;

    return (
      <g key={door.id} transform={`translate(${cx},${cy}) rotate(${angle})`}
        onClick={e => {
          if (!drawMode) {
            e.stopPropagation();
            setSelectedElement(door.id);
            setRightPanel(isDoor ? "SingleDoor" : "NormalWindow");
          }
        }}
        style={{ cursor: drawMode ? "crosshair" : isBeingDragged ? "grabbing" : "grab" }}>
        <rect x={-hw} y={-T} width={hw * 2} height={T * 2} fill="#F0EEE8" />
        <rect x={-hw - T * 0.4} y={-T} width={T * 0.4} height={T * 2} fill="#C8C5BE" />
        <rect x={hw} y={-T} width={T * 0.4} height={T * 2} fill="#C8C5BE" />
        {door.type === "door" && (<><rect x={-hw} y={-3} width={3} height={T * 1.8} fill="#8B6340" /><rect x={-hw} y={-2.5} width={hw * 2} height={3} fill="#A07850" rx={1} /><path d={`M ${hw - 2} -2.5 A ${hw - 2} ${hw - 2} 0 0 0 ${hw - 2} ${hw - 2}`} stroke="#A07850" strokeWidth={1.2} fill="none" strokeDasharray="5 3" opacity={0.8} /><circle cx={hw - 2} cy={-2.5} r={2.5} fill="#7A5230" /></>)}
        {door.type === "doubleDoor" && (<><rect x={-hw} y={-2.5} width={hw * 2} height={3} fill="#A07850" rx={1} /><path d={`M 0 -2.5 A ${hw - 1} ${hw - 1} 0 0 0 ${-(hw - 1)} ${hw - 2}`} stroke="#A07850" strokeWidth={1} fill="none" strokeDasharray="4 2" opacity={0.7} /><path d={`M 0 -2.5 A ${hw - 1} ${hw - 1} 0 0 1 ${hw - 1} ${hw - 2}`} stroke="#A07850" strokeWidth={1} fill="none" strokeDasharray="4 2" opacity={0.7} /></>)}
        {door.type === "slidingDoor" && (<><rect x={-hw} y={-T * 0.65} width={hw * 2} height={T * 1.3} fill={selected ? "#BFDBFE" : "#C8E4F0"} stroke={selected ? "#2563EB" : "#5A9CB8"} strokeWidth={1.5} rx={1} /><line x1={0} y1={-T * 0.65} x2={0} y2={T * 0.65} stroke={selected ? "#2563EB" : "#5A9CB8"} strokeWidth={1.2} /></>)}
        {door.type === "doorOpening" && (<rect x={-hw} y={-T * 0.65} width={hw * 2} height={T * 1.3} fill="white" stroke={selected ? "#2563EB" : "#999"} strokeWidth={1.5} strokeDasharray="6 3" />)}
        {door.type === "window" && (<><rect x={-hw} y={-T * 0.72} width={hw * 2} height={T * 1.44} fill={selected ? "#BFDBFE" : "#A8D8EE"} rx={1} /><rect x={-hw} y={-T * 0.72} width={3} height={T * 1.44} fill={selected ? "#2563EB" : "#4A7FA8"} /><rect x={hw - 3} y={-T * 0.72} width={3} height={T * 1.44} fill={selected ? "#2563EB" : "#4A7FA8"} /><rect x={-hw} y={-2} width={hw * 2} height={4} fill={selected ? "#2563EB" : "#4A7FA8"} /></>)}
        {door.type === "cornerBay" && (<><rect x={-hw} y={-T * 0.72} width={hw * 2} height={T * 1.44} fill={selected ? "#BFDBFE" : "#B8E0F5"} rx={1} /><rect x={-hw * 0.4} y={-T * 1.2} width={hw * 0.8} height={T * 0.5} fill={selected ? "#93C5FD" : "#7EC8E3"} rx={1} /><line x1={-hw * 0.4} y1={-T * 0.72} x2={-hw * 0.4} y2={-T * 1.2} stroke={selected ? "#2563EB" : "#5090BB"} strokeWidth={1.5} /><line x1={hw * 0.4} y1={-T * 0.72} x2={hw * 0.4} y2={-T * 1.2} stroke={selected ? "#2563EB" : "#5090BB"} strokeWidth={1.5} /><line x1={0} y1={-T * 0.72} x2={0} y2={T * 0.72} stroke={selected ? "#2563EB" : "#5090BB"} strokeWidth={1} /><rect x={-hw} y={-T * 0.72} width={hw * 2} height={T * 1.44} fill="none" stroke={selected ? "#2563EB" : "#4A7FA8"} strokeWidth={1.5} rx={1} /></>)}
        {(door.type === "frenchWindow" || door.type === "cornerWindow" || door.type === "bayWindow" || door.type === "arcWindow") && (<><rect x={-hw} y={-T * 0.72} width={hw * 2} height={T * 1.44} fill={selected ? "#BFDBFE" : "#B8E0F5"} stroke={selected ? "#2563EB" : "#5090BB"} strokeWidth={1.5} rx={1} /><line x1={0} y1={-T * 0.72} x2={0} y2={T * 0.72} stroke={selected ? "#2563EB" : "#5090BB"} strokeWidth={1} /></>)}

        {isBeingDragged && (
          <rect x={-hw - 8} y={-T - 8} width={hw * 2 + 16} height={T * 2 + 16} fill="none" stroke="#F59E0B" strokeWidth={2 / zoomScale} strokeDasharray={`${4 / zoomScale} ${2 / zoomScale}`} rx={3} />
        )}

        {selected && (<>
          <rect x={-hw - 6} y={-T - 6} width={hw * 2 + 12} height={T * 2 + 12} fill="none" stroke="#2563eb" strokeWidth={1.5 / zoomScale} strokeDasharray={`${5 / zoomScale} ${2.5 / zoomScale}`} rx={2} />
          <circle cx={-hw} cy={0} r={handleR} fill="white" stroke="#2563eb" strokeWidth={2.5 / zoomScale} style={{ cursor: "ew-resize" }} onMouseDown={ev => { ev.stopPropagation(); saveUndo(); setDraggingDoor({ id: door.id, side: "left" }); }} />
          <circle cx={hw} cy={0} r={handleR} fill="white" stroke="#2563eb" strokeWidth={2.5 / zoomScale} style={{ cursor: "ew-resize" }} onMouseDown={ev => { ev.stopPropagation(); saveUndo(); setDraggingDoor({ id: door.id, side: "right" }); }} />
        </>)}
      </g>
    );
  };

  // ── Draw previews ──────────────────────────────────────────────────────
  const renderDrawPreview = () => {
    if (!isDrawing || !drawStart || !drawCurrent) return null;
    const dx = drawCurrent.x - drawStart.x, dy = drawCurrent.y - drawStart.y;
    const len = Math.sqrt(dx * dx + dy * dy);
    if (len < 1) return null;
    const nx = -dy / len, ny = dx / len, T = WALL_THICKNESS;
    const angle = Math.atan2(dy, dx) * 180 / Math.PI;
    const labelAngle = angle > 90 || angle < -90 ? angle + 180 : angle;
    const mx = (drawStart.x + drawCurrent.x) / 2, my = (drawStart.y + drawCurrent.y) / 2;
    const lx = mx + nx * (T + 18 / zoomScale), ly = my + ny * (T + 18 / zoomScale);
    return (
      <g style={{ pointerEvents: "none" }}>
        <polygon points={`${drawStart.x + nx * (T + 1)},${drawStart.y + ny * (T + 1)} ${drawCurrent.x + nx * (T + 1)},${drawCurrent.y + ny * (T + 1)} ${drawCurrent.x - nx * (T + 1)},${drawCurrent.y - ny * (T + 1)} ${drawStart.x - nx * (T + 1)},${drawStart.y - ny * (T + 1)}`} fill="#93C5FD" opacity={0.6} />
        <polygon points={`${drawStart.x + nx * T},${drawStart.y + ny * T} ${drawCurrent.x + nx * T},${drawCurrent.y + ny * T} ${drawCurrent.x - nx * T},${drawCurrent.y - ny * T} ${drawStart.x - nx * T},${drawStart.y - ny * T}`} fill="#DBEAFE" opacity={0.95} />
        <polygon points={`${drawStart.x + nx * T},${drawStart.y + ny * T} ${drawCurrent.x + nx * T},${drawCurrent.y + ny * T} ${drawCurrent.x - nx * T},${drawCurrent.y - ny * T} ${drawStart.x - nx * T},${drawStart.y - ny * T}`} fill="none" stroke="#2563eb" strokeWidth={2 / zoomScale} strokeDasharray={`${6 / zoomScale} ${3 / zoomScale}`} />
        <g transform={`translate(${lx},${ly}) rotate(${labelAngle})`}>
          <rect x={-32 / zoomScale} y={-12 / zoomScale} width={64 / zoomScale} height={18 / zoomScale} rx={4 / zoomScale} fill="#1D4ED8" />
          <text textAnchor="middle" fontSize={11 / zoomScale} dy={4.5 / zoomScale} fill="white" fontFamily="monospace" fontWeight="700">{pxToFeetInches(len)}</text>
        </g>
        <circle cx={drawStart.x} cy={drawStart.y} r={T} fill="#2563eb" stroke="white" strokeWidth={2 / zoomScale} />
        <circle cx={drawCurrent.x} cy={drawCurrent.y} r={T * 0.8} fill="white" stroke="#2563eb" strokeWidth={2 / zoomScale} />
      </g>
    );
  };

  const renderArcPreview = () => {
    if (drawMode !== "DrawArcWalls") return null;
    const T = WALL_THICKNESS;
    if (arcPhase === 1 && arcStart && arcControl) {
      const dx = arcControl.x - arcStart.x, dy = arcControl.y - arcStart.y;
      const len = Math.sqrt(dx * dx + dy * dy);
      if (len < 2) return <circle cx={arcStart.x} cy={arcStart.y} r={T} fill="#2563eb" stroke="white" strokeWidth={2 / zoomScale} style={{ pointerEvents: "none" }} />;
      const nx = -dy / len, ny = dx / len;
      return (
        <g style={{ pointerEvents: "none" }}>
          <polygon points={`${arcStart.x + nx * T},${arcStart.y + ny * T} ${arcControl.x + nx * T},${arcControl.y + ny * T} ${arcControl.x - nx * T},${arcControl.y - ny * T} ${arcStart.x - nx * T},${arcStart.y - ny * T}`} fill="#93C5FD" opacity={0.5} stroke="#2563eb" strokeWidth={1.5 / zoomScale} strokeDasharray={`${5 / zoomScale} ${2 / zoomScale}`} />
          <circle cx={arcStart.x} cy={arcStart.y} r={T} fill="#2563eb" stroke="white" strokeWidth={2 / zoomScale} />
          <circle cx={arcControl.x} cy={arcControl.y} r={T * 0.7} fill="white" stroke="#2563eb" strokeWidth={2 / zoomScale} />
          <text x={(arcStart.x + arcControl.x) / 2 + nx * 20 / zoomScale} y={(arcStart.y + arcControl.y) / 2 + ny * 20 / zoomScale} textAnchor="middle" fontSize={10 / zoomScale} fill="#1D4ED8" fontFamily="monospace" fontWeight="700" style={{ pointerEvents: "none" }}>{pxToFeetInches(len)}</text>
        </g>
      );
    }
    if (arcPhase === 2 && arcStart && arcEnd && arcControl) {
      const pathFill = arcWallPath(arcStart.x, arcStart.y, arcEnd.x, arcEnd.y, arcControl.x, arcControl.y, T);
      const len = distance(arcStart, arcEnd);
      return (
        <g style={{ pointerEvents: "none" }}>
          <path d={pathFill} fill="#DBEAFE" opacity={0.9} stroke="#2563eb" strokeWidth={2 / zoomScale} strokeDasharray={`${6 / zoomScale} ${3 / zoomScale}`} />
          <line x1={arcControl.x} y1={arcControl.y} x2={arcStart.x} y2={arcStart.y} stroke="#F59E0B" strokeWidth={1.2 / zoomScale} strokeDasharray={`${4 / zoomScale} ${2 / zoomScale}`} opacity={0.7} />
          <line x1={arcControl.x} y1={arcControl.y} x2={arcEnd.x} y2={arcEnd.y} stroke="#F59E0B" strokeWidth={1.2 / zoomScale} strokeDasharray={`${4 / zoomScale} ${2 / zoomScale}`} opacity={0.7} />
          <circle cx={arcControl.x} cy={arcControl.y} r={8 / zoomScale} fill="#F59E0B" stroke="white" strokeWidth={2 / zoomScale} />
          <circle cx={arcStart.x} cy={arcStart.y} r={T} fill="#2563eb" stroke="white" strokeWidth={2 / zoomScale} />
          <circle cx={arcEnd.x} cy={arcEnd.y} r={T * 0.8} fill="white" stroke="#2563eb" strokeWidth={2 / zoomScale} />
          <text x={(arcStart.x + arcEnd.x) / 2} y={(arcStart.y + arcEnd.y) / 2 - 14 / zoomScale} textAnchor="middle" fontSize={10 / zoomScale} fill="#1D4ED8" fontFamily="monospace" fontWeight="700">{pxToFeetInches(len)}</text>
        </g>
      );
    }
    return null;
  };

  const renderRoomPreview = () => {
    if (!isDrawingRoom || !roomStart || !roomCurrent) return null;
    const x1 = Math.min(roomStart.x, roomCurrent.x), y1 = Math.min(roomStart.y, roomCurrent.y);
    const w = Math.abs(roomCurrent.x - roomStart.x), h = Math.abs(roomCurrent.y - roomStart.y);
    if (w < 2 || h < 2) return null;
    const T2 = WALL_THICKNESS;
    let previewCorners: Point[] = [{ x: x1, y: y1 }, { x: x1 + w, y: y1 }, { x: x1 + w, y: y1 + h }, { x: x1, y: y1 + h }];
    if (drawMode === "DrawRoomsL" && w >= GRID_SIZE * 2 && h >= GRID_SIZE * 2) {
      const mx = snapToGrid(x1 + w * 0.5), my = snapToGrid(y1 + h * 0.5);
      previewCorners = [{ x: x1, y: y1 }, { x: x1 + w, y: y1 }, { x: x1 + w, y: my }, { x: mx, y: my }, { x: mx, y: y1 + h }, { x: x1, y: y1 + h }];
    } else if (drawMode === "DrawRoomsT" && w >= GRID_SIZE * 3 && h >= GRID_SIZE * 2) {
      const stemW = snapToGrid(w * 0.35), barH = snapToGrid(h * 0.4);
      const stemX1 = snapToGrid(x1 + (w - stemW) / 2), stemX2 = stemX1 + stemW, barY = y1 + barH;
      previewCorners = [{ x: x1, y: y1 }, { x: x1 + w, y: y1 }, { x: x1 + w, y: barY }, { x: stemX2, y: barY }, { x: stemX2, y: y1 + h }, { x: stemX1, y: y1 + h }, { x: stemX1, y: barY }, { x: x1, y: barY }];
    }
    const pathD = previewCorners.map((p, i) => `${i === 0 ? "M" : "L"}${p.x},${p.y}`).join(" ") + " Z";
    const modeLabel = drawMode === "DrawRoomsL" ? "L-Room" : drawMode === "DrawRoomsT" ? "T-Room" : "Room";
    return (
      <g style={{ pointerEvents: "none" }}>
        <path d={pathD} fill="#DBEAFE" fillOpacity={0.5} />
        <path d={pathD} fill="none" stroke="#2563eb" strokeWidth={2.5 / zoomScale} strokeDasharray={`${6 / zoomScale} ${3 / zoomScale}`} />
        {previewCorners.map((c, i) => {
          const next = previewCorners[(i + 1) % previewCorners.length];
          const ddx = next.x - c.x, ddy = next.y - c.y, ll = Math.sqrt(ddx * ddx + ddy * ddy);
          if (ll < 1) return null;
          const nnx = -ddy / ll, nny = ddx / ll;
          return <polygon key={i} points={`${c.x + nnx * T2},${c.y + nny * T2} ${next.x + nnx * T2},${next.y + nny * T2} ${next.x - nnx * T2},${next.y - nny * T2} ${c.x - nnx * T2},${c.y - nny * T2}`} fill="#93C5FD" fillOpacity={0.7} stroke="#2563eb" strokeWidth={1 / zoomScale} />;
        })}
        <g transform={`translate(${x1 + w / 2},${y1 + h / 2})`}>
          <rect x={-48 / zoomScale} y={-14 / zoomScale} width={96 / zoomScale} height={20 / zoomScale} rx={4 / zoomScale} fill="#1D4ED8" />
          <text textAnchor="middle" fontSize={11 / zoomScale} dy={4.5 / zoomScale} fill="white" fontFamily="monospace" fontWeight="700">{modeLabel}: {pxToFeetInches(w)} × {pxToFeetInches(h)}</text>
        </g>
      </g>
    );
  };

  const renderOutsidePreview = () => {
    if (!isDrawingOutside || !outsideStart || !outsideCurrent) return null;
    const x1 = Math.min(outsideStart.x, outsideCurrent.x), y1 = Math.min(outsideStart.y, outsideCurrent.y);
    const w = Math.abs(outsideCurrent.x - outsideStart.x), h = Math.abs(outsideCurrent.y - outsideStart.y);
    if (w < 2 || h < 2) return null;
    const typeName = currentOutsideType.charAt(0).toUpperCase() + currentOutsideType.slice(1);
    return (
      <g style={{ pointerEvents: "none" }}>
        <rect x={x1} y={y1} width={w} height={h} fill={currentOutsideType === "patio" ? "#D2B48C" : currentOutsideType === "deck" ? "#DEB887" : currentOutsideType === "pool" ? "#1E90FF" : "#4CAF50"} fillOpacity={0.2} />
        <rect x={x1} y={y1} width={w} height={h} fill="none" stroke="#2563eb" strokeWidth={2.5 / zoomScale} strokeDasharray={`${6 / zoomScale} ${3 / zoomScale}`} />
        <g transform={`translate(${x1 + w / 2},${y1 + h / 2})`}>
          <rect x={-50 / zoomScale} y={-14 / zoomScale} width={100 / zoomScale} height={20 / zoomScale} rx={4 / zoomScale} fill="#1D4ED8" />
          <text textAnchor="middle" fontSize={11 / zoomScale} dy={4.5 / zoomScale} fill="white" fontFamily="monospace" fontWeight="700">{typeName}: {pxToFeetInches(w)} × {pxToFeetInches(h)}</text>
        </g>
      </g>
    );
  };

  const doorOptions = [
    { label: "Single Door", icon: <Icons.SingleDoor />, onClick: () => selectDrawMode("SingleDoor") },
    { label: "Double Door", icon: <Icons.DoubleDoor />, onClick: () => selectDrawMode("DoubleDoor") },
    { label: "Unequal Double Door", icon: <Icons.UnequalDoubleDoor />, onClick: () => selectDrawMode("UnequalDoubleDoor") },
    { label: "Sliding Door", icon: <Icons.SlidingDoor />, onClick: () => selectDrawMode("SlidingDoor") },
    { label: "Pocket Door", icon: <Icons.PocketDoor />, onClick: () => selectDrawMode("PocketDoor") },
    { label: "Door Opening", icon: <Icons.DoorOpening />, onClick: () => selectDrawMode("DoorOpening") },
  ];
  const windowOptions = [
    { label: "Window", icon: <Icons.Window />, onClick: () => selectDrawMode("Window") },
    { label: "French Window", icon: <Icons.FrenchWindow />, onClick: () => selectDrawMode("FrenchWindow") },
    { label: "Corner Bay Window", icon: <Icons.CornerBay />, onClick: () => selectDrawMode("CornerBayWindow") },
    { label: "Corner Window", icon: <Icons.CornerWindow />, onClick: () => selectDrawMode("CornerWindow") },
    { label: "Bay Window", icon: <Icons.BayWindow />, onClick: () => selectDrawMode("BayWindow") },
    { label: "Arc Window", icon: <Icons.ArcWindow />, onClick: () => selectDrawMode("ArcWindow") },
  ];
  const structureOptions = [
    { label: "Auto Add Roof (Hip)", icon: <Icons.AutoRoof />, onClick: () => { addRoof("hip"); setDrawMode(null); } },
    { label: "Gable Roof", icon: <Icons.CustomizeRoof />, onClick: () => { addRoof("gable"); setDrawMode(null); } },
    { label: "Stair", icon: <Icons.Stair />, onClick: () => selectDrawMode("Stair") },
    { label: "Step", icon: <Icons.Step />, onClick: () => selectDrawMode("Step") },
    { label: "Fence", icon: <Icons.Fence />, onClick: () => selectDrawMode("Fence") },
  ];
  const drawWallOptions = [
    { label: "Draw Straight Walls", icon: <Icons.DrawWalls />, onClick: () => selectDrawMode("DrawStraightWalls") },
    { label: "Draw Arc Walls", icon: <Icons.DrawArcWalls />, onClick: () => selectDrawMode("DrawArcWalls") },
  ];
  const outsideAreaOptions = [
    { label: "Lawn / Garden", icon: <Icons.OutsideArea />, onClick: () => selectDrawMode("Garden") },
    { label: "Patio", icon: <Icons.Patio />, onClick: () => selectDrawMode("Patio") },
    { label: "Deck", icon: <Icons.Deck />, onClick: () => selectDrawMode("Deck") },
    { label: "Pool", icon: <Icons.Pool />, onClick: () => selectDrawMode("Pool") },
  ];

  const generateAIFloorPlan = () => {
    setShowAIPlanner(false); saveUndo();
    const w1 = `wall-${uid()}`, w2 = `wall-${uid()}`, w3 = `wall-${uid()}`, w4 = `wall-${uid()}`, w5 = `wall-${uid()}`, w6 = `wall-${uid()}`, w7 = `wall-${uid()}`;
    const walls: WallSegment[] = [
      { id: w1, x1: 80, y1: 80, x2: 440, y2: 80, thickness: 12 }, { id: w2, x1: 440, y1: 80, x2: 440, y2: 360, thickness: 12 },
      { id: w3, x1: 440, y1: 360, x2: 80, y2: 360, thickness: 12 }, { id: w4, x1: 80, y1: 360, x2: 80, y2: 80, thickness: 12 },
      { id: w5, x1: 260, y1: 80, x2: 260, y2: 360, thickness: 12 }, { id: w6, x1: 80, y1: 220, x2: 260, y2: 220, thickness: 12 },
    ];
    if (aiRooms.bedroom >= 3) walls.push({ id: w7, x1: 260, y1: 200, x2: 440, y2: 200, thickness: 12 });
    const doors: DoorWindow[] = [
      { id: `door-${uid()}`, type: "door", x: 0, y: 0, width: 36, height: 80, rotation: 0, wallId: w3, tOnWall: 0.45 },
      { id: `door-${uid()}`, type: "door", x: 0, y: 0, width: 32, height: 80, rotation: 0, wallId: w5, tOnWall: 0.4 },
      { id: `door-${uid()}`, type: "door", x: 0, y: 0, width: 32, height: 80, rotation: 0, wallId: w6, tOnWall: 0.5 },
      { id: `window-${uid()}`, type: "window", x: 0, y: 0, width: 56, height: 48, rotation: 0, wallId: w2, tOnWall: 0.28 },
      { id: `window-${uid()}`, type: "window", x: 0, y: 0, width: 56, height: 48, rotation: 0, wallId: w2, tOnWall: 0.72 },
      { id: `window-${uid()}`, type: "window", x: 0, y: 0, width: 56, height: 48, rotation: 0, wallId: w1, tOnWall: 0.6 },
    ];
    setElements({ walls, doors, rooms: [], roofs: [], outsideAreas: [], stairs: [] });
  };

  const generateFlatRooms = () => {
    setShowFlatRooms(false); saveUndo();
    let walls: WallSegment[] = [];
    let doors: DoorWindow[] = [];
    const th = 12;

    if (flatType === "1rk") {
      const outerWalls = [
        { id: `wall-${uid()}`, x1: 80, y1: 80, x2: 280, y2: 80, thickness: th },
        { id: `wall-${uid()}`, x1: 280, y1: 80, x2: 280, y2: 280, thickness: th },
        { id: `wall-${uid()}`, x1: 280, y1: 280, x2: 80, y2: 280, thickness: th },
        { id: `wall-${uid()}`, x1: 80, y1: 280, x2: 80, y2: 80, thickness: th },
        { id: `wall-${uid()}`, x1: 200, y1: 80, x2: 200, y2: 160, thickness: th },
        { id: `wall-${uid()}`, x1: 200, y1: 160, x2: 280, y2: 160, thickness: th },
      ];
      walls = outerWalls;
      doors = [
        { id: `door-${uid()}`, type: "door", x: 0, y: 0, width: 36, height: 80, rotation: 0, wallId: outerWalls[3].id, tOnWall: 0.8 },
        { id: `door-${uid()}`, type: "door", x: 0, y: 0, width: 32, height: 80, rotation: 0, wallId: outerWalls[4].id, tOnWall: 0.5 },
      ];
    } else if (flatType === "1bhk") {
      walls = [
        { id: `wall-${uid()}`, x1: 80, y1: 80, x2: 400, y2: 80, thickness: th },
        { id: `wall-${uid()}`, x1: 400, y1: 80, x2: 400, y2: 280, thickness: th },
        { id: `wall-${uid()}`, x1: 400, y1: 280, x2: 80, y2: 280, thickness: th },
        { id: `wall-${uid()}`, x1: 80, y1: 280, x2: 80, y2: 80, thickness: th },
        { id: `wall-${uid()}`, x1: 240, y1: 80, x2: 240, y2: 280, thickness: th },
        { id: `wall-${uid()}`, x1: 80, y1: 180, x2: 240, y2: 180, thickness: th },
        { id: `wall-${uid()}`, x1: 240, y1: 200, x2: 400, y2: 200, thickness: th },
      ];
      doors = [
        { id: `door-${uid()}`, type: "door", x: 0, y: 0, width: 36, height: 80, rotation: 0, wallId: walls[3].id, tOnWall: 0.8 },
        { id: `door-${uid()}`, type: "door", x: 0, y: 0, width: 32, height: 80, rotation: 0, wallId: walls[4].id, tOnWall: 0.2 },
        { id: `door-${uid()}`, type: "door", x: 0, y: 0, width: 32, height: 80, rotation: 0, wallId: walls[4].id, tOnWall: 0.8 },
        { id: `door-${uid()}`, type: "door", x: 0, y: 0, width: 32, height: 80, rotation: 0, wallId: walls[5].id, tOnWall: 0.5 },
      ];
    } else if (flatType === "2bhk") {
      walls = [
        { id: `wall-${uid()}`, x1: 80, y1: 80, x2: 480, y2: 80, thickness: th },
        { id: `wall-${uid()}`, x1: 480, y1: 80, x2: 480, y2: 320, thickness: th },
        { id: `wall-${uid()}`, x1: 480, y1: 320, x2: 80, y2: 320, thickness: th },
        { id: `wall-${uid()}`, x1: 80, y1: 320, x2: 80, y2: 80, thickness: th },
        { id: `wall-${uid()}`, x1: 240, y1: 80, x2: 240, y2: 320, thickness: th },
        { id: `wall-${uid()}`, x1: 360, y1: 80, x2: 360, y2: 200, thickness: th },
        { id: `wall-${uid()}`, x1: 80, y1: 200, x2: 480, y2: 200, thickness: th },
      ];
      doors = [
        { id: `door-${uid()}`, type: "door", x: 0, y: 0, width: 36, height: 80, rotation: 0, wallId: walls[3].id, tOnWall: 0.8 },
        { id: `door-${uid()}`, type: "door", x: 0, y: 0, width: 32, height: 80, rotation: 0, wallId: walls[4].id, tOnWall: 0.2 },
        { id: `door-${uid()}`, type: "door", x: 0, y: 0, width: 32, height: 80, rotation: 0, wallId: walls[4].id, tOnWall: 0.8 },
        { id: `door-${uid()}`, type: "door", x: 0, y: 0, width: 32, height: 80, rotation: 0, wallId: walls[6].id, tOnWall: 0.8 },
      ];
    } else if (flatType === "3bhk" || flatType === "4bhk") {
      walls = [
        { id: `wall-${uid()}`, x1: 80, y1: 80, x2: 600, y2: 80, thickness: th },
        { id: `wall-${uid()}`, x1: 600, y1: 80, x2: 600, y2: 400, thickness: th },
        { id: `wall-${uid()}`, x1: 600, y1: 400, x2: 80, y2: 400, thickness: th },
        { id: `wall-${uid()}`, x1: 80, y1: 400, x2: 80, y2: 80, thickness: th },
        { id: `wall-${uid()}`, x1: 240, y1: 80, x2: 240, y2: 400, thickness: th },
        { id: `wall-${uid()}`, x1: 400, y1: 80, x2: 400, y2: 400, thickness: th },
        { id: `wall-${uid()}`, x1: 80, y1: 240, x2: 600, y2: 240, thickness: th },
      ];
      doors = [
        { id: `door-${uid()}`, type: "door", x: 0, y: 0, width: 36, height: 80, rotation: 0, wallId: walls[3].id, tOnWall: 0.8 },
        { id: `door-${uid()}`, type: "door", x: 0, y: 0, width: 32, height: 80, rotation: 0, wallId: walls[4].id, tOnWall: 0.2 },
        { id: `door-${uid()}`, type: "door", x: 0, y: 0, width: 32, height: 80, rotation: 0, wallId: walls[4].id, tOnWall: 0.8 },
        { id: `door-${uid()}`, type: "door", x: 0, y: 0, width: 32, height: 80, rotation: 0, wallId: walls[5].id, tOnWall: 0.2 },
        { id: `door-${uid()}`, type: "door", x: 0, y: 0, width: 32, height: 80, rotation: 0, wallId: walls[5].id, tOnWall: 0.8 },
      ];
    }

    setElements({ walls, doors, rooms: [], roofs: [], outsideAreas: [], stairs: [] });
  };

  const mockTemplates = Array.from({ length: 100 }, (_, i) => {
    const types = ["1 RK", "1 BHK", "2 BHK", "3 BHK", "4 BHK", "Bungalow", "Row House"];
    const keywords = ["interior", "bedroom", "living+room", "modern+home", "cozy+room", "luxury+interior", "apartment"];
    const k = keywords[i % keywords.length];
    return {
      id: i,
      title: `${types[i % types.length]} - Style ${Math.floor(i / types.length) + 1}`,
      img: `https://source.unsplash.com/random/300x200/?${k}&sig=${i}`
    };
  });
  const templatesPerPage = 12;
  const totalTemplatePages = Math.ceil(mockTemplates.length / templatesPerPage);
  const currentTemplates = mockTemplates.slice((templatePage - 1) * templatesPerPage, templatePage * templatesPerPage);

  const welcomeSlides = [
    { bg: "from-gray-900 via-blue-950 to-gray-900", title: "Ai Planner", titleAccent: true, body: "With just a few quick selections, AI Planner generates a 2D floor plan in seconds—and you can start editing and adjusting it right away in our 3D tools.", cta: "Try AI Planner Now →", onCta: () => { setShowWelcome(false); setShowAIPlanner(true); } },
    { bg: "from-indigo-900 via-purple-900 to-indigo-900", title: "RoomScan", body: "Scan your real room with your iPhone or iPad to instantly import accurate floor plans into your design.", cta: "Try RoomScan →", onCta: () => setShowWelcome(false) },
    { bg: "from-emerald-900 via-teal-900 to-emerald-900", title: "AI Decor", body: "Choose a style and let AI furnish your entire room or house in seconds.", cta: "Explore AI Decor →", onCta: () => { setShowWelcome(false); handleLeftTab("AI Decor"); } },
  ];
  const currentSlide = welcomeSlides[welcomeSlide];

  const selWall = elements.walls.find(w => w.id === selectedElement);
  const selDoor = elements.doors.find(d => d.id === selectedElement);
  const selStair = elements.stairs.find(s => s.id === selectedElement);
  const selOutside = elements.outsideAreas.find(a => a.id === selectedElement);

  const canvasCursor = spaceHeld ? (isPanning ? "grabbing" : "grab")
    : isPanning ? "grabbing"
      : draggingId ? "grabbing"
        : drawMode ? "crosshair"
          : draggingEndpoint ? "move"
            : "default";

  return (
    <div className="flex flex-col h-screen w-screen bg-gray-100 overflow-hidden select-none font-sans text-sm">
      {contextMenu && <ContextMenu x={contextMenu.x} y={contextMenu.y} items={contextMenu.items} onClose={() => setContextMenu(null)} />}

      {/* Full 3D Overlay */}
      {show3DFull && (
        <div className="fixed inset-0 z-50 bg-gray-900 flex flex-col">
          <div className="flex items-center justify-between px-6 py-3 bg-gray-800 border-b border-gray-700">
            <h2 className="text-white font-bold text-sm flex items-center gap-2">
              <Icons.Orbit />
              3D View — <span className="text-gray-400 font-normal">Drag to orbit · Scroll to zoom · Alt+Drag to pan</span>
            </h2>
            <div className="flex items-center gap-3">
              {elements.walls.length >= 3 && (<><button onClick={() => addRoof("hip")} className="text-white/80 hover:text-white text-xs px-3 py-1.5 bg-amber-700 rounded-lg">+ Hip Roof</button><button onClick={() => addRoof("gable")} className="text-white/80 hover:text-white text-xs px-3 py-1.5 bg-amber-800 rounded-lg">+ Gable Roof</button></>)}
              {elements.roofs.length > 0 && <button onClick={() => setElements(prev => ({ ...prev, roofs: [] }))} className="text-white/80 hover:text-white text-xs px-3 py-1.5 bg-red-700 rounded-lg">Remove Roof</button>}
              <button onClick={() => setShow3DFull(false)} className="text-white/70 hover:text-white text-sm px-3 py-1.5 bg-gray-700 rounded-lg">✕ Close 3D</button>
            </div>
          </div>
          <div className="flex-1 relative">
            <ThreeDCanvas walls={elements.walls} doors={elements.doors} wallHeight={wallHeight} roofs={elements.roofs} outsideAreas={elements.outsideAreas} isFullScreen />
            {liveDoorPos && (
              <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-amber-500 text-white text-xs px-3 py-1.5 rounded-full pointer-events-none font-medium shadow-lg">
                🔄 Live 3D Sync — drag door in 2D view
              </div>
            )}
          </div>
        </div>
      )}

      {/* Welcome Modal */}
      {showWelcome && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className={`relative w-[780px] h-[460px] rounded-2xl overflow-hidden bg-gradient-to-br ${currentSlide.bg} shadow-2xl flex items-center`}>
            <div className="flex-1 p-12 text-white">
              <h1 className="text-5xl font-bold mb-4 leading-tight">
                {(currentSlide as any).titleAccent ? (<><span className="text-blue-400">Ai</span> {currentSlide.title.slice(2)}</>) : currentSlide.title}
              </h1>
              <p className="text-gray-200 text-base leading-relaxed mb-8 max-w-xs">{currentSlide.body}</p>
              <button onClick={currentSlide.onCta} className="bg-blue-500 hover:bg-blue-600 text-white px-6 py-3 rounded-full font-semibold transition-colors">{currentSlide.cta}</button>
            </div>
            <div className="w-80 h-full flex items-center justify-center p-6">
              <svg width="280" height="260" viewBox="0 0 280 260">
                <rect x="40" y="30" width="200" height="140" fill="rgba(255,255,255,0.15)" rx="4" />
                <rect x="50" y="40" width="90" height="60" fill="rgba(255,255,255,0.2)" rx="2" />
                <rect x="150" y="40" width="80" height="60" fill="rgba(255,255,255,0.2)" rx="2" />
                <rect x="50" y="110" width="90" height="50" fill="rgba(255,255,255,0.2)" rx="2" />
                <text x="95" y="75" textAnchor="middle" fill="white" fontSize="9" opacity="0.9">Bedroom</text>
                <text x="190" y="75" textAnchor="middle" fill="white" fontSize="9" opacity="0.9">Living</text>
                <text x="95" y="140" textAnchor="middle" fill="white" fontSize="9" opacity="0.9">Kitchen</text>
              </svg>
            </div>
            <button onClick={() => setShowWelcome(false)} className="absolute top-4 right-4 text-white/70 hover:text-white text-sm px-3 py-1.5 bg-white/10 rounded-lg">Skip ✕</button>
            <button onClick={() => setWelcomeSlide(s => Math.max(0, s - 1))} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/60 hover:text-white text-3xl w-10 h-10 flex items-center justify-center">‹</button>
            <button onClick={() => setWelcomeSlide(s => Math.min(welcomeSlides.length - 1, s + 1))} className="absolute right-3 top-1/2 -translate-y-1/2 text-white/60 hover:text-white text-3xl w-10 h-10 flex items-center justify-center">›</button>
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2">
              {welcomeSlides.map((_, i) => <button key={i} onClick={() => setWelcomeSlide(i)} className={`h-2 rounded-full transition-all ${i === welcomeSlide ? "bg-white w-6" : "bg-white/40 w-2"}`} />)}
            </div>
          </div>
        </div>
      )}

      {/* AI Planner Modal */}
      {showAIPlanner && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center">
          <div className="bg-white rounded-2xl shadow-2xl w-[520px] overflow-hidden">
            <div className="bg-gradient-to-r from-blue-600 to-blue-800 px-8 py-6 text-white">
              <div className="flex items-center justify-between mb-2">
                <h2 className="text-2xl font-bold flex items-center gap-2"><span className="text-blue-300">Ai</span> Planner <span className="bg-blue-400/40 text-xs px-2 py-0.5 rounded-full">NEW</span></h2>
                <button onClick={() => setShowAIPlanner(false)} className="text-white/70 hover:text-white text-xl">✕</button>
              </div>
              <p className="text-blue-100 text-sm">Generate a floor plan in seconds with AI</p>
            </div>
            <div className="p-8 space-y-5">
              {[{ label: "Bedroom", key: "bedroom" as const }, { label: "Bathroom", key: "bathroom" as const }].map(item => (
                <div key={item.label} className="flex items-center justify-between">
                  <span className="text-gray-700 font-medium">{item.label}</span>
                  <div className="flex items-center gap-3">
                    <button onClick={() => setAiRooms(r => ({ ...r, [item.key]: Math.max(1, r[item.key] - 1) }))} className="w-8 h-8 rounded-full border border-gray-300 flex items-center justify-center text-gray-500 hover:bg-gray-100 font-bold text-lg">−</button>
                    <span className="w-8 text-center font-bold text-lg">{aiRooms[item.key]}</span>
                    <button onClick={() => setAiRooms(r => ({ ...r, [item.key]: Math.min(6, r[item.key] + 1) }))} className="w-8 h-8 rounded-full bg-blue-500 text-white flex items-center justify-center hover:bg-blue-600 font-bold text-lg">+</button>
                  </div>
                </div>
              ))}
              <div className="flex items-center justify-between">
                <span className="text-gray-700 font-medium">Kitchen</span>
                <div className="flex items-center gap-4">
                  {(["Open", "Closed"] as const).map(opt => (<label key={opt} className="flex items-center gap-1.5 cursor-pointer"><input type="radio" name="kitchen" checked={aiKitchen === opt} onChange={() => setAiKitchen(opt)} className="accent-blue-500" /><span className="text-sm">{opt}</span></label>))}
                </div>
              </div>
              <div>
                <label className="text-gray-700 font-medium block mb-2">House Size</label>
                <select value={aiSize} onChange={e => setAiSize(e.target.value)} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm">
                  <option>Small (under 1000 sq ft)</option><option>Medium (1000–2000 sq ft)</option><option>Large (over 2000 sq ft)</option>
                </select>
              </div>
              <button onClick={generateAIFloorPlan} className="w-full bg-blue-500 hover:bg-blue-600 text-white py-3 rounded-xl font-semibold transition-colors text-base">✨ Generate Floor Plan</button>
            </div>
          </div>
        </div>
      )}

      {/* Flat Rooms Modal */}
      {showFlatRooms && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center">
          <div className="bg-white rounded-2xl shadow-2xl w-[520px] overflow-hidden">
            <div className="bg-gradient-to-r from-purple-600 to-purple-800 px-8 py-6 text-white">
              <div className="flex items-center justify-between mb-2">
                <h2 className="text-2xl font-bold flex items-center gap-2">🏢 Flat Rooms</h2>
                <button onClick={() => setShowFlatRooms(false)} className="text-white/70 hover:text-white text-xl">✕</button>
              </div>
              <p className="text-purple-100 text-sm">Generate a complete flat layout instantly</p>
            </div>
            <div className="p-8 space-y-5">
              <div>
                <label className="text-gray-700 font-medium block mb-2">Select Flat Type</label>
                <select value={flatType} onChange={e => setFlatType(e.target.value)} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm">
                  <option value="1rk">1 RK</option>
                  <option value="1bhk">1 BHK</option>
                  <option value="2bhk">2 BHK</option>
                  <option value="3bhk">3 BHK</option>
                  <option value="4bhk">4 BHK</option>
                </select>
              </div>
              <button onClick={generateFlatRooms} className="w-full bg-purple-500 hover:bg-purple-600 text-white py-3 rounded-xl font-semibold transition-colors text-base">✨ Generate Flat</button>
            </div>
          </div>
        </div>
      )}

      {/* Templates Modal */}
      {showTemplatesModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-start justify-center pt-10 pb-10">
          <div className="bg-white rounded-2xl shadow-2xl w-[1000px] max-h-full overflow-hidden flex flex-col">
            <div className="flex items-center justify-between px-8 py-5 border-b bg-gray-50 flex-shrink-0">
              <h2 className="text-2xl font-bold">100+ Interior Templates</h2>
              <button onClick={() => setShowTemplatesModal(false)} className="text-gray-400 hover:text-gray-700 text-xl">✕</button>
            </div>
            <div className="flex-1 overflow-y-auto px-8 py-6">
              <div className="grid grid-cols-4 gap-6">
                {currentTemplates.map(t => (
                  <div key={t.id} className="border border-gray-200 rounded-xl overflow-hidden hover:shadow-lg transition-all cursor-pointer group" onClick={() => { setShowTemplatesModal(false); setShowCreateDesign(false); generateAIFloorPlan(); }}>
                    <div className="h-40 overflow-hidden relative">
                      <img src={t.img} alt={t.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors" />
                    </div>
                    <div className="p-4">
                      <h3 className="font-semibold text-gray-800 text-sm">{t.title}</h3>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="flex items-center justify-between px-8 py-4 border-t bg-gray-50 flex-shrink-0">
              <span className="text-sm text-gray-500">Page {templatePage} of {totalTemplatePages}</span>
              <div className="flex gap-2">
                <button disabled={templatePage === 1} onClick={() => setTemplatePage(p => Math.max(1, p - 1))} className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium hover:bg-gray-100 disabled:opacity-50">Previous</button>
                <button disabled={templatePage === totalTemplatePages} onClick={() => setTemplatePage(p => Math.min(totalTemplatePages, p + 1))} className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium hover:bg-gray-100 disabled:opacity-50">Next</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Room Scanner Modal */}
      {showRoomScanner && (
        <div className="fixed inset-0 z-50 bg-black flex flex-col items-center justify-center">
          <div className="absolute inset-0 opacity-20 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-blue-900 to-black"></div>
          <div className="relative z-10 flex flex-col items-center">
            <h2 className="text-white text-3xl font-bold mb-4">Scanning Room...</h2>
            <p className="text-blue-300 mb-12">Move your device slowly around the room to capture the floor plan.</p>

            <div className="relative w-80 h-80 border-2 border-blue-500/50 rounded-3xl overflow-hidden shadow-[0_0_50px_rgba(59,130,246,0.3)]">
              {/* Fake camera feed background */}
              <img src="https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=800&q=80" alt="camera feed" className="absolute inset-0 w-full h-full object-cover opacity-30 grayscale" />

              {/* Scanning laser line */}
              <div className="absolute left-0 right-0 h-1 bg-blue-400 shadow-[0_0_15px_rgba(96,165,250,1)] transition-all duration-100 ease-linear" style={{ top: `${scanProgress}%` }}></div>

              {/* Corner brackets */}
              <div className="absolute top-4 left-4 w-8 h-8 border-t-4 border-l-4 border-blue-500 rounded-tl-lg"></div>
              <div className="absolute top-4 right-4 w-8 h-8 border-t-4 border-r-4 border-blue-500 rounded-tr-lg"></div>
              <div className="absolute bottom-4 left-4 w-8 h-8 border-b-4 border-l-4 border-blue-500 rounded-bl-lg"></div>
              <div className="absolute bottom-4 right-4 w-8 h-8 border-b-4 border-r-4 border-blue-500 rounded-br-lg"></div>
            </div>

            <div className="mt-12 w-64">
              <div className="flex justify-between text-blue-200 text-sm mb-2 font-mono">
                <span>Progress</span>
                <span>{scanProgress}%</span>
              </div>
              <div className="h-2 w-full bg-blue-900 rounded-full overflow-hidden">
                <div className="h-full bg-blue-500 transition-all duration-100 ease-linear" style={{ width: `${scanProgress}%` }}></div>
              </div>
            </div>

            <button onClick={() => setShowRoomScanner(false)} className="mt-8 px-6 py-2 bg-white/10 text-white rounded-full hover:bg-white/20 transition-colors border border-white/20">Cancel Scan</button>
          </div>
        </div>
      )}

      {/* Importing Overlay */}
      {isImporting && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center">
          <div className="bg-white rounded-xl shadow-2xl p-8 flex flex-col items-center">
            <div className="w-12 h-12 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mb-4"></div>
            <h2 className="text-xl font-bold text-gray-800">Importing Design...</h2>
            <p className="text-gray-500 mt-2">Parsing file contents and generating floor plan.</p>
          </div>
        </div>
      )}

      {/* Hidden File Input for Import */}
      <input type="file" id="import-file-input" className="hidden" accept=".jpg,.png,.pdf,.dwg,.dxf" onChange={(e) => {
        if (e.target.files && e.target.files.length > 0) {
          setShowCreateDesign(false);
          setIsImporting(true);
          setTimeout(() => {
            setIsImporting(false);
            generateAIFloorPlan(); // Generate mock room for imported file
          }, 2000);
          e.target.value = ''; // reset
        }
      }} />

      {/* Create Design Modal */}
      {showCreateDesign && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-start justify-center pt-16">
          <div className="bg-white rounded-xl shadow-2xl w-[900px] max-h-[80vh] overflow-auto">
            <div className="flex items-center justify-between px-8 py-5 border-b">
              <h2 className="text-2xl font-bold">Create a Floor Plan</h2>
              <button onClick={() => setShowCreateDesign(false)} className="text-gray-400 hover:text-gray-700 text-xl">✕</button>
            </div>
            <div className="px-8 py-6">
              <div className="grid grid-cols-5 gap-3 mb-8">
                {[{ icon: "🖼️", label: "Import Image", onClick: () => document.getElementById("import-file-input")?.click() }, { icon: "📐", label: "Import CAD", onClick: () => document.getElementById("import-file-input")?.click() }, { icon: "✏️", label: "New Design", onClick: () => setShowCreateDesign(false) }, { icon: "📋", label: "Templates", badge: "Hot", onClick: () => setShowTemplatesModal(true) }, { icon: "🤖", label: "AI Planner", badge: "NEW", onClick: () => { setShowCreateDesign(false); setShowAIPlanner(true); } },].map(item => (
                  <button key={item.label} onClick={(item as any).onClick} className="flex flex-col items-center gap-2 p-4 border-2 border-gray-200 rounded-xl hover:border-blue-400 hover:bg-blue-50 transition-all relative">
                    {(item as any).badge && <span className={`absolute top-2 right-2 text-[10px] font-bold px-1.5 py-0.5 rounded ${(item as any).badge === "Hot" ? "bg-orange-500 text-white" : "bg-blue-500 text-white"}`}>{(item as any).badge}</span>}
                    <span className="text-3xl">{item.icon}</span><span className="text-sm font-medium text-gray-700">{item.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {activeDropdown && <div className="fixed inset-0 z-10" onClick={() => setActiveDropdown(null)} />}

      {/* ── Top Toolbar ──────────────────────────────────────────────────────── */}
      <div className="flex items-center bg-white border-b border-gray-200 px-2 h-14 z-20 shadow-sm gap-1 flex-shrink-0 relative">
        <div className="flex items-center gap-2 pr-3 mr-1 border-r border-gray-200"><Icons.Logo /><span className="font-bold text-gray-800 text-sm tracking-wide">HOMESTYLER</span></div>
        <div className="flex items-center gap-1 px-2 py-1 rounded hover:bg-gray-100 cursor-pointer border border-gray-200 mr-1" onClick={() => setEditingName(true)}>
          {editingName ? (<input autoFocus value={projectName} onChange={e => setProjectName(e.target.value)} onBlur={() => setEditingName(false)} onKeyDown={e => e.key === "Enter" && setEditingName(false)} className="outline-none text-sm font-medium w-32" />) : <span className="text-sm font-medium text-gray-700">{projectName}</span>}
          <Icons.ChevronDown />
        </div>
        <button className="flex items-center gap-1 px-2 py-1.5 rounded border border-gray-200 text-sm text-gray-600 hover:bg-gray-50 mr-3">🔒 Share <Icons.ChevronDown /></button>
        <div className="w-px h-8 bg-gray-200 mx-1" />
        <div className="flex items-center gap-0.5">
          <ToolbarButton icon={<Icons.File />} label="File" onClick={() => setShowCreateDesign(true)} />
          <ToolbarButton icon={<Icons.Save />} label="Save" />
          <ToolbarButton icon={<Icons.Undo />} label="Undo" onClick={handleUndo} disabled={undoStack.length === 0} />
          <ToolbarButton icon={<Icons.Redo />} label="Redo" onClick={handleRedo} disabled={redoStack.length === 0} />
          <ToolbarButton icon={<Icons.Clear />} label="Clear" onClick={handleClear} />
          <div className="w-px h-8 bg-gray-200 mx-1" />

          <div className="relative">
            <ToolbarButton icon={<Icons.Construction />} label="Construction" onClick={() => setActiveDropdown(activeDropdown === "Construction" ? null : "Construction")} />
            {activeDropdown === "Construction" && (
              <div className="absolute top-full mt-1 left-0 bg-white shadow-xl rounded-xl border border-gray-100 py-2 w-48 z-50">
                <div className="px-4 py-2 hover:bg-gray-50 text-xs text-gray-700 cursor-pointer flex items-center gap-2" onClick={() => { selectDrawMode("DrawStraightWalls"); setActiveDropdown(null); }}>✏️ Draw Straight Walls</div>
                <div className="px-4 py-2 hover:bg-gray-50 text-xs text-gray-700 cursor-pointer flex items-center gap-2" onClick={() => { selectDrawMode("DrawRooms"); setActiveDropdown(null); }}>🏠 Draw Rooms</div>
                <div className="px-4 py-2 hover:bg-gray-50 text-xs text-gray-700 cursor-pointer flex items-center gap-2" onClick={() => { addRoof("hip"); setDrawMode(null); setActiveDropdown(null); }}>🛖 Add Roof</div>
                <div className="px-4 py-2 hover:bg-gray-50 text-xs text-gray-700 cursor-pointer flex items-center gap-2" onClick={() => { selectDrawMode("Stair"); setActiveDropdown(null); }}>🪜 Stairs</div>
              </div>
            )}
          </div>

          <div className="relative">
            <ToolbarButton icon={<Icons.Tools />} label="Tools" onClick={() => setActiveDropdown(activeDropdown === "Tools" ? null : "Tools")} />
            {activeDropdown === "Tools" && (
              <div className="absolute top-full mt-1 left-0 bg-white shadow-xl rounded-xl border border-gray-100 py-2 w-48 z-50">
                <div className="px-4 py-2 hover:bg-gray-50 text-xs text-gray-700 cursor-pointer flex items-center gap-2" onClick={() => { setDrawMode(null); setActiveDropdown(null); }}>🖱️ Select Object</div>
                <div className="px-4 py-2 hover:bg-gray-50 text-xs text-gray-700 cursor-pointer flex items-center gap-2" onClick={() => { setDrawMode("Camera"); setActiveDropdown(null); }}>📷 Place Camera</div>
                <div className="px-4 py-2 hover:bg-gray-50 text-xs text-gray-700 cursor-pointer flex items-center gap-2" onClick={() => { setLeftPanel("Decorate"); setActiveDropdown(null); }}>🛋️ Decorate</div>
              </div>
            )}
          </div>

          <div className="relative">
            <ToolbarButton icon={<Icons.View />} label="View" onClick={() => setActiveDropdown(activeDropdown === "View" ? null : "View")} />
            {activeDropdown === "View" && (
              <div className="absolute top-full mt-1 left-0 bg-white shadow-xl rounded-xl border border-gray-100 py-2 w-48 z-50">
                <div className="px-4 py-2 hover:bg-gray-50 text-xs text-gray-700 cursor-pointer flex items-center gap-2" onClick={() => { setViewMode(viewMode === "2D" ? "3D" : "2D"); setActiveDropdown(null); }}>👁️ Toggle 2D / 3D</div>
                <div className="px-4 py-2 hover:bg-gray-50 text-xs text-gray-700 cursor-pointer flex items-center gap-2" onClick={() => { setShowMinimap(!showMinimap); setActiveDropdown(null); }}>🗺️ Toggle Minimap</div>
                <div className="px-4 py-2 hover:bg-gray-50 text-xs text-gray-700 cursor-pointer flex items-center gap-2" onClick={() => { setZoom(z => Math.min(200, z + 10)); setActiveDropdown(null); }}>🔍 Zoom In</div>
                <div className="px-4 py-2 hover:bg-gray-50 text-xs text-gray-700 cursor-pointer flex items-center gap-2" onClick={() => { setZoom(z => Math.max(10, z - 10)); setActiveDropdown(null); }}>🔎 Zoom Out</div>
              </div>
            )}
          </div>

          <div className="relative">
            <ToolbarButton icon={<Icons.AITools />} label="AI Tools" badge="NEW" onClick={() => setActiveDropdown(activeDropdown === "AITools" ? null : "AITools")} />
            {activeDropdown === "AITools" && (
              <div className="absolute top-full mt-1 left-0 bg-white shadow-xl rounded-xl border border-gray-100 py-2 w-48 z-50">
                <div className="px-4 py-2 hover:bg-gray-50 text-xs text-gray-700 cursor-pointer flex items-center gap-2" onClick={() => { setShowAIPlanner(true); setActiveDropdown(null); }}>🤖 AI Planner</div>
                <div className="px-4 py-2 hover:bg-gray-50 text-xs text-gray-700 cursor-pointer flex items-center gap-2" onClick={() => { setShowRoomScanner(true); setActiveDropdown(null); }}>📱 RoomScan</div>
                <div className="px-4 py-2 hover:bg-gray-50 text-xs text-gray-700 cursor-pointer flex items-center gap-2" onClick={() => { setLeftPanel("AIDecor"); setActiveDropdown(null); }}>✨ AI Decor</div>
              </div>
            )}
          </div>

          <div className="relative">
            <ToolbarButton icon={<Icons.Export />} label="Export" onClick={() => setActiveDropdown(activeDropdown === "Export" ? null : "Export")} />
            {activeDropdown === "Export" && (
              <div className="absolute top-full mt-1 left-0 bg-white shadow-xl rounded-xl border border-gray-100 py-2 w-48 z-50">
                <div className="px-4 py-2 hover:bg-gray-50 text-xs text-gray-700 cursor-pointer flex items-center gap-2" onClick={() => { alert("Exporting as PNG..."); setActiveDropdown(null); }}>🖼️ Export as PNG</div>
                <div className="px-4 py-2 hover:bg-gray-50 text-xs text-gray-700 cursor-pointer flex items-center gap-2" onClick={() => { alert("Exporting as PDF..."); setActiveDropdown(null); }}>📄 Export as PDF</div>
                <div className="px-4 py-2 hover:bg-gray-50 text-xs text-gray-700 cursor-pointer flex items-center gap-2" onClick={() => { alert("Exporting CAD (.dxf)..."); setActiveDropdown(null); }}>📐 Export CAD (.dxf)</div>
              </div>
            )}
          </div>

          <div className="relative">
            <ToolbarButton icon={<Icons.Images />} label="Images" onClick={() => setActiveDropdown(activeDropdown === "Images" ? null : "Images")} />
            {activeDropdown === "Images" && (
              <div className="absolute top-full mt-1 left-0 bg-white shadow-xl rounded-xl border border-gray-100 py-2 w-48 z-50">
                <div className="px-4 py-2 hover:bg-gray-50 text-xs text-gray-700 cursor-pointer flex items-center gap-2" onClick={() => { document.getElementById("import-file-input")?.click(); setActiveDropdown(null); }}>📥 Import Image</div>
                <div className="px-4 py-2 hover:bg-gray-50 text-xs text-gray-700 cursor-pointer flex items-center gap-2" onClick={() => { setShowTemplatesModal(true); setActiveDropdown(null); }}>📋 Template Library</div>
              </div>
            )}
          </div>

          <ToolbarButton icon={<Icons.Render />} label="Render" special />
        </div>
        <div className="ml-auto flex items-center gap-2">
          <button className="p-1.5 rounded hover:bg-gray-100 text-gray-500"><Icons.Search /></button>
          <button className="p-1.5 rounded hover:bg-gray-100 text-gray-500"><Icons.Settings /></button>
          <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center text-white font-bold text-sm cursor-pointer">A</div>
        </div>
      </div>

      {/* ── Main Layout ─────────────────────────────────────────────────────── */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left icon rail */}
        <div className="w-16 bg-white border-r border-gray-200 flex flex-col items-center py-2 gap-1 flex-shrink-0 z-10">
          {([{ tab: "Build" as LeftTab, icon: <Icons.Build />, label: "Build" }, { tab: "Decorate" as LeftTab, icon: <Icons.Decorate />, label: "Decorate" }, { tab: "AI Decor" as LeftTab, icon: <Icons.AIDecorIcon />, label: "AI Decor" }, { tab: "Customize" as LeftTab, icon: <Icons.Customize />, label: "Customize" }, { tab: "My" as LeftTab, icon: <Icons.MyIcon />, label: "My" }] as { tab: LeftTab; icon: React.ReactNode; label: string }[]).map(({ tab, icon, label }) => (
            <button key={tab} onClick={() => handleLeftTab(tab)} className={`w-12 flex flex-col items-center gap-0.5 py-2 rounded-lg text-[10px] transition-all ${leftTab === tab ? "bg-blue-50 text-blue-600" : "text-gray-500 hover:bg-gray-100 hover:text-gray-700"}`}>{icon}<span>{label}</span></button>
          ))}
        </div>

        {/* Left Panel */}
        <div className="w-[270px] bg-white border-r border-gray-200 flex flex-col overflow-hidden flex-shrink-0 z-10">
          {leftPanel === "CreateRoom" && (
            <div className="flex flex-col h-full overflow-y-auto">
              <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
                <h2 className="font-bold text-base text-gray-800">Create Room</h2>
                <button className="p-1 rounded hover:bg-gray-100"><Icons.Expand /></button>
              </div>
              <div className="px-3 py-3 space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <button onClick={() => setShowTemplatesModal(true)} className="flex items-center justify-between p-3 border border-gray-200 rounded-lg hover:border-blue-400 hover:bg-blue-50"><div><div className="font-semibold text-sm">Select</div><div className="text-xs text-gray-500">Templates</div></div><Icons.ChevronRight /></button>
                  <button onClick={() => document.getElementById("import-file-input")?.click()} className="flex items-center justify-between p-3 border border-gray-200 rounded-lg hover:border-blue-400 hover:bg-blue-50"><div><div className="font-semibold text-sm">Import</div><div className="text-xs text-gray-500">Floor Plan</div></div><Icons.ChevronRight /></button>
                </div>
                <button onClick={() => setShowAIPlanner(true)} className="w-full flex items-center justify-between px-4 py-2.5 bg-white border-2 border-blue-400 rounded-lg hover:bg-blue-50">
                  <span className="font-semibold text-blue-600 flex items-center gap-2">🤖 Ai Planner <span className="bg-blue-500 text-white text-[9px] px-1.5 py-0.5 rounded font-bold">NEW</span></span><Icons.ChevronRight />
                </button>
                <button onClick={() => setShowRoomScanner(true)} className="w-full flex items-center justify-between px-4 py-2 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 text-sm">
                  <span className="text-gray-700 flex items-center gap-2">📱 RoomScan <span className="text-gray-400 text-xs">Using iPhone or iPad...</span></span><Icons.ChevronRight />
                </button>
                <button onClick={() => setShowFlatRooms(true)} className="w-full flex items-center justify-between px-4 py-2 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 text-sm mt-2">
                  <span className="text-gray-700 flex items-center gap-2">🏢 Flat Rooms <span className="text-gray-400 text-xs">Generate flat layout...</span></span><Icons.ChevronRight />
                </button>
              </div>

              <SectionHeader>Draw Walls</SectionHeader>
              <div className="grid grid-cols-2 gap-2 px-3">
                <ToolItem icon={<Icons.DrawWalls />} label="Straight Walls" active={drawMode === "DrawStraightWalls"} onClick={() => selectDrawMode("DrawStraightWalls")} subOptions={drawWallOptions} />
                <ToolItem icon={<Icons.DrawArcWalls />} label="Arc Walls" active={drawMode === "DrawArcWalls"} onClick={() => selectDrawMode("DrawArcWalls")} />
              </div>

              <SectionHeader>Draw Rooms</SectionHeader>
              <div className="grid grid-cols-2 gap-2 px-3">
                <ToolItem icon={<Icons.DrawRooms />} label="Rectangle" active={drawMode === "DrawRooms"} onClick={() => selectDrawMode("DrawRooms")} />
                <ToolItem icon={<Icons.DrawRoomsR />} label="Room R" active={drawMode === "DrawRoomsR"} onClick={() => selectDrawMode("DrawRoomsR")} />
                <ToolItem icon={<Icons.DrawRoomsL />} label="Room L" active={drawMode === "DrawRoomsL"} onClick={() => selectDrawMode("DrawRoomsL")} />
                <ToolItem icon={<Icons.DrawRoomsT />} label="Room T" active={drawMode === "DrawRoomsT"} onClick={() => selectDrawMode("DrawRoomsT")} />
              </div>

              <SectionHeader>Outside Areas</SectionHeader>
              <div className="grid grid-cols-2 gap-2 px-3">
                <ToolItem icon={<Icons.OutsideArea />} label="Garden/Lawn" active={["Garden", "Pool", "Patio", "Deck", "OutsideArea"].includes(drawMode || "")} onClick={() => selectDrawMode("Garden")} subOptions={outsideAreaOptions} />
                <ToolItem icon={<Icons.Patio />} label="Patio" active={drawMode === "Patio"} onClick={() => selectDrawMode("Patio")} />
                <ToolItem icon={<Icons.Deck />} label="Deck" active={drawMode === "Deck"} onClick={() => selectDrawMode("Deck")} />
                <ToolItem icon={<Icons.Pool />} label="Pool" badge="NEW" active={drawMode === "Pool"} onClick={() => selectDrawMode("Pool")} />
              </div>

              <SectionHeader>Door and Window</SectionHeader>
              <div className="grid grid-cols-3 gap-2 px-3">
                <ToolItem icon={<Icons.SingleDoor />} label="Single Door" active={["SingleDoor", "DoubleDoor", "UnequalDoubleDoor", "SlidingDoor", "PocketDoor", "DoorOpening"].includes(drawMode || "")} onClick={() => selectDrawMode("SingleDoor")} subOptions={doorOptions} />
                <ToolItem icon={<Icons.Window />} label="Window" active={["Window", "FrenchWindow", "CornerBayWindow", "CornerWindow", "BayWindow", "ArcWindow"].includes(drawMode || "")} onClick={() => selectDrawMode("Window")} subOptions={windowOptions} />
                <ToolItem icon={<Icons.CornerBay />} label="Corner Bay" badge="NEW" active={drawMode === "CornerBayWindow"} onClick={() => selectDrawMode("CornerBayWindow")} />
              </div>

              <SectionHeader>Structure</SectionHeader>
              <div className="grid grid-cols-3 gap-2 px-3 pb-4">
                <ToolItem icon={<Icons.AutoRoof />} label="Auto Roof" onClick={() => addRoof("hip")} subOptions={structureOptions} />
                <ToolItem icon={<Icons.Stair />} label="Stair" active={drawMode === "Stair"} onClick={() => selectDrawMode("Stair")} />
                <ToolItem icon={<Icons.DoorOpening />} label="Door Opening" active={drawMode === "DoorOpening"} onClick={() => selectDrawMode("DoorOpening")} />
                <ToolItem icon={<Icons.DormWin />} label="Dormer Win." badge="NEW" />
                <ToolItem icon={<Icons.Railing />} label="Railing" badge="NEW" />
                <ToolItem icon={<Icons.Fence />} label="Fence" active={drawMode === "Fence"} onClick={() => selectDrawMode("Fence")} />
              </div>

              {elements.walls.length >= 3 && (
                <div className="mx-3 mb-3 p-3 bg-amber-50 border border-amber-200 rounded-xl">
                  <div className="text-xs font-semibold text-amber-800 mb-2">🏠 Roof</div>
                  <div className="flex gap-2">
                    <button onClick={() => addRoof("hip")} className="flex-1 bg-amber-600 text-white text-xs py-1.5 rounded-lg hover:bg-amber-700 font-medium">Hip Roof</button>
                    <button onClick={() => addRoof("gable")} className="flex-1 bg-amber-700 text-white text-xs py-1.5 rounded-lg hover:bg-amber-800 font-medium">Gable Roof</button>
                    {elements.roofs.length > 0 && <button onClick={() => setElements(prev => ({ ...prev, roofs: [] }))} className="px-2 bg-red-100 text-red-600 text-xs py-1.5 rounded-lg hover:bg-red-200">✕</button>}
                  </div>
                  {elements.roofs.length > 0 && <div className="text-[10px] text-amber-600 mt-1.5">✓ {elements.roofs[0].type} roof added</div>}
                </div>
              )}

              <div className="mx-3 mb-3 p-2.5 bg-blue-50 border border-blue-100 rounded-xl text-[10px] text-blue-700 leading-relaxed">
                <p className="font-bold text-blue-800 mb-1">💡 Tips</p>
                <p>• Drag doors/windows along walls — 3D updates live!</p>
                <p>• Space+Drag or middle-click to pan</p>
                <p>• Scroll to zoom • Double-click to finish wall</p>
                <p>• Right-click for context menu</p>
              </div>

              {drawMode && (
                <div className="mx-3 mb-3 p-3 bg-blue-50 border border-blue-100 rounded-xl text-[10px] text-blue-700 leading-relaxed">
                  {drawMode === "DrawStraightWalls" ? (<><p className="font-bold mb-1">✏️ Drawing Walls</p><p>• Click to place first point</p><p>• Click again to extend wall</p><p>• Double-click to finish chain</p><p>• Esc to cancel</p></>)
                    : drawMode === "DrawArcWalls" ? (<><p className="font-bold mb-1">〜 Arc Walls</p><p>• Click 1: Start • Click 2: End • Click 3: Curve</p><p>• Double-click to finish</p></>)
                      : ["DrawRooms", "DrawRoomsR", "DrawRoomsL", "DrawRoomsT"].includes(drawMode) ? (<><p className="font-bold mb-1">🏠 Draw Room</p><p>• Click and drag to draw</p><p>• Esc to cancel</p></>)
                        : ["Patio", "Deck", "Garden", "Pool"].includes(drawMode) ? (<><p className="font-bold mb-1">🌿 Draw {drawMode}</p><p>• Click and drag to create area</p><p>• Esc to cancel</p></>)
                          : (<p>Click on canvas to place • Esc to cancel</p>)}
                </div>
              )}
            </div>
          )}
          {leftPanel === "Decorate" && (
            <div className="flex flex-col h-full overflow-y-auto">
              <div className="p-4 border-b border-gray-100">
                <h2 className="font-bold text-base text-gray-800">Decorate</h2>
                <p className="text-xs text-gray-500">Click to place realistic furniture</p>
              </div>
              <div className="p-3 grid grid-cols-2 gap-2">
                {[
                  { name: "Modern Sofa", type: "sofa", width: 72, height: 36, img: "https://images.unsplash.com/photo-1493663284031-b7e3aefcae8e?auto=format&fit=crop&w=300&q=80" },
                  { name: "Double Bed", type: "bed", width: 60, height: 80, img: "https://images.unsplash.com/photo-1505693314120-0d443867891c?auto=format&fit=crop&w=300&q=80" },
                  { name: "Dining Table", type: "table", width: 60, height: 40, img: "https://images.unsplash.com/photo-1530018607912-eff2daa1bac4?auto=format&fit=crop&w=300&q=80" },
                  { name: "Potted Plant", type: "plant", width: 24, height: 24, img: "https://images.unsplash.com/photo-1485955900006-10f4d324d411?auto=format&fit=crop&w=300&q=80" }
                ].map(f => (
                  <button key={f.name} onClick={() => { setDrawMode("PlaceFurniture"); setActiveFurniture({ id: "", type: f.type, image: f.img, width: f.width, height: f.height }); }} className="border border-gray-200 rounded-xl overflow-hidden hover:border-blue-400 hover:shadow-md transition-all flex flex-col group">
                    <div className="h-20 w-full overflow-hidden">
                      <img src={f.img} alt={f.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform" />
                    </div>
                    <div className="p-2 text-xs font-medium text-gray-700 bg-gray-50 group-hover:bg-blue-50 text-center">{f.name}</div>
                  </button>
                ))}
              </div>
            </div>
          )}
          {leftPanel === "AIDecor" && <div className="flex flex-col h-full overflow-y-auto p-4"><h2 className="font-bold text-base mb-3">AI Decor</h2>{["Modern Bedroom", "Nordic Living", "Industrial Loft", "Luxury Suite"].map(name => <div key={name} className="mb-3 rounded-xl overflow-hidden border border-gray-200 cursor-pointer hover:shadow-md"><div className="bg-gradient-to-br from-amber-100 to-amber-200 h-28 flex items-center justify-center text-4xl">🛋️</div><div className="p-2"><p className="text-xs font-medium">{name}</p></div></div>)}</div>}
          {leftPanel === "Customize" && <div className="flex flex-col h-full overflow-y-auto p-4"><h2 className="font-bold text-base mb-3">Customize</h2>{["Texture", "Molding", "Light Band", "Premium Texture"].map(t => <button key={t} className="w-full text-left px-3 py-2.5 border border-gray-200 rounded-lg hover:bg-gray-50 text-sm font-medium text-gray-700 mb-2">{t}</button>)}</div>}
          {leftPanel === "My" && <div className="flex flex-col h-full overflow-y-auto p-4"><h2 className="font-bold text-base mb-3">My</h2>{["Favorites", "Uploads", "AI Results", "History", "Unlocked"].map(item => <div key={item} className="py-1.5 px-2 rounded hover:bg-gray-100 cursor-pointer text-sm text-gray-600">{item}</div>)}</div>}
        </div>

        {/* ── Canvas Area ─────────────────────────────────────────────────────── */}
        <div className="flex-1 flex flex-col relative overflow-hidden">
          {(drawMode || spaceHeld) && (
            <div className="absolute top-3 left-1/2 -translate-x-1/2 z-10 bg-gray-800/90 text-white text-xs px-4 py-2 rounded-full shadow pointer-events-none flex items-center gap-2">
              <span className="w-2 h-2 bg-blue-400 rounded-full animate-pulse" />
              {spaceHeld ? "Pan mode — drag to move canvas"
                : drawMode === "DrawStraightWalls" ? (isDrawing ? "Click to place point • Double-click to finish • Esc to cancel" : "Click to start drawing • Esc to cancel")
                  : drawMode === "DrawArcWalls" ? (arcPhase === 0 ? "Click to set arc start" : arcPhase === 1 ? "Click to set arc end" : "Move to bend arc → Click to confirm")
                    : ["DrawRooms", "DrawRoomsR", "DrawRoomsL", "DrawRoomsT"].includes(drawMode) ? `Click & drag to draw ${drawMode === "DrawRoomsL" ? "L-shaped" : drawMode === "DrawRoomsT" ? "T-shaped" : "rectangular"} room`
                      : ["Patio", "Deck", "Garden", "Pool"].includes(drawMode) ? `Click & drag to draw ${drawMode} area`
                        : drawMode === "Stair" ? "Click to place stairs"
                          : ["SingleDoor", "DoubleDoor", "UnequalDoubleDoor", "SlidingDoor", "PocketDoor", "DoorOpening"].includes(drawMode) ? "Click on a wall to place door"
                            : ["Window", "FrenchWindow", "CornerBayWindow", "CornerWindow", "BayWindow", "ArcWindow"].includes(drawMode) ? "Click on a wall to place window"
                              : "Click to place • Esc to cancel"}
            </div>
          )}

          {liveDoorPos && !show3DFull && (
            <div className="absolute top-3 right-4 z-10 bg-amber-500 text-white text-xs px-3 py-1.5 rounded-lg shadow flex items-center gap-2 animate-pulse">
              🔄 3D updating live
            </div>
          )}

          {selectedElement && !drawMode && (
            <div className="absolute top-3 right-4 z-10 bg-white border border-gray-200 text-gray-600 text-xs px-3 py-1.5 rounded-lg shadow flex items-center gap-2">
              <span className="text-blue-500 font-medium">✓ Selected</span>
              <span className="text-gray-300">|</span>
              <button onClick={deleteSelected} className="text-red-500 hover:text-red-700 flex items-center gap-1 font-medium"><Icons.Delete /> Delete</button>
            </div>
          )}

          {/* 2D Canvas */}
          <div ref={canvasWrapperRef}
            className="flex-1 overflow-hidden relative"
            onMouseDown={handleCanvasMouseDown}
            onMouseMove={handleCanvasMouseMove}
            onMouseUp={handleCanvasMouseUp}
            onDoubleClick={handleCanvasDoubleClick}
            onContextMenu={handleCanvasRightClick}
            style={{ background: "#f0f0ec", display: viewMode === "2D" ? "block" : "none", cursor: canvasCursor }}>
            <svg width="100%" height="100%" style={{ position: "absolute", inset: 0 }}>
              <defs>
                <pattern id="smallGrid" width={gridStep} height={gridStep} patternUnits="userSpaceOnUse" x={canvasOffset.x % gridStep} y={canvasOffset.y % gridStep}>
                  <path d={`M ${gridStep} 0 L 0 0 0 ${gridStep}`} fill="none" stroke="#ddd" strokeWidth="0.5" />
                </pattern>
                <pattern id="grid" width={gridStep * 5} height={gridStep * 5} patternUnits="userSpaceOnUse" x={canvasOffset.x % (gridStep * 5)} y={canvasOffset.y % (gridStep * 5)}>
                  <rect width={gridStep * 5} height={gridStep * 5} fill="url(#smallGrid)" />
                  <path d={`M ${gridStep * 5} 0 L 0 0 0 ${gridStep * 5}`} fill="none" stroke="#ccc" strokeWidth="1" />
                </pattern>
                <radialGradient id="cameraGradient" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#10B981" stopOpacity="0.6" />
                  <stop offset="100%" stopColor="#10B981" stopOpacity="0" />
                </radialGradient>
              </defs>
              <rect width="100%" height="100%" fill="url(#grid)" />
              <g transform={`translate(${canvasOffset.x},${canvasOffset.y}) scale(${zoomScale})`}>
                <OutsideAreaRenderer areas={elements.outsideAreas} zoomScale={zoomScale} />
                <RoomFillsAndLabels walls={elements.walls} rooms={detectedRooms} selectedElement={selectedElement} onSelectRoom={() => { }} zoomScale={zoomScale} />
                <StairRenderer stairs={elements.stairs} selectedElement={selectedElement} zoomScale={zoomScale} />
                {elements.walls.map(renderWall)}
                {elements.doors.map(renderDoorWindow)}
                {renderDrawPreview()}
                {renderArcPreview()}
                {renderRoomPreview()}
                {renderOutsidePreview()}
                {elements.furnitures?.map(f => (
                  <g key={f.id} transform={`translate(${f.x},${f.y}) rotate(${f.rotation})`} cursor="move">
                    <rect x={-f.width / 2} y={-f.height / 2} width={f.width} height={f.height} fill="none" stroke="#2563EB" strokeWidth={1 / zoomScale} strokeDasharray="4 2" />
                    <image href={f.image} x={-f.width / 2} y={-f.height / 2} width={f.width} height={f.height} preserveAspectRatio="xMidYMid slice" opacity={0.9} />
                  </g>
                ))}
                {cameraPos && (
                  <g transform={`translate(${cameraPos.x},${cameraPos.y}) rotate(${cameraPos.angle})`}>
                    <path d="M 0 0 L 800 -400 A 800 800 0 0 1 800 400 Z" fill="url(#cameraGradient)" pointerEvents="none" />
                    <circle cx={0} cy={0} r={12 / zoomScale} fill="#10B981" stroke="white" strokeWidth={2 / zoomScale} />
                    <path d="M-4,-3 L4,0 L-4,3 Z" fill="white" transform={`scale(${1 / zoomScale})`} />
                  </g>
                )}
              </g>
              <g transform="translate(16,16)"><Icons.Compass /></g>
              <g transform={`translate(16,${canvasWrapperRef.current?.clientHeight ? canvasWrapperRef.current.clientHeight - 30 : 500})`}>
                <rect width={gridStep} height={6} fill="#888" rx={1} />
                <text x={gridStep / 2} y={-3} textAnchor="middle" fontSize={9} fill="#666">1 ft</text>
              </g>
              {spaceHeld && (
                <g transform={`translate(${canvasWrapperRef.current ? canvasWrapperRef.current.clientWidth / 2 : 400},${canvasWrapperRef.current ? canvasWrapperRef.current.clientHeight - 50 : 300})`}>
                  <rect x={-40} y={-12} width={80} height={22} rx={6} fill="#1D4ED8" fillOpacity={0.8} />
                  <text x={0} y={5} textAnchor="middle" fontSize={10} fill="white" fontFamily="sans-serif" fontWeight="600">PAN MODE</text>
                </g>
              )}
            </svg>

            {cameraPos && (
              <div style={{ position: "absolute", left: (cameraPos.x * zoomScale + canvasOffset.x) + 20, top: (cameraPos.y * zoomScale + canvasOffset.y) - 40 }} className="bg-emerald-600 text-white text-xs px-3 py-2 rounded-lg shadow-xl cursor-pointer hover:bg-emerald-700 flex items-center gap-1 font-bold z-20"
                onClick={(e) => {
                  e.stopPropagation();
                  setViewMode("3D");
                  setDrawMode(null);
                }}>
                <Icons.View /> Switch to 3D View
              </div>
            )}
          </div>

          {/* 3D View */}
          {viewMode === "3D" && (
            <div className="flex-1 relative overflow-hidden">
              <ThreeDCanvas walls={elements.walls} doors={elements.doors} wallHeight={wallHeight} roofs={elements.roofs} outsideAreas={elements.outsideAreas} isFullScreen />
              <div className="absolute top-3 left-1/2 -translate-x-1/2 bg-gray-800/80 text-white text-xs px-4 py-1.5 rounded-full pointer-events-none flex items-center gap-2">
                <Icons.Orbit /> Drag to orbit · Scroll to zoom · Alt+Drag to pan
              </div>
              <button onClick={() => setShow3DFull(true)} className="absolute top-3 right-3 bg-white/90 text-gray-700 text-xs px-3 py-1.5 rounded-lg shadow hover:bg-white border border-gray-200">⛶ Full Screen</button>
              {elements.walls.length >= 3 && (
                <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2">
                  <button onClick={() => addRoof("hip")} className="bg-amber-600 text-white text-xs px-3 py-1.5 rounded-lg hover:bg-amber-700">+ Hip Roof</button>
                  <button onClick={() => addRoof("gable")} className="bg-amber-700 text-white text-xs px-3 py-1.5 rounded-lg hover:bg-amber-800">+ Gable Roof</button>
                  {elements.roofs.length > 0 && <button onClick={() => setElements(prev => ({ ...prev, roofs: [] }))} className="bg-red-500 text-white text-xs px-3 py-1.5 rounded-lg hover:bg-red-600">Remove Roof</button>}
                </div>
              )}
            </div>
          )}

          {/* Bottom bar */}
          <div className="h-10 bg-white border-t border-gray-200 flex items-center px-3 gap-3 flex-shrink-0 z-10">
            <button className="flex items-center gap-1.5 text-xs text-gray-600 hover:text-gray-900 border border-gray-200 rounded px-2 py-1"><Icons.AddFloor /> Add Floor</button>
            <div className="flex items-center gap-1">
              {[1, 2].map(floor => (
                <button key={floor} onClick={() => setCurrentFloor(floor)} className={`text-xs px-3 py-1 rounded transition-all ${currentFloor === floor ? "bg-blue-500 text-white" : "text-gray-500 hover:bg-gray-100"}`}>2D {floor}</button>
              ))}
            </div>
            <div className="flex-1" />
            <span className="text-xs text-gray-400 hidden sm:block">
              {elements.walls.length} walls · {elements.doors.length} openings · {detectedRooms.length} rooms
              {elements.outsideAreas.length > 0 && ` · ${elements.outsideAreas.map(a => a.type).join(", ")}`}
              {elements.stairs.length > 0 && ` · ${elements.stairs.length} stairs`}
              {elements.roofs.length > 0 && ` · ${elements.roofs[0].type} roof`}
            </span>
            <button className={`p-1.5 rounded hover:bg-gray-100 ${lockWalls ? "text-blue-500" : "text-gray-400"}`} onClick={() => setLockWalls(l => !l)}><Icons.Lock /></button>
            <div className="flex items-center bg-gray-100 rounded-full p-0.5 gap-0.5">
              {(["2D", "3D"] as ViewMode[]).map(m => (
                <button key={m} onClick={() => setViewMode(m)} className={`text-xs px-3 py-1 rounded-full transition-all font-medium ${viewMode === m ? "bg-white shadow text-gray-800" : "text-gray-500 hover:text-gray-700"}`}>{m}</button>
              ))}
            </div>
            <button onClick={() => setZoom(z => Math.max(10, z - 10))} className="p-1 hover:bg-gray-100 rounded"><Icons.ZoomOut /></button>
            <div className="w-20"><Slider value={zoom} onChange={setZoom} min={10} max={200} /></div>
            <button onClick={() => setZoom(z => Math.min(200, z + 10))} className="p-1 hover:bg-gray-100 rounded"><Icons.ZoomIn /></button>
            <span className="text-[10px] text-gray-400 font-mono w-10 text-right">{Math.round(zoomScale * 100)}%</span>
          </div>
        </div>

        {/* ── Right Panel ──────────────────────────────────────────────────────── */}
        <div className="w-[220px] bg-white border-l border-gray-200 flex flex-col overflow-hidden flex-shrink-0 z-10">
          {showMinimap && (
            <div className="border-b border-gray-200 flex-shrink-0">
              <div className="flex items-center justify-between px-3 py-1.5 bg-gray-50 border-b border-gray-100">
                <button onClick={() => setShow3DFull(true)} className="text-xs font-medium px-2 py-0.5 rounded text-gray-600 hover:text-blue-600 hover:bg-blue-50 flex items-center gap-1">
                  <Icons.Camera /> 3D View ↗
                </button>
                <button onClick={() => setViewMode(viewMode === "2D" ? "3D" : "2D")} className="text-xs text-gray-500 hover:text-blue-600">{viewMode === "2D" ? "→ 3D" : "→ 2D"}</button>
              </div>
              <div className="bg-gray-200 relative" style={{ height: 138 }}>
                <ThreeDCanvas walls={elements.walls} doors={elements.doors} wallHeight={wallHeight} roofs={elements.roofs} outsideAreas={elements.outsideAreas} />
                <div className="absolute bottom-1 left-1 text-[8px] text-white/70 pointer-events-none">Drag to rotate</div>
              </div>
              <div className="flex items-center justify-between px-3 py-1.5 border-t border-gray-100">
                <span className="text-[10px] text-gray-400 flex items-center gap-1"><Icons.Orbit /> Orbital camera</span>
                <button onClick={() => setViewMode(viewMode === "2D" ? "3D" : "2D")} className="text-xs text-gray-500 hover:text-blue-500 flex items-center gap-1"><Icons.Toggle3D /> {viewMode === "2D" ? "3D" : "2D"}</button>
              </div>
            </div>
          )}

          <div className="flex-1 overflow-y-auto text-xs">
            {(rightPanel === "LayerSettings" || rightPanel === "WallSettings") && (
              <>
                <div className="flex items-center justify-between px-3 py-2.5 border-b border-gray-100">
                  <span className="font-semibold text-sm">{rightPanel === "WallSettings" && selWall ? "Wall Settings" : rightPanel === "WallSettings" && selOutside ? "Outside Area Settings" : "Layer Settings"}</span>
                  <button className="p-0.5 rounded hover:bg-gray-100"><Icons.Maximize /></button>
                </div>
                {selWall && rightPanel === "WallSettings" ? (
                  <div className="px-3 py-3 space-y-3">
                    <div className="flex items-center justify-between"><span className="text-gray-500">Length</span><span className="font-mono font-bold text-blue-600">{pxToFeetInches(Math.sqrt((selWall.x2 - selWall.x1) ** 2 + (selWall.y2 - selWall.y1) ** 2))}</span></div>
                    {selWall.isArc && <div className="text-[10px] text-amber-700 bg-amber-50 p-2 rounded-lg">〜 Arc wall — drag the orange ● handle to reshape</div>}
                    <div><div className="flex items-center justify-between mb-1.5"><span className="text-gray-500">Wall Height</span><span className="font-mono">{Math.floor(wallHeight / 12)}' {wallHeight % 12}"</span></div><Slider value={wallHeight} onChange={setWallHeight} min={60} max={180} step={6} /></div>
                    <div><div className="flex items-center justify-between mb-1.5"><span className="text-gray-500">Thickness</span><span className="font-mono">{wallThickness}" in</span></div><Slider value={wallThickness} onChange={v => { setWallThickness(v); setElements(prev => ({ ...prev, walls: prev.walls.map(w => w.id === selWall.id ? { ...w, thickness: v } : w) })); }} min={4} max={24} step={1} /></div>
                    <div className="flex gap-2 pt-1">
                      <button onClick={() => { setSelectedElement(null); setRightPanel("LayerSettings"); }} className="flex-1 border border-gray-200 text-gray-600 rounded-lg py-1.5 text-xs hover:bg-gray-50">Deselect</button>
                      <button onClick={deleteSelected} className="flex-1 border border-red-300 text-red-500 hover:bg-red-50 rounded-lg py-1.5 text-xs font-medium">🗑 Delete</button>
                    </div>
                  </div>
                ) : selOutside ? (
                  <div className="px-3 py-3 space-y-3">
                    <div className="flex items-center justify-between"><span className="text-gray-500 font-medium">Area Type</span><span className="text-blue-600 font-bold text-[10px]">{selOutside.type}</span></div>
                    <div><span className="text-gray-500">Size</span><span className="font-mono ml-2">{pxToFeetInches(selOutside.width)} × {pxToFeetInches(selOutside.height)}</span></div>
                    <div className="flex gap-2">
                      <button onClick={() => {
                        const types: OutsideArea["type"][] = ["lawn", "patio", "deck", "garden", "pool"];
                        const currentIdx = types.indexOf(selOutside.type);
                        const newType = types[(currentIdx + 1) % types.length];
                        setElements(prev => ({ ...prev, outsideAreas: prev.outsideAreas.map(a => a.id === selOutside.id ? { ...a, type: newType } : a) }));
                      }} className="flex-1 border border-gray-200 text-gray-600 rounded-lg py-1.5 text-xs hover:bg-gray-50">Change Type</button>
                      <button onClick={deleteSelected} className="flex-1 border border-red-300 text-red-500 hover:bg-red-50 rounded-lg py-1.5 text-xs font-medium">🗑 Delete</button>
                    </div>
                  </div>
                ) : selStair ? (
                  <div className="px-3 py-3 space-y-3">
                    <div className="flex items-center justify-between"><span className="text-gray-500 font-medium">Stair</span><span className="text-blue-600 font-bold text-[10px]">Selected</span></div>
                    <div><div className="flex items-center justify-between mb-1"><span className="text-gray-500">Width</span><span className="font-mono">{pxToFeetInches(selStair.width)}</span></div><Slider value={selStair.width} onChange={v => setElements(prev => ({ ...prev, stairs: prev.stairs.map(s => s.id === selStair.id ? { ...s, width: v } : s) }))} min={40} max={200} /></div>
                    <div><div className="flex items-center justify-between mb-1"><span className="text-gray-500">Steps</span><span className="font-mono">{selStair.steps}</span></div><Slider value={selStair.steps} onChange={v => setElements(prev => ({ ...prev, stairs: prev.stairs.map(s => s.id === selStair.id ? { ...s, steps: v } : s) }))} min={3} max={20} step={1} /></div>
                    <button onClick={deleteSelected} className="w-full border border-red-300 text-red-500 hover:bg-red-50 rounded-lg py-2 font-medium">🗑 Delete Stair</button>
                  </div>
                ) : (
                  <div className="px-3 py-3 space-y-3">
                    <div className="flex items-center justify-between border-b border-gray-100 pb-3"><span className="font-semibold text-gray-700">Basic Parameters</span><Icons.ChevronUp /></div>
                    {[{ label: "Walls", val: elements.walls.length, col: "text-gray-700" }, { label: "Openings", val: elements.doors.length, col: "text-gray-700" }, { label: "Rooms", val: detectedRooms.length, col: "text-gray-700" }, { label: "Outside Areas", val: elements.outsideAreas.length, col: "text-green-700" }].map(r => (
                      <div key={r.label} className="flex items-center justify-between text-gray-500 text-[11px]"><span>{r.label}</span><span className={`font-mono font-bold ${r.col}`}>{r.val}</span></div>
                    ))}
                    <div className="border-t border-gray-100 pt-3">
                      <div className="flex items-center justify-between mb-2"><span className="font-semibold text-gray-700">Wall Settings</span><Icons.ChevronUp /></div>
                      <div className="flex items-center justify-between mb-2.5"><span className="text-gray-500">Lock Walls</span><Toggle checked={lockWalls} onChange={setLockWalls} /></div>
                      <div className="mb-1.5"><div className="flex items-center justify-between mb-1"><span className="text-gray-500">Wall Height</span><span className="font-mono">{Math.floor(wallHeight / 12)}' {wallHeight % 12}"</span></div><Slider value={wallHeight} onChange={setWallHeight} min={60} max={180} step={6} /></div>
                      <div><div className="flex items-center justify-between mb-1"><span className="text-gray-500">Wall Thickness</span><span className="font-mono">{wallThickness}"</span></div><Slider value={wallThickness} onChange={setWallThickness} min={4} max={24} step={1} /></div>
                    </div>
                    {elements.walls.length >= 3 && (
                      <div className="border-t border-gray-100 pt-3">
                        <div className="flex items-center justify-between mb-2"><span className="font-semibold text-gray-700">Roof</span>{elements.roofs.length > 0 && <span className="text-[10px] text-green-600">✓ {elements.roofs[0].type}</span>}</div>
                        <div className="flex gap-1.5">
                          <button onClick={() => addRoof("hip")} className="flex-1 bg-amber-100 hover:bg-amber-200 text-amber-800 text-[10px] py-1.5 rounded font-medium">Hip</button>
                          <button onClick={() => addRoof("gable")} className="flex-1 bg-amber-100 hover:bg-amber-200 text-amber-800 text-[10px] py-1.5 rounded font-medium">Gable</button>
                          {elements.roofs.length > 0 && <button onClick={() => setElements(prev => ({ ...prev, roofs: [] }))} className="px-1.5 bg-red-50 hover:bg-red-100 text-red-400 text-[10px] py-1.5 rounded">✕</button>}
                        </div>
                      </div>
                    )}
                    {(elements.walls.length > 0 || elements.doors.length > 0 || elements.outsideAreas.length > 0 || elements.stairs.length > 0) && (
                      <button onClick={handleClear} className="w-full border border-red-200 text-red-400 hover:bg-red-50 rounded-lg py-2 font-medium mt-2">Delete All</button>
                    )}
                  </div>
                )}
              </>
            )}

            {rightPanel === "DrawWalls" && (
              <div className="px-3 py-3 space-y-4">
                <div className="flex items-center justify-between"><span className="font-semibold text-sm">{drawMode === "DrawArcWalls" ? "Arc Walls" : "Draw Walls"}</span><Icons.ChevronUp /></div>
                <div><span className="text-gray-500 font-medium">Options</span>
                  <div className="mt-2 space-y-2">
                    <div className="flex items-center justify-between"><span className="text-gray-600">Ortho Mode</span><Toggle checked={ortho} onChange={setOrtho} /></div>
                    <div className="flex items-center justify-between mb-1"><span className="text-gray-600">Height</span><span className="font-mono">{Math.floor(wallHeight / 12)}' {wallHeight % 12}"</span></div>
                    <Slider value={wallHeight} onChange={setWallHeight} min={60} max={180} step={6} />
                    <div className="flex items-center justify-between mt-2 mb-1"><span className="text-gray-600">Thickness</span><span className="font-mono">{wallThickness}"</span></div>
                    <Slider value={wallThickness} onChange={setWallThickness} min={4} max={24} step={1} />
                  </div>
                </div>
                <button onClick={() => { setIsDrawing(false); setDrawStart(null); setDrawCurrent(null); setDrawMode(null); setIsDrawingRoom(false); setRoomStart(null); setRoomCurrent(null); setIsDrawingOutside(false); setOutsideStart(null); setOutsideCurrent(null); setArcPhase(0); setArcStart(null); setArcEnd(null); setArcControl(null); }} className="w-full border border-gray-200 text-gray-600 hover:bg-gray-50 rounded-lg py-2 font-medium">✓ Done Drawing</button>
              </div>
            )}

            {rightPanel === "SingleDoor" && selDoor && (
              <div className="px-3 py-3 space-y-4">
                <div className="flex items-center justify-between"><span className="font-semibold text-sm">{selDoor.type === "doubleDoor" ? "Double Door" : selDoor.type === "slidingDoor" ? "Sliding Door" : selDoor.type === "doorOpening" ? "Door Opening" : "Single Door"}</span><Icons.ChevronUp /></div>
                <div className="text-[10px] text-blue-600 bg-blue-50 p-2 rounded-lg">💡 Drag door along wall — 3D updates in real-time!</div>
                <div><span className="text-gray-500 font-medium">Size</span>
                  <div className="mt-2 space-y-2">
                    <div className="flex items-center justify-between mb-1"><span className="text-gray-600">Width</span><span className="font-mono">{Math.round(selDoor.width)}"</span></div>
                    <Slider value={selDoor.width} onChange={v => setElements(prev => ({ ...prev, doors: prev.doors.map(d => d.id === selDoor.id ? { ...d, width: v } : d) }))} min={18} max={96} />
                    <div className="flex items-center justify-between mb-1"><span className="text-gray-600">Position</span><span className="font-mono">{Math.round((selDoor.tOnWall ?? 0.5) * 100)}%</span></div>
                    <Slider value={(selDoor.tOnWall ?? 0.5) * 100} onChange={v => setElements(prev => ({ ...prev, doors: prev.doors.map(d => d.id === selDoor.id ? { ...d, tOnWall: Math.max(0.05, Math.min(0.95, v / 100)) } : d) }))} min={5} max={95} />
                  </div>
                </div>
                <button onClick={deleteSelected} className="w-full border border-red-300 text-red-500 hover:bg-red-50 rounded-lg py-2 font-medium">🗑 Delete</button>
              </div>
            )}

            {rightPanel === "NormalWindow" && selDoor && (
              <div className="px-3 py-3 space-y-4">
                <div className="flex items-center justify-between"><span className="font-semibold text-sm">{selDoor.type === "frenchWindow" ? "French Window" : selDoor.type === "arcWindow" ? "Arc Window" : selDoor.type === "bayWindow" ? "Bay Window" : "Window"}</span><Icons.ChevronUp /></div>
                <div className="text-[10px] text-blue-600 bg-blue-50 p-2 rounded-lg">💡 Drag window along wall — 3D updates live!</div>
                <div>
                  <div className="flex items-center justify-between mb-1"><span className="text-gray-600">Width</span><span className="font-mono">{Math.round(selDoor.width)}"</span></div>
                  <Slider value={selDoor.width} onChange={v => setElements(prev => ({ ...prev, doors: prev.doors.map(d => d.id === selDoor.id ? { ...d, width: v } : d) }))} min={18} max={96} />
                  <div className="flex items-center justify-between mt-2 mb-1"><span className="text-gray-600">Position</span><span className="font-mono">{Math.round((selDoor.tOnWall ?? 0.5) * 100)}%</span></div>
                  <Slider value={(selDoor.tOnWall ?? 0.5) * 100} onChange={v => setElements(prev => ({ ...prev, doors: prev.doors.map(d => d.id === selDoor.id ? { ...d, tOnWall: Math.max(0.05, Math.min(0.95, v / 100)) } : d) }))} min={5} max={95} />
                </div>
                <button onClick={deleteSelected} className="w-full border border-red-300 text-red-500 hover:bg-red-50 rounded-lg py-2 font-medium">🗑 Delete</button>
              </div>
            )}
          </div>
          <div className="border-t border-gray-200 px-3 py-1.5 flex-shrink-0">
            <button onClick={() => setShowMinimap(!showMinimap)} className="text-xs text-gray-400 hover:text-gray-600">{showMinimap ? "▲ Collapse 3D preview" : "▼ Show 3D preview"}</button>
          </div>
        </div>
      </div>

      {/* Floating elements */}
      <div className="fixed bottom-16 z-20" style={{ left: "calc(64px + 270px + 16px)" }}>
        <div className="bg-white border border-gray-200 rounded-lg px-3 py-1.5 text-xs font-medium text-gray-600 shadow">1 Free Trial</div>
      </div>
      <button className="fixed bottom-6 right-6 w-12 h-12 bg-blue-500 rounded-full text-white flex items-center justify-center shadow-lg hover:bg-blue-600 z-30 text-xl">💬</button>
      <div className="fixed bottom-6 left-16 z-20">
        <button className="flex items-center gap-1.5 bg-yellow-400 text-yellow-900 text-xs font-bold px-3 py-1.5 rounded-full shadow-md hover:bg-yellow-300">⭐ Ready to unlock all premium models?</button>
      </div>
      <div className="fixed bottom-16 right-20 z-10 text-[9px] text-gray-300 text-right pointer-events-none leading-relaxed">
        <div>W=Walls · A=Arc · R=Room · D=Door · Esc=Cancel</div>
        <div>Ctrl+Z=Undo · Del=Delete · Space+Drag=Pan</div>
      </div>
    </div>
  );
}