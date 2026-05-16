"use client";

import Link from "next/link";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  ArrowRight,
  Layout,
  ShoppingBag,
  Sparkles,
  Star,
  Upload,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";

const features = [
  {
    icon: Layout,
    title: "Interactive Design View",
    description:
      "Drag and drop furniture to visualize your perfect space in real-time",
  },
  {
    icon: Upload,
    title: "Room Upload",
    description:
      "Upload your room photos and floor plans to get started instantly",
  },
  {
    icon: ShoppingBag,
    title: "Curated Shop",
    description: "Browse our collection of premium furniture and decor items",
  },
  {
    icon: Sparkles,
    title: "Style Questionnaire",
    description:
      "Get personalized recommendations based on your unique preferences",
  },
];

const categories = [
  {
    title: "Bedroom",
    image: "https://images.unsplash.com/photo-1616594039964-ae9021a400a0?w=800&q=80",
    link: "/designs/bedroom",
  },
  {
    title: "Kitchen",
    image: "https://images.unsplash.com/photo-1556911220-bff31c812dba?w=800&q=80",
    link: "/designs/kitchen",
  },
  {
    title: "Living Room",
    image: "https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?w=800&q=80",
    link: "/designs/living",
  },
  {
    title: "Bathroom",
    image: "https://images.unsplash.com/photo-1552321554-5fefe8c9ef14?w=800&q=80",
    link: "/designs/bathroom",
  },
  {
    title: "Dining Room",
    image: "https://images.unsplash.com/photo-1617806118233-18e1de247200?w=800&q=80",
    link: "/designs/dining",
  },
  {
    title: "Office",
    image: "https://images.unsplash.com/photo-1497366216548-37526070297c?w=800&q=80",
    link: "/designs/office",
  },
  {
    title: "Balcony",
    image: "https://images.unsplash.com/photo-1582268611958-ebfd161ef9cf?w=800&q=80",
    link: "/designs/living",
  },
  {
    title: "Kids Room",
    image: "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=800&q=80",
    link: "/designs/bedroom",
  },
  {
    title: "Guest Room",
    image: "https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=800&q=80",
    link: "/designs/bedroom",
  },
  {
    title: "Home Theater",
    image: "https://images.unsplash.com/photo-1523755231516-e43fd2e8dca5?w=800&q=80",
    link: "/designs/living",
  },
  {
    title: "Library",
    image: "https://images.unsplash.com/photo-1507842217343-583bb7270b66?w=800&q=80",
    link: "/designs/office",
  },
  {
    title: "Outdoor Patio",
    image: "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=800&q=80",
    link: "/designs/living",
  },
];

const reviews = [
  {
    name: "Priya Sharma",
    role: "Homeowner, Mumbai",
    review:
      "DesignPro completely transformed my living room! The drag-and-drop feature made it so easy to visualize everything.",
    rating: 5,
    image: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=400&q=80"
  },
  {
    name: "Arjun Mehta",
    role: "Interior Enthusiast, Delhi",
    review:
      "The personalized recommendations were spot on! I discovered furniture that perfectly matched my style.",
    rating: 4,
    image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&q=80"
  },
  {
    name: "Sophia Patel",
    role: "Architect, Bangalore",
    review:
      "An excellent tool for both professionals and homeowners. My clients loved the interactive design previews.",
    rating: 5,
    image: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=400&q=80"
  },
];

export default function Home() {
  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="relative overflow-hidden">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage:
              "url(https://images.unsplash.com/photo-1600210492493-0946911123ea?w=1920&q=80)",
          }}
        />
        <div className="absolute inset-0 bg-black/35" />
        <motion.div
          className="relative z-10 flex flex-col items-center justify-center text-center text-white min-h-[100vh] px-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1 }}
        >
          <motion.h1
            className="text-5xl md:text-6xl font-bold mb-6 leading-tight"
            initial={{ y: -50, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.8 }}
          >
            Design Your Dream Space
          </motion.h1>
          <motion.p
            className="text-xl md:text-2xl mb-8 text-white/90 max-w-2xl"
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.2 }}
          >
            Transform your home with our intuitive interior design platform.
            Visualize, customize, and create spaces you'll love.
          </motion.p>
          <motion.div
            className="flex flex-wrap gap-4 justify-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.4 }}
          >
            <Link href="/start-designing">
              <Button size="lg" variant="secondary" className="group">
                Start Designing
                <ArrowRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </Button>
            </Link>
            <Link href="/shop">
              <Button
                size="lg"
                variant="outline"
                className="bg-white/10 border-white/20 text-white hover:bg-white/20"
              >
                Browse Shop
              </Button>
            </Link>
          </motion.div>
        </motion.div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-background">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold mb-4 text-foreground">
              Everything You Need to Design
            </h2>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              Powerful tools and beautiful products to bring your vision to life
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((feature, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 50 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.5 }}
                transition={{ duration: 0.6, delay: index * 0.2 }}
              >
                <Card className="p-6 border-border shadow-md rounded-2xl hover:shadow-2xl hover:-translate-y-2 transform transition-all duration-500 ease-in-out">
                  <div className="w-12 h-12 bg-primary rounded-lg flex items-center justify-center mb-4">
                    <feature.icon className="w-6 h-6 text-primary-foreground" />
                  </div>
                  <h3 className="text-xl font-semibold mb-2 text-card-foreground">
                    {feature.title}
                  </h3>
                  <p className="text-muted-foreground">{feature.description}</p>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Categories Section */}
      <section id="explore-room" className="py-20 bg-muted">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold mb-4 text-foreground">
              Explore by Room
            </h2>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              Choose a room to start designing with tailored layouts and furniture
            </p>
          </div>

          <motion.div
            className="flex space-x-6 overflow-x-auto pb-4 scrollbar-hide"
            initial={{ x: 100, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ duration: 0.8 }}
          >
            {categories.map((cat, index) => (
              <motion.div
                key={index}
                whileHover={{ scale: 1.05, y: -5 }}
                transition={{ type: "spring", stiffness: 300 }}
                className="min-w-[250px]"
              >
                <Link href={cat.link}>
                  <Card className="overflow-hidden rounded-2xl shadow-lg hover:shadow-xl transition-all cursor-pointer">
                    <div
                      className="h-48 bg-cover bg-center"
                      style={{ backgroundImage: `url(${cat.image})` }}
                    />
                    <div className="p-4 text-center bg-background">
                      <h3 className="text-lg font-semibold">{cat.title}</h3>
                    </div>
                  </Card>
                </Link>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* How It Works Section */}
      <section className="py-20 bg-background">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold mb-4 text-foreground">
              How It Works
            </h2>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              Start designing your dream home in just three easy steps
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-10">
            {[
              {
                icon: Upload,
                title: "1. Upload Your Room",
                desc: "Take a photo or upload your floor plan to get started instantly.",
                link: "/ai-workspace",
              },
              {
                icon: Layout,
                title: "2. Answer Questions",
                desc: "Let us know your style, color palette, and furniture preferences.",
                link: "/ai-design",
              },
              {
                icon: ShoppingBag,
                title: "3. See Your AI Design",
                desc: "Watch as AI generates your perfect room layout and decor.",
                link: "/ai-design",
              },
            ].map((step, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 50 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6, delay: idx * 0.2 }}
              >
                <Link href={step.link}>
                  <Card className="p-6 text-center shadow-lg hover:shadow-xl transition rounded-2xl cursor-pointer">
                    <div className="w-14 h-14 mx-auto mb-4 flex items-center justify-center bg-primary/10 rounded-full">
                      <step.icon className="w-7 h-7 text-primary" />
                    </div>
                    <h3 className="text-xl font-semibold mb-2">{step.title}</h3>
                    <p className="text-muted-foreground">{step.desc}</p>
                  </Card>
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Why Choose DesignPro Section */}
      <motion.section
        className="py-20 text-[#0F4C3A] text-center"
        style={{
          backgroundImage:
            "url(https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=1920&q=80)",
          backgroundSize: "cover",
          backgroundPosition: "center",
          backgroundRepeat: "no-repeat",
        }}
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 1 }}
      >
        <div className="bg-white/90 py-20">
          <motion.h2
            className="text-4xl font-bold mb-12"
            initial={{ y: -50, opacity: 0 }}
            whileInView={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.8 }}
          >
            Why Choose DesignPro?
          </motion.h2>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-12 justify-items-center max-w-6xl mx-auto px-4">
            {[
              { value: 9562, label: "#DeliveredHomes" },
              { value: 30, label: "Expert Interior Designers" },
              { value: 5, label: "Experience Centres" },
              { value: 4.6, label: "CSAT" },
            ].map((item, index) => (
              <motion.div
                key={index}
                initial={{ scale: 0.8, opacity: 0 }}
                whileInView={{ scale: 1, opacity: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6, delay: index * 0.2 }}
              >
                <CounterCard
                  value={item.value}
                  label={item.label}
                  isDecimal={item.value === 4.6}
                />
              </motion.div>
            ))}
          </div>
        </div>
      </motion.section>

      {/* Reviews Section */}
      <section className="py-20 bg-muted">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold mb-4 text-foreground">
              What Our Users Say
            </h2>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              Hear from real users who designed their dream spaces with us
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {reviews.map((review, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 50 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6, delay: index * 0.2 }}
              >
                <Card className="p-6 shadow-lg hover:shadow-xl transition rounded-2xl">
                  <div className="flex items-center gap-4 mb-4">
                    <div className="relative w-16 h-16 rounded-full overflow-hidden flex-shrink-0">
                      <Image
                        src={review.image}
                        alt={review.name}
                        fill
                        className="object-cover"
                      />
                    </div>
                    <div>
                      <div className="font-semibold text-foreground">
                        {review.name}
                      </div>
                      <div className="text-sm text-muted-foreground">
                        {review.role}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 mb-3">
                    {Array.from({ length: review.rating }).map((_, i) => (
                      <Star
                        key={i}
                        className="w-5 h-5 text-yellow-500 fill-yellow-500"
                      />
                    ))}
                  </div>
                  <p className="text-muted-foreground">"{review.review}"</p>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-background">
        <div className="container mx-auto px-4">
          <motion.div
            className="max-w-3xl mx-auto text-center"
            initial={{ opacity: 0, y: 50 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
          >
            <h2 className="text-4xl font-bold mb-6 text-foreground">
              Ready to Transform Your Space?
            </h2>
            <p className="text-xl mb-8 text-muted-foreground">
              Join thousands of homeowners who have created their dream interiors
              with DesignPro
            </p>
            <Link href="/ai-design">
              <Button size="lg" className="group">
                Take Style Quiz
                <ArrowRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </Button>
            </Link>
          </motion.div>
        </div>
      </section>
    </div>
  );
}

/* CounterCard component with animation */
const CounterCard = ({
  value,
  label,
  isDecimal,
}: {
  value: number;
  label: string;
  isDecimal?: boolean;
}) => {
  const [count, setCount] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.5 }
    );
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!visible) return;
    let start = 0;
    const duration = 2000;
    const stepTime = 20;
    const totalSteps = duration / stepTime;
    const increment = value / totalSteps;

    const timer = setInterval(() => {
      start += increment;
      if (start >= value) {
        setCount(value);
        clearInterval(timer);
      } else {
        setCount(isDecimal ? parseFloat(start.toFixed(1)) : Math.floor(start));
      }
    }, stepTime);

    return () => clearInterval(timer);
  }, [visible, value, isDecimal]);

  return (
    <div ref={ref} className="flex flex-col items-center">
      <h3 className="text-5xl font-bold mb-2 transition-all duration-700 ease-out">
        {count}
        {isDecimal ? "+" : " +"}
      </h3>
      <p className="text-lg opacity-90">{label}</p>
    </div>
  );
};