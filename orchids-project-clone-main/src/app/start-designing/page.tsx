"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  ArrowLeft,
  ArrowRight,
  Layout,
  Sparkles,
  Home,
  Box,
  Image as ImageIcon,
  Wand2,
} from "lucide-react";
import { motion } from "framer-motion";

export default function StartDesigningPage() {
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.2,
      },
    },
  };

  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: {
      y: 0,
      opacity: 1,
      transition: { duration: 0.6, ease: "easeOut" },
    },
  };

  return (
    <div className="min-h-screen relative overflow-hidden bg-slate-950 flex flex-col items-center justify-center px-4">
      {/* Background with Gradient Overlay */}
      <div
        className="absolute inset-0 bg-cover bg-center opacity-40 scale-105"
        style={{
          backgroundImage:
            "url(https://images.unsplash.com/photo-1600210492493-0946911123ea?w=1920&q=80)",
        }}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-slate-950/80 via-slate-950/40 to-slate-950/80" />

      {/* Floating Sparkles Background Effect */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {[...Array(20)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute w-1 h-1 bg-white rounded-full opacity-20"
            initial={{ 
              x: Math.random() * 100 + "%", 
              y: Math.random() * 100 + "%",
              scale: Math.random() * 2 
            }}
            animate={{
              y: ["-10%", "110%"],
              opacity: [0, 0.5, 0],
            }}
            transition={{
              duration: Math.random() * 10 + 10,
              repeat: Infinity,
              ease: "linear",
              delay: Math.random() * 10,
            }}
          />
        ))}
      </div>

      <motion.div
        className="relative z-10 w-full max-w-5xl flex flex-col items-center"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        {/* Header */}
        <motion.div variants={itemVariants} className="text-center mb-12">
          <Link href="/" className="inline-flex items-center text-slate-400 hover:text-white transition-colors mb-6 group">
            <ArrowLeft className="w-4 h-4 mr-2 group-hover:-translate-x-1 transition-transform" />
            Back to Home
          </Link>
          <h1 className="text-4xl md:text-6xl font-bold text-white mb-4 tracking-tight">
            Start Your <span className="text-orange-500">Design Journey</span>
          </h1>
          <p className="text-slate-400 text-lg md:text-xl max-w-2xl mx-auto">
            Choose your path to create the perfect space. Whether you're building from scratch or using AI to reimagine a room.
          </p>
        </motion.div>

        {/* Options Grid */}
        <div className="grid md:grid-cols-2 gap-8 w-full">
          {/* Path 1: AI Workspace */}
          <motion.div variants={itemVariants} whileHover={{ y: -10 }} transition={{ type: "spring", stiffness: 300 }}>
            <Link href="/ai-workspace" className="block h-full">
              <Card className="h-full bg-white/5 border-white/10 hover:bg-white/10 hover:border-orange-500/50 transition-all duration-500 overflow-hidden group">
                <div className="p-8 flex flex-col h-full">
                  <div className="w-16 h-16 bg-orange-500/20 rounded-2xl flex items-center justify-center mb-6 group-hover:bg-orange-500 transition-colors duration-500">
                    <Layout className="w-8 h-8 text-orange-500 group-hover:text-white" />
                  </div>
                  <h3 className="text-2xl font-bold text-white mb-4 flex items-center">
                    Interactive 3D Workspace
                    <ArrowRight className="ml-2 w-5 h-5 opacity-0 -translate-x-4 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-500" />
                  </h3>
                  <p className="text-slate-400 mb-8 flex-1">
                    The professional's choice. Design floor plans, drag-and-drop furniture, and visualize your space in real-time with our 2D/3D editor. Perfect for renovations and new builds.
                  </p>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <Box className="w-3 h-3" />
                      <span>3D Floor Plans</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <Home className="w-3 h-3" />
                      <span>Furniture Library</span>
                    </div>
                  </div>
                </div>
                
                {/* Preview Image Overlay */}
                <div className="absolute top-0 right-0 w-32 h-32 bg-orange-500/10 blur-3xl rounded-full -translate-y-1/2 translate-x-1/2" />
              </Card>
            </Link>
          </motion.div>

          {/* Path 2: AI Design Studio */}
          <motion.div variants={itemVariants} whileHover={{ y: -10 }} transition={{ type: "spring", stiffness: 300 }}>
            <Link href="/ai-design" className="block h-full">
              <Card className="h-full bg-white/5 border-white/10 hover:bg-white/10 hover:border-blue-500/50 transition-all duration-500 overflow-hidden group">
                <div className="p-8 flex flex-col h-full">
                  <div className="w-16 h-16 bg-blue-500/20 rounded-2xl flex items-center justify-center mb-6 group-hover:bg-blue-500 transition-colors duration-500">
                    <Sparkles className="w-8 h-8 text-blue-500 group-hover:text-white" />
                  </div>
                  <h3 className="text-2xl font-bold text-white mb-4 flex items-center">
                    AI Design Studio
                    <ArrowRight className="ml-2 w-5 h-5 opacity-0 -translate-x-4 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-500" />
                  </h3>
                  <p className="text-slate-400 mb-8 flex-1">
                    The fastest way to see results. Upload a photo of your existing room and let our AI transform it into stunning professional renders across different styles instantly.
                  </p>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <ImageIcon className="w-3 h-3" />
                      <span>Photo Transformation</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <Wand2 className="w-3 h-3" />
                      <span>AI Style Engine</span>
                    </div>
                  </div>
                </div>
                
                {/* Preview Image Overlay */}
                <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 blur-3xl rounded-full -translate-y-1/2 translate-x-1/2" />
              </Card>
            </Link>
          </motion.div>
        </div>

        {/* Footer Info */}
        <motion.div variants={itemVariants} className="mt-16 text-center">
          <div className="flex items-center justify-center gap-8 opacity-50 grayscale hover:opacity-100 hover:grayscale-0 transition-all duration-500">
            <div className="flex items-center gap-2 text-white">
              <Sparkles className="w-5 h-5 text-orange-500" />
              <span className="font-semibold tracking-widest text-xs uppercase">Powered by Advanced AI</span>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
}
