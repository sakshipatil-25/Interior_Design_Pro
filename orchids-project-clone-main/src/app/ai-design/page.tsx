
"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useSession } from "@/lib/auth-client";
import {
  ArrowLeft,
  ArrowRight,
  BoxSelect,
  Building2,
  Calendar,
  Check,
  ChevronDown,
  ChevronsLeftRight,
  ChevronUp,
  Copy,
  CornerUpLeft,
  CornerUpRight,
  Cpu,
  Download,
  Eraser,
  ExternalLink,
  Eye,
  EyeOff,
  FlipHorizontal,
  FlipVertical,
  Grid,
  Hand,
  Heart,
  History,
  Home,
  ImageIcon,
  Info,
  Layers,
  LayoutGrid,
  Lightbulb,
  Loader2,
  Lock,
  Maximize2,
  MousePointer2,
  Move,
  Move3d,
  Paintbrush,
  Palette,
  Pencil,
  Plus,
  RefreshCw,
  Replace,
  RotateCcw,
  RotateCw,
  Scan,
  Search,
  ShoppingCart,
  Sliders,
  Sofa,
  Sparkles,
  Trash2,
  Unlock,
  Upload,
  Wand2,
  X,
  ZoomIn,
  ZoomOut
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import Image from "next/image";

type SpaceCategory = "residential" | "commercial" | "event";
type LeftTab = "creative-render" | "realistic-render" | "style-transfer" | "empty-room" | "auto-furnish" | "auto-edit";
type CanvasTool = "select" | "draw" | "erase" | "pan";
type TopBarTab = "generate" | "remove-replace" | "collage";

// ─── Enhanced Furniture Editor Types ──────────────────────────────────────────
interface FurnitureItem {
  id: string;
  label: string;
  x: number;
  y: number;
  width: number;
  height: number;
  hue: number;
  brightness: number;
  saturation: number;
  contrast: number;
  sepia: number;
  colorOverlay: string;
  overlayOpacity: number;
  style: string;
  visible: boolean;
  locked: boolean;
  zIndex: number;
  rotation: number;
  flipH: boolean;
  flipV: boolean;
}

interface DragState {
  active: boolean;
  itemId: string | null;
  mode: "move" | "resize-br" | "resize-bl" | "resize-tr" | "resize-tl" | "rotate" | "draw-new";
  startMouseX: number;
  startMouseY: number;
  startItemX: number;
  startItemY: number;
  startItemW: number;
  startItemH: number;
  offsetX: number;
  offsetY: number;
}

// ─── NEW: Interactive Selection Types ─────────────────────────────────────────
interface DetectedSegment {
  id: string;
  label: string;
  emoji: string;
  x: number;
  y: number;
  width: number;
  height: number;
  color: string; // highlight color for hover
  confidence: number;
}

// Simulated SAM-like segmentation results for common furniture
const SIMULATED_SEGMENTS: Omit<DetectedSegment, "id">[] = [
  { label: "Bed", emoji: "🛏️", x: 12, y: 22, width: 58, height: 52, color: "#6366f1", confidence: 0.94 },
  { label: "Sofa", emoji: "🛋️", x: 18, y: 38, width: 56, height: 38, color: "#8b5cf6", confidence: 0.91 },
  { label: "Dining Table", emoji: "🍽️", x: 22, y: 20, width: 52, height: 45, color: "#0ea5e9", confidence: 0.89 },
  { label: "Chair", emoji: "🪑", x: 62, y: 48, width: 22, height: 32, color: "#10b981", confidence: 0.87 },
  { label: "Wardrobe", emoji: "🚪", x: 3, y: 8, width: 22, height: 65, color: "#f59e0b", confidence: 0.85 },
  { label: "Curtains", emoji: "🪟", x: 0, y: 0, width: 16, height: 82, color: "#ec4899", confidence: 0.88 },
  { label: "Lamp", emoji: "💡", x: 8, y: 18, width: 12, height: 35, color: "#f97316", confidence: 0.82 },
  { label: "Coffee Table", emoji: "☕", x: 33, y: 55, width: 32, height: 22, color: "#14b8a6", confidence: 0.86 },
  { label: "Rug", emoji: "🟫", x: 20, y: 58, width: 55, height: 30, color: "#84cc16", confidence: 0.78 },
  { label: "Wall Art", emoji: "🖼️", x: 30, y: 5, width: 35, height: 25, color: "#f43f5e", confidence: 0.81 },
];

const AUTO_DETECT_FURNITURE_PROMPTS = [
  { label: "Bed", emoji: "🛏️", defaultX: 25, defaultY: 30, defaultW: 50, defaultH: 40 },
  { label: "Sofa", emoji: "🛋️", defaultX: 20, defaultY: 40, defaultW: 55, defaultH: 35 },
  { label: "Dining Table", emoji: "🍽️", defaultX: 25, defaultY: 25, defaultW: 50, defaultH: 40 },
  { label: "Chair", emoji: "🪑", defaultX: 60, defaultY: 50, defaultW: 20, defaultH: 30 },
  { label: "Wardrobe", emoji: "🚪", defaultX: 5, defaultY: 10, defaultW: 25, defaultH: 60 },
  { label: "Curtains", emoji: "🪟", defaultX: 0, defaultY: 0, defaultW: 20, defaultH: 80 },
  { label: "Lamp", emoji: "💡", defaultX: 10, defaultY: 20, defaultW: 10, defaultH: 30 },
  { label: "Coffee Table", emoji: "☕", defaultX: 35, defaultY: 55, defaultW: 30, defaultH: 20 },
];

const FURNITURE_STYLES = [
  { id: "modern", name: "Modern", emoji: "🪑", description: "Clean lines, neutral tones" },
  { id: "rustic", name: "Rustic", emoji: "🪵", description: "Warm wood, natural textures" },
  { id: "minimalist", name: "Minimalist", emoji: "⬜", description: "Less is more, bare essentials" },
  { id: "industrial", name: "Industrial", emoji: "⚙️", description: "Metal, raw, urban feel" },
  { id: "scandinavian", name: "Scandi", emoji: "🏔️", description: "Light wood, functional design" },
  { id: "mid-century", name: "Mid-Century", emoji: "🕰️", description: "Retro curves, bold colours" },
  { id: "bohemian", name: "Bohemian", emoji: "🌿", description: "Eclectic, layered, vibrant" },
  { id: "art-deco", name: "Art Deco", emoji: "✨", description: "Geometric luxury, gilded" },
];

const FURNITURE_COLOR_PRESETS = [
  { name: "Natural Wood", hex: "#8B5E3C", hue: 0, saturation: 1.0, brightness: 1.0, sepia: 0.3, contrast: 1.0 },
  { name: "Ivory White", hex: "#F5F0E8", hue: 0, saturation: 0.2, brightness: 1.6, sepia: 0.1, contrast: 0.9 },
  { name: "Charcoal", hex: "#2C3E50", hue: 210, saturation: 0.4, brightness: 0.5, sepia: 0, contrast: 1.1 },
  { name: "Sage Green", hex: "#7D9B76", hue: 120, saturation: 0.6, brightness: 0.9, sepia: 0.1, contrast: 1.0 },
  { name: "Cobalt Blue", hex: "#2980B9", hue: 210, saturation: 1.5, brightness: 0.85, sepia: 0, contrast: 1.1 },
  { name: "Deep Plum", hex: "#6C3483", hue: 280, saturation: 1.2, brightness: 0.7, sepia: 0, contrast: 1.1 },
  { name: "Crimson", hex: "#C0392B", hue: 0, saturation: 1.5, brightness: 0.8, sepia: 0, contrast: 1.1 },
  { name: "Amber", hex: "#D4AC0D", hue: 45, saturation: 1.4, brightness: 1.0, sepia: 0.2, contrast: 1.0 },
  { name: "Teal", hex: "#1ABC9C", hue: 165, saturation: 1.3, brightness: 0.9, sepia: 0, contrast: 1.0 },
  { name: "Pearl", hex: "#FDFEFE", hue: 0, saturation: 0.1, brightness: 1.8, sepia: 0.05, contrast: 0.85 },
  { name: "Slate", hex: "#5D6D7E", hue: 210, saturation: 0.5, brightness: 0.75, sepia: 0, contrast: 1.0 },
  { name: "Rust Orange", hex: "#CA6F1E", hue: 25, saturation: 1.3, brightness: 0.9, sepia: 0.2, contrast: 1.0 },
  { name: "Forest Dark", hex: "#1E8449", hue: 140, saturation: 1.2, brightness: 0.7, sepia: 0, contrast: 1.1 },
  { name: "Blush Pink", hex: "#F1948A", hue: 5, saturation: 0.8, brightness: 1.2, sepia: 0.1, contrast: 0.95 },
  { name: "Navy", hex: "#1A3A5C", hue: 215, saturation: 1.0, brightness: 0.55, sepia: 0, contrast: 1.2 },
  { name: "Gold", hex: "#C9A227", hue: 42, saturation: 1.2, brightness: 1.05, sepia: 0.3, contrast: 1.0 },
];

// ─── Original data ────────────────────────────────────────────────────────────
const residentialSpaces = [
  "Bedroom", "Master Bedroom", "Guest Bedroom", "Kids Bedroom", "Teen Bedroom", "Nursery",
  "Formal Living Room", "Family Room", "Sunroom", "Den / Lounge", "Home Theater",
  "Dining Room", "Breakfast Nook", "Open Concept Living + Dining",
  "Kitchen", "Open-Concept Kitchen + Living Room", "Butler's Pantry",
  "Home Office", "Creative Studio", "Library / Reading Room", "Music Room",
  "Walk-in Closet", "Dressing Room", "Laundry Room", "Mudroom", "Garage Workshop",
  "Home Gym", "Yoga Room", "Game Room", "Bar / Wine Cellar",
  "Outdoor Patio", "Balcony Lounge", "Rooftop Terrace",
  "Bathroom", "Luxury Master Bath", "Powder Room",
  "Hallway / Corridor", "Foyer / Entryway", "Secret Room / Hidden Space",
  "Living Room", "Working Room", "Bed And Living Room", "Living And Dining Room",
  "Dining And Kitchen", "Kids Room", "Living Dining", "Small Kitchen", "Toilet",
  "Small Living Room", "Walk In Closet", "Patio", "Gaming Room", "Small Garden",
  "Balcony", "Theatre Room", "Garage", "Dining Desk", "Relaxing Room",
  "Living Corner", "Pet Room", "Roof Top", "Empty Room", "Sun Room", "Mud Room",
];

const commercialSpaces = [
  "Cafe", "Office", "Barber Shop", "Spa", "Meeting Room", "Nail Salon", "Resort",
  "Restaurant", "Cloth Shop", "Waiting Area", "Coffee Shop", "Fine Dining Restaurant",
  "Small Dining Restaurant", "Fast Food", "Tailor Shop", "Coin Laundry Shop",
  "Drink Bar", "Snack Bar", "Foodcourt", "Small Boutique Hotel", "Hostel",
  "Gift Shop", "Souvenir Shop", "Convenience Store", "Kid Park", "Hotel Reception",
  "Hotel Standard Single Room", "Hotel Standard Double Room", "Hotel Deluxe Single Room",
  "Hotel Deluxe Double Room", "Hotel Joining Room", "Hotel Suite Room",
  "Hotel Apartment Style Room", "Hotel Superior Room", "Dorm Room", "Bar",
  "Open Space Bar", "Mix Used Room", "Jewelry Shop", "Gym Class", "Classroom",
  "Reception Concierge", "Gallery", "Exhibition Space", "Wedding", "Event Backdrop",
];

const eventSpaces = [
  "Wedding Indoor", "Wedding Outdoor", "Party Indoor", "Party Outdoor",
  "Pool Party", "Workshop", "Seminar", "Conference", "Symposium",
];

const exteriorSpaces = [
  "House Front", "Garden", "Backyard", "Swimming Pool", "Driveway", "Porch",
  "Deck", "Terrace", "Courtyard", "Landscape", "Facade", "Building Exterior",
  "Villa Exterior", "Modern Home Exterior", "Traditional Home Exterior",
  "Apartment Building", "Commercial Building", "Retail Storefront",
];

const designStyles = [
  { id: "floral", name: "Floral Style", image: "https://images.unsplash.com/photo-1490750967868-88aa4486c946?w=150&h=150&fit=crop" },
  { id: "rustic-chic", name: "Rustic Chic", image: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=150&h=150&fit=crop" },
  { id: "bohemian-bliss", name: "Bohemian Bliss", image: "https://images.unsplash.com/photo-1617806118233-18e1de247200?w=150&h=150&fit=crop" },
  { id: "glamorous", name: "Glamorous Extravaganza", image: "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=150&h=150&fit=crop" },
  { id: "vintage-romance", name: "Vintage Romance", image: "https://images.unsplash.com/photo-1505691938895-1758d7feb511?w=150&h=150&fit=crop" },
  { id: "cultural-fusion", name: "Cultural Fusion", image: "https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?w=150&h=150&fit=crop" },
  { id: "whimsical", name: "Whimsical Wonderland", image: "https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?w=150&h=150&fit=crop" },
  { id: "modern-minimalism", name: "Modern Minimalism", image: "https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?w=150&h=150&fit=crop" },
  { id: "scandinavian", name: "Scandinavian", image: "https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=150&h=150&fit=crop" },
  { id: "industrial", name: "Industrial", image: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=150&h=150&fit=crop" },
  { id: "mid-century", name: "Mid-Century Modern", image: "https://images.unsplash.com/photo-1545128485-c400e7702796?w=150&h=150&fit=crop" },
  { id: "coastal", name: "Coastal", image: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=150&h=150&fit=crop" },
  { id: "farmhouse", name: "Farmhouse", image: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=150&h=150&fit=crop" },
  { id: "art-deco", name: "Art Deco", image: "https://images.unsplash.com/photo-1534796636912-3b95b3ab5986?w=150&h=150&fit=crop" },
  { id: "japandi", name: "Japandi", image: "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=150&h=150&fit=crop" },
  { id: "mediterranean", name: "Mediterranean", image: "https://images.unsplash.com/photo-1518893494013-4f6f72f4d06c?w=150&h=150&fit=crop" },
  { id: "tropical", name: "Tropical", image: "https://images.unsplash.com/photo-1519046904884-53103b34b206?w=150&h=150&fit=crop" },
  { id: "traditional", name: "Traditional", image: "https://images.unsplash.com/photo-1600607687644-c7531e489ece?w=150&h=150&fit=crop" },
  { id: "contemporary", name: "Contemporary", image: "https://images.unsplash.com/photo-1513506003901-1e6a229e2d15?w=150&h=150&fit=crop" },
  { id: "eclectic", name: "Eclectic", image: "https://images.unsplash.com/photo-1513161455079-7dc1de15ef3e?w=150&h=150&fit=crop" },
];

const lightingOptions = [
  { id: "none", name: "None", icon: "☀️" },
  { id: "daylight", name: "Daylight", icon: "🌅" },
  { id: "golden-hour", name: "Golden Hour", icon: "🌇" },
  { id: "ambient-evening", name: "Ambient Evening", icon: "🌆" },
  { id: "cool-white", name: "Cool White Office", icon: "💡" },
  { id: "warm-cozy", name: "Warm Cozy Home", icon: "🔥" },
  { id: "spotlight", name: "Directional Spotlight", icon: "🔦" },
  { id: "cove-light", name: "Cove Light", icon: "✨" },
  { id: "wall-washer", name: "Wall Washer", icon: "🌙" },
  { id: "indirect", name: "Indirect Uplight", icon: "💫" },
];

const colorPalettes = [
  { id: "none", name: "None", colors: [] },
  { id: "warm-earth", name: "Warm Earth", colors: ["#8B7355", "#C4A35A", "#5C4033", "#D4A373", "#E8DCC4"] },
  { id: "cool-ocean", name: "Cool Ocean", colors: ["#2E4A62", "#87CEEB", "#4A90A4", "#5F9EA0", "#B8D4E3"] },
  { id: "forest-green", name: "Forest Green", colors: ["#2D5A27", "#4A7C59", "#8FBC8F", "#228B22", "#90EE90"] },
  { id: "sunset-glow", name: "Sunset Glow", colors: ["#FF6B35", "#F7931E", "#FFB74D", "#FF8C00", "#FFD700"] },
  { id: "monochrome", name: "Monochrome", colors: ["#1A1A1A", "#4A4A4A", "#7A7A7A", "#AAAAAA", "#DADADA"] },
  { id: "pastel-dream", name: "Pastel Dream", colors: ["#FFB6C1", "#E6E6FA", "#B0E0E6", "#98FB98", "#FFDAB9"] },
  { id: "rustic-brown", name: "Rustic Brown", colors: ["#8B4513", "#A0522D", "#CD853F", "#DEB887", "#F5DEB3"] },
  { id: "modern-gray", name: "Modern Gray", colors: ["#2F4F4F", "#708090", "#A9A9A9", "#C0C0C0", "#DCDCDC"] },
  { id: "vibrant-pop", name: "Vibrant Pop", colors: ["#FF1493", "#00CED1", "#FFD700", "#32CD32", "#9400D3"] },
  { id: "nordic-white", name: "Nordic White", colors: ["#F5F5F5", "#E8E8E8", "#D3D3D3", "#BEBEBE", "#A9A9A9"] },
];

interface GeneratedImage {
  url: string;
  style: string;
}

interface RenderProgress {
  index: number;
  progress: number;
}

interface DrawingPath {
  points: { x: number; y: number }[];
  color: string;
  size: number;
  tool: "draw" | "erase";
}

interface RecommendedProduct {
  id: string;
  name: string;
  imageUrl: string;
  price: number;
  category: string;
}

// ─── NEW: Interactive Image Selector Component ────────────────────────────────
function InteractiveImageSelector({
  imageUrl,
  onOpenFullEditor,
  selectedSpace,
  router,
}: {
  imageUrl: string;
  onOpenFullEditor: (items: FurnitureItem[]) => void;
  selectedSpace: string;
  router: any;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isAnalysing, setIsAnalysing] = useState(false);
  const [segments, setSegments] = useState<DetectedSegment[]>([]);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [analysed, setAnalysed] = useState(false);

  const [segmentColors, setSegmentColors] = useState<
    Record<string, { hue: number; brightness: number; saturation: number; sepia: number; contrast: number }>
  >({});

  const selectedSeg = segments.find(s => s.id === selectedId) ?? null;
  const selectedColor = selectedId ? segmentColors[selectedId] ?? { hue: 0, brightness: 1, saturation: 1, sepia: 0, contrast: 1 } : null;

  const handleAnalyse = async () => {
    setIsAnalysing(true);
    setSelectedId(null);
    toast.info("🧠 Analysing furniture layout…");
    await new Promise(r => setTimeout(r, 2200));

    const shuffled = [...SIMULATED_SEGMENTS].sort(() => Math.random() - 0.5).slice(0, 5 + Math.floor(Math.random() * 2));
    const withIds: DetectedSegment[] = shuffled.map((s, i) => ({ ...s, id: `seg-${Date.now()}-${i}` }));
    setSegments(withIds);
    setAnalysed(true);
    setIsAnalysing(false);
    toast.success(`✅ Found ${withIds.length} furniture items — click any to recolor!`);
  };

  const updateSegColor = (patch: Partial<typeof selectedColor>) => {
    if (!selectedId) return;
    setSegmentColors(prev => ({
      ...prev,
      [selectedId]: { ...(prev[selectedId] ?? { hue: 0, brightness: 1, saturation: 1, sepia: 0, contrast: 1 }), ...patch },
    }));
  };

  const buildFurnitureItems = (): FurnitureItem[] =>
    segments.map((seg, i) => {
      const c = segmentColors[seg.id] ?? { hue: 0, brightness: 1, saturation: 1, sepia: 0, contrast: 1 };
      return {
        id: seg.id,
        label: seg.label,
        x: seg.x, y: seg.y,
        width: seg.width, height: seg.height,
        hue: c.hue, brightness: c.brightness, saturation: c.saturation,
        contrast: c.contrast, sepia: c.sepia,
        colorOverlay: "#8B5E3C", overlayOpacity: 0,
        style: "modern", visible: true, locked: false,
        zIndex: i + 1, rotation: 0, flipH: false, flipV: false,
      };
    });

  return (
    <div className="flex flex-col h-full">
      <div ref={containerRef} className="relative flex-1 rounded-t-xl overflow-hidden bg-black select-none" style={{ minHeight: 0 }}>
        <Image src={imageUrl} alt="Generated Design" fill className="object-contain pointer-events-none" unoptimized />

        {segments.filter(s => s.visible !== false).map(seg => {
          const isHovered = hoveredId === seg.id;
          const isSelected = selectedId === seg.id;
          return (
            <div
              key={seg.id}
              className="absolute cursor-pointer transition-all duration-150"
              style={{
                left: `${seg.x}%`, top: `${seg.y}%`,
                width: `${seg.width}%`, height: `${seg.height}%`,
                outline: isSelected ? `3px solid ${seg.color}` : isHovered ? `2px solid ${seg.color}88` : "none",
                outlineOffset: isSelected ? "2px" : "0px",
                boxShadow: isSelected ? `0 0 0 4px ${seg.color}33, inset 0 0 0 1px ${seg.color}66` : "none",
                borderRadius: "4px",
                zIndex: isSelected ? 30 : isHovered ? 20 : 10,
              }}
              onMouseEnter={() => setHoveredId(seg.id)}
              onMouseLeave={() => setHoveredId(null)}
              onClick={(e) => { e.stopPropagation(); setSelectedId(prev => prev === seg.id ? null : seg.id); }}
            >
              {(isHovered || isSelected) && (
                <div className="absolute inset-0 rounded" style={{ backgroundColor: `${seg.color}18`, pointerEvents: "none" }} />
              )}
              {(isHovered || isSelected) && (
                <div
                  className="absolute -top-8 left-0 flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold text-white whitespace-nowrap shadow-lg z-40"
                  style={{ backgroundColor: seg.color, boxShadow: `0 2px 12px ${seg.color}66` }}
                >
                  <span>{seg.emoji}</span>
                  <span>{seg.label}</span>
                  <span className="opacity-60 text-[9px]">{Math.round(seg.confidence * 100)}%</span>
                </div>
              )}
            </div>
          );
        })}

        {selectedId && (
          <div className="absolute inset-0 z-0" onClick={() => setSelectedId(null)} />
        )}

        <div className="absolute top-3 right-3 flex gap-2 z-50">
          <button
            onClick={handleAnalyse}
            disabled={isAnalysing}
            className="flex items-center gap-2 px-4 py-2 rounded-full text-sm font-bold text-white shadow-xl transition-all"
            style={{
              background: isAnalysing
                ? "linear-gradient(135deg, #6366f1, #8b5cf6)"
                : analysed
                ? "linear-gradient(135deg, #10b981, #0ea5e9)"
                : "linear-gradient(135deg, #6366f1, #8b5cf6)",
              boxShadow: "0 4px 20px rgba(99,102,241,0.5)",
            }}
          >
            {isAnalysing ? (
              <><Loader2 className="w-4 h-4 animate-spin" /> Analysing…</>
            ) : analysed ? (
              <><Cpu className="w-4 h-4" /> Re-analyse ({segments.length} found)</>
            ) : (
              <><Cpu className="w-4 h-4" /> Analyse Furniture</>
            )}
          </button>

          {segments.length > 0 && (
            <button
              onClick={() => onOpenFullEditor(buildFurnitureItems())}
              className="flex items-center gap-1.5 px-3 py-2 rounded-full text-sm font-bold text-white shadow-xl"
              style={{
                background: "linear-gradient(135deg, #14b8a6, #0ea5e9)",
                boxShadow: "0 4px 16px rgba(20,184,166,0.45)",
              }}
            >
              <Sliders className="w-4 h-4" /> Full Editor
            </button>
          )}
        </div>

        {!analysed && !isAnalysing && (
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-40">
            <div
              className="flex items-center gap-2.5 px-5 py-3 rounded-2xl text-sm font-semibold text-white/90 shadow-2xl border border-white/10"
              style={{ background: "rgba(0,0,0,0.72)", backdropFilter: "blur(12px)" }}
            >
              <Cpu className="w-4 h-4 text-violet-400 animate-pulse" />
              Click <span className="text-violet-300">"Analyse Furniture"</span> to select &amp; recolor elements
            </div>
          </div>
        )}

        {isAnalysing && (
          <div className="absolute inset-0 z-50 flex flex-col items-center justify-center"
            style={{ background: "rgba(0,0,0,0.55)", backdropFilter: "blur(4px)" }}>
            <div className="flex flex-col items-center gap-4 p-8 rounded-2xl border border-white/10"
              style={{ background: "rgba(10,10,20,0.85)" }}>
              <div className="relative w-16 h-16">
                <div className="absolute inset-0 rounded-full border-2 border-violet-500/30 animate-ping" />
                <div className="absolute inset-2 rounded-full border-2 border-violet-400/50 animate-ping" style={{ animationDelay: "0.3s" }} />
                <div className="w-16 h-16 rounded-full flex items-center justify-center"
                  style={{ background: "linear-gradient(135deg, #6366f1, #8b5cf6)" }}>
                  <Scan className="w-7 h-7 text-white" />
                </div>
              </div>
              <div className="text-center">
                <p className="text-white font-bold text-base">Segmenting furniture…</p>
                <p className="text-white/50 text-xs mt-1">Simulating SAM (Segment Anything Model)</p>
              </div>
              <div className="flex gap-2">
                {["Bed", "Sofa", "Chair", "Table", "Lamp"].map((item, i) => (
                  <div key={item} className="px-2 py-1 rounded-full text-[10px] font-medium text-white/60 border border-white/10 animate-pulse"
                    style={{ animationDelay: `${i * 0.2}s` }}>
                    {item}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      <div
        className="overflow-hidden transition-all duration-300 rounded-b-xl border-t"
        style={{
          maxHeight: selectedSeg ? "320px" : "0px",
          borderColor: selectedSeg ? selectedSeg.color + "44" : "transparent",
          background: "linear-gradient(180deg, #0f172a 0%, #0d1520 100%)",
        }}
      >
        {selectedSeg && selectedColor && (
          <div className="p-4">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg flex items-center justify-center text-lg"
                  style={{ backgroundColor: selectedSeg.color + "22", border: `1px solid ${selectedSeg.color}44` }}>
                  {selectedSeg.emoji}
                </div>
                <div>
                  <p className="text-white font-bold text-sm">{selectedSeg.label}</p>
                  <p className="text-white/40 text-[10px]">Confidence: {Math.round(selectedSeg.confidence * 100)}%</p>
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    updateSegColor({ hue: 0, brightness: 1, saturation: 1, sepia: 0, contrast: 1 });
                  }}
                  className="px-2.5 py-1.5 rounded-lg text-[11px] font-medium text-white/40 hover:text-white/70 transition-colors"
                  style={{ background: "rgba(255,255,255,0.06)" }}
                >
                  <RefreshCw className="w-3 h-3" />
                </button>
                <button
                  onClick={() => onOpenFullEditor(buildFurnitureItems())}
                  className="px-3 py-1.5 rounded-lg text-[11px] font-bold text-white flex items-center gap-1.5"
                  style={{ background: `linear-gradient(135deg, ${selectedSeg.color}, ${selectedSeg.color}aa)` }}
                >
                  <Sliders className="w-3 h-3" /> More Options
                </button>
              </div>
            </div>

            <div className="mb-3">
              <p className="text-white/35 text-[10px] uppercase tracking-wider mb-2">Quick Recolor</p>
              <div className="grid grid-cols-8 gap-1.5">
                {FURNITURE_COLOR_PRESETS.map(preset => (
                  <button
                    key={preset.name}
                    title={preset.name}
                    onClick={() => updateSegColor({
                      hue: preset.hue,
                      brightness: preset.brightness,
                      saturation: preset.saturation,
                      sepia: preset.sepia,
                      contrast: preset.contrast,
                    })}
                    className="aspect-square rounded-lg transition-all"
                    style={{
                      backgroundColor: preset.hex,
                      transform: (selectedColor.hue === preset.hue && Math.abs(selectedColor.brightness - preset.brightness) < 0.1) ? "scale(1.2)" : "scale(1)",
                      boxShadow: (selectedColor.hue === preset.hue && Math.abs(selectedColor.brightness - preset.brightness) < 0.1)
                        ? `0 0 0 2px white, 0 0 0 4px ${preset.hex}`
                        : "inset 0 0 0 1px rgba(255,255,255,0.15)",
                    }}
                  />
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-x-4 gap-y-2">
              {[
                { label: "Hue", key: "hue" as const, min: 0, max: 360, step: 1, fmt: (v: number) => `${v}°` },
                { label: "Brightness", key: "brightness" as const, min: 0.3, max: 2.2, step: 0.05, fmt: (v: number) => `${v.toFixed(1)}×` },
                { label: "Saturation", key: "saturation" as const, min: 0, max: 2.5, step: 0.05, fmt: (v: number) => `${v.toFixed(1)}×` },
                { label: "Warmth", key: "sepia" as const, min: 0, max: 1, step: 0.02, fmt: (v: number) => `${Math.round(v * 100)}%` },
              ].map(s => (
                <div key={s.key}>
                  <div className="flex justify-between mb-0.5">
                    <span className="text-white/35 text-[9px]">{s.label}</span>
                    <span className="text-white/50 text-[9px] font-mono">{s.fmt(selectedColor[s.key])}</span>
                  </div>
                  <input
                    type="range" min={s.min} max={s.max} step={s.step}
                    value={selectedColor[s.key]}
                    onChange={e => updateSegColor({ [s.key]: parseFloat(e.target.value) })}
                    className="w-full h-1 accent-teal-400"
                    style={{ accentColor: selectedSeg.color }}
                  />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {analysed && segments.length > 0 && (
        <div className="mt-2 flex gap-2 overflow-x-auto pb-1 px-1">
          {segments.map(seg => (
            <button
              key={seg.id}
              onClick={() => setSelectedId(prev => prev === seg.id ? null : seg.id)}
              className="shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-semibold transition-all"
              style={{
                background: selectedId === seg.id ? seg.color : "rgba(255,255,255,0.06)",
                color: selectedId === seg.id ? "white" : "rgba(255,255,255,0.55)",
                border: `1px solid ${selectedId === seg.id ? seg.color : "rgba(255,255,255,0.1)"}`,
                boxShadow: selectedId === seg.id ? `0 2px 12px ${seg.color}55` : "none",
              }}
            >
              {seg.emoji} {seg.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── ENHANCED Furniture Editor (full-screen) ───────────────────────────────────
function FurnitureEditor({
  imageUrl,
  initialItems,
  onClose,
}: {
  imageUrl: string;
  initialItems?: FurnitureItem[];
  onClose: () => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [items, setItems] = useState<FurnitureItem[]>(initialItems ?? []);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [editorMode, setEditorMode] = useState<"select" | "draw" | "move">("move");
  const [labelInput, setLabelInput] = useState("Furniture");
  const [isDetecting, setIsDetecting] = useState(false);
  const [drawStart, setDrawStart] = useState({ x: 0, y: 0 });
  const [drawCurrent, setDrawCurrent] = useState({ x: 0, y: 0 });
  const [isDrawingNew, setIsDrawingNew] = useState(false);
  const [showColorPanel, setShowColorPanel] = useState(true);
  const [history, setHistory] = useState<FurnitureItem[][]>([initialItems ?? []]);
  const [historyIdx, setHistoryIdx] = useState(0);
  const [snapToGrid, setSnapToGrid] = useState(false);

  const dragRef = useRef<DragState>({
    active: false,
    itemId: null,
    mode: "move",
    startMouseX: 0,
    startMouseY: 0,
    startItemX: 0,
    startItemY: 0,
    startItemW: 0,
    startItemH: 0,
    offsetX: 0,
    offsetY: 0,
  });

  const activeItem = items.find(i => i.id === activeId) ?? null;

  const pushHistory = useCallback((newItems: FurnitureItem[]) => {
    setHistory(prev => {
      const trimmed = prev.slice(0, historyIdx + 1);
      return [...trimmed, newItems];
    });
    setHistoryIdx(prev => prev + 1);
  }, [historyIdx]);

  const undo = () => {
    if (historyIdx > 0) { setHistoryIdx(h => h - 1); setItems(history[historyIdx - 1]); }
  };
  const redo = () => {
    if (historyIdx < history.length - 1) { setHistoryIdx(h => h + 1); setItems(history[historyIdx + 1]); }
  };

  const getRelativePos = (e: MouseEvent | React.MouseEvent) => {
    const el = containerRef.current;
    if (!el) return { x: 0, y: 0 };
    const rect = el.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100)),
      y: Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100)),
    };
  };

  const snapValue = (v: number) => snapToGrid ? Math.round(v / 5) * 5 : v;

  const handleAutoDetect = async () => {
    setIsDetecting(true);
    toast.info("Detecting furniture in image...");
    await new Promise(r => setTimeout(r, 1800));
    const detected: FurnitureItem[] = [
      { id: `item-${Date.now()}-1`, label: "Bed", x: 15, y: 25, width: 55, height: 50, hue: 0, brightness: 1, saturation: 1, contrast: 1, sepia: 0, colorOverlay: "#8B5E3C", overlayOpacity: 0, style: "modern", visible: true, locked: false, zIndex: 1, rotation: 0, flipH: false, flipV: false },
      { id: `item-${Date.now()}-2`, label: "Curtains", x: 0, y: 0, width: 18, height: 75, hue: 0, brightness: 1, saturation: 1, contrast: 1, sepia: 0, colorOverlay: "#2C3E50", overlayOpacity: 0, style: "modern", visible: true, locked: false, zIndex: 2, rotation: 0, flipH: false, flipV: false },
      { id: `item-${Date.now()}-3`, label: "Nightstand", x: 5, y: 55, width: 12, height: 20, hue: 0, brightness: 1, saturation: 1, contrast: 1, sepia: 0, colorOverlay: "#8B5E3C", overlayOpacity: 0, style: "modern", visible: true, locked: false, zIndex: 3, rotation: 0, flipH: false, flipV: false },
      { id: `item-${Date.now()}-4`, label: "Chandelier", x: 35, y: 0, width: 30, height: 20, hue: 0, brightness: 1, saturation: 1, contrast: 1, sepia: 0, colorOverlay: "#D4AC0D", overlayOpacity: 0, style: "art-deco", visible: true, locked: false, zIndex: 4, rotation: 0, flipH: false, flipV: false },
    ];
    setItems(detected);
    pushHistory(detected);
    setIsDetecting(false);
    toast.success(`Detected ${detected.length} furniture items!`);
  };

  const handleContainerMouseDown = (e: React.MouseEvent) => {
    if (editorMode === "draw") {
      e.preventDefault();
      const pos = getRelativePos(e);
      setIsDrawingNew(true);
      setDrawStart(pos);
      setDrawCurrent(pos);
    } else {
      setActiveId(null);
    }
  };

  const handleItemMouseDown = (e: React.MouseEvent, id: string, mode: DragState["mode"]) => {
    e.preventDefault();
    e.stopPropagation();
    const item = items.find(i => i.id === id);
    if (!item || item.locked) return;
    setActiveId(id);
    const pos = getRelativePos(e);
    dragRef.current = {
      active: true, itemId: id, mode,
      startMouseX: pos.x, startMouseY: pos.y,
      startItemX: item.x, startItemY: item.y,
      startItemW: item.width, startItemH: item.height,
      offsetX: pos.x - item.x, offsetY: pos.y - item.y,
    };
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (isDrawingNew) { const pos = getRelativePos(e); setDrawCurrent(pos); return; }
      const drag = dragRef.current;
      if (!drag.active || !drag.itemId) return;
      const pos = getRelativePos(e);
      const dx = pos.x - drag.startMouseX;
      const dy = pos.y - drag.startMouseY;
      setItems(prev => prev.map(item => {
        if (item.id !== drag.itemId) return item;
        switch (drag.mode) {
          case "move": return { ...item, x: snapValue(Math.max(0, Math.min(100 - item.width, drag.startItemX + dx))), y: snapValue(Math.max(0, Math.min(100 - item.height, drag.startItemY + dy))) };
          case "resize-br": return { ...item, width: Math.min(Math.max(5, drag.startItemW + dx), 100 - item.x), height: Math.min(Math.max(5, drag.startItemH + dy), 100 - item.y) };
          case "resize-bl": return { ...item, width: Math.max(5, drag.startItemW - dx), x: Math.max(0, drag.startItemX + dx) };
          case "resize-tr": return { ...item, width: Math.max(5, drag.startItemW + dx), height: Math.max(5, drag.startItemH - dy), y: Math.max(0, drag.startItemY + dy) };
          case "resize-tl": return { ...item, width: Math.max(5, drag.startItemW - dx), height: Math.max(5, drag.startItemH - dy), x: Math.max(0, drag.startItemX + dx), y: Math.max(0, drag.startItemY + dy) };
          default: return item;
        }
      }));
    };
    const handleMouseUp = (e: MouseEvent) => {
      if (isDrawingNew) {
        const pos = getRelativePos(e);
        const x = Math.min(drawStart.x, pos.x);
        const y = Math.min(drawStart.y, pos.y);
        const w = Math.abs(pos.x - drawStart.x);
        const h = Math.abs(pos.y - drawStart.y);
        if (w > 3 && h > 3) {
          const newItem: FurnitureItem = { id: `item-${Date.now()}`, label: labelInput || "Furniture", x, y, width: w, height: h, hue: 0, brightness: 1, saturation: 1, contrast: 1, sepia: 0, colorOverlay: "#8B5E3C", overlayOpacity: 0, style: "modern", visible: true, locked: false, zIndex: items.length + 1, rotation: 0, flipH: false, flipV: false };
          const next = [...items, newItem];
          setItems(next);
          pushHistory(next);
          setActiveId(newItem.id);
          setEditorMode("move");
        }
        setIsDrawingNew(false);
      }
      if (dragRef.current.active) { dragRef.current.active = false; pushHistory(items); }
    };
    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
    return () => { window.removeEventListener("mousemove", handleMouseMove); window.removeEventListener("mouseup", handleMouseUp); };
  }, [isDrawingNew, drawStart, labelInput, items, pushHistory]);

  const updateItem = (patch: Partial<FurnitureItem>) => {
    if (!activeId) return;
    setItems(prev => prev.map(i => i.id === activeId ? { ...i, ...patch } : i));
  };

  const applyColorPreset = (preset: typeof FURNITURE_COLOR_PRESETS[0]) => {
    updateItem({ hue: preset.hue, brightness: preset.brightness, saturation: preset.saturation, sepia: preset.sepia, contrast: preset.contrast });
  };

  const deleteItem = () => {
    const next = items.filter(i => i.id !== activeId);
    setItems(next); pushHistory(next); setActiveId(null);
  };

  const duplicateItem = () => {
    if (!activeItem) return;
    const dup: FurnitureItem = { ...activeItem, id: `item-${Date.now()}`, x: activeItem.x + 3, y: activeItem.y + 3 };
    const next = [...items, dup];
    setItems(next); pushHistory(next); setActiveId(dup.id);
  };

  const buildFilter = (item: FurnitureItem) =>
    `hue-rotate(${item.hue}deg) brightness(${item.brightness}) saturate(${item.saturation}) contrast(${item.contrast}) sepia(${item.sepia})`;

  const buildTransform = (item: FurnitureItem) =>
    `rotate(${item.rotation}deg)${item.flipH ? " scaleX(-1)" : ""}${item.flipV ? " scaleY(-1)" : ""}`.trim();

  const newRect = isDrawingNew ? {
    x: Math.min(drawStart.x, drawCurrent.x),
    y: Math.min(drawStart.y, drawCurrent.y),
    width: Math.abs(drawCurrent.x - drawStart.x),
    height: Math.abs(drawCurrent.y - drawStart.y),
  } : null;

  return (
    <div className="fixed inset-0 z-50 flex" style={{ backgroundColor: "rgba(0,0,0,0.92)" }}>
      <div className="flex-1 flex flex-col p-4 min-w-0">
        <div className="flex items-center gap-3 mb-3 flex-wrap">
          <button onClick={onClose} className="flex items-center gap-1.5 text-white/60 hover:text-white transition-colors text-sm">
            <ArrowLeft className="w-4 h-4" /> Back
          </button>
          <h2 className="text-white font-bold text-base flex items-center gap-2">
            <Sofa className="w-4 h-4 text-teal-400" /> Furniture Editor
            <span className="text-xs font-normal text-teal-400 border border-teal-400/40 rounded px-1.5 py-0.5">PRO</span>
          </h2>
          <div className="flex gap-1.5 ml-2">
            {([
              { id: "move", icon: Move, label: "Drag & Move", color: "blue" },
              { id: "draw", icon: Plus, label: "Draw New", color: "teal" },
              { id: "select", icon: MousePointer2, label: "Select", color: "purple" },
            ] as const).map(m => (
              <button key={m.id} onClick={() => setEditorMode(m.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${editorMode === m.id
                  ? m.color === "blue" ? "bg-blue-500 text-white shadow-lg shadow-blue-500/30"
                  : m.color === "teal" ? "bg-teal-500 text-white shadow-lg shadow-teal-500/30"
                  : "bg-purple-500 text-white shadow-lg shadow-purple-500/30"
                  : "bg-white/10 text-white/60 hover:bg-white/20"}`}>
                <m.icon className="w-3.5 h-3.5" />{m.label}
              </button>
            ))}
          </div>
          <div className="flex gap-1 ml-1">
            <button onClick={undo} disabled={historyIdx === 0} className="w-8 h-8 rounded-lg bg-white/10 text-white/60 hover:bg-white/20 disabled:opacity-30 flex items-center justify-center transition-all"><CornerUpLeft className="w-3.5 h-3.5" /></button>
            <button onClick={redo} disabled={historyIdx >= history.length - 1} className="w-8 h-8 rounded-lg bg-white/10 text-white/60 hover:bg-white/20 disabled:opacity-30 flex items-center justify-center transition-all"><CornerUpRight className="w-3.5 h-3.5" /></button>
          </div>
          <label className="flex items-center gap-1.5 text-white/50 text-xs ml-1 cursor-pointer">
            <Switch checked={snapToGrid} onCheckedChange={setSnapToGrid} /> Snap
          </label>
          <button onClick={handleAutoDetect} disabled={isDetecting}
            className="ml-auto flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/20 text-amber-300 hover:bg-amber-500/30 text-xs font-semibold transition-all border border-amber-500/30">
            {isDetecting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Scan className="w-3.5 h-3.5" />}
            Auto-Detect Furniture
          </button>
          {items.length > 0 && (
            <button onClick={() => { setItems([]); pushHistory([]); setActiveId(null); }}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs bg-red-500/20 text-red-300 hover:bg-red-500/30 border border-red-500/20">
              <Trash2 className="w-3 h-3" /> Clear
            </button>
          )}
        </div>

        <div className="mb-2 px-3 py-1.5 bg-white/5 rounded-lg border border-white/10 text-xs text-white/50 flex items-center gap-2">
          {editorMode === "draw" && <><span className="w-2 h-2 rounded-full bg-teal-400 animate-pulse shrink-0" />
            <input value={labelInput} onChange={e => setLabelInput(e.target.value)} placeholder="Label…" className="bg-transparent outline-none text-white/80 placeholder:text-white/30 w-32 mr-2" />
            <span>Click &amp; drag on image to create a selection</span></>}
          {editorMode === "move" && <><span className="w-2 h-2 rounded-full bg-blue-400 animate-pulse shrink-0" /><span>Drag any box to reposition. Resize from corner handles.</span></>}
          {editorMode === "select" && <><span className="w-2 h-2 rounded-full bg-purple-400 animate-pulse shrink-0" /><span>Click a box to select and edit its color, style, and more.</span></>}
        </div>

        <div ref={containerRef} className="relative flex-1 rounded-2xl overflow-hidden select-none"
          style={{ cursor: editorMode === "draw" ? "crosshair" : editorMode === "move" ? "default" : "pointer", boxShadow: "0 0 0 1px rgba(255,255,255,0.08)" }}
          onMouseDown={editorMode === "draw" ? handleContainerMouseDown : (e) => {
            if (e.target === containerRef.current || (e.target as HTMLElement).tagName === "IMG") setActiveId(null);
          }}>
          <img src={imageUrl} alt="Design" className="w-full h-full object-contain pointer-events-none" draggable={false} />

          {items.filter(i => i.visible).sort((a, b) => a.zIndex - b.zIndex).map(item => {
            const isActive = item.id === activeId;
            const canDrag = editorMode === "move" && !item.locked;
            return (
              <div key={item.id} className="absolute group"
                style={{
                  left: `${item.x}%`, top: `${item.y}%`, width: `${item.width}%`, height: `${item.height}%`,
                  zIndex: item.zIndex + (isActive ? 100 : 0),
                  cursor: canDrag ? (dragRef.current.active && dragRef.current.itemId === item.id ? "grabbing" : "grab") : "pointer",
                  transition: dragRef.current.active ? "none" : "box-shadow 0.15s ease",
                  boxShadow: isActive ? "0 0 0 2px #3b82f6, 0 0 0 5px rgba(59,130,246,0.25), inset 0 0 0 1px rgba(255,255,255,0.15)" : "0 0 0 1.5px rgba(255,255,255,0.35), inset 0 0 0 1px rgba(255,255,255,0.05)",
                  borderRadius: "4px", transform: buildTransform(item),
                }}
                onClick={(e) => { e.stopPropagation(); setActiveId(item.id); }}
                onMouseDown={canDrag ? (e) => handleItemMouseDown(e, item.id, "move") : undefined}
              >
                <div className="absolute inset-0 rounded overflow-hidden" style={{ pointerEvents: "none" }}>
                  <div style={{ position: "absolute", inset: 0, backdropFilter: buildFilter(item), WebkitBackdropFilter: buildFilter(item) }} />
                </div>
                <div className="absolute -top-7 left-0 flex items-center gap-1 px-2 py-0.5 rounded-t text-[10px] font-bold text-white whitespace-nowrap z-10"
                  style={{ backgroundColor: isActive ? "#3b82f6" : item.locked ? "#7c3aed" : "rgba(0,0,0,0.7)" }}>
                  {item.locked && <Lock className="w-2.5 h-2.5" />}
                  {FURNITURE_STYLES.find(s => s.id === item.style)?.emoji}{item.label}
                </div>
                {isActive && (
                  <>
                    {[
                      { pos: "top-0 left-0", mode: "resize-tl" as const, cursor: "nw-resize" },
                      { pos: "top-0 right-0", mode: "resize-tr" as const, cursor: "ne-resize" },
                      { pos: "bottom-0 left-0", mode: "resize-bl" as const, cursor: "sw-resize" },
                      { pos: "bottom-0 right-0", mode: "resize-br" as const, cursor: "se-resize" },
                    ].map(handle => (
                      <div key={handle.mode} className={`absolute ${handle.pos} w-4 h-4 bg-blue-500 border-2 border-white rounded-sm z-20 flex items-center justify-center`}
                        style={{ cursor: handle.cursor, margin: "-2px" }}
                        onMouseDown={(e) => { e.stopPropagation(); handleItemMouseDown(e, item.id, handle.mode); }}>
                        <Maximize2 className="w-2 h-2 text-white" />
                      </div>
                    ))}
                    <button className="absolute -top-7 -right-1 w-5 h-5 bg-red-500 rounded-full flex items-center justify-center hover:bg-red-400 z-20 shadow-lg"
                      onClick={e => { e.stopPropagation(); deleteItem(); }}><X className="w-3 h-3 text-white" /></button>
                    <button className="absolute -top-7 right-5 w-5 h-5 bg-purple-500 rounded-full flex items-center justify-center hover:bg-purple-400 z-20 shadow-lg"
                      onClick={e => { e.stopPropagation(); updateItem({ locked: !item.locked }); }}>
                      {item.locked ? <Unlock className="w-3 h-3 text-white" /> : <Lock className="w-3 h-3 text-white" />}
                    </button>
                  </>
                )}
              </div>
            );
          })}

          {newRect && (
            <div className="absolute pointer-events-none rounded"
              style={{ left: `${newRect.x}%`, top: `${newRect.y}%`, width: `${newRect.width}%`, height: `${newRect.height}%`, border: "2px dashed #14b8a6", backgroundColor: "rgba(20,184,166,0.12)" }} />
          )}

          {items.length === 0 && !isDrawingNew && (
            <div className="absolute inset-0 flex items-end justify-center pb-8 pointer-events-none">
              <div className="bg-black/70 backdrop-blur-md rounded-2xl px-6 py-4 text-white/80 text-sm flex flex-col items-center gap-2 border border-white/10 shadow-2xl">
                <Scan className="w-6 h-6 text-amber-400" />
                <span className="font-semibold">Click <span className="text-amber-400">Auto-Detect Furniture</span> to start</span>
                <span className="text-white/40 text-xs">or use Draw New mode to manually select areas</span>
              </div>
            </div>
          )}
        </div>

        {items.length > 0 && (
          <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
            {items.map(item => (
              <button key={item.id} onClick={() => setActiveId(item.id)}
                className="shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all"
                style={{
                  backgroundColor: item.id === activeId ? "rgba(59,130,246,0.25)" : "rgba(255,255,255,0.07)",
                  border: item.id === activeId ? "1px solid rgba(59,130,246,0.5)" : "1px solid rgba(255,255,255,0.1)",
                  color: item.id === activeId ? "#93c5fd" : "rgba(255,255,255,0.5)",
                }}>
                <span>{FURNITURE_STYLES.find(s => s.id === item.style)?.emoji}</span>
                <span>{item.label}</span>
                {item.locked && <Lock className="w-2.5 h-2.5 opacity-50" />}
                <button onClick={e => { e.stopPropagation(); updateItem({ visible: !item.visible }); }} className="ml-1 opacity-50 hover:opacity-100">
                  {item.visible ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                </button>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="w-80 shrink-0 flex flex-col border-l overflow-y-auto" style={{ backgroundColor: "#0f1623", borderColor: "rgba(255,255,255,0.07)" }}>
        <div className="p-4 border-b sticky top-0 z-10" style={{ backgroundColor: "#0f1623", borderColor: "rgba(255,255,255,0.07)" }}>
          <h3 className="text-white font-bold text-sm flex items-center gap-2"><Sliders className="w-4 h-4 text-teal-400" /> Furniture Controls</h3>
          <p className="text-white/35 text-xs mt-0.5">{activeItem ? `Editing: "${activeItem.label}"` : "Select a furniture item to edit"}</p>
        </div>

        {!activeItem ? (
          <div className="flex-1 flex flex-col items-center justify-center p-6 text-center gap-3">
            <div className="w-16 h-16 rounded-2xl bg-white/5 flex items-center justify-center"><MousePointer2 className="w-7 h-7 text-white/15" /></div>
            <p className="text-white/25 text-sm">{items.length === 0 ? "Use Auto-Detect or Draw New to add furniture selections" : "Click a furniture box on the image to edit it"}</p>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto">
            <section className="p-4 border-b" style={{ borderColor: "rgba(255,255,255,0.05)" }}>
              <Label className="text-white/40 text-[11px] uppercase tracking-wider mb-2 block">Label</Label>
              <input value={activeItem.label} onChange={e => updateItem({ label: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-white text-sm outline-none focus:border-teal-400/60" />
            </section>

            <section className="p-4 border-b" style={{ borderColor: "rgba(255,255,255,0.05)" }}>
              <div className="flex items-center justify-between mb-3">
                <Label className="text-white/40 text-[11px] uppercase tracking-wider flex items-center gap-1.5"><Palette className="w-3.5 h-3.5 text-teal-400" /> Recolor Furniture</Label>
                <button onClick={() => setShowColorPanel(v => !v)} className="text-white/30 hover:text-white/60">
                  {showColorPanel ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                </button>
              </div>
              {showColorPanel && (
                <>
                  <p className="text-white/30 text-[10px] mb-2">Pick a color tone applied directly to this furniture region</p>
                  <div className="grid grid-cols-4 gap-1.5 mb-3">
                    {FURNITURE_COLOR_PRESETS.map(preset => (
                      <button key={preset.name} title={preset.name} onClick={() => applyColorPreset(preset)}
                        className="group relative w-full aspect-square rounded-lg transition-all overflow-hidden"
                        style={{ backgroundColor: preset.hex, boxShadow: (activeItem.hue === preset.hue && Math.abs(activeItem.brightness - preset.brightness) < 0.1) ? "0 0 0 2px #14b8a6, 0 0 0 4px rgba(20,184,166,0.3)" : "inset 0 0 0 1px rgba(255,255,255,0.15)", transform: (activeItem.hue === preset.hue && Math.abs(activeItem.brightness - preset.brightness) < 0.1) ? "scale(1.1)" : "scale(1)" }}>
                        <span className="absolute inset-0 flex items-end justify-center pb-0.5 opacity-0 group-hover:opacity-100 bg-black/40 text-white text-[8px] transition-opacity">{preset.name}</span>
                      </button>
                    ))}
                  </div>
                  {[
                    { label: "Hue Rotate", key: "hue" as const, min: 0, max: 360, step: 1, format: (v: number) => `${v}°` },
                    { label: "Brightness", key: "brightness" as const, min: 0.3, max: 2.2, step: 0.05, format: (v: number) => `${v.toFixed(1)}×` },
                    { label: "Saturation", key: "saturation" as const, min: 0, max: 2.5, step: 0.05, format: (v: number) => `${v.toFixed(1)}×` },
                    { label: "Contrast", key: "contrast" as const, min: 0.5, max: 2.0, step: 0.05, format: (v: number) => `${v.toFixed(1)}×` },
                    { label: "Warmth (Sepia)", key: "sepia" as const, min: 0, max: 1, step: 0.02, format: (v: number) => `${Math.round(v * 100)}%` },
                  ].map(s => (
                    <div key={s.key} className="mb-2">
                      <div className="flex justify-between mb-0.5">
                        <span className="text-white/35 text-[10px]">{s.label}</span>
                        <span className="text-white/40 text-[10px] font-mono">{s.format(activeItem[s.key] as number)}</span>
                      </div>
                      <input type="range" min={s.min} max={s.max} step={s.step} value={activeItem[s.key] as number}
                        onChange={e => updateItem({ [s.key]: parseFloat(e.target.value) })} className="w-full accent-teal-400 h-1" />
                    </div>
                  ))}
                  <button onClick={() => updateItem({ hue: 0, brightness: 1, saturation: 1, contrast: 1, sepia: 0 })}
                    className="w-full mt-2 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs text-white/40 hover:text-white/70 bg-white/5 hover:bg-white/10 transition-all">
                    <RefreshCw className="w-3 h-3" /> Reset Colors
                  </button>
                </>
              )}
            </section>

            <section className="p-4 border-b" style={{ borderColor: "rgba(255,255,255,0.05)" }}>
              <Label className="text-white/40 text-[11px] uppercase tracking-wider mb-3 block flex items-center gap-1.5"><RotateCw className="w-3.5 h-3.5" /> Transform</Label>
              <div className="mb-2">
                <div className="flex justify-between mb-0.5"><span className="text-white/35 text-[10px]">Rotation</span><span className="text-white/40 text-[10px] font-mono">{activeItem.rotation}°</span></div>
                <input type="range" min={-180} max={180} step={1} value={activeItem.rotation} onChange={e => updateItem({ rotation: parseInt(e.target.value) })} className="w-full accent-teal-400 h-1" />
              </div>
              <div className="flex gap-2 mt-2">
                <button onClick={() => updateItem({ flipH: !activeItem.flipH })} className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs text-white/50 bg-white/5 hover:bg-white/10 transition-all"><FlipHorizontal className="w-3.5 h-3.5" /> Flip H</button>
                <button onClick={() => updateItem({ flipV: !activeItem.flipV })} className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs text-white/50 bg-white/5 hover:bg-white/10 transition-all"><FlipVertical className="w-3.5 h-3.5" /> Flip V</button>
              </div>
            </section>

            <section className="p-4 border-b" style={{ borderColor: "rgba(255,255,255,0.05)" }}>
              <Label className="text-white/40 text-[11px] uppercase tracking-wider mb-3 block">Furniture Style Tag</Label>
              <div className="grid grid-cols-2 gap-1.5">
                {FURNITURE_STYLES.map(fs => (
                  <button key={fs.id} onClick={() => updateItem({ style: fs.id })}
                    className="flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-left text-xs transition-all"
                    style={{ backgroundColor: activeItem.style === fs.id ? "rgba(20,184,166,0.18)" : "rgba(255,255,255,0.04)", border: activeItem.style === fs.id ? "1px solid rgba(20,184,166,0.45)" : "1px solid rgba(255,255,255,0.06)", color: activeItem.style === fs.id ? "#14b8a6" : "rgba(255,255,255,0.45)" }}>
                    <span>{fs.emoji}</span><span className="font-medium">{fs.name}</span>
                  </button>
                ))}
              </div>
            </section>

            <section className="p-4 border-b" style={{ borderColor: "rgba(255,255,255,0.05)" }}>
              <Label className="text-white/40 text-[11px] uppercase tracking-wider mb-3 block flex items-center gap-1.5"><Layers className="w-3.5 h-3.5" /> Layer & Visibility</Label>
              <div className="grid grid-cols-2 gap-1.5 mb-2">
                <button onClick={() => updateItem({ zIndex: (activeItem?.zIndex ?? 1) + 1 })} className="flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs text-white/50 bg-white/5 hover:bg-white/10 transition-all"><ChevronUp className="w-3.5 h-3.5" /> Bring Up</button>
                <button onClick={() => updateItem({ zIndex: Math.max(1, (activeItem?.zIndex ?? 1) - 1) })} className="flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs text-white/50 bg-white/5 hover:bg-white/10 transition-all"><ChevronDown className="w-3.5 h-3.5" /> Send Back</button>
                <button onClick={() => updateItem({ visible: !activeItem.visible })} className="flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs text-white/50 bg-white/5 hover:bg-white/10 transition-all">
                  {activeItem.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}{activeItem.visible ? "Hide" : "Show"}
                </button>
                <button onClick={duplicateItem} className="flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs text-white/50 bg-white/5 hover:bg-white/10 transition-all"><Copy className="w-3.5 h-3.5" /> Duplicate</button>
              </div>
              <div className="bg-white/5 rounded-lg p-2 grid grid-cols-4 gap-1.5 text-[10px] text-white/35">
                {[{ l: "X", v: `${activeItem.x.toFixed(1)}%` }, { l: "Y", v: `${activeItem.y.toFixed(1)}%` }, { l: "W", v: `${activeItem.width.toFixed(1)}%` }, { l: "H", v: `${activeItem.height.toFixed(1)}%` }].map(d => (
                  <div key={d.l} className="text-center"><div>{d.l}</div><div className="text-white/60 font-mono text-[9px]">{d.v}</div></div>
                ))}
              </div>
            </section>

            <div className="p-4">
              <button onClick={deleteItem} className="w-full flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-sm text-red-400 hover:text-red-300 transition-all" style={{ backgroundColor: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.15)" }}>
                <Trash2 className="w-4 h-4" /> Delete Selection
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function AIDesignPage() {
  const { data: session, isPending } = useSession();
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const [activeLeftTab, setActiveLeftTab] = useState<LeftTab>("creative-render");
  const [activeTopTab, setActiveTopTab] = useState<TopBarTab>("generate");
  const [spaceType, setSpaceType] = useState<"interior" | "exterior" | "floor-plan">("interior");
  const [selectedSpace, setSelectedSpace] = useState("");
  const [selectedStyle, setSelectedStyle] = useState("");
  const [customStylePrompt, setCustomStylePrompt] = useState("");
  const [selectedLighting, setSelectedLighting] = useState("none");
  const [selectedColorPalette, setSelectedColorPalette] = useState("none");
  const [creativityLevel, setCreativityLevel] = useState([50]);
  const [basicSettings, setBasicSettings] = useState(false);
  const [spaceCategory, setSpaceCategory] = useState<SpaceCategory>("residential");

  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const [generatedImages, setGeneratedImages] = useState<GeneratedImage[]>([]);
  const [selectedGeneratedIndex, setSelectedGeneratedIndex] = useState(0);
  const [isGenerating, setIsGenerating] = useState(false);
  const [renderProgress, setRenderProgress] = useState<RenderProgress[]>([]);
  const [showRenderSection, setShowRenderSection] = useState(false);

  const [interactiveMode, setInteractiveMode] = useState(false);

  const [spaceSearchQuery, setSpaceSearchQuery] = useState("");
  const [styleSearchQuery, setStyleSearchQuery] = useState("");
  const [isSpaceDropdownOpen, setIsSpaceDropdownOpen] = useState(false);
  const [isStyleDropdownOpen, setIsStyleDropdownOpen] = useState(false);
  const [isLightingDropdownOpen, setIsLightingDropdownOpen] = useState(false);
  const [isColorDropdownOpen, setIsColorDropdownOpen] = useState(false);

  const [showCompareModal, setShowCompareModal] = useState(false);
  const [comparePosition, setComparePosition] = useState(50);
  const [compareViewEnabled, setCompareViewEnabled] = useState(true);

  const [activeTool, setActiveTool] = useState<CanvasTool>("select");
  const [brushSize, setBrushSize] = useState(10);
  const [brushColor, setBrushColor] = useState("#ffffff");
  const [isDrawing, setIsDrawing] = useState(false);
  const [paths, setPaths] = useState<DrawingPath[]>([]);
  const [currentPath, setCurrentPath] = useState<DrawingPath | null>(null);
  const [zoom, setZoom] = useState(1);
  const [panOffset, setPanOffset] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [lastPanPos, setLastPanPos] = useState({ x: 0, y: 0 });
  const [canvasSize, setCanvasSize] = useState({ width: 800, height: 600 });

  const [recommendations, setRecommendations] = useState<RecommendedProduct[]>([]);
  const [isLoadingRecommendations, setIsLoadingRecommendations] = useState(false);

  const [removeReplaceMode, setRemoveReplaceMode] = useState<"remove" | "replace">("remove");
  const [collageImages, setCollageImages] = useState<string[]>([]);

  const [showFurnitureEditor, setShowFurnitureEditor] = useState(false);
  const [furnitureEditorInitialItems, setFurnitureEditorInitialItems] = useState<FurnitureItem[]>([]);

  useEffect(() => {
    if (!isPending && !session?.user) router.push("/login");
  }, [session, isPending, router]);

  useEffect(() => {
    const updateCanvasSize = () => {
      if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        setCanvasSize({ width: rect.width, height: rect.height });
      }
    };
    updateCanvasSize();
    window.addEventListener("resize", updateCanvasSize);
    return () => window.removeEventListener("resize", updateCanvasSize);
  }, []);

  const fetchRecommendations = useCallback(async () => {
    if (!uploadedImage || !selectedSpace) return;
    setIsLoadingRecommendations(true);
    try {
      const response = await fetch(`/api/products?category=${encodeURIComponent(selectedSpace.toLowerCase())}&limit=8`);
      if (response.ok) { const products = await response.json(); setRecommendations(products.slice(0, 8)); }
    } catch (error) { console.error("Failed to fetch recommendations:", error); }
    finally { setIsLoadingRecommendations(false); }
  }, [uploadedImage, selectedSpace]);

  useEffect(() => { if (generatedImages.length > 0) fetchRecommendations(); }, [generatedImages, fetchRecommendations]);

  const drawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (uploadedImage) {
      const img = document.createElement("img");
      img.src = uploadedImage;
      img.onload = () => {
        ctx.save();
        ctx.translate(panOffset.x, panOffset.y);
        ctx.scale(zoom, zoom);
        const scale = Math.min(canvas.width / img.width, canvas.height / img.height) * 0.9;
        const x = (canvas.width / zoom - img.width * scale) / 2;
        const y = (canvas.height / zoom - img.height * scale) / 2;
        ctx.drawImage(img, x, y, img.width * scale, img.height * scale);
        paths.forEach(path => {
          if (path.points.length < 2) return;
          ctx.beginPath();
          ctx.moveTo(path.points[0].x, path.points[0].y);
          for (let i = 1; i < path.points.length; i++) ctx.lineTo(path.points[i].x, path.points[i].y);
          ctx.strokeStyle = path.tool === "erase" ? "rgba(0,0,0,0.5)" : path.color;
          ctx.lineWidth = path.size; ctx.lineCap = "round"; ctx.lineJoin = "round";
          ctx.globalCompositeOperation = path.tool === "erase" ? "destination-out" : "source-over";
          ctx.stroke(); ctx.globalCompositeOperation = "source-over";
        });
        if (currentPath && currentPath.points.length >= 2) {
          ctx.beginPath(); ctx.moveTo(currentPath.points[0].x, currentPath.points[0].y);
          for (let i = 1; i < currentPath.points.length; i++) ctx.lineTo(currentPath.points[i].x, currentPath.points[i].y);
          ctx.strokeStyle = currentPath.tool === "erase" ? "rgba(0,0,0,0.5)" : currentPath.color;
          ctx.lineWidth = currentPath.size; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.stroke();
        }
        ctx.restore();
      };
    }
  }, [uploadedImage, paths, currentPath, zoom, panOffset]);

  useEffect(() => { drawCanvas(); }, [drawCanvas]);

  const getCanvasCoords = (e: React.MouseEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return { x: (e.clientX - rect.left - panOffset.x) / zoom, y: (e.clientY - rect.top - panOffset.y) / zoom };
  };

  const handleCanvasMouseDown = (e: React.MouseEvent) => {
    if (activeTool === "pan") { setIsPanning(true); setLastPanPos({ x: e.clientX, y: e.clientY }); return; }
    if (activeTool === "draw" || activeTool === "erase") {
      setIsDrawing(true);
      const coords = getCanvasCoords(e);
      setCurrentPath({ points: [coords], color: brushColor, size: brushSize, tool: activeTool });
    }
  };

  const handleCanvasMouseMove = (e: React.MouseEvent) => {
    if (isPanning) {
      const dx = e.clientX - lastPanPos.x; const dy = e.clientY - lastPanPos.y;
      setPanOffset(prev => ({ x: prev.x + dx, y: prev.y + dy }));
      setLastPanPos({ x: e.clientX, y: e.clientY }); return;
    }
    if (isDrawing && currentPath) {
      const coords = getCanvasCoords(e);
      setCurrentPath(prev => prev ? { ...prev, points: [...prev.points, coords] } : null);
    }
  };

  const handleCanvasMouseUp = () => {
    if (isPanning) { setIsPanning(false); return; }
    if (isDrawing && currentPath) { setPaths(prev => [...prev, currentPath]); setCurrentPath(null); setIsDrawing(false); }
  };

  const resetCanvas = () => { setPaths([]); setCurrentPath(null); setZoom(1); setPanOffset({ x: 0, y: 0 }); };

  const getSpacesList = () => {
    let spaces: string[] = [];
    if (spaceType === "exterior") spaces = exteriorSpaces;
    else {
      switch (spaceCategory) {
        case "residential": spaces = residentialSpaces; break;
        case "commercial": spaces = commercialSpaces; break;
        case "event": spaces = eventSpaces; break;
      }
    }
    if (spaceSearchQuery) return spaces.filter(s => s.toLowerCase().includes(spaceSearchQuery.toLowerCase()));
    return spaces;
  };

  const getFilteredStyles = () => {
    if (styleSearchQuery) return designStyles.filter(s => s.name.toLowerCase().includes(styleSearchQuery.toLowerCase()));
    return designStyles;
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setUploadedImage(reader.result as string);
        setGeneratedImages([]);
        setRenderProgress([]);
        setPaths([]);
        setRecommendations([]);
        setInteractiveMode(false);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleGenerate = async () => {
    if (!uploadedImage) { toast.error("Please upload an image first"); return; }
    if (!selectedSpace) { toast.error("Please select a space type"); return; }
    if (!selectedStyle && !customStylePrompt.trim()) { toast.error("Please select a style or enter a custom style prompt"); return; }

    setIsGenerating(true);
    setGeneratedImages([]);
    setInteractiveMode(false);
    setRenderProgress([{ index: 0, progress: 0 }, { index: 1, progress: 0 }, { index: 2, progress: 0 }, { index: 3, progress: 0 }]);

    const progressInterval = setInterval(() => {
      setRenderProgress(prev => prev.map(p => ({ ...p, progress: Math.min(p.progress + Math.random() * 15, 95) })));
    }, 500);

    try {
      const styleObj = designStyles.find(s => s.id === selectedStyle);
      const lightingObj = lightingOptions.find(l => l.id === selectedLighting);
      const colorObj = colorPalettes.find(c => c.id === selectedColorPalette);
      const baseStyle = customStylePrompt.trim() || styleObj?.name || "modern interior";
      const modePrompt =
        activeLeftTab === "realistic-render" ? "photorealistic, cinematic lighting, 8k resolution, professional photography" :
        activeLeftTab === "style-transfer" ? "masterpiece style, artistic interpretation, detailed rendering" :
        activeLeftTab === "empty-room" ? "empty room, no furniture, clean architecture only" :
        activeLeftTab === "auto-furnish" ? "fully furnished with stylish layout, interior design layout" :
        activeLeftTab === "auto-edit" ? "professional high-end interior photography, magazine quality" :
        "interior design render, beautifully styled";
      const lightingDesc = lightingObj && lightingObj.id !== "none" ? `${lightingObj.name} lighting` : "natural balanced lighting";
      const colorDesc = colorObj && colorObj.id !== "none" ? `, ${colorObj.name} color palette` : "";
      const prompt = [
        `A beautifully designed ${selectedSpace}`,
        spaceType === "exterior" ? "exterior" : "interior",
        `in ${baseStyle} style`,
        `with ${lightingDesc}`,
        colorDesc,
        modePrompt,
        `professional ${spaceType === "exterior" ? "architectural" : "interior design"} photography`,
        "high quality render, photorealistic, detailed",
        customStylePrompt.trim() ? `Style notes: ${customStylePrompt.trim()}` : "",
      ].filter(Boolean).join(", ");

      const response = await fetch("/api/generate-design", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt, roomType: selectedSpace, stylePreference: customStylePrompt.trim() || selectedStyle,
          customPrompt: customStylePrompt.trim(), uploadedImage, lighting: selectedLighting,
          colorPalette: selectedColorPalette, creativityLevel: creativityLevel[0],
          timestamp: Date.now(), userId: session?.user?.id, spaceType, activeTab: activeLeftTab,
        }),
      });

      const data = await response.json();
      clearInterval(progressInterval);
      setRenderProgress(prev => prev.map(p => ({ ...p, progress: 100 })));
      if (!response.ok) throw new Error(data?.error || "Failed to generate designs");

      if (data.variations && data.variations.length > 0) {
        setGeneratedImages(data.variations.map((v: { imageUrl: string; paletteName: string }) => ({ url: v.imageUrl, style: v.paletteName })));
        setSelectedGeneratedIndex(0);
        setShowRenderSection(true);
        setInteractiveMode(true);
        toast.success("✨ 4 designs generated! Click 'Analyse Furniture' to select & recolor elements.");
      } else {
        throw new Error("Failed to generate");
      }
    } catch (error) {
      console.error(error);
      clearInterval(progressInterval);
      setRenderProgress([]);
      toast.error(error instanceof Error ? error.message : "Failed to generate designs");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleRemoveReplace = async () => {
    if (!uploadedImage) { toast.error("Please upload an image first"); return; }
    setIsGenerating(true);
    setRenderProgress([{ index: 0, progress: 0 }]);
    const progressInterval = setInterval(() => {
      setRenderProgress(prev => prev.map(p => ({ ...p, progress: Math.min(p.progress + Math.random() * 20, 95) })));
    }, 400);
    try {
      const modePrompt = removeReplaceMode === "remove"
        ? "Cleanly remove the highlighted objects, fill in the background seamlessly, maintain perspective and lighting"
        : "Replace the highlighted objects with high-end modern furniture that matches the room style, photorealistic, architectural digest quality";
      const prompt = `${modePrompt}. The room is a ${selectedSpace}. Professional interior photography, 8k resolution.`;
      const response = await fetch("/api/generate-image", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt, uploadedImage }),
      });
      const data = await response.json();
      clearInterval(progressInterval);
      setRenderProgress([{ index: 0, progress: 100 }]);
      if (data.imageUrl) {
        setGeneratedImages([{ url: data.imageUrl, style: "Edited" }]);
        setSelectedGeneratedIndex(0);
        setInteractiveMode(true);
        toast.success(`Elements ${removeReplaceMode === "remove" ? "removed" : "replaced"} successfully!`);
      } else throw new Error("Failed to edit");
    } catch (error) {
      console.error(error); clearInterval(progressInterval); setRenderProgress([]);
      toast.error("Failed to edit image");
    } finally { setIsGenerating(false); }
  };

  const handleCollage = async () => {
    if (collageImages.length < 2) { toast.error("Please select at least 2 images for collage"); return; }
    setIsGenerating(true);
    toast.info("Creating collage...");
    try {
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      const imgPromises = collageImages.map(url => new Promise<HTMLImageElement>((resolve, reject) => {
        const img = new window.Image(); img.crossOrigin = "anonymous"; img.src = url;
        img.onload = () => resolve(img); img.onerror = reject;
      }));
      const loadedImages = await Promise.all(imgPromises) as HTMLImageElement[];
      if (loadedImages.length === 2) {
        canvas.width = loadedImages[0].width * 2; canvas.height = loadedImages[0].height;
        ctx.drawImage(loadedImages[0], 0, 0); ctx.drawImage(loadedImages[1], loadedImages[0].width, 0);
      } else {
        canvas.width = loadedImages[0].width * 2; canvas.height = loadedImages[0].height * 2;
        ctx.drawImage(loadedImages[0], 0, 0); ctx.drawImage(loadedImages[1], loadedImages[0].width, 0);
        if (loadedImages[2]) ctx.drawImage(loadedImages[2], 0, loadedImages[0].height);
        if (loadedImages[3]) ctx.drawImage(loadedImages[3], loadedImages[0].width, loadedImages[0].height);
      }
      const collageUrl = canvas.toDataURL("image/jpeg", 0.9);
      setGeneratedImages([{ url: collageUrl, style: "Collage" }]);
      setSelectedGeneratedIndex(0);
      setActiveTopTab("generate");
      setInteractiveMode(false);
      toast.success("Collage created successfully!");
    } catch (error) { console.error(error); toast.error("Failed to create collage"); }
    finally { setIsGenerating(false); }
  };

  const downloadImage = async (imageUrl: string, filename: string) => {
    try {
      const response = await fetch(imageUrl);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url; link.download = `${filename.replace(/\s+/g, "-")}.jpg`;
      document.body.appendChild(link); link.click();
      document.body.removeChild(link); window.URL.revokeObjectURL(url);
      toast.success("Downloaded!");
    } catch { toast.error("Download failed"); }
  };

  const handleCompareSliderDrag = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    setComparePosition(Math.max(0, Math.min(100, (x / rect.width) * 100)));
  };

  const getCursor = () => {
    switch (activeTool) {
      case "draw": return "crosshair";
      case "erase": return "crosshair";
      case "pan": return isPanning ? "grabbing" : "grab";
      default: return "default";
    }
  };

  if (isPending) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#e8f0f8]">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  const leftTabItems = [
    { id: "creative-render", icon: Sparkles, label: "Creative" },
    { id: "realistic-render", icon: ImageIcon, label: "Realistic" },
    { id: "style-transfer", icon: Paintbrush, label: "Style" },
    { id: "empty-room", icon: Grid, label: "Empty" },
    { id: "auto-furnish", icon: Sofa, label: "Auto" },
    { id: "auto-edit", icon: Wand2, label: "Auto Pro" },
  ];

  const selectedLightingObj = lightingOptions.find(l => l.id === selectedLighting);
  const selectedColorObj = colorPalettes.find(c => c.id === selectedColorPalette);
  const selectedStyleObj = designStyles.find(s => s.id === selectedStyle);

  return (
    <>
      {showFurnitureEditor && generatedImages[selectedGeneratedIndex] && (
        <FurnitureEditor
          imageUrl={generatedImages[selectedGeneratedIndex].url}
          initialItems={furnitureEditorInitialItems}
          onClose={() => { setShowFurnitureEditor(false); setFurnitureEditorInitialItems([]); }}
        />
      )}

      <div className="min-h-screen bg-[#e8f0f8] flex flex-col"
        style={{ backgroundImage: "repeating-linear-gradient(45deg, transparent, transparent 10px, rgba(200,210,220,0.3) 10px, rgba(200,210,220,0.3) 20px)" }}>

        <header className="h-14 bg-white border-b flex items-center justify-between px-4 shrink-0 shadow-sm">
          <div className="flex items-center gap-4">
            <button onClick={() => router.push("/")} className="flex items-center gap-2 text-slate-600 hover:text-slate-900 transition-colors">
              <ArrowLeft className="w-4 h-4" /><span className="font-medium">Home</span>
            </button>
          </div>
          <nav className="flex items-center gap-1">
            {[
              { id: "generate", label: "Generate" },
              { id: "remove-replace", label: "Remove & Replace" },
              { id: "collage", label: "Collage" },
            ].map(item => (
              <button key={item.id} onClick={() => setActiveTopTab(item.id as TopBarTab)}
                className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${activeTopTab === item.id ? "text-blue-600 bg-blue-50" : "text-slate-600 hover:bg-slate-100"}`}>
                {item.label}
              </button>
            ))}
          </nav>
          <div className="flex items-center gap-3">
            <button onClick={() => router.push("/dashboard")}
              className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center text-white font-bold text-sm hover:bg-blue-700 transition-colors">
              {session?.user?.email?.[0]?.toUpperCase() || session?.user?.name?.[0] || "U"}
            </button>
          </div>
        </header>

        <div className="bg-gradient-to-r from-violet-600 to-indigo-600 text-white text-xs px-4 py-2 flex items-center justify-center gap-2 shrink-0">
          <span className="font-semibold">Powered by Hugging Face FLUX.1-schnell (Free)</span>
          <span className="opacity-70">·</span>
          <span className="opacity-90">Add your free API key in{" "}
            <code className="bg-white/20 px-1.5 py-0.5 rounded font-mono">.env</code> →{" "}
            <code className="bg-white/20 px-1.5 py-0.5 rounded font-mono">HUGGINGFACE_API_KEY</code>
          </span>
          <a href="https://huggingface.co/settings/tokens" target="_blank" rel="noopener noreferrer"
            className="ml-1 underline underline-offset-2 opacity-90 hover:opacity-100 font-semibold">Get free key →</a>
        </div>

        <div className="flex-1 flex overflow-hidden">
          {/* Left icon rail */}
          <div className="w-16 bg-white border-r flex flex-col items-center py-4 gap-2 shrink-0">
            {leftTabItems.map(item => (
              <TooltipProvider key={item.id} delayDuration={200}>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button onClick={() => setActiveLeftTab(item.id as LeftTab)}
                      className={`relative w-12 h-12 rounded-xl flex flex-col items-center justify-center gap-0.5 transition-all ${activeLeftTab === item.id ? "bg-blue-600 text-white shadow-lg" : "text-slate-500 hover:bg-slate-100"}`}>
                      <item.icon className="w-5 h-5" />
                      <span className="text-[8px] font-medium leading-tight text-center px-0.5">{item.label}</span>
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side="right"><p>{item.label}</p></TooltipContent>
                </Tooltip>
              </TooltipProvider>
            ))}
          </div>

          {/* Left panel */}
          <div className="w-72 bg-white border-r flex flex-col shrink-0 shadow-sm">
            <ScrollArea className="flex-1">
              <div className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <h2 className="text-xl font-bold text-slate-800">
                    {activeLeftTab === "creative-render" && "Creative Render"}
                    {activeLeftTab === "realistic-render" && "Realistic Render"}
                    {activeLeftTab === "style-transfer" && "Style Transfer"}
                    {activeLeftTab === "empty-room" && "Empty Room"}
                    {activeLeftTab === "auto-furnish" && "Auto Furnish"}
                    {activeLeftTab === "auto-edit" && "Auto Edit Pro"}
                  </h2>
                  <div className="w-8 h-8 bg-amber-100 rounded-full flex items-center justify-center">
                    <Lightbulb className="w-5 h-5 text-amber-500" />
                  </div>
                </div>
                <p className="text-sm text-slate-500 mb-6 leading-relaxed">
                  {activeLeftTab === "creative-render" && "Transform your sketches with AI. Add a style prompt, and our AI will completely render the space."}
                  {activeLeftTab === "realistic-render" && "Generate photorealistic renders that look like professional photographs."}
                  {activeLeftTab === "style-transfer" && "Transfer a specific style from one image to your room design."}
                  {activeLeftTab === "empty-room" && "Remove all furniture and objects to see the empty room structure."}
                  {activeLeftTab === "auto-furnish" && "Let AI automatically furnish your empty room with optimal layouts."}
                  {activeLeftTab === "auto-edit" && "Advanced AI editing with professional-grade enhancements."}
                </p>

                <div className="mb-6">
                  <h3 className="font-semibold text-slate-800 mb-3">Define your Space</h3>
                  <div className="flex gap-2 mb-3">
                    <button onClick={() => setSpaceType("interior")}
                      className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg font-medium text-sm transition-all ${spaceType === "interior" ? "bg-blue-600 text-white shadow-md" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}>
                      <Sofa className="w-4 h-4" /> Interior
                    </button>
                    <button onClick={() => setSpaceType("exterior")}
                      className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg font-medium text-sm transition-all ${spaceType === "exterior" ? "bg-blue-600 text-white shadow-md" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}>
                      <Home className="w-4 h-4" /> Exterior
                    </button>
                  </div>
                  <button onClick={() => setSpaceType("floor-plan")}
                    className={`w-full flex items-center justify-center gap-2 py-2.5 rounded-lg border-2 transition-all ${spaceType === "floor-plan" ? "border-blue-400 bg-blue-50 text-blue-600" : "border-dashed border-slate-300 text-slate-600 hover:border-blue-400 hover:text-blue-600"}`}>
                    <Layers className="w-4 h-4" /> Floor Plan
                  </button>
                </div>

                <div className="mb-6">
                  <h3 className="font-semibold text-slate-800 mb-3">Options</h3>
                  <div className="space-y-4 bg-slate-50 rounded-xl p-4">
                    <div>
                      <Label className="text-xs font-medium text-slate-600 mb-2 block">Lighting</Label>
                      <Popover open={isLightingDropdownOpen} onOpenChange={setIsLightingDropdownOpen}>
                        <PopoverTrigger asChild>
                          <button className="w-full h-10 bg-white border rounded-lg flex items-center px-3 gap-2 hover:border-blue-400 transition-colors">
                            <span className="text-lg">{selectedLightingObj?.icon || "☀️"}</span>
                            <span className="text-sm text-slate-700 flex-1 text-left">{selectedLightingObj?.name || "None"}</span>
                            <ChevronDown className="w-4 h-4 text-slate-400" />
                          </button>
                        </PopoverTrigger>
                        <PopoverContent className="w-64 p-2" align="start">
                          <div className="grid grid-cols-2 gap-2">
                            {lightingOptions.map(light => (
                              <button key={light.id} onClick={() => { setSelectedLighting(light.id); setIsLightingDropdownOpen(false); }}
                                className={`flex items-center gap-2 p-2 rounded-lg transition-colors ${selectedLighting === light.id ? "bg-blue-50 border border-blue-200" : "hover:bg-slate-50"}`}>
                                <span className="text-xl">{light.icon}</span>
                                <span className="text-xs text-slate-600">{light.name}</span>
                              </button>
                            ))}
                          </div>
                        </PopoverContent>
                      </Popover>
                    </div>

                    <div>
                      <Label className="text-xs font-medium text-slate-600 mb-2 block">Color Palette</Label>
                      <Popover open={isColorDropdownOpen} onOpenChange={setIsColorDropdownOpen}>
                        <PopoverTrigger asChild>
                          <button className="w-full h-10 bg-white border rounded-lg flex items-center px-3 gap-2 hover:border-blue-400 transition-colors">
                            {selectedColorPalette === "none" ? <span className="text-sm text-slate-500">None</span> : (
                              <div className="flex gap-0.5">{selectedColorObj?.colors.map((c, i) => <div key={i} className="w-5 h-5 rounded" style={{ backgroundColor: c }} />)}</div>
                            )}
                            <ChevronDown className="w-4 h-4 ml-auto text-slate-400" />
                          </button>
                        </PopoverTrigger>
                        <PopoverContent className="w-72 p-2" align="start">
                          <div className="space-y-1 max-h-64 overflow-y-auto">
                            {colorPalettes.map(palette => (
                              <button key={palette.id} onClick={() => { setSelectedColorPalette(palette.id); setIsColorDropdownOpen(false); }}
                                className={`w-full flex items-center gap-2 p-2 rounded-lg transition-colors ${selectedColorPalette === palette.id ? "bg-blue-50 border border-blue-200" : "hover:bg-slate-50"}`}>
                                {palette.colors.length > 0 ? (
                                  <><div className="flex gap-0.5">{palette.colors.map((c, i) => <div key={i} className="w-6 h-6 rounded" style={{ backgroundColor: c }} />)}</div>
                                    <span className="text-xs text-slate-600 ml-2">{palette.name}</span></>
                                ) : <span className="text-sm text-slate-600">{palette.name}</span>}
                                {selectedColorPalette === palette.id && <Check className="w-4 h-4 text-blue-600 ml-auto" />}
                              </button>
                            ))}
                          </div>
                        </PopoverContent>
                      </Popover>
                    </div>

                    <div className="flex items-center justify-between">
                      <Label className="text-xs font-medium text-slate-600">Basic Settings</Label>
                      <Switch checked={basicSettings} onCheckedChange={setBasicSettings} />
                    </div>

                    <div>
                      <div className="flex items-center gap-1 mb-2">
                        <Label className="text-xs font-medium text-slate-600">Select AI creativity level</Label>
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger><Info className="w-3 h-3 text-slate-400" /></TooltipTrigger>
                            <TooltipContent><p className="text-xs">Higher = more creative, Lower = more precise</p></TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      </div>
                      <Slider value={creativityLevel} onValueChange={setCreativityLevel} max={100} step={1} className="w-full" />
                      <div className="flex justify-between mt-1">
                        <span className="text-[10px] text-slate-400">Precise</span>
                        <span className="text-[10px] text-slate-400">Balance</span>
                        <span className="text-[10px] text-slate-400">Creative</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mb-6">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-semibold text-slate-800">Custom Style Prompt</h3>
                    {customStylePrompt.trim() && (
                      <span className="text-[10px] font-semibold text-emerald-600 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full flex items-center gap-1">
                        <Check className="w-2.5 h-2.5" /> Active
                      </span>
                    )}
                  </div>
                  <textarea value={customStylePrompt} onChange={e => setCustomStylePrompt(e.target.value)}
                    placeholder="e.g., Modern minimalist with warm wood tones, sleek lines, geometric shapes, soft ambient lighting, neutral palette..."
                    className="w-full h-28 p-3 text-sm rounded-lg border border-slate-200 bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none resize-none" />
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {["warm wood tones", "marble surfaces", "gold accents", "soft pastel colors", "industrial exposed brick", "japandi zen"].map(chip => (
                      <button key={chip} onClick={() => setCustomStylePrompt(prev => prev ? `${prev}, ${chip}` : chip)}
                        className="text-[10px] px-2 py-1 rounded-full bg-slate-100 text-slate-500 hover:bg-blue-50 hover:text-blue-600 border border-slate-200 hover:border-blue-200 transition-all">
                        + {chip}
                      </button>
                    ))}
                  </div>
                  <p className="text-[10px] text-slate-400 mt-2 flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-blue-400" />
                    Your prompt directly guides the AI — it overrides the style preset
                  </p>
                </div>
              </div>
            </ScrollArea>
          </div>

          {/* Main canvas area */}
          <div className="flex-1 flex flex-col overflow-hidden min-h-0">
            <div className="flex-1 relative p-6 min-h-0" ref={containerRef}>
              {!interactiveMode && (
                <div className="absolute left-6 top-1/2 -translate-y-1/2 flex flex-col gap-2 bg-white rounded-xl shadow-lg p-1.5 border z-10">
                  {[
                    { id: "select", icon: Move, label: "Select" },
                    { id: "draw", icon: Pencil, label: "Draw" },
                    { id: "erase", icon: Eraser, label: "Erase" },
                    { id: "pan", icon: Hand, label: "Pan" },
                  ].map(tool => (
                    <TooltipProvider key={tool.id} delayDuration={200}>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <button onClick={() => setActiveTool(tool.id as CanvasTool)}
                            className={`w-9 h-9 rounded-lg flex items-center justify-center transition-colors ${activeTool === tool.id ? "bg-blue-600 text-white" : "text-slate-500 hover:bg-slate-100 hover:text-slate-700"}`}>
                            <tool.icon className="w-4 h-4" />
                          </button>
                        </TooltipTrigger>
                        <TooltipContent side="right"><p>{tool.label}</p></TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  ))}
                  <div className="h-px bg-slate-200 my-1" />
                  {[
                    { icon: RotateCcw, label: "Reset", action: resetCanvas },
                    { icon: ZoomIn, label: "Zoom In", action: () => setZoom(z => Math.min(z + 0.2, 3)) },
                    { icon: ZoomOut, label: "Zoom Out", action: () => setZoom(z => Math.max(z - 0.2, 0.5)) },
                  ].map(tool => (
                    <TooltipProvider key={tool.label} delayDuration={200}>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <button onClick={tool.action} className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 hover:text-slate-700 transition-colors">
                            <tool.icon className="w-4 h-4" />
                          </button>
                        </TooltipTrigger>
                        <TooltipContent side="right"><p>{tool.label}</p></TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  ))}
                  {(activeTool === "draw" || activeTool === "erase") && (
                    <>
                      <div className="h-px bg-slate-200 my-1" />
                      <div className="px-1">
                        <Label className="text-[9px] text-slate-400 block mb-1">Size</Label>
                        <Slider value={[brushSize]} onValueChange={([v]) => setBrushSize(v)} min={2} max={50} step={1} orientation="vertical" className="h-16" />
                      </div>
                      {activeTool === "draw" && (
                        <div className="px-1">
                          <Label className="text-[9px] text-slate-400 block mb-1">Color</Label>
                          <input type="color" value={brushColor} onChange={e => setBrushColor(e.target.value)} className="w-7 h-7 rounded cursor-pointer" />
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}

              {interactiveMode && (
                <div className="absolute left-6 top-1/2 -translate-y-1/2 flex flex-col gap-2 bg-white rounded-xl shadow-lg p-2 border z-10">
                  <TooltipProvider delayDuration={200}>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <button onClick={() => setInteractiveMode(false)}
                          className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 transition-colors">
                          <Pencil className="w-4 h-4" />
                        </button>
                      </TooltipTrigger>
                      <TooltipContent side="right"><p>Draw Mode</p></TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                  <TooltipProvider delayDuration={200}>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <button
                          className="w-9 h-9 rounded-lg flex items-center justify-center bg-violet-600 text-white shadow-lg shadow-violet-500/30">
                          <BoxSelect className="w-4 h-4" />
                        </button>
                      </TooltipTrigger>
                      <TooltipContent side="right"><p>Select Mode (Active)</p></TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </div>
              )}

              <div className="max-w-4xl mx-auto h-full flex flex-col">
                {activeTopTab === "generate" && (
                  <>
                    {!uploadedImage ? (
                      <div onClick={() => fileInputRef.current?.click()}
                        className="flex-1 bg-white rounded-2xl border-2 border-dashed border-slate-300 flex flex-col items-center justify-center cursor-pointer hover:border-blue-400 hover:bg-blue-50/30 transition-all shadow-lg">
                        <div className="w-16 h-16 bg-blue-50 rounded-2xl flex items-center justify-center mb-4">
                          <Upload className="w-8 h-8 text-blue-500" />
                        </div>
                        <h3 className="text-xl font-bold text-slate-800 mb-2">Upload your image here</h3>
                        <p className="text-sm text-slate-500 mb-4">JPG, PNG, WEBP or HEIC format</p>
                        <p className="text-sm text-blue-600 hover:underline">or choose from your render history</p>
                        <input ref={fileInputRef} type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                      </div>
                    ) : (
                      <div className="flex-1 flex flex-col">
                        <div className="flex-1 relative overflow-hidden rounded-2xl shadow-lg border bg-black" style={{ minHeight: 0 }}>

                          {generatedImages.length > 0 && interactiveMode ? (
                            <div className="absolute inset-0 flex flex-col">
                              <InteractiveImageSelector
                                imageUrl={generatedImages[selectedGeneratedIndex].url}
                                selectedSpace={selectedSpace}
                                router={router}
                                onOpenFullEditor={(items) => {
                                  setFurnitureEditorInitialItems(items);
                                  setShowFurnitureEditor(true);
                                }}
                              />
                              <div className="absolute bottom-4 left-4 right-4 flex gap-2 z-50 pointer-events-none">
                                <div className="flex gap-2 pointer-events-auto">
                                  <Button variant="secondary" size="sm" className="gap-1 bg-white/90 backdrop-blur-sm shadow-lg"
                                    onClick={() => downloadImage(generatedImages[selectedGeneratedIndex].url, `design-${selectedGeneratedIndex}`)}>
                                    <Download className="w-4 h-4" /> Download
                                  </Button>
                                  <Button variant="secondary" size="sm" className="gap-1 bg-white/90 backdrop-blur-sm shadow-lg">
                                    <Heart className="w-4 h-4" /> Save
                                  </Button>
                                  <Button variant="secondary" size="sm" className="gap-1 bg-white/90 backdrop-blur-sm shadow-lg" onClick={() => setShowCompareModal(true)}>
                                    <ChevronsLeftRight className="w-4 h-4" /> Compare
                                  </Button>
                                </div>
                                <div className="ml-auto flex gap-2 pointer-events-auto">
                                  {/* CHANGE 3: 3D Editor Button in Interactive Mode - ADDED */}
                                  <Button size="sm"
                                    className="gap-1.5 text-white shadow-lg border-0"
                                    style={{
                                      background: "linear-gradient(135deg, #6366f1, #8b5cf6)",
                                      boxShadow: "0 4px 20px rgba(99,102,241,0.4)",
                                    }}
                                    onClick={() =>
                                      router.push(
                                        `/3d-editor?image=${encodeURIComponent(
                                          generatedImages[selectedGeneratedIndex]?.url || ""
                                        )}&room=${encodeURIComponent(selectedSpace.toLowerCase().includes("living") ? "living" : "bedroom")}`
                                      )
                                    }
                                  >
                                    <Move3d className="w-4 h-4" /> Open 3D Editor
                                    <span className="ml-0.5 px-1.5 py-0.5 bg-white/20 rounded text-[10px] font-bold">NEW</span>
                                  </Button>
                                  <Button size="sm" variant="secondary"
                                    className="gap-1.5 bg-white/90 backdrop-blur-sm shadow-lg"
                                    onClick={() => setInteractiveMode(false)}>
                                    <Pencil className="w-3.5 h-3.5" /> Draw Mode
                                  </Button>
                                  <Button size="sm"
                                    className="gap-1.5 bg-gradient-to-r from-teal-500 to-cyan-500 hover:from-teal-600 hover:to-cyan-600 text-white shadow-lg shadow-teal-500/30 border-0"
                                    onClick={() => { setFurnitureEditorInitialItems([]); setShowFurnitureEditor(true); }}>
                                    <Sofa className="w-4 h-4" /> Full Editor
                                    <span className="ml-0.5 px-1.5 py-0.5 bg-white/20 rounded text-[10px] font-bold">PRO</span>
                                  </Button>
                                </div>
                              </div>
                            </div>

                          ) : generatedImages.length > 0 ? (
                            <>
                              <Image src={generatedImages[selectedGeneratedIndex]?.url} alt="Generated Design"
                                fill className="object-contain" unoptimized />
                              <div className="absolute bottom-4 left-4 right-4 flex gap-2 z-10">
                                <Button variant="secondary" size="sm" className="gap-1"
                                  onClick={() => downloadImage(generatedImages[selectedGeneratedIndex].url, `design-${selectedGeneratedIndex}`)}>
                                  <Download className="w-4 h-4" /> Download
                                </Button>
                                <Button variant="secondary" size="sm" className="gap-1">
                                  <Heart className="w-4 h-4" /> Save
                                </Button>
                                <Button variant="secondary" size="sm" className="gap-1" onClick={() => setShowCompareModal(true)}>
                                  <ChevronsLeftRight className="w-4 h-4" /> Compare
                                </Button>
                                <div className="ml-auto flex gap-2">
                                  {/* CHANGE 2: 3D Editor Button in Normal View - ADDED */}
                                  <Button size="sm"
                                    className="gap-1.5 text-white shadow-lg border-0"
                                    style={{
                                      background: "linear-gradient(135deg, #6366f1, #8b5cf6)",
                                      boxShadow: "0 4px 20px rgba(99,102,241,0.4)",
                                    }}
                                    onClick={() =>
                                      router.push(
                                        `/3d-editor?image=${encodeURIComponent(
                                          generatedImages[selectedGeneratedIndex]?.url || ""
                                        )}&room=${encodeURIComponent(selectedSpace.toLowerCase().includes("living") ? "living" : "bedroom")}`
                                      )
                                    }
                                  >
                                    <Move3d className="w-4 h-4" /> Open 3D Editor
                                    <span className="ml-0.5 px-1.5 py-0.5 bg-white/20 rounded text-[10px] font-bold">NEW</span>
                                  </Button>
                                  <Button size="sm"
                                    className="gap-1.5 bg-gradient-to-r from-violet-500 to-indigo-600 hover:from-violet-600 hover:to-indigo-700 text-white shadow-lg shadow-violet-500/30 border-0"
                                    onClick={() => setInteractiveMode(true)}>
                                    <BoxSelect className="w-4 h-4" /> Select & Recolor
                                    <span className="ml-0.5 px-1.5 py-0.5 bg-white/20 rounded text-[10px] font-bold">AI</span>
                                  </Button>
                                  <Button size="sm"
                                    className="gap-1.5 bg-gradient-to-r from-teal-500 to-cyan-500 hover:from-teal-600 hover:to-cyan-600 text-white shadow-lg shadow-teal-500/30 border-0"
                                    onClick={() => setShowFurnitureEditor(true)}>
                                    <Sofa className="w-4 h-4" /> Edit Furniture
                                    <span className="ml-0.5 px-1.5 py-0.5 bg-white/20 rounded text-[10px] font-bold">PRO</span>
                                  </Button>
                                </div>
                              </div>
                            </>
                          ) : (
                            <canvas ref={canvasRef} width={canvasSize.width} height={canvasSize.height}
                              className="absolute inset-0 w-full h-full" style={{ cursor: getCursor() }}
                              onMouseDown={handleCanvasMouseDown} onMouseMove={handleCanvasMouseMove}
                              onMouseUp={handleCanvasMouseUp} onMouseLeave={handleCanvasMouseUp} />
                          )}

                          <button onClick={() => { setUploadedImage(null); setGeneratedImages([]); setRenderProgress([]); setPaths([]); setRecommendations([]); setInteractiveMode(false); }}
                            className="absolute top-4 right-4 w-8 h-8 bg-red-500 text-white rounded-full flex items-center justify-center hover:bg-red-600 transition-colors shadow-lg z-50">
                            <X className="w-4 h-4" />
                          </button>
                        </div>

                        {generatedImages.length > 0 && (
                          <div className="flex items-center justify-between mt-3 gap-3">
                            <div className="flex items-center gap-2 overflow-x-auto">
                              {generatedImages.map((img, i) => (
                                <button key={i} onClick={() => { setSelectedGeneratedIndex(i); }}
                                  className={`relative shrink-0 w-24 h-16 rounded-lg overflow-hidden border-2 transition-all ${selectedGeneratedIndex === i ? "border-blue-600 ring-2 ring-blue-300" : "border-slate-200 hover:border-blue-400"}`}>
                                  <Image src={img.url} alt={`Variation ${i + 1}`} fill className="object-cover" unoptimized />
                                  {selectedGeneratedIndex === i && (
                                    <div className="absolute inset-0 bg-blue-600/20 flex items-center justify-center">
                                      <Check className="w-5 h-5 text-white drop-shadow-lg" />
                                    </div>
                                  )}
                                </button>
                              ))}
                              <button className="shrink-0 w-24 h-16 rounded-lg border-2 border-dashed border-slate-300 flex flex-col items-center justify-center hover:border-blue-400 transition-colors">
                                <History className="w-4 h-4 text-slate-400 mb-1" />
                                <span className="text-[10px] text-slate-500">History</span>
                              </button>
                            </div>

                            <div className="shrink-0 flex items-center gap-1.5 bg-slate-100 rounded-full p-1 border">
                              <button
                                onClick={() => setInteractiveMode(false)}
                                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${!interactiveMode ? "bg-white text-slate-800 shadow-sm" : "text-slate-500"}`}
                              >
                                <Pencil className="w-3 h-3" /> Draw
                              </button>
                              <button
                                onClick={() => setInteractiveMode(true)}
                                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${interactiveMode ? "bg-violet-600 text-white shadow-sm shadow-violet-500/40" : "text-slate-500"}`}
                              >
                                <BoxSelect className="w-3 h-3" /> Select
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </>
                )}

                {activeTopTab === "remove-replace" && (
                  <div className="flex-1 flex flex-col">
                    <div className="bg-white rounded-xl p-4 mb-4 shadow-sm">
                      <div className="flex gap-2 mb-4">
                        <button onClick={() => setRemoveReplaceMode("remove")}
                          className={`flex-1 py-2 px-4 rounded-lg font-medium text-sm transition-all flex items-center justify-center gap-2 ${removeReplaceMode === "remove" ? "bg-red-500 text-white" : "bg-slate-100 text-slate-600"}`}>
                          <Trash2 className="w-4 h-4" /> Remove Objects
                        </button>
                        <button onClick={() => setRemoveReplaceMode("replace")}
                          className={`flex-1 py-2 px-4 rounded-lg font-medium text-sm transition-all flex items-center justify-center gap-2 ${removeReplaceMode === "replace" ? "bg-blue-500 text-white" : "bg-slate-100 text-slate-600"}`}>
                          <Replace className="w-4 h-4" /> Replace Objects
                        </button>
                      </div>
                      <p className="text-sm text-slate-500">
                        {removeReplaceMode === "remove" ? "Draw over objects you want to remove from the image" : "Draw over objects you want to replace, then describe what to replace with"}
                      </p>
                    </div>
                    {!uploadedImage ? (
                      <div onClick={() => fileInputRef.current?.click()}
                        className="flex-1 bg-white rounded-2xl border-2 border-dashed border-slate-300 flex flex-col items-center justify-center cursor-pointer hover:border-blue-400 transition-all">
                        <Upload className="w-12 h-12 text-slate-400 mb-4" />
                        <p className="text-slate-600">Upload an image to start editing</p>
                        <input ref={fileInputRef} type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                      </div>
                    ) : (
                      <div className="flex-1 relative bg-white rounded-2xl overflow-hidden shadow-lg border">
                        <canvas ref={canvasRef} width={canvasSize.width} height={canvasSize.height}
                          className="absolute inset-0 w-full h-full" style={{ cursor: "crosshair" }}
                          onMouseDown={handleCanvasMouseDown} onMouseMove={handleCanvasMouseMove}
                          onMouseUp={handleCanvasMouseUp} onMouseLeave={handleCanvasMouseUp} />
                        <Button onClick={handleRemoveReplace} disabled={isGenerating}
                          className="absolute bottom-4 right-4 bg-blue-600 hover:bg-blue-700">
                          {isGenerating ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                          Apply {removeReplaceMode === "remove" ? "Removal" : "Replacement"}
                        </Button>
                      </div>
                    )}
                  </div>
                )}

                {activeTopTab === "collage" && (
                  <div className="flex-1 flex flex-col">
                    <div className="bg-white rounded-xl p-4 mb-4 shadow-sm">
                      <h3 className="font-semibold text-slate-800 mb-2">Create Collage</h3>
                      <p className="text-sm text-slate-500 mb-4">Select multiple generated designs to create a comparison collage</p>
                      <div className="grid grid-cols-4 gap-2">
                        {generatedImages.map((img, i) => (
                          <button key={i} onClick={() => {
                            if (collageImages.includes(img.url)) setCollageImages(collageImages.filter(u => u !== img.url));
                            else setCollageImages([...collageImages, img.url]);
                          }}
                            className={`relative aspect-square rounded-lg overflow-hidden border-2 transition-all ${collageImages.includes(img.url) ? "border-blue-600 ring-2 ring-blue-300" : "border-slate-200"}`}>
                            <Image src={img.url} alt={`Design ${i + 1}`} fill className="object-cover" unoptimized />
                            {collageImages.includes(img.url) && (
                              <div className="absolute top-1 right-1 w-5 h-5 bg-blue-600 rounded-full flex items-center justify-center">
                                <Check className="w-3 h-3 text-white" />
                              </div>
                            )}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="flex-1 bg-white rounded-2xl border-2 border-dashed border-slate-300 flex flex-col items-center justify-center">
                      {collageImages.length > 0 ? (
                        <div className="p-4 w-full">
                          <div className="grid gap-2 grid-cols-2">
                            {collageImages.map((url, i) => (
                              <div key={i} className="relative aspect-video rounded-lg overflow-hidden">
                                <Image src={url} alt={`Collage ${i + 1}`} fill className="object-cover" unoptimized />
                              </div>
                            ))}
                          </div>
                          <Button onClick={handleCollage} disabled={isGenerating} className="mt-4 w-full">
                            {isGenerating ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <LayoutGrid className="w-4 h-4 mr-2" />}
                            Create Collage
                          </Button>
                        </div>
                      ) : (
                        <><LayoutGrid className="w-12 h-12 text-slate-400 mb-4" /><p className="text-slate-600">Select designs above to create a collage</p></>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Bottom bar */}
            <div className="bg-white border-t shadow-lg shrink-0">
              {(selectedSpace || selectedStyle || customStylePrompt || selectedLighting !== "none" || selectedColorPalette !== "none") && (
                <div className="px-6 py-3 border-b bg-slate-50 flex items-start gap-4 flex-wrap">
                  {selectedSpace && (
                    <div className="flex items-center gap-2 bg-white rounded-full px-3 py-1.5 border shadow-sm">
                      <Home className="w-3.5 h-3.5 text-blue-600" />
                      <span className="text-sm font-medium text-slate-700">{selectedSpace}</span>
                      <button onClick={() => setSelectedSpace("")} className="text-slate-400 hover:text-slate-600"><X className="w-3.5 h-3.5" /></button>
                    </div>
                  )}
                  {(selectedStyle || customStylePrompt) && (
                    <div className="flex items-center gap-2 bg-white rounded-full px-3 py-1.5 border shadow-sm">
                      <Paintbrush className="w-3.5 h-3.5 text-purple-600" />
                      <span className="text-sm font-medium text-slate-700">
                        {customStylePrompt ? customStylePrompt.substring(0, 30) + (customStylePrompt.length > 30 ? "..." : "") : selectedStyleObj?.name}
                      </span>
                      <button onClick={() => { setSelectedStyle(""); setCustomStylePrompt(""); }} className="text-slate-400 hover:text-slate-600"><X className="w-3.5 h-3.5" /></button>
                    </div>
                  )}
                  {selectedLighting !== "none" && (
                    <div className="flex items-center gap-2 bg-white rounded-full px-3 py-1.5 border shadow-sm">
                      <span className="text-sm">{selectedLightingObj?.icon}</span>
                      <span className="text-sm font-medium text-slate-700">{selectedLightingObj?.name}</span>
                      <button onClick={() => setSelectedLighting("none")} className="text-slate-400 hover:text-slate-600"><X className="w-3.5 h-3.5" /></button>
                    </div>
                  )}
                  {selectedColorPalette !== "none" && (
                    <div className="flex items-center gap-2 bg-white rounded-full px-3 py-1.5 border shadow-sm">
                      <div className="flex gap-0.5">{selectedColorObj?.colors.slice(0, 3).map((c, i) => <div key={i} className="w-3.5 h-3.5 rounded-full" style={{ backgroundColor: c }} />)}</div>
                      <span className="text-sm font-medium text-slate-700">{selectedColorObj?.name}</span>
                      <button onClick={() => setSelectedColorPalette("none")} className="text-slate-400 hover:text-slate-600"><X className="w-3.5 h-3.5" /></button>
                    </div>
                  )}
                </div>
              )}

              <div className="px-6 py-4 flex items-center gap-6">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-slate-600">Mode</span>
                  <Select defaultValue="preset">
                    <SelectTrigger className="w-32 bg-slate-100 border-0">
                      <Sparkles className="w-4 h-4 mr-2 text-slate-500" />
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="preset">Preset</SelectItem>
                      <SelectItem value="custom">Custom</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-slate-600">Spaces</span>
                  <Popover open={isSpaceDropdownOpen} onOpenChange={setIsSpaceDropdownOpen}>
                    <PopoverTrigger asChild>
                      <button className="min-w-[160px] h-10 bg-slate-100 rounded-lg flex items-center justify-between px-3 text-sm text-slate-700 hover:bg-slate-200 transition-colors">
                        {selectedSpace || "Select Space"}<ChevronDown className="w-4 h-4 text-slate-400" />
                      </button>
                    </PopoverTrigger>
                    <PopoverContent className="w-80 p-0" align="start">
                      <div className="p-2 border-b">
                        <div className="relative">
                          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                          <Input placeholder="Search space type" value={spaceSearchQuery} onChange={e => setSpaceSearchQuery(e.target.value)} className="pl-9 bg-slate-50 border-slate-200" />
                        </div>
                      </div>
                      {spaceType !== "exterior" && (
                        <div className="flex border-b">
                          {[
                            { id: "residential", icon: Home, label: "Residential" },
                            { id: "commercial", icon: Building2, label: "Commercial" },
                            { id: "event", icon: Calendar, label: "Event" },
                          ].map(cat => (
                            <button key={cat.id} onClick={() => setSpaceCategory(cat.id as SpaceCategory)}
                              className={`flex-1 py-2.5 text-sm font-medium transition-colors ${spaceCategory === cat.id ? "text-blue-600 border-b-2 border-blue-600 bg-blue-50" : "text-slate-500 hover:text-slate-700 hover:bg-slate-50"}`}>
                              {cat.label}
                            </button>
                          ))}
                        </div>
                      )}
                      <ScrollArea className="h-64">
                        <div className="p-2">
                          {getSpacesList().map(space => (
                            <button key={space} onClick={() => { setSelectedSpace(space); setIsSpaceDropdownOpen(false); }}
                              className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${selectedSpace === space ? "bg-blue-50 text-blue-700 font-medium" : "text-slate-600 hover:bg-slate-100"}`}>
                              {space}
                            </button>
                          ))}
                        </div>
                      </ScrollArea>
                    </PopoverContent>
                  </Popover>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-slate-600">Style</span>
                  <Popover open={isStyleDropdownOpen} onOpenChange={setIsStyleDropdownOpen}>
                    <PopoverTrigger asChild>
                      <button className="min-w-[160px] h-10 bg-slate-100 rounded-lg flex items-center justify-between px-3 text-sm text-slate-700 hover:bg-slate-200 transition-colors">
                        {selectedStyle ? designStyles.find(s => s.id === selectedStyle)?.name : "Select Style"}
                        <ChevronDown className="w-4 h-4 text-slate-400" />
                      </button>
                    </PopoverTrigger>
                    <PopoverContent className="w-[500px] p-0" align="start">
                      <div className="p-3 border-b">
                        <div className="relative">
                          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                          <Input placeholder="Search styles" value={styleSearchQuery} onChange={e => setStyleSearchQuery(e.target.value)} className="pl-9 bg-slate-50" />
                        </div>
                      </div>
                      <ScrollArea className="h-80">
                        <div className="p-3 grid grid-cols-4 gap-3">
                          {getFilteredStyles().map(style => (
                            <button key={style.id} onClick={() => { setSelectedStyle(style.id); setIsStyleDropdownOpen(false); }}
                              className={`relative rounded-xl overflow-hidden border-2 transition-all aspect-square ${selectedStyle === style.id ? "border-blue-600 ring-2 ring-blue-300" : "border-transparent hover:border-blue-300"}`}>
                              <Image src={style.image} alt={style.name} fill className="object-cover" unoptimized />
                              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                              <span className="absolute bottom-1 left-1 right-1 text-[10px] font-medium text-white text-center leading-tight">{style.name}</span>
                              {selectedStyle === style.id && (
                                <div className="absolute top-1 right-1 w-5 h-5 bg-blue-600 rounded-full flex items-center justify-center">
                                  <Check className="w-3 h-3 text-white" />
                                </div>
                              )}
                            </button>
                          ))}
                        </div>
                      </ScrollArea>
                    </PopoverContent>
                  </Popover>
                </div>

                <div className="flex-1" />

                <div className="flex items-center gap-2">
                  <span className="hidden sm:flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full bg-violet-50 text-violet-700 border border-violet-200 font-medium">
                    <span className="w-1.5 h-1.5 rounded-full bg-violet-500 animate-pulse" /> Hugging Face AI
                  </span>
                  <Button onClick={handleGenerate} disabled={isGenerating || !uploadedImage}
                    className="bg-teal-600 hover:bg-teal-700 text-white px-6 h-11 gap-2 shadow-lg">
                    {isGenerating ? (
                      <><Loader2 className="w-4 h-4 animate-spin" /> Generating...</>
                    ) : (
                      <><Sparkles className="w-4 h-4" /> Generate <span className="ml-1 bg-white/20 px-2 py-0.5 rounded text-xs">4</span></>
                    )}
                  </Button>
                </div>
              </div>
            </div>

            {/* Render section */}
            <div className="bg-white border-t shrink-0 overflow-y-auto max-h-[260px]">
              <button onClick={() => setShowRenderSection(!showRenderSection)}
                className="w-full px-6 py-3 flex items-center justify-between hover:bg-slate-50 transition-colors sticky top-0 bg-white z-10 border-b">
                <h3 className="font-semibold text-slate-800">
                  Render {spaceType === "interior" ? "Interior" : spaceType === "exterior" ? "Exterior" : "Floor Plan"}
                </h3>
                {showRenderSection ? <ChevronUp className="w-5 h-5 text-slate-400" /> : <ChevronDown className="w-5 h-5 text-slate-400" />}
              </button>

              {showRenderSection && (
                <div className="px-6 pb-4 pt-3">
                  {isGenerating && renderProgress.length > 0 ? (
                    <div className="grid grid-cols-4 gap-4">
                      {renderProgress.map((rp, i) => (
                        <div key={i} className="bg-slate-50 rounded-2xl p-6 flex flex-col items-center justify-center min-h-[140px] border border-slate-200">
                          <span className="text-3xl font-bold text-blue-600 mb-2">{Math.round(rp.progress)}%</span>
                          <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden mb-2">
                            <div className="h-full bg-blue-600 rounded-full transition-all duration-300" style={{ width: `${rp.progress}%` }} />
                          </div>
                          <span className="text-xs text-slate-500 text-center">
                            {customStylePrompt ? "Applying your custom style…" : "Generating design…"}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : generatedImages.length > 0 ? (
                    <div className="grid grid-cols-4 gap-4">
                      {generatedImages.map((img, i) => (
                        <button key={i} onClick={() => setSelectedGeneratedIndex(i)}
                          className={`relative aspect-[4/3] rounded-xl overflow-hidden border-2 transition-all ${selectedGeneratedIndex === i ? "border-blue-600 ring-2 ring-blue-200" : "border-slate-200 hover:border-blue-300"}`}>
                          <Image src={img.url} alt={`Design ${i + 1}`} fill className="object-cover" unoptimized />
                          <div className="absolute bottom-2 right-2 bg-black/50 text-white text-[10px] px-2 py-1 rounded flex items-center gap-1">
                            <Download className="w-3 h-3" />
                          </div>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="grid grid-cols-4 gap-4">
                      {[1, 2, 3, 4].map(i => (
                        <div key={i} className="bg-slate-100 rounded-2xl aspect-[4/3] flex items-center justify-center border-2 border-dashed border-slate-200">
                          <span className="text-sm text-slate-400">Design {i}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {recommendations.length > 0 && (
                <div className="px-6 pb-4 border-t pt-4">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-semibold text-slate-800">AI Recommendations for Your Design</h3>
                    <Link href="/shop">
                      <Button variant="link" className="text-blue-600 text-xs gap-1 h-auto p-0">
                        View all in Shop <ExternalLink className="w-3 h-3" />
                      </Button>
                    </Link>
                  </div>
                  <div className="grid grid-cols-4 gap-4">
                    {recommendations.map(product => (
                      <div key={product.id} onClick={() => router.push(`/shop?search=${encodeURIComponent(product.name)}`)}
                        className="bg-white rounded-lg border border-slate-200 overflow-hidden hover:shadow-md transition-shadow cursor-pointer group">
                        <div className="relative aspect-square">
                          <Image src={product.imageUrl} alt={product.name} fill className="object-cover group-hover:scale-105 transition-transform duration-300" unoptimized />
                          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors" />
                        </div>
                        <div className="p-2">
                          <p className="text-xs font-medium text-slate-800 truncate">{product.name}</p>
                          <div className="flex items-center justify-between mt-1">
                            <p className="text-xs text-blue-600 font-bold">${product.price}</p>
                            <ShoppingCart className="w-3 h-3 text-slate-400 group-hover:text-blue-600" />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Compare Modal */}
        <Dialog open={showCompareModal} onOpenChange={setShowCompareModal}>
          <DialogContent className="max-w-5xl p-0 overflow-hidden">
            <DialogHeader className="p-4 border-b flex flex-row items-center justify-between">
              <DialogTitle className="flex items-center gap-4">
                <span>Compare View</span>
                <Switch checked={compareViewEnabled} onCheckedChange={setCompareViewEnabled} />
              </DialogTitle>
              <Button variant="outline" size="sm" className="gap-2"
                onClick={() => downloadImage(generatedImages[selectedGeneratedIndex]?.url, "design")}>
                <Download className="w-4 h-4" /> Download
              </Button>
            </DialogHeader>

            <div className="relative bg-slate-100">
              <div className="flex items-center justify-center">
                <button onClick={() => setSelectedGeneratedIndex(Math.max(0, selectedGeneratedIndex - 1))}
                  className="absolute left-4 z-20 w-12 h-12 bg-white rounded-full shadow-lg flex items-center justify-center hover:bg-slate-50 transition-colors">
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <div className="relative w-full aspect-[16/10] overflow-hidden cursor-ew-resize"
                  onMouseMove={compareViewEnabled ? handleCompareSliderDrag : undefined}>
                  {uploadedImage && (
                    <div className="absolute inset-0"><Image src={uploadedImage} alt="Original" fill className="object-contain" unoptimized /></div>
                  )}
                  {generatedImages[selectedGeneratedIndex] && compareViewEnabled && (
                    <div className="absolute inset-0 overflow-hidden" style={{ clipPath: `inset(0 ${100 - comparePosition}% 0 0)` }}>
                      <Image src={generatedImages[selectedGeneratedIndex].url} alt="Generated" fill className="object-contain" unoptimized />
                    </div>
                  )}
                  {!compareViewEnabled && generatedImages[selectedGeneratedIndex] && (
                    <div className="absolute inset-0"><Image src={generatedImages[selectedGeneratedIndex].url} alt="Generated" fill className="object-contain" unoptimized /></div>
                  )}
                  {compareViewEnabled && (
                    <div className="absolute top-0 bottom-0 w-1 bg-white shadow-lg cursor-ew-resize z-10"
                      style={{ left: `${comparePosition}%`, transform: "translateX(-50%)" }}>
                      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-10 h-10 bg-white rounded-full shadow-lg flex items-center justify-center">
                        <ChevronsLeftRight className="w-5 h-5 text-slate-600" />
                      </div>
                    </div>
                  )}
                </div>
                <button onClick={() => setSelectedGeneratedIndex(Math.min(generatedImages.length - 1, selectedGeneratedIndex + 1))}
                  className="absolute right-4 z-20 w-12 h-12 bg-white rounded-full shadow-lg flex items-center justify-center hover:bg-slate-50 transition-colors">
                  <ArrowRight className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-4 border-t flex gap-3 justify-center">
              <Button className="bg-blue-600 hover:bg-blue-700 gap-2 px-8">
                <ExternalLink className="w-4 h-4" /> Continue Editing
              </Button>
              <Button variant="outline" className="gap-2 px-8">
                <Heart className="w-4 h-4" /> Save to Favorites
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </>
  );
}