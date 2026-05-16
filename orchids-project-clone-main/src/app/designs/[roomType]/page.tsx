"use client";

import { useState, useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import Navigation from "@/components/Navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import Image from "next/image";
import Link from "next/link";
import {
  Sparkles,
  ChevronLeft,
  Heart,
  Bed,
  Sofa,
  ChefHat,
  Bath,
  Utensils,
  Briefcase,
  Filter,
} from "lucide-react";
import {
  getTemplatesByRoom,
  propertyTypes,
  styleTypes,
  type DesignTemplate,
} from "@/data/design-templates";

const roomTypeConfig: Record<
  string,
  { label: string; icon: any; description: string }
> = {
  bedroom: {
    label: "Bedroom",
    icon: Bed,
    description: "Cozy and relaxing bedroom designs for 1BHK, 2BHK, 3BHK & Bungalows",
  },
  living: {
    label: "Living Room",
    icon: Sofa,
    description: "Comfortable and stylish living spaces for all property types",
  },
  kitchen: {
    label: "Kitchen",
    icon: ChefHat,
    description: "Modern and functional kitchen layouts for flats and bungalows",
  },
  bathroom: {
    label: "Bathroom",
    icon: Bath,
    description: "Luxurious bathroom interiors for every home size",
  },
  dining: {
    label: "Dining Room",
    icon: Utensils,
    description: "Elegant dining room setups for intimate to grand spaces",
  },
  office: {
    label: "Office",
    icon: Briefcase,
    description: "Productive workspace designs from compact to executive",
  },
};

export default function RoomDesignsPage() {
  const params = useParams();
  const router = useRouter();
  const roomType = params.roomType as string;

  const [selectedProperty, setSelectedProperty] = useState<string>("All");
  const [selectedStyle, setSelectedStyle] = useState<string>("All");

  const roomConfig = roomTypeConfig[roomType];
  const IconComponent = roomConfig?.icon;

  const allTemplates = useMemo(() => getTemplatesByRoom(roomType), [roomType]);

  const filteredTemplates = useMemo(() => {
    let templates = allTemplates;
    if (selectedProperty !== "All") {
      templates = templates.filter((t) => t.propertyType === selectedProperty);
    }
    if (selectedStyle !== "All") {
      templates = templates.filter((t) => t.style === selectedStyle);
    }
    return templates.slice(0, 50);
  }, [allTemplates, selectedProperty, selectedStyle]);

  if (!roomConfig) {
    router.push("/");
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      <Navigation />

      <div className="pt-24 pb-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="mb-8">
            <Button
              variant="ghost"
              onClick={() => router.push("/")}
              className="mb-6"
            >
              <ChevronLeft className="w-4 h-4 mr-2" />
              Back to Home
            </Button>

            <div className="flex items-center gap-4 mb-4">
              <div className="w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center">
                <IconComponent className="w-8 h-8 text-primary" />
              </div>
              <div>
                <h1 className="text-4xl md:text-5xl font-bold">
                  {roomConfig.label} Designs
                </h1>
                <p className="text-lg text-muted-foreground mt-1">
                  {roomConfig.description}
                </p>
              </div>
            </div>

            <div className="flex gap-4 mt-6">
              <Link href="/ai-design">
                <Button className="gap-2">
                  <Sparkles className="w-4 h-4" />
                  Create Your Own Design
                </Button>
              </Link>
            </div>
          </div>

          {/* Filters */}
          <div className="mb-8 bg-card rounded-xl border p-4 shadow-sm">
            <div className="flex items-center gap-2 mb-3">
              <Filter className="w-4 h-4 text-muted-foreground" />
              <span className="font-semibold text-sm">Filter Designs</span>
            </div>
            <div className="flex flex-wrap gap-6">
              {/* Property Type Filter */}
              <div>
                <label className="text-xs font-medium text-muted-foreground block mb-2">
                  Property Type
                </label>
                <div className="flex flex-wrap gap-2">
                  {["All", ...propertyTypes].map((type) => (
                    <button
                      key={type}
                      onClick={() => setSelectedProperty(type)}
                      className={`px-3 py-1.5 rounded-full text-sm font-medium transition-all ${
                        selectedProperty === type
                          ? "bg-primary text-primary-foreground shadow-md"
                          : "bg-muted text-muted-foreground hover:bg-muted/80"
                      }`}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>

              {/* Style Filter */}
              <div>
                <label className="text-xs font-medium text-muted-foreground block mb-2">
                  Style
                </label>
                <div className="flex flex-wrap gap-2">
                  {["All", ...styleTypes.slice(0, 8)].map((style) => (
                    <button
                      key={style}
                      onClick={() => setSelectedStyle(style)}
                      className={`px-3 py-1.5 rounded-full text-sm font-medium transition-all ${
                        selectedStyle === style
                          ? "bg-primary text-primary-foreground shadow-md"
                          : "bg-muted text-muted-foreground hover:bg-muted/80"
                      }`}
                    >
                      {style}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="mt-3 text-xs text-muted-foreground">
              Showing {filteredTemplates.length} of {allTemplates.length} designs
            </div>
          </div>

          {/* Designs Grid */}
          {filteredTemplates.length === 0 ? (
            <Card className="p-12">
              <div className="text-center space-y-4">
                <div className="w-20 h-20 bg-muted rounded-full flex items-center justify-center mx-auto">
                  <IconComponent className="w-10 h-10 text-muted-foreground" />
                </div>
                <h3 className="text-2xl font-bold">No Designs Found</h3>
                <p className="text-muted-foreground max-w-md mx-auto">
                  Try adjusting your filters or browse all {roomConfig.label.toLowerCase()} designs.
                </p>
                <Button
                  onClick={() => {
                    setSelectedProperty("All");
                    setSelectedStyle("All");
                  }}
                  className="gap-2 mt-4"
                >
                  Clear Filters
                </Button>
              </div>
            </Card>
          ) : (
            <div className="grid sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {filteredTemplates.map((template) => (
                <DesignCard key={template.id} template={template} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function DesignCard({ template }: { template: DesignTemplate }) {
  const [liked, setLiked] = useState(false);

  return (
    <Card className="overflow-hidden hover:shadow-lg transition-shadow group">
      <div className="relative aspect-[4/3] overflow-hidden">
        <Image
          src={template.imageUrl}
          alt={template.title}
          width={400}
          height={300}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          unoptimized
        />
        <div className="absolute top-3 right-3 flex gap-2">
          <Button
            size="sm"
            variant="secondary"
            className="rounded-full w-9 h-9 p-0"
            onClick={(e) => {
              e.preventDefault();
              setLiked(!liked);
            }}
          >
            <Heart
              className={`w-4 h-4 ${liked ? "fill-red-500 text-red-500" : ""}`}
            />
          </Button>
        </div>
        <div className="absolute top-3 left-3">
          <span className="bg-black/60 text-white text-[10px] font-medium px-2 py-1 rounded-full">
            {template.propertyType}
          </span>
        </div>
      </div>
      <CardContent className="p-4">
        <h3 className="font-semibold text-sm mb-1 line-clamp-1">{template.title}</h3>
        <p className="text-xs text-muted-foreground mb-2">{template.description}</p>
        <div className="flex items-center justify-between">
          <span className="text-xs bg-muted px-2 py-0.5 rounded-full">
            {template.style}
          </span>
          <Link href={`/ai-design`}>
            <Button variant="ghost" size="sm" className="text-xs gap-1 h-7">
              <Sparkles className="w-3 h-3" />
              Use Design
            </Button>
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
