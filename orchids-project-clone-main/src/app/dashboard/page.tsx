"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { useSession } from "@/lib/auth-client";
import { useCart } from "@/lib/cart-context";
import {
  Loader2,
  Sparkles,
  ShoppingBag,
  Trash2,
  Heart,
  Package,
  BarChart3,
  ShoppingCart,
  TrendingUp,
  ArrowUpRight,
  Clock,
  History,
  Layout,
  Star,
  Zap,
  CheckCircle2,
  AlertCircle,
  Download,
  Plus,
  Minus
} from "lucide-react";
import Image from "next/image";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip as RechartsTooltip, 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  PieChart, 
  Pie, 
  Cell 
} from "recharts";

interface Design {
  id: number;
  title: string;
  roomType: string;
  stylePreference: string;
  generatedImageUrl: string;
  createdAt: string;
  isFavorite: boolean;
}

interface Order {
  id: number;
  totalAmount: number;
  status: string;
  shippingAddress: string;
  createdAt: string;
}

const COLORS = ["#3b82f6", "#8b5cf6", "#10b981", "#f59e0b", "#ef4444"];

export default function DashboardPage() {
  const { data: session, isPending } = useSession();
  const router = useRouter();
  const [designs, setDesigns] = useState<Design[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoadingDesigns, setIsLoadingDesigns] = useState(true);
  const [isLoadingOrders, setIsLoadingOrders] = useState(true);
  const [activeTab, setActiveTab] = useState("overview");

  const { cart, removeFromCart, updateQuantity, clearCart, cartItemCount, cartTotal } = useCart();

  useEffect(() => {
    if (!isPending && !session?.user) {
      router.push("/login");
    } else if (session?.user?.id) {
      fetchDesigns();
      fetchOrders();
    }
  }, [session, isPending, router]);

  const fetchDesigns = async () => {
    if (!session?.user?.id) return;

    try {
      const response = await fetch(
        `/api/designs?userId=${session.user.id}`,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("bearer_token")}`,
          },
        }
      );
      const data = await response.json();
      
      if (response.ok && Array.isArray(data)) {
        setDesigns(data);
      } else {
        setDesigns([]);
      }
    } catch (error) {
      setDesigns([]);
    } finally {
      setIsLoadingDesigns(false);
    }
  };

  const fetchOrders = async () => {
    if (!session?.user?.id) return;

    try {
      const response = await fetch(
        `/api/orders?userId=${session.user.id}`,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("bearer_token")}`,
          },
        }
      );
      const data = await response.json();
      
      if (response.ok && Array.isArray(data)) {
        setOrders(data);
      } else {
        setOrders([]);
      }
    } catch (error) {
      setOrders([]);
    } finally {
      setIsLoadingOrders(false);
    }
  };

  const handleDeleteDesign = async (designId: number) => {
    try {
      const response = await fetch(`/api/designs/${designId}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${localStorage.getItem("bearer_token")}`,
        },
      });

      if (response.ok) {
        setDesigns(designs.filter((d) => d.id !== designId));
        toast.success("Design deleted successfully");
      } else {
        throw new Error("Failed to delete");
      }
    } catch (error) {
      toast.error("Failed to delete design");
    }
  };

  const handleRemoveFromCart = (productId: number) => {
    removeFromCart(productId);
    toast.success("Item removed from cart");
  };

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      pending: "bg-yellow-100 text-yellow-700 border-yellow-200",
      processing: "bg-blue-100 text-blue-700 border-blue-200",
      shipped: "bg-purple-100 text-purple-700 border-purple-200",
      delivered: "bg-green-100 text-green-700 border-green-200",
      cancelled: "bg-red-100 text-red-700 border-red-200",
    };
    return colors[status] || "bg-slate-100 text-slate-700 border-slate-200";
  };

  const analysisData = [
    { name: "Mon", designs: 4, purchases: 1 },
    { name: "Tue", designs: 7, purchases: 0 },
    { name: "Wed", designs: 5, purchases: 2 },
    { name: "Thu", designs: 12, purchases: 1 },
    { name: "Fri", designs: 8, purchases: 3 },
    { name: "Sat", designs: 15, purchases: 4 },
    { name: "Sun", designs: 10, purchases: 2 },
  ];

  const roomTypeData = [
    { name: "Living Room", value: designs.filter(d => d.roomType === "living_room").length || 3 },
    { name: "Bedroom", value: designs.filter(d => d.roomType === "bedroom").length || 2 },
    { name: "Kitchen", value: designs.filter(d => d.roomType === "kitchen").length || 1 },
    { name: "Office", value: designs.filter(d => d.roomType === "office").length || 2 },
    { name: "Others", value: 1 },
  ];

  if (isPending || !session?.user) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
        >
          <Sparkles className="w-12 h-12 text-primary" />
        </motion.div>
        <p className="mt-4 text-slate-500 font-medium">Preparing your design dashboard...</p>
      </div>
    );
  }

  const totalSpent = orders.reduce((acc, curr) => acc + curr.totalAmount, 0);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <main className="flex-1 pt-8 pb-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          {/* Welcome Header */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
            <div>
              <motion.div 
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                className="flex items-center gap-3 mb-2"
              >
                <div className="px-3 py-1 bg-primary/10 text-primary rounded-full text-xs font-bold uppercase tracking-wider">
                  Member Portal
                </div>
                <div className="flex items-center gap-1 text-amber-500">
                  <Star className="w-4 h-4 fill-amber-500" />
                  <span className="text-xs font-bold">Pro Designer</span>
                </div>
              </motion.div>
              <motion.h1 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="text-4xl font-black text-slate-900 tracking-tight"
              >
                Welcome back, {session.user.name.split(" ")[0]}!
              </motion.h1>
              <p className="text-slate-500 mt-2 font-medium">
                Your creative workspace is ready. You have {designs.length} designs saved.
              </p>
            </div>
            
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.2 }}
              className="flex gap-3"
            >
              <Button onClick={() => router.push("/ai-design")} className="rounded-2xl h-12 px-6 shadow-lg shadow-primary/20 gap-2 font-bold">
                <Sparkles className="w-5 h-5" />
                New Design
              </Button>
              <Button onClick={() => router.push("/shop")} variant="outline" className="rounded-2xl h-12 px-6 bg-white gap-2 font-bold">
                <ShoppingBag className="w-5 h-5" />
                Shop Decor
              </Button>
            </motion.div>
          </div>

          {/* Quick Stats Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            {[
              { label: "Total Designs", value: designs.length, icon: Layout, color: "blue", trend: `${designs.length} saved` },
              { label: "Orders", value: orders.length, icon: Package, color: "emerald", trend: `${orders.length} completed` },
              { label: "Total Spent", value: `$${totalSpent.toLocaleString()}`, icon: TrendingUp, color: "orange", trend: "On budget" },
              { label: "Cart Items", value: cartItemCount, icon: ShoppingCart, color: "purple", trend: `$${cartTotal.toFixed(2)} total` },
            ].map((stat, i) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 * i }}
              >
                <Card className="border-0 shadow-md hover:shadow-xl transition-all group overflow-hidden relative">
                  <div className={`absolute top-0 right-0 w-24 h-24 bg-${stat.color}-500/5 rounded-full -mr-8 -mt-8 group-hover:scale-150 transition-transform duration-500`} />
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between mb-4">
                      <div className={`w-12 h-12 rounded-2xl bg-${stat.color}-100 flex items-center justify-center`}>
                        <stat.icon className={`w-6 h-6 text-${stat.color}-600`} />
                      </div>
                      <ArrowUpRight className="w-4 h-4 text-slate-300" />
                    </div>
                    <p className="text-sm font-bold text-slate-500 mb-1">{stat.label}</p>
                    <p className="text-3xl font-black text-slate-900">{stat.value}</p>
                    <p className="text-[10px] font-bold text-slate-400 mt-2 flex items-center gap-1 uppercase tracking-widest">
                      <Clock className="w-3 h-3" />
                      {stat.trend}
                    </p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>

          {/* Main Content Tabs */}
          <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-8">
            <div className="bg-white p-1.5 rounded-2xl shadow-sm border inline-flex">
              <TabsList className="bg-transparent h-11">
                {[
                  { value: "overview", label: "Overview", icon: Layout },
                  { value: "designs", label: "Designs", icon: Sparkles },
                  { value: "cart", label: "Cart", icon: ShoppingCart, badge: cartItemCount },
                  { value: "orders", label: "Orders", icon: Package },
                  { value: "analysis", label: "Analysis", icon: BarChart3 },
                ].map((tab) => (
                  <TabsTrigger 
                    key={tab.value} 
                    value={tab.value}
                    className="rounded-xl px-6 data-[state=active]:bg-primary data-[state=active]:text-white data-[state=active]:shadow-md transition-all font-bold text-xs gap-2 relative"
                  >
                    <tab.icon className="w-4 h-4" />
                    {tab.label}
                    {tab.badge !== undefined && tab.badge > 0 && (
                      <Badge className="absolute -top-2 -right-1 h-5 w-5 flex items-center justify-center rounded-full p-0 text-[10px] bg-red-500">
                        {tab.badge}
                      </Badge>
                    )}
                  </TabsTrigger>
                ))}
              </TabsList>
            </div>

            <AnimatePresence mode="wait">
              {/* Overview Tab */}
              <TabsContent value="overview">
                <motion.div 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  className="grid lg:grid-cols-3 gap-8"
                >
                  <div className="lg:col-span-2 space-y-8">
                    {/* Recent Designs Preview */}
                    <Card className="border-0 shadow-lg overflow-hidden rounded-3xl">
                      <CardHeader className="flex flex-row items-center justify-between p-8 border-b bg-slate-50/50">
                        <div>
                          <CardTitle className="text-xl font-black">Recent Creations</CardTitle>
                          <CardDescription>Your latest AI generated interior designs</CardDescription>
                        </div>
                        <Button variant="ghost" onClick={() => setActiveTab("designs")} className="text-primary font-bold">View All</Button>
                      </CardHeader>
                      <CardContent className="p-8">
                        {isLoadingDesigns ? (
                          <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
                        ) : designs.length === 0 ? (
                          <div className="text-center py-12">
                            <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
                              <Sparkles className="w-8 h-8 text-slate-400" />
                            </div>
                            <h3 className="font-bold text-slate-800">No designs yet</h3>
                            <Button onClick={() => router.push("/ai-design")} className="mt-4 rounded-xl">Create Design</Button>
                          </div>
                        ) : (
                          <div className="grid sm:grid-cols-2 gap-6">
                            {designs.slice(0, 2).map((design) => (
                              <div key={design.id} className="group relative rounded-2xl overflow-hidden aspect-[4/3] shadow-md hover:shadow-xl transition-all">
                                <Image src={design.generatedImageUrl} alt={design.title} fill className="object-cover group-hover:scale-110 transition-transform duration-700" />
                                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent p-6 flex flex-col justify-end">
                                  <Badge className="w-fit mb-2 bg-primary/20 backdrop-blur-md border-primary/20">{design.stylePreference}</Badge>
                                  <h4 className="text-white font-bold text-lg">{design.title}</h4>
                                  <p className="text-white/70 text-sm flex items-center gap-1 mt-1">
                                    <Clock className="w-3 h-3" />
                                    {new Date(design.createdAt).toLocaleDateString()}
                                  </p>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </CardContent>
                    </Card>

                    {/* Weekly Activity Graph */}
                    <Card className="border-0 shadow-lg rounded-3xl overflow-hidden">
                      <CardHeader className="p-8 border-b bg-slate-50/50">
                        <CardTitle className="text-xl font-black">Activity Overview</CardTitle>
                        <CardDescription>Engagement with designs and products this week</CardDescription>
                      </CardHeader>
                      <CardContent className="p-8 h-[350px]">
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart data={analysisData}>
                            <defs>
                              <linearGradient id="colorDesigns" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                                <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                              </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                            <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: "#94a3b8", fontWeight: 600 }} dy={10} />
                            <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: "#94a3b8", fontWeight: 600 }} />
                            <RechartsTooltip 
                              contentStyle={{ borderRadius: "16px", border: "none", boxShadow: "0 10px 15px -3px rgba(0,0,0,0.1)" }}
                            />
                            <Area type="monotone" dataKey="designs" stroke="#3b82f6" strokeWidth={3} fillOpacity={1} fill="url(#colorDesigns)" />
                          </AreaChart>
                        </ResponsiveContainer>
                      </CardContent>
                    </Card>
                  </div>

                  <div className="space-y-8">
                    {/* Cart Status */}
                    <Card className="border-0 shadow-lg rounded-3xl overflow-hidden">
                      <CardHeader className="p-6 bg-slate-900 text-white">
                        <div className="flex items-center justify-between">
                          <CardTitle className="text-lg font-bold flex items-center gap-2">
                            <ShoppingCart className="w-5 h-5 text-primary" />
                            Active Cart
                          </CardTitle>
                          <Badge className="bg-primary hover:bg-primary">{cartItemCount} items</Badge>
                        </div>
                      </CardHeader>
                      <CardContent className="p-6">
                        {cart.length === 0 ? (
                          <div className="text-center py-6">
                            <p className="text-slate-400 text-sm">Your cart is empty</p>
                            <Button variant="link" onClick={() => router.push("/shop")} className="text-xs">Go to Shop</Button>
                          </div>
                        ) : (
                          <div className="space-y-4">
                            {cart.slice(0, 3).map((item) => (
                              <div key={item.id} className="flex items-center gap-4 group">
                                <div className="relative w-14 h-14 rounded-xl overflow-hidden flex-shrink-0">
                                  <Image src={item.imageUrl} alt={item.name} fill className="object-cover" />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <p className="font-bold text-slate-800 text-sm truncate">{item.name}</p>
                                  <p className="text-xs text-slate-500">${item.price} x {item.quantity}</p>
                                </div>
                                <Button 
                                  variant="ghost" 
                                  size="icon" 
                                  className="text-slate-300 group-hover:text-red-500 transition-colors"
                                  onClick={() => handleRemoveFromCart(item.id)}
                                >
                                  <Trash2 className="w-4 h-4" />
                                </Button>
                              </div>
                            ))}
                            {cart.length > 3 && (
                              <p className="text-xs text-slate-400 text-center">+{cart.length - 3} more items</p>
                            )}
                            <div className="pt-4 border-t border-slate-100">
                              <div className="flex justify-between items-center mb-3">
                                <span className="text-sm font-medium text-slate-500">Total</span>
                                <span className="text-lg font-black text-primary">${cartTotal.toFixed(2)}</span>
                              </div>
                              <Button onClick={() => setActiveTab("cart")} className="w-full rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 border-0 shadow-none font-bold text-xs">
                                View Full Cart
                              </Button>
                            </div>
                          </div>
                        )}
                      </CardContent>
                    </Card>

                    {/* Room Type Analysis */}
                    <Card className="border-0 shadow-lg rounded-3xl overflow-hidden">
                      <CardHeader className="p-6 border-b">
                        <CardTitle className="text-lg font-bold">Preferences</CardTitle>
                      </CardHeader>
                      <CardContent className="p-6 h-[250px]">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={roomTypeData}
                              cx="50%"
                              cy="50%"
                              innerRadius={60}
                              outerRadius={80}
                              paddingAngle={5}
                              dataKey="value"
                            >
                              {roomTypeData.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                              ))}
                            </Pie>
                            <RechartsTooltip />
                          </PieChart>
                        </ResponsiveContainer>
                        <div className="mt-4 grid grid-cols-2 gap-2">
                          {roomTypeData.map((entry, index) => (
                            <div key={entry.name} className="flex items-center gap-2">
                              <div className="w-2 h-2 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-tighter">{entry.name}</span>
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>

                    {/* Recommendations */}
                    <div className="bg-gradient-to-tr from-primary to-indigo-700 rounded-3xl p-8 text-white shadow-xl shadow-primary/20 relative overflow-hidden group">
                      <div className="absolute -right-4 -top-4 w-24 h-24 bg-white/10 rounded-full blur-2xl group-hover:scale-150 transition-transform duration-700" />
                      <Zap className="w-10 h-10 mb-6 text-amber-400 fill-amber-400" />
                      <h3 className="text-xl font-black mb-3 leading-tight">Unlock AI Interior Insights</h3>
                      <p className="text-white/80 text-sm mb-6 leading-relaxed">Get personalized material and furniture suggestions based on your generated designs.</p>
                      <Button className="bg-white text-primary hover:bg-white/90 rounded-xl font-bold px-6">Explore Insights</Button>
                    </div>
                  </div>
                </motion.div>
              </TabsContent>

              {/* Designs Tab */}
              <TabsContent value="designs">
                <motion.div 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  className="space-y-6"
                >
                  <div className="flex items-center justify-between">
                    <h2 className="text-2xl font-black text-slate-900">Your Design Portfolio ({designs.length})</h2>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" className="rounded-xl font-bold bg-white">Filter</Button>
                      <Button variant="outline" size="sm" className="rounded-xl font-bold bg-white">Sort</Button>
                    </div>
                  </div>

                  {isLoadingDesigns ? (
                    <div className="flex justify-center py-20"><Loader2 className="w-10 h-10 animate-spin text-primary" /></div>
                  ) : designs.length === 0 ? (
                    <Card className="border-2 border-dashed border-slate-200 bg-transparent rounded-3xl">
                      <CardContent className="p-20 text-center">
                        <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-6">
                          <Sparkles className="w-10 h-10 text-slate-400" />
                        </div>
                        <h3 className="text-2xl font-black text-slate-800 mb-2">No designs yet</h3>
                        <p className="text-slate-500 mb-8 max-w-sm mx-auto">Upload your room photos and let our AI transform your space into something beautiful.</p>
                        <Button onClick={() => router.push("/ai-design")} className="h-14 px-10 rounded-2xl text-lg font-bold shadow-lg">Start Designing</Button>
                      </CardContent>
                    </Card>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                      {designs.map((design) => (
                        <motion.div
                          key={design.id}
                          layout
                          whileHover={{ y: -8 }}
                          transition={{ type: "spring", stiffness: 300, damping: 25 }}
                        >
                          <Card className="border-0 shadow-lg overflow-hidden rounded-3xl group bg-white">
                            <div className="relative aspect-[4/5] overflow-hidden">
                              <Image 
                                src={design.generatedImageUrl} 
                                alt={design.title} 
                                fill 
                                className="object-cover group-hover:scale-110 transition-transform duration-700" 
                              />
                              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-6">
                                <div className="flex gap-2">
                                  <Button size="icon" variant="secondary" className="rounded-xl w-10 h-10 backdrop-blur-md bg-white/20 border-white/20 text-white hover:bg-white hover:text-primary">
                                    <Heart className={`w-5 h-5 ${design.isFavorite ? "fill-red-500 text-red-500" : ""}`} />
                                  </Button>
                                  <Button onClick={() => handleDeleteDesign(design.id)} size="icon" variant="secondary" className="rounded-xl w-10 h-10 backdrop-blur-md bg-white/20 border-white/20 text-white hover:bg-red-500 hover:border-red-500">
                                    <Trash2 className="w-5 h-5" />
                                  </Button>
                                </div>
                              </div>
                              <Badge className="absolute top-4 left-4 bg-white/80 backdrop-blur-md text-slate-900 border-0 font-bold uppercase tracking-widest text-[10px] py-1.5 px-3">
                                {design.roomType.replace("_", " ")}
                              </Badge>
                            </div>
                            <CardContent className="p-6">
                              <h3 className="font-black text-slate-800 text-lg mb-1 leading-tight">{design.title}</h3>
                              <p className="text-xs font-bold text-primary uppercase tracking-widest mb-3">{design.stylePreference} Style</p>
                              <div className="flex items-center justify-between pt-4 border-t border-slate-50">
                                <div className="flex items-center gap-2 text-slate-400 text-[10px] font-bold uppercase tracking-wider">
                                  <Clock className="w-3 h-3" />
                                  {new Date(design.createdAt).toLocaleDateString()}
                                </div>
                                <Button variant="ghost" size="sm" className="font-bold text-xs p-0 h-auto">Details</Button>
                              </div>
                            </CardContent>
                          </Card>
                        </motion.div>
                      ))}
                    </div>
                  )}
                </motion.div>
              </TabsContent>

              {/* Cart Tab */}
              <TabsContent value="cart">
                <motion.div 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  className="max-w-4xl mx-auto"
                >
                  <Card className="border-0 shadow-xl rounded-[40px] overflow-hidden bg-white">
                    <CardHeader className="p-10 border-b flex flex-row items-center justify-between">
                      <div>
                        <CardTitle className="text-3xl font-black flex items-center gap-3">
                          <ShoppingCart className="w-8 h-8 text-primary" />
                          Shopping Cart
                        </CardTitle>
                        <CardDescription className="text-lg mt-1">Review your curated decor items</CardDescription>
                      </div>
                      <Badge className="text-lg py-2 px-6 rounded-2xl bg-slate-100 text-slate-900 border-0">{cartItemCount} Items</Badge>
                    </CardHeader>
                    <CardContent className="p-10">
                      {cart.length === 0 ? (
                        <div className="text-center py-20">
                          <div className="w-24 h-24 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-8">
                            <ShoppingCart className="w-12 h-12 text-slate-200" />
                          </div>
                          <h3 className="text-2xl font-black text-slate-800 mb-2">Your cart is empty</h3>
                          <p className="text-slate-500 mb-8">Explore our shop to find perfect furniture for your designs.</p>
                          <Button onClick={() => router.push("/shop")} className="h-16 px-12 rounded-3xl text-lg font-bold shadow-xl">Browse Shop</Button>
                        </div>
                      ) : (
                        <div className="space-y-8">
                          {cart.map((item) => (
                            <div key={item.id} className="flex flex-col sm:flex-row items-center gap-8 p-6 rounded-3xl hover:bg-slate-50 transition-colors border-2 border-transparent hover:border-slate-100">
                              <div className="relative w-32 h-32 rounded-2xl overflow-hidden flex-shrink-0 shadow-lg">
                                <Image src={item.imageUrl} alt={item.name} fill className="object-cover" />
                              </div>
                              <div className="flex-1 text-center sm:text-left">
                                <h4 className="text-xl font-black text-slate-900 mb-1">{item.name}</h4>
                                <p className="text-slate-500 font-medium">Premium Interior Decor</p>
                                <div className="flex items-center justify-center sm:justify-start gap-4 mt-4">
                                  <div className="flex items-center gap-3 bg-white border shadow-sm rounded-xl px-4 py-1.5">
                                    <button 
                                      className="text-slate-400 hover:text-primary font-bold text-lg"
                                      onClick={() => updateQuantity(item.id, item.quantity - 1)}
                                    >
                                      <Minus className="w-4 h-4" />
                                    </button>
                                    <span className="font-black text-slate-800 px-2">{item.quantity}</span>
                                    <button 
                                      className="text-slate-400 hover:text-primary font-bold text-lg"
                                      onClick={() => updateQuantity(item.id, item.quantity + 1)}
                                    >
                                      <Plus className="w-4 h-4" />
                                    </button>
                                  </div>
                                  <Button 
                                    variant="ghost" 
                                    className="text-red-500 font-bold gap-2"
                                    onClick={() => handleRemoveFromCart(item.id)}
                                  >
                                    <Trash2 className="w-4 h-4" />
                                    Remove
                                  </Button>
                                </div>
                              </div>
                              <div className="text-center sm:text-right">
                                <p className="text-xs font-black text-slate-400 uppercase tracking-widest mb-1">Price</p>
                                <p className="text-3xl font-black text-primary">${(item.price * item.quantity).toLocaleString()}</p>
                              </div>
                            </div>
                          ))}
                          
                          <div className="mt-12 pt-12 border-t border-slate-100 space-y-6">
                            <div className="flex justify-between items-center px-4">
                              <span className="text-slate-500 font-bold text-lg">Subtotal</span>
                              <span className="text-2xl font-black text-slate-900">${cartTotal.toLocaleString()}</span>
                            </div>
                            <div className="flex justify-between items-center px-4">
                              <span className="text-slate-500 font-bold text-lg">Shipping</span>
                              <span className="text-primary font-black text-lg uppercase tracking-widest">Free</span>
                            </div>
                            <div className="bg-slate-900 rounded-[32px] p-8 flex flex-col md:flex-row items-center justify-between gap-6 mt-8">
                              <div>
                                <p className="text-slate-400 font-bold uppercase tracking-widest text-xs mb-1">Estimated Total</p>
                                <p className="text-4xl font-black text-white">${cartTotal.toLocaleString()}</p>
                              </div>
                              <div className="flex gap-3 w-full md:w-auto">
                                <Button 
                                  variant="outline" 
                                  className="rounded-2xl border-slate-700 text-white hover:bg-slate-800"
                                  onClick={clearCart}
                                >
                                  Clear Cart
                                </Button>
                                <Button className="h-16 px-12 rounded-2xl bg-primary hover:bg-primary/90 text-white text-lg font-black shadow-xl shadow-primary/20 flex-1 md:flex-auto">
                                  Checkout Now
                                </Button>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </motion.div>
              </TabsContent>

              {/* Orders Tab */}
              <TabsContent value="orders">
                <motion.div 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  className="space-y-6"
                >
                  <h2 className="text-2xl font-black text-slate-900 mb-8">Order History ({orders.length})</h2>
                  
                  {isLoadingOrders ? (
                    <div className="flex justify-center py-20"><Loader2 className="w-10 h-10 animate-spin text-primary" /></div>
                  ) : orders.length === 0 ? (
                    <Card className="border-0 shadow-lg rounded-3xl bg-white p-20 text-center">
                      <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-6">
                        <Package className="w-10 h-10 text-slate-200" />
                      </div>
                      <h3 className="text-2xl font-black text-slate-800 mb-2">No orders found</h3>
                      <p className="text-slate-500 mb-8">Items you purchase will appear here once confirmed.</p>
                      <Button onClick={() => router.push("/shop")} variant="outline" className="h-14 px-10 rounded-2xl font-bold">Start Shopping</Button>
                    </Card>
                  ) : (
                    <div className="grid gap-6">
                      {orders.map((order) => (
                        <Card key={order.id} className="border-0 shadow-md hover:shadow-xl transition-all rounded-3xl overflow-hidden bg-white">
                          <div className="flex flex-col lg:flex-row">
                            <div className="p-8 border-b lg:border-b-0 lg:border-r border-slate-50 lg:w-72 bg-slate-50/30">
                              <div className="flex items-center gap-3 mb-6">
                                <div className="w-10 h-10 bg-white shadow-sm rounded-xl flex items-center justify-center">
                                  <Package className="w-5 h-5 text-primary" />
                                </div>
                                <span className="font-black text-slate-900">Order #{order.id}</span>
                              </div>
                              <div className="space-y-4">
                                <div>
                                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] mb-1">Status</p>
                                  <Badge className={`rounded-lg px-3 py-1 border-0 ${getStatusColor(order.status)}`}>
                                    {order.status}
                                  </Badge>
                                </div>
                                <div>
                                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] mb-1">Placed On</p>
                                  <p className="text-sm font-bold text-slate-700">{new Date(order.createdAt).toLocaleDateString()}</p>
                                </div>
                              </div>
                            </div>
                            <div className="p-8 flex-1">
                              <div className="flex flex-col md:flex-row justify-between gap-8 h-full">
                                <div className="space-y-6">
                                  <div className="flex items-start gap-4">
                                    <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center shrink-0">
                                      <CheckCircle2 className="w-4 h-4 text-green-500" />
                                    </div>
                                    <div>
                                      <p className="font-bold text-slate-800">Payment Confirmed</p>
                                      <p className="text-sm text-slate-500">Total amount of ${order.totalAmount.toLocaleString()} paid via Card</p>
                                    </div>
                                  </div>
                                  <div className="flex items-start gap-4">
                                    <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center shrink-0">
                                      <History className="w-4 h-4 text-primary" />
                                    </div>
                                    <div>
                                      <p className="font-bold text-slate-800">Shipping Details</p>
                                      <p className="text-sm text-slate-500">{order.shippingAddress}</p>
                                    </div>
                                  </div>
                                </div>
                                <div className="flex flex-col justify-end gap-3 min-w-[200px]">
                                  <Button className="rounded-xl font-bold h-12 shadow-lg shadow-primary/10">Track Package</Button>
                                  <Button variant="ghost" className="rounded-xl font-bold h-12">View Invoice</Button>
                                </div>
                              </div>
                            </div>
                          </div>
                        </Card>
                      ))}
                    </div>
                  )}
                </motion.div>
              </TabsContent>

              {/* Analysis Tab */}
              <TabsContent value="analysis">
                <motion.div 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  className="space-y-8"
                >
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h2 className="text-3xl font-black text-slate-900 tracking-tight">Design Analytics</h2>
                      <p className="text-slate-500 font-medium">Insights based on your AI design generations</p>
                    </div>
                    <Button variant="outline" className="rounded-xl bg-white font-bold gap-2">
                      <Download className="w-4 h-4" />
                      Export Report
                    </Button>
                  </div>

                  <div className="grid lg:grid-cols-2 gap-8">
                    {/* Style Preference Bar Chart */}
                    <Card className="border-0 shadow-lg rounded-3xl overflow-hidden bg-white">
                      <CardHeader className="p-8 border-b">
                        <CardTitle className="text-xl font-black">Style Preferences</CardTitle>
                        <CardDescription>Most generated interior styles</CardDescription>
                      </CardHeader>
                      <CardContent className="p-8 h-[400px]">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={[
                            { name: "Modern", value: 45 },
                            { name: "Minimalist", value: 32 },
                            { name: "Rustic", value: 18 },
                            { name: "Industrial", value: 24 },
                            { name: "Scandi", value: 38 },
                            { name: "Boho", value: 21 },
                          ]}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                            <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: "#94a3b8", fontWeight: 600 }} dy={10} />
                            <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: "#94a3b8", fontWeight: 600 }} />
                            <RechartsTooltip cursor={{ fill: "#f8fafc" }} />
                            <Bar dataKey="value" fill="#3b82f6" radius={[6, 6, 0, 0]} barSize={40} />
                          </BarChart>
                        </ResponsiveContainer>
                      </CardContent>
                    </Card>

                    {/* Room Usage Pie Chart */}
                    <Card className="border-0 shadow-lg rounded-3xl overflow-hidden bg-white">
                      <CardHeader className="p-8 border-b">
                        <CardTitle className="text-xl font-black">Room Distributions</CardTitle>
                        <CardDescription>Breakdown of designs by room type</CardDescription>
                      </CardHeader>
                      <CardContent className="p-8 h-[400px] flex flex-col items-center">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={roomTypeData}
                              cx="50%"
                              cy="50%"
                              innerRadius={80}
                              outerRadius={120}
                              paddingAngle={8}
                              dataKey="value"
                            >
                              {roomTypeData.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                              ))}
                            </Pie>
                            <RechartsTooltip />
                          </PieChart>
                        </ResponsiveContainer>
                        <div className="grid grid-cols-3 gap-6 w-full mt-4">
                          {roomTypeData.map((entry, index) => (
                            <div key={entry.name} className="flex flex-col items-center text-center">
                              <div className="w-3 h-3 rounded-full mb-2" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                              <span className="text-[10px] font-black text-slate-800 uppercase tracking-widest leading-none mb-1">{entry.name}</span>
                              <span className="text-lg font-black text-slate-400">{Math.round((entry.value / roomTypeData.reduce((a, b) => a + b.value, 0)) * 100)}%</span>
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>

                    {/* Engagement Timeline */}
                    <Card className="border-0 shadow-lg rounded-3xl overflow-hidden bg-white lg:col-span-2">
                      <CardHeader className="p-8 border-b">
                        <CardTitle className="text-xl font-black">Engagement Trends</CardTitle>
                        <CardDescription>Daily design generation trends</CardDescription>
                      </CardHeader>
                      <CardContent className="p-8 h-[400px]">
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart data={analysisData}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                            <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: "#94a3b8", fontWeight: 600 }} dy={10} />
                            <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: "#94a3b8", fontWeight: 600 }} />
                            <RechartsTooltip />
                            <Area type="monotone" dataKey="designs" stackId="1" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.2} strokeWidth={3} />
                            <Area type="monotone" dataKey="purchases" stackId="2" stroke="#10b981" fill="#10b981" fillOpacity={0.2} strokeWidth={3} />
                          </AreaChart>
                        </ResponsiveContainer>
                      </CardContent>
                    </Card>
                  </div>
                </motion.div>
              </TabsContent>
            </AnimatePresence>
          </Tabs>
        </div>
      </main>
    </div>
  );
}
