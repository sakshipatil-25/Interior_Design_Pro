"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { 
  Download, 
  Heart, 
  Search, 
  ChevronLeft, 
  ChevronRight,
  Filter,
  Sparkles
} from "lucide-react";
import Image from "next/image";
import { toast } from "sonner";

const galleryImages = [
  { id: 1, title: "Modern Minimalist Living Room", category: "Living Room", image: "https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?w=800&q=80" },
  { id: 2, title: "Scandinavian Bedroom", category: "Bedroom", image: "https://images.unsplash.com/photo-1616594039964-ae9021a400a0?w=800&q=80" },
  { id: 3, title: "Industrial Kitchen", category: "Kitchen", image: "https://images.unsplash.com/photo-1556911220-bff31c812dba?w=800&q=80" },
  { id: 4, title: "Luxury Bathroom", category: "Bathroom", image: "https://images.unsplash.com/photo-1552321554-5fefe8c9ef14?w=800&q=80" },
  { id: 5, title: "Bohemian Dining Room", category: "Dining Room", image: "https://images.unsplash.com/photo-1617806118233-18e1de247200?w=800&q=80" },
  { id: 6, title: "Tech-Focused Home Office", category: "Office", image: "https://images.unsplash.com/photo-1497366216548-37526070297c?w=800&q=80" },
  { id: 7, title: "Cozy Balcony", category: "Balcony", image: "https://images.unsplash.com/photo-1582268611958-ebfd161ef9cf?w=800&q=80" },
  { id: 8, title: "Playful Kids Room", category: "Kids Room", image: "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=800&q=80" },
  { id: 9, title: "Elegant Guest Room", category: "Guest Room", image: "https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=800&q=80" },
  { id: 10, title: "Immersive Home Theater", category: "Home Theater", image: "https://images.unsplash.com/photo-1523755231516-e43fd2e8dca5?w=800&q=80" },
  { id: 11, title: "Classic Library", category: "Library", image: "https://images.unsplash.com/photo-1507842217343-583bb7270b66?w=800&q=80" },
  { id: 12, title: "Outdoor Relaxation Patio", category: "Outdoor Patio", image: "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=800&q=80" },
  { id: 13, title: "Rustic Living Room", category: "Living Room", image: "https://images.unsplash.com/photo-1583847268964-b28dc2f51ac9?w=800&q=80" },
  { id: 14, title: "Serene Zen Bedroom", category: "Bedroom", image: "https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?w=800&q=80" },
  { id: 15, title: "Modern Farmhouse Kitchen", category: "Kitchen", image: "https://images.unsplash.com/photo-1556912177-c54030639a60?w=800&q=80" },
  { id: 16, title: "Spa-like Bathroom", category: "Bathroom", image: "https://images.unsplash.com/photo-1584622650111-993a426fbf0a?w=800&q=80" },
];

const ITEMS_PER_PAGE = 8;

export default function GalleryPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [currentPage, setCurrentPage] = useState(1);
  const [savedImages, setSavedImages] = useState<Set<number>>(new Set());

  const categories = ["All", ...Array.from(new Set(galleryImages.map(img => img.category)))];

  const filteredImages = galleryImages.filter(img => {
    const matchesSearch = img.title.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === "All" || img.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const totalPages = Math.ceil(filteredImages.length / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const paginatedImages = filteredImages.slice(startIndex, startIndex + ITEMS_PER_PAGE);

  const handleDownload = async (imageUrl: string, title: string) => {
    try {
      const response = await fetch(imageUrl);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${title.replace(/\s+/g, "-")}.jpg`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      toast.success("Image download started!");
    } catch (error) {
      toast.error("Failed to download image");
    }
  };

  const toggleSave = (id: number) => {
    const newSaved = new Set(savedImages);
    if (newSaved.has(id)) {
      newSaved.delete(id);
      toast.success("Design removed from saved");
    } else {
      newSaved.add(id);
      toast.success("Design saved to your collection");
    }
    setSavedImages(newSaved);
  };

  return (
    <div className="min-h-screen bg-background pb-20">
      
      <main className="container mx-auto px-4 pt-24">
        {/* Header */}
        <div className="flex flex-col items-center text-center mb-12">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-sm font-medium mb-4">
            <Sparkles className="w-4 h-4" />
            <span>AI-Powered Design Gallery</span>
          </div>
          <h1 className="text-4xl md:text-5xl font-bold mb-4">Design Inspiration</h1>
          <p className="text-muted-foreground text-lg max-w-2xl">
            Explore thousands of AI-generated room designs. Save your favorites and download high-quality visualizations for your next project.
          </p>
        </div>

        {/* Filters and Search */}
        <div className="flex flex-col md:flex-row gap-4 mb-8 items-center justify-between">
          <div className="relative w-full md:w-96">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search designs..."
              className="pl-10"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
            />
          </div>
          
          <div className="flex gap-2 overflow-x-auto pb-2 w-full md:w-auto scrollbar-hide">
            {categories.map(cat => (
              <Button
                key={cat}
                variant={selectedCategory === cat ? "default" : "outline"}
                size="sm"
                onClick={() => {
                  setSelectedCategory(cat);
                  setCurrentPage(1);
                }}
                className="whitespace-nowrap"
              >
                {cat}
              </Button>
            ))}
          </div>
        </div>

        {/* Masonry Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 mb-12">
          {paginatedImages.map((img, idx) => (
            <motion.div
              key={img.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: idx * 0.1 }}
            >
              <Card className="group overflow-hidden rounded-2xl border-none shadow-md hover:shadow-xl transition-all duration-300">
                <div className="relative aspect-[3/4]">
                  <Image
                    src={img.image}
                    alt={img.title}
                    fill
                    className="object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  
                  {/* Overlay */}
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-between p-4">
                    <div className="flex justify-end gap-2">
                      <Button
                        size="icon"
                        variant="secondary"
                        className="rounded-full w-9 h-9"
                        onClick={() => toggleSave(img.id)}
                      >
                        <Heart className={`w-4 h-4 ${savedImages.has(img.id) ? "fill-red-500 text-red-500" : ""}`} />
                      </Button>
                    </div>
                    
                    <div className="flex flex-col gap-2">
                      <p className="text-white font-medium text-sm line-clamp-2">{img.title}</p>
                      <Button
                        size="sm"
                        variant="default"
                        className="w-full gap-2 text-xs h-8"
                        onClick={() => handleDownload(img.image, img.title)}
                      >
                        <Download className="w-3 h-3" />
                        Download JPG
                      </Button>
                    </div>
                  </div>
                </div>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* Empty State */}
        {paginatedImages.length === 0 && (
          <div className="text-center py-20">
            <div className="bg-muted w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
              <Search className="w-8 h-8 text-muted-foreground" />
            </div>
            <h3 className="text-xl font-semibold mb-2">No designs found</h3>
            <p className="text-muted-foreground">Try adjusting your search or filters to find what you're looking for.</p>
            <Button 
              variant="link" 
              onClick={() => {
                setSearchQuery("");
                setSelectedCategory("All");
              }}
            >
              Clear all filters
            </Button>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-2 mt-8">
            <Button
              variant="outline"
              size="icon"
              disabled={currentPage === 1}
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>
            
            {Array.from({ length: totalPages }).map((_, i) => (
              <Button
                key={i + 1}
                variant={currentPage === i + 1 ? "default" : "outline"}
                size="sm"
                className="w-10"
                onClick={() => setCurrentPage(i + 1)}
              >
                {i + 1}
              </Button>
            ))}
            
            <Button
              variant="outline"
              size="icon"
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        )}
      </main>
    </div>
  );
}

import { motion } from "framer-motion";
