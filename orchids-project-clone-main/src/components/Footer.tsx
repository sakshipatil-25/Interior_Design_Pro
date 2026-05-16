"use client";

import React from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { 
  Sparkles, 
  Mail, 
  Phone, 
  MapPin,
  Instagram,
  Linkedin,
  Twitter,
  Youtube,
  Facebook,
  ArrowRight,
  Heart,
  ExternalLink,
  ShieldCheck,
  CreditCard,
  Truck
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { motion } from "framer-motion";

const Footer: React.FC = () => {
  const pathname = usePathname();

  // Show footer on all pages except maybe the workspace
  if (pathname === "/ai-workspace") return null;

  const footerLinks = {
    products: [
      { label: "AI Design Studio", href: "/ai-design" },
      { label: "3D Floor Planner", href: "/ai-workspace" },
      { label: "Design Gallery", href: "/gallery" },
      { label: "Furniture Shop", href: "/shop" },
      { label: "Style Questionnaire", href: "/ai-design" },
    ],
    solutions: [
      { label: "For Homeowners", href: "/ai-design" },
      { label: "For Interior Designers", href: "/ai-workspace" },
      { label: "For Real Estate", href: "/ai-design" },
      { label: "For Architects", href: "/ai-workspace" },
    ],
    resources: [
      { label: "Design Inspiration", href: "/gallery" },
      { label: "How It Works", href: "/" },
      { label: "Video Tutorials", href: "/" },
      { label: "Help Center", href: "/" },
    ],
    company: [
      { label: "About Us", href: "/" },
      { label: "Careers", href: "/" },
      { label: "Contact", href: "/" },
      { label: "Privacy Policy", href: "/" },
      { label: "Terms of Service", href: "/" },
    ],
  };

  const socialLinks = [
    { icon: Instagram, href: "https://instagram.com", label: "Instagram", color: "hover:text-pink-500" },
    { icon: Twitter, href: "https://twitter.com", label: "Twitter", color: "hover:text-sky-500" },
    { icon: Linkedin, href: "https://linkedin.com", label: "LinkedIn", color: "hover:text-blue-600" },
    { icon: Youtube, href: "https://youtube.com", label: "YouTube", color: "hover:text-red-500" },
    { icon: Facebook, href: "https://facebook.com", label: "Facebook", color: "hover:text-blue-500" },
  ];

  return (
    <footer className="bg-slate-950 text-slate-300">
      {/* Newsletter Section */}
      <div className="border-b border-slate-900 bg-slate-900/50">
        <div className="max-w-7xl mx-auto px-6 py-12">
          <div className="flex flex-col lg:flex-row items-center justify-between gap-8">
            <div className="text-center lg:text-left max-w-xl">
              <h3 className="text-2xl font-bold text-white mb-3">Join the DesignPro Community</h3>
              <p className="text-slate-400">Get weekly design inspiration, early access to new AI features, and exclusive furniture deals delivered to your inbox.</p>
            </div>
            <div className="flex w-full max-w-md gap-2 p-1.5 bg-slate-800/50 rounded-2xl border border-slate-700">
              <Input 
                type="email" 
                placeholder="Enter your email" 
                className="bg-transparent border-0 text-white placeholder:text-slate-500 focus-visible:ring-0 focus-visible:ring-offset-0"
              />
              <Button className="bg-primary hover:bg-primary/90 text-white gap-2 px-6 rounded-xl shrink-0">
                Join Now
                <ArrowRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Trust Badges */}
      <div className="border-b border-slate-900">
        <div className="max-w-7xl mx-auto px-6 py-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {[
              { icon: ShieldCheck, title: "Secure Checkout", desc: "100% Protected" },
              { icon: Truck, title: "Fast Delivery", desc: "Across India" },
              { icon: CreditCard, title: "Easy EMI", desc: "Flexible Payments" },
              { icon: ExternalLink, title: "AI Precision", desc: "99% Accuracy" },
            ].map((badge, i) => (
              <div key={i} className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-full bg-slate-900 flex items-center justify-center text-primary">
                  <badge.icon className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-white">{badge.title}</h4>
                  <p className="text-[10px] text-slate-500 uppercase tracking-widest">{badge.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Main Links */}
      <div className="max-w-7xl mx-auto px-6 py-16">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-12">
          <div className="col-span-2">
            <Link href="/" className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 bg-gradient-to-tr from-primary to-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-primary/20">
                <Sparkles className="w-6 h-6 text-white" />
              </div>
              <div className="flex flex-col">
                <span className="text-xl font-black text-white leading-none">DesignPro</span>
                <span className="text-[10px] font-bold text-primary uppercase tracking-widest mt-1">AI Studio</span>
              </div>
            </Link>
            <p className="text-slate-400 mb-8 leading-relaxed text-sm">
              We're revolutionizing interior design by combining human creativity with powerful Artificial Intelligence. 
              Create, visualize, and shop your dream spaces in one seamless experience.
            </p>
            
            <div className="flex gap-4">
              {socialLinks.map((social) => (
                <a
                  key={social.label}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={social.label}
                  className={`w-10 h-10 bg-slate-900 border border-slate-800 rounded-xl flex items-center justify-center text-slate-400 ${social.color} transition-all hover:bg-slate-800 hover:scale-110 hover:border-slate-700`}
                >
                  <social.icon className="w-5 h-5" />
                </a>
              ))}
            </div>
          </div>

          <div>
            <h4 className="text-white font-bold mb-6 text-xs uppercase tracking-[0.2em]">Products</h4>
            <ul className="space-y-4">
              {footerLinks.products.map((link) => (
                <li key={link.label}>
                  <Link href={link.href} className="text-slate-400 hover:text-primary transition-colors text-sm font-medium">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="text-white font-bold mb-6 text-xs uppercase tracking-[0.2em]">Solutions</h4>
            <ul className="space-y-4">
              {footerLinks.solutions.map((link) => (
                <li key={link.label}>
                  <Link href={link.href} className="text-slate-400 hover:text-primary transition-colors text-sm font-medium">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="text-white font-bold mb-6 text-xs uppercase tracking-[0.2em]">Resources</h4>
            <ul className="space-y-4">
              {footerLinks.resources.map((link) => (
                <li key={link.label}>
                  <Link href={link.href} className="text-slate-400 hover:text-primary transition-colors text-sm font-medium">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="text-white font-bold mb-6 text-xs uppercase tracking-[0.2em]">Support</h4>
            <div className="space-y-4">
              <a href="mailto:support@designpro.ai" className="flex items-center gap-3 text-slate-400 hover:text-primary transition-colors">
                <Mail className="w-4 h-4 text-primary" />
                <span className="text-sm font-medium">support@designpro.ai</span>
              </a>
              <div className="flex items-start gap-3 text-slate-400">
                <MapPin className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                <span className="text-xs leading-relaxed">
                  DesignPro HQ<br />
                  123 Innovation Way<br />
                  Bangalore, KA 560001
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="border-t border-slate-900 bg-slate-950/50">
        <div className="max-w-7xl mx-auto px-6 py-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-2 text-sm text-slate-500 font-medium">
              <span>© {new Date().getFullYear()} DesignPro AI</span>
              <span className="w-1 h-1 rounded-full bg-slate-800" />
              <p className="flex items-center gap-1.5">
                Made with <Heart className="w-3.5 h-3.5 text-red-500 fill-red-500" /> for beautiful homes
              </p>
            </div>
            
            <div className="flex items-center gap-8">
              <Link href="/" className="text-xs font-bold text-slate-500 hover:text-white transition-colors uppercase tracking-widest">Privacy Policy</Link>
              <Link href="/" className="text-xs font-bold text-slate-500 hover:text-white transition-colors uppercase tracking-widest">Terms of Service</Link>
              <Link href="/" className="text-xs font-bold text-slate-500 hover:text-white transition-colors uppercase tracking-widest">Cookies</Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;

