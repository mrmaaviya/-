import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  BookOpen, Star, Sparkles, Send, CheckCircle2, Search, ArrowLeft, 
  Share2, ShieldCheck, Heart, Scroll, UserCheck, Bookmark,
  HelpCircle, Calendar as CalendarIcon, Hash, Menu, X, ArrowRight, Eye, Phone, Calculator, RefreshCw,
  Facebook, Twitter, Instagram, Youtube, Globe
} from "lucide-react";

import Tasbeeh from "./components/Tasbeeh";
import AIAdvisor from "./components/AIAdvisor";
import AdminPanel from "./components/AdminPanel";
import { Article } from "./types";

export interface WpPost {
  id: number;
  title: {
    rendered: string;
  };
  content?: {
    rendered: string;
  };
  excerpt: {
    rendered: string;
  };
  date: string;
  categories: number[];
  link: string;
  _embedded?: {
    "wp:featuredmedia"?: Array<{
      source_url: string;
    }>;
    "wp:term"?: Array<
      Array<{
        id: number;
        name: string;
        slug: string;
      }>
    >;
  };
}

export interface WpCategory {
  id: number;
  name: string;
  slug: string;
  count: number;
}

// Clean HTML tags and decode HTML entity codes returned by WordPress REST API
export function cleanHtmlText(html: string): string {
  if (!html) return "";
  let text = html.replace(/<\/?[^>]+(>|$)/g, "");
  const entities: { [key: string]: string } = {
    "&amp;": "&",
    "&lt;": "<",
    "&gt;": ">",
    "&quot;": '"',
    "&#39;": "'",
    "&apos;": "'",
    "&nbsp;": " ",
    "&#8211;": "–",
    "&#8212;": "—",
    "&#8216;": "‘",
    "&#8217;": "’",
    "&#8220;": "“",
    "&#8221;": "”",
    "&#8230;": "...",
  };
  return text.replace(/&[#a-zA-Z0-9]+;/g, (match) => entities[match] || match);
}

// Convert western digits to Urdu digits and format Gregorian dates into rich Urdu strings
export function formatUrduDateString(dateStr: string): string {
  if (!dateStr) return "";
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    const day = d.getDate();
    const monthIndex = d.getMonth();
    const year = d.getFullYear();

    const monthsUrdu = [
      "جنوری", "فروری", "مارچ", "اپریل", "مئی", "جون",
      "جولائی", "اگست", "ستمبر", "اکتوبر", "نومبر", "دسمبر"
    ];

    const toUrduDigits = (num: number | string): string => {
      const urduDigits = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];
      return num.toString().split("").map(char => {
        const digit = parseInt(char, 10);
        return isNaN(digit) ? char : urduDigits[digit];
      }).join("");
    };

    return `${toUrduDigits(day)} ${monthsUrdu[monthIndex]} ${toUrduDigits(year)}`;
  } catch (e) {
    return dateStr;
  }
}

// Helper to get featured image URL from embedded WordPress data
export function getPostImageUrl(art: WpPost): string {
  try {
    return art._embedded?.["wp:featuredmedia"]?.[0]?.source_url || "https://images.unsplash.com/photo-1541963463532-d68292c34b19?w=800&auto=format&fit=crop&q=60";
  } catch (e) {
    return "https://images.unsplash.com/photo-1541963463532-d68292c34b19?w=800&auto=format&fit=crop&q=60";
  }
}

// Helper to get category details from embedded WordPress data
export function getPostCategory(art: WpPost): { id: number; name: string } | null {
  try {
    const term = art._embedded?.["wp:term"]?.[0];
    if (term && term.length > 0) {
      return { id: term[0].id, name: term[0].name };
    }
  } catch (e) {
    // Silent fail fallback
  }
  return null;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<"home" | "tasbeeh" | "advisor" | "admin" | "saved">("home");
  const [wpPosts, setWpPosts] = useState<WpPost[]>([]);
  const [wpCategories, setWpCategories] = useState<WpCategory[]>([]);
  const [activeCategoryId, setActiveCategoryId] = useState<number | "all">("all");
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [apiError, setApiError] = useState<string | null>(null);
  
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState<boolean>(false);
  const [readerFontSize, setReaderFontSize] = useState<"small" | "medium" | "large">("medium");
  const [selectedArticle, setSelectedArticle] = useState<any | null>(null);
  const [scrollProgress, setScrollProgress] = useState<number>(0);
  const [currentTime, setCurrentTime] = useState<string>( "");
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [savedArticles, setSavedArticles] = useState<WpPost[]>(() => {
    try {
      const saved = localStorage.getItem("ilm_o_amal_saved_articles");
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem("ilm_o_amal_saved_articles", JSON.stringify(savedArticles));
    } catch (e) {
      console.error("Failed to save articles to localStorage", e);
    }
  }, [savedArticles]);

  const isBookmarked = (id: number) => {
    return savedArticles.some((art) => art.id === id);
  };

  const toggleBookmark = (art: WpPost) => {
    if (isBookmarked(art.id)) {
      setSavedArticles(prev => prev.filter((item) => item.id !== art.id));
      showToast("مضمون محفوظ شدہ فہرست سے ہٹا دیا گیا!");
    } else {
      setSavedArticles(prev => [...prev, art]);
      showToast("مضمون محفوظ کر لیا گیا ہے!");
    }
  };

  const [relatedArticles, setRelatedArticles] = useState<WpPost[]>([]);
  const [isRelatedLoading, setIsRelatedLoading] = useState<boolean>(false);
  const focusModalScrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setScrollProgress(0);
    setRelatedArticles([]);
    
    if (focusModalScrollRef.current) {
      focusModalScrollRef.current.scrollTop = 0;
    }

    if (!selectedArticle) return;

    let categoryId: number | null = null;
    const embedCat = getPostCategory(selectedArticle);
    if (embedCat) {
      categoryId = embedCat.id;
    } else if (Array.isArray(selectedArticle.categories) && selectedArticle.categories.length > 0) {
      categoryId = selectedArticle.categories[0];
    }

    if (!categoryId) return;

    const fetchRelated = async () => {
      setIsRelatedLoading(true);
      try {
        const url = `https://alamir.in/wp-json/wp/v2/posts?per_page=3&categories=${categoryId}&exclude=${selectedArticle.id}&_fields=id,title,content,excerpt,date,categories,link,_links&_embed=wp:featuredmedia,wp:term`;
        const res = await fetch(url);
        if (res.ok) {
          const data = await res.json();
          setRelatedArticles(data);
        }
      } catch (err) {
        console.error("Error fetching related articles:", err);
      } finally {
        setIsRelatedLoading(false);
      }
    };

    fetchRelated();
  }, [selectedArticle]);

  const showToast = (message: string) => {
    setToastMessage(message);
    setTimeout(() => {
      setToastMessage((prev) => prev === message ? null : prev);
    }, 3000);
  };

  const handleShare = async (title: string, url: string) => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: title,
          text: `علم و عمل پورٹل پر یہ مضمون ملاحظہ فرمائیں: ${title}`,
          url: url,
        });
        showToast("مضمون کامیابی سے شیئر کر دیا گیا!");
      } catch (err: any) {
        if (err.name !== "AbortError") {
          copyToClipboard(url);
        }
      }
    } else {
      copyToClipboard(url);
    }
  };

  const copyToClipboard = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      showToast("مضمون کا لنک کاپی کر لیا گیا ہے!");
    } catch (err) {
      showToast("معذرت، لنک کاپی نہیں کیا جا سکا۔");
    }
  };

  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date();
      setCurrentTime(now.toLocaleTimeString("ur-PK", { hour: "2-digit", minute: "2-digit", second: "2-digit" }));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Fetch WordPress categories
  const fetchWpCategories = async () => {
    try {
      const res = await fetch("https://alamir.in/wp-json/wp/v2/categories?per_page=100&_fields=id,name,slug,count");
      if (res.ok) {
        const data = await res.json();
        // Only keep categories that contain actual published posts
        const activeCats = data.filter((cat: WpCategory) => cat.count > 0);
        setWpCategories(activeCats);
      }
    } catch (e) {
      console.error("Error fetching categories:", e);
    }
  };

  // Fetch WordPress posts
  const fetchWpPosts = async (page: number, catId: number | "all", query: string) => {
    setIsLoading(true);
    setApiError(null);
    try {
      let url = `https://alamir.in/wp-json/wp/v2/posts?per_page=12&page=${page}&_fields=id,title,content,excerpt,date,categories,link,_links&_embed=wp:featuredmedia,wp:term`;
      
      if (catId !== "all") {
        url += `&categories=${catId}`;
      }
      
      if (query.trim()) {
        url += `&search=${encodeURIComponent(query.trim())}`;
      }

      const res = await fetch(url);
      if (!res.ok) {
        throw new Error("WordPress REST API response failed");
      }

      const totalPagesHeader = res.headers.get("X-WP-TotalPages") || res.headers.get("x-wp-totalpages");
      if (totalPagesHeader) {
        setTotalPages(parseInt(totalPagesHeader, 10));
      } else {
        setTotalPages(1);
      }

      const data = await res.json();
      setWpPosts(data);
    } catch (e) {
      console.error("Error fetching posts:", e);
      setApiError("معذرت، تحریریں نہیں مل سکیں۔ دوبارہ کوشش کریں");
    } finally {
      setIsLoading(false);
    }
  };

  const fetchArticles = () => {
    fetchWpPosts(currentPage, activeCategoryId, searchQuery);
  };

  useEffect(() => {
    fetchWpCategories();
  }, []);

  // Debounced/Reactive Post Loading hook
  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      fetchWpPosts(currentPage, activeCategoryId, searchQuery);
    }, 350);

    return () => clearTimeout(delayDebounceFn);
  }, [currentPage, activeCategoryId, searchQuery]);

  const handleCategorySelect = (catId: number | "all") => {
    setActiveCategoryId(catId);
    setCurrentPage(1); // Reset page on category filter change
  };

  const handleSearchInput = (val: string) => {
    setSearchQuery(val);
    setCurrentPage(1); // Reset page on search trigger
  };

  // Hijri date string fallback
  const getHijriDate = () => {
    return "۵ محرم الحرام ۱۴۴۸ھ";
  };

  // Gregorian date Urdu translation
  const formatUrduDate = () => {
    const d = new Date();
    const months = [
      "جنوری", "فروری", "مارچ", "اپریل", "مئی", "جون", 
      "جولائی", "اگست", "ستمبر", "اکتوبر", "نومبر", "دسمبر"
    ];
    const days = ["اتوار", "پیر", "منگل", "بدھ", "جمعرات", "جمعہ", "ہفتہ"];
    return `${days[d.getDay()]}، ${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}ء`;
  };

  return (
    <div className="min-h-screen bg-[#FDFDFB] text-gray-800 font-sans flex flex-col relative select-none pb-12" dir="rtl" id="real-alamir-portal">
      
      {/* 1. TOP MARQUEE & UTILITY HEADER */}
      <div className="bg-[#054432] text-amber-300 py-2.5 px-4 md:px-8 flex flex-col sm:flex-row items-center justify-between text-xs border-b border-amber-500/20 shadow-sm z-20">
        <div className="flex items-center gap-4 text-center sm:text-right">
          <div className="flex items-center gap-1.5 bg-emerald-950/40 px-2.5 py-1 rounded-md border border-emerald-800">
            <CalendarIcon size={13} className="text-amber-400" />
            <span className="font-sans font-semibold tracking-wider text-[11px]">{getHijriDate()}</span>
          </div>
          <div className="hidden sm:block text-emerald-100/90 font-medium">
            {formatUrduDate()}
          </div>
          {currentTime && (
            <div className="hidden md:block bg-emerald-950/40 px-2 py-1 rounded-md text-emerald-100 font-mono text-[10px] tracking-widest border border-emerald-800">
              {currentTime}
            </div>
          )}
        </div>
        
        <div className="flex items-center gap-5 mt-2 sm:mt-0 font-medium text-emerald-100">
          <a 
            href="https://wa.me/923000000000?text=السلام علیکم! مجھے علم و عمل پورٹل کے علمی موضوعات اور شرعی رہنمائی کے بارے میں گفتگو کرنی ہے۔" 
            target="_blank" 
            referrerPolicy="no-referrer"
            className="flex items-center gap-1.5 text-amber-300 hover:text-amber-400 font-bold transition-all"
          >
            <Phone size={13} className="animate-pulse" />
            <span className="urdu-text text-[11px] leading-none">واٹس ایپ علمی رابطہ: 923000000000+</span>
          </a>
          <span className="opacity-30 hidden sm:inline">|</span>
          <span className="text-[10px] uppercase tracking-widest hidden sm:inline opacity-80">Ilm-o-Amal Portal (alamir.in)</span>
        </div>
      </div>

      {/* 2. MAIN BRAND BLOG HEADER */}
      <header className="bg-white border-b border-gray-100 py-6 md:py-8 px-4 md:px-8 shadow-sm flex flex-col md:flex-row items-center justify-between gap-6 z-10 relative overflow-hidden">
        {/* Subtle decorative background motif */}
        <div className="absolute top-0 left-0 w-32 h-32 bg-emerald-50/40 rounded-full blur-2xl pointer-events-none"></div>
        <div className="absolute bottom-0 right-0 w-48 h-48 bg-amber-50/20 rounded-full blur-3xl pointer-events-none"></div>

        {/* Right side (Main Branding) */}
        <div className="text-center md:text-right space-y-2 select-text relative z-10">
          <div className="flex items-center justify-center md:justify-start gap-2.5">
            <Star className="text-amber-500 w-5 h-5 fill-amber-500 animate-spin" style={{ animationDuration: '6s' }} />
            <h1 className="text-3xl md:text-5xl font-bold font-urdu tracking-wide text-[#054432] drop-shadow-sm">علم و عمل</h1>
            <Star className="text-amber-500 w-5 h-5 fill-amber-500 animate-spin" style={{ animationDuration: '6s' }} />
          </div>
          <p className="text-xs md:text-sm text-gray-500 urdu-text leading-relaxed max-w-2xl text-right">
            علمی و روحانی، دینی و شرعی، اصلاحی و اخلاقی، سیاسی و سماجی اور معاشی موضوعات پر مبنی مستند گائیڈ
          </p>
        </div>

        {/* Left side: Beautiful public quick search & badge */}
        <div className="flex flex-col sm:flex-row items-center gap-4 relative z-10 w-full md:w-auto">
          {/* Quick Search */}
          <div className="relative w-full sm:w-64">
            <input 
              type="text"
              placeholder="علمی مضامین یا دینی رہنمائی تلاش کریں..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (activeTab !== "home") setActiveTab("home");
              }}
              className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-full focus:outline-none focus:ring-2 focus:ring-[#054432] focus:border-transparent text-right urdu-text text-xs text-gray-700 shadow-inner"
            />
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
          </div>

          {/* Quick badge */}
          <div className="bg-amber-50 border border-amber-300 rounded-xl px-4 py-2 flex items-center gap-3 shadow-sm shrink-0">
            <div className="text-right">
              <span className="text-[9px] uppercase font-bold text-amber-800 tracking-wider block font-sans">Scholarly Portal</span>
              <span className="urdu-text text-[11px] font-bold text-emerald-950 block leading-none">علم و عمل ریسرچ ڈیسک</span>
            </div>
            <div className="w-8 h-8 bg-[#054432] rounded-full flex items-center justify-center text-amber-300 font-extrabold text-sm border border-amber-400">
              ع
            </div>
          </div>
        </div>
      </header>

      {/* 3. HORIZONTAL BLOG NAVIGATION BAR */}
      <nav className="bg-[#054432] sticky top-0 z-40 shadow-md">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex items-center justify-between h-14">
            
            {/* Quick Utility Tools Links (Left) */}
            <div className="flex items-center gap-1">
              <button
                onClick={() => { setActiveTab("tasbeeh"); setSelectedArticle(null); }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                  activeTab === "tasbeeh" ? "bg-amber-400 text-[#054432] shadow" : "text-emerald-100 hover:text-amber-300 hover:bg-emerald-900/40"
                }`}
              >
                <Sparkles size={13} />
                <span className="urdu-text text-[11px] leading-none">تسبیح کاؤنٹر</span>
              </button>
              <button
                onClick={() => { setActiveTab("advisor"); setSelectedArticle(null); }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                  activeTab === "advisor" ? "bg-amber-400 text-[#054432] shadow" : "text-emerald-100 hover:text-amber-300 hover:bg-emerald-900/40"
                }`}
              >
                <Send size={13} />
                <span className="urdu-text text-[11px] leading-none">علمی مشیر</span>
              </button>
              <button
                onClick={() => { setActiveTab("saved"); setSelectedArticle(null); }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                  activeTab === "saved" ? "bg-amber-400 text-[#054432] shadow" : "text-emerald-100 hover:text-amber-300 hover:bg-emerald-900/40"
                }`}
              >
                <Bookmark size={13} className={savedArticles.length > 0 ? "fill-[#054432] stroke-[#054432]" : ""} />
                <span className="urdu-text text-[11px] leading-none">محفوظ مضامین ({savedArticles.length})</span>
              </button>
              <button
                onClick={() => { setActiveTab("admin"); setSelectedArticle(null); }}
                className={`hidden md:flex px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer items-center gap-1.5 ${
                  activeTab === "admin" ? "bg-amber-400 text-[#054432] shadow" : "text-emerald-100 hover:text-amber-300 hover:bg-emerald-900/40"
                }`}
              >
                <ShieldCheck size={13} />
                <span className="urdu-text text-[11px] leading-none">ایڈمن لاگ ان</span>
              </button>
            </div>

            {/* Mobile/Tablet Menu Button */}
            <button 
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              id="btn-mobile-menu"
              className="lg:hidden p-2 text-emerald-100 hover:bg-emerald-900 rounded-lg cursor-pointer transition-colors"
            >
              {isMobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>

            {/* Desktop Horizontal Magazine Categories Menu (Right) */}
            <div className="hidden lg:flex items-center justify-end gap-0.5 h-full overflow-x-auto no-scrollbar" id="desktop-category-items">
              {[ { id: "all", name: "تمام مضامین" }, ...wpCategories ].map(cat => {
                const isActive = activeTab === "home" && activeCategoryId === cat.id;
                return (
                  <div key={cat.id} className="relative group h-full flex items-center">
                    <button
                      onClick={() => {
                        setActiveTab("home");
                        handleCategorySelect(cat.id as any);
                        setSelectedArticle(null);
                      }}
                      className={`px-3 h-14 transition-all cursor-pointer flex items-center gap-1 text-[13px] urdu-text font-bold border-b-2 whitespace-nowrap ${
                        isActive 
                          ? "border-amber-400 text-amber-300 bg-emerald-950/40" 
                          : "border-transparent text-emerald-100 hover:text-white hover:bg-emerald-900/30"
                      }`}
                    >
                      <span>{cat.name}</span>
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Mobile/Tablet title representation */}
            <div className="lg:hidden flex items-center gap-1">
              <span className="font-urdu font-bold text-amber-300 text-sm">علم و عمل</span>
            </div>

          </div>
        </div>

        {/* Mobile menu dropdown containing categories and tools */}
        <AnimatePresence>
          {isMobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="lg:hidden absolute left-0 right-0 bg-[#1a5c38] border-t border-emerald-950 px-4 py-4 shadow-xl z-50 space-y-4 max-h-[80vh] overflow-y-auto text-right"
              id="mobile-nav-menu"
            >
              {/* Category Options */}
              <div className="border-b border-emerald-800 pb-3 mb-3">
                <span className="text-[10px] text-amber-300 font-bold tracking-wider font-sans uppercase block mb-2">Categories / علمی موضوعات</span>
                {[ { id: "all", name: "تمام مضامین" }, ...wpCategories ].map(cat => {
                  const isActive = activeTab === "home" && activeCategoryId === cat.id;
                  return (
                    <button
                      key={cat.id}
                      onClick={() => {
                        setActiveTab("home");
                        handleCategorySelect(cat.id);
                        setIsMobileMenuOpen(false);
                      }}
                      className={`w-full p-2.5 rounded-lg text-right transition-all cursor-pointer text-xs urdu-text block font-semibold mb-1 ${
                        isActive
                          ? "bg-emerald-950 text-amber-300 border-r-4 border-amber-400 font-bold"
                          : "hover:bg-emerald-900/40 text-emerald-100"
                      }`}
                    >
                      {cat.name}
                    </button>
                  );
                })}
              </div>

              {/* Utility Tools Options */}
              <div>
                <span className="text-[10px] text-amber-300 font-bold tracking-wider font-sans uppercase block mb-2">Interactive Tools / علمی آلات</span>
                <button
                  onClick={() => { setActiveTab("tasbeeh"); setIsMobileMenuOpen(false); }}
                  className={`w-full p-2.5 rounded-lg text-right transition-all cursor-pointer text-xs urdu-text block font-semibold mb-1 ${
                    activeTab === "tasbeeh" ? "bg-emerald-950 text-amber-300 border-r-4 border-amber-400 font-bold" : "hover:bg-emerald-900/40 text-emerald-100"
                  }`}
                >
                  📿 تسبیح کاؤنٹر (Tasbeeh)
                </button>
                <button
                  onClick={() => { setActiveTab("advisor"); setIsMobileMenuOpen(false); }}
                  className={`w-full p-2.5 rounded-lg text-right transition-all cursor-pointer text-xs urdu-text block font-semibold mb-1 ${
                    activeTab === "advisor" ? "bg-emerald-950 text-amber-300 border-r-4 border-amber-400 font-bold" : "hover:bg-emerald-900/40 text-emerald-100"
                  }`}
                >
                  🤖 علمی مشیر (AI Advisor)
                </button>
                <button
                  onClick={() => { setActiveTab("saved"); setIsMobileMenuOpen(false); }}
                  className={`w-full p-2.5 rounded-lg text-right transition-all cursor-pointer text-xs urdu-text block font-semibold mb-1 ${
                    activeTab === "saved" ? "bg-emerald-950 text-amber-300 border-r-4 border-amber-400 font-bold" : "hover:bg-emerald-900/40 text-emerald-100"
                  }`}
                >
                  🔖 محفوظ مضامین ({savedArticles.length})
                </button>
                <button
                  onClick={() => { setActiveTab("admin"); setIsMobileMenuOpen(false); }}
                  className={`w-full p-2.5 rounded-lg text-right transition-all cursor-pointer text-xs urdu-text block font-semibold mb-1 ${
                    activeTab === "admin" ? "bg-emerald-950 text-amber-300 border-r-4 border-amber-400 font-bold" : "hover:bg-emerald-900/40 text-emerald-100"
                  }`}
                >
                  🔑 ایڈمن لاگ ان (Admin Panel)
                </button>
              </div>

            </motion.div>
          )}
        </AnimatePresence>
      </nav>

      {/* 4. MAIN BODY CONTAINER (Grid Layout with Sidebars matching WP structure) */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 md:px-8 py-8" id="main-portal-body">
        
        {/* VIEW 1: HOME SCREEN (ARTICLES GRID & SIDEBAR WIDGETS) */}
        {activeTab === "home" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            
            {/* RIGHT SIDEBAR (LG: COL-SPAN-4) - RTL Right Sidebar is standard */}
            <div className="lg:col-span-4 space-y-6">
              
              {/* Profile Card Widget */}
              <div className="bg-white p-6 rounded-2xl border border-gray-150 shadow-sm text-center relative overflow-hidden">
                <div className="absolute top-0 inset-x-0 h-2 bg-[#1a5c38]"></div>
                <div className="w-18 h-18 bg-emerald-50 border border-emerald-100 rounded-full flex items-center justify-center text-[#1a5c38] font-bold text-2xl shadow-inner mx-auto mt-2 mb-3 font-urdu">
                  ع
                </div>
                <h3 className="font-bold text-emerald-950 text-base font-urdu">علم و عمل پورٹل</h3>
                <p className="text-[10px] text-amber-700 font-semibold uppercase tracking-wider font-sans mb-3">Academic, Reformative & Social Hub</p>
                <p className="text-gray-600 text-[11px] leading-relaxed urdu-text text-right px-1">
                  یہ ایک علمی و روحانی، دینی و شرعی، اصلاحی و اخلاقی، سیاسی و سماجی اور معاشی مضامین پر مشتمل چینل ہے؛ جس کا مقصد بہترین معاشرہ کی تشکیل میں فعال کردار ادا کرنا ہے اور قرآن و سنت پر عمل پیرا ہونے کے لیے عوام و خواص میں تحریک پیدا کرنا ہے، اللہ رب العزت ہم سب کو علم و عمل کا پیکر بنائے۔
                </p>
              </div>

              {/* Daily Quote / Hadith Widget */}
              <div className="bg-gradient-to-br from-amber-50/70 to-amber-100/40 p-6 rounded-2xl border border-amber-200/60 shadow-sm space-y-3.5">
                <div className="text-right space-y-1 border-b border-amber-200/50 pb-2.5">
                  <h4 className="text-[#1a5c38] font-bold text-sm urdu-text flex items-center justify-end gap-2">
                    <span>حدیثِ مبارکہ و علمی حکمت</span>
                    <BookOpen size={16} className="text-amber-700" />
                  </h4>
                  <p className="text-[10px] text-gray-500 urdu-text leading-tight">آج کی خوبصورت حدیث اور مصلحینِ دین کے حکمت آمیز اقوال۔</p>
                </div>
                <div className="bg-white p-4 rounded-xl border border-amber-200 text-right space-y-2.5 shadow-inner">
                  <p className="arabic-text text-base md:text-lg font-bold leading-loose text-center text-[#1a5c38] font-arabic">
                    "مَنْ سَلَكَ طَرِيقًا يَلْتَمِسُ فِيهِ عِلْمًا سَهَّلَ اللَّهُ لَهُ بِهِ طَرِيقًا إِلَى الْجَنَّةِ"
                  </p>
                  <p className="text-xs text-gray-700 leading-relaxed urdu-text">
                    <strong>ترجمہ:</strong> جو شخص علمِ دین حاصل کرنے کے لیے کسی راستے پر چلے، اللہ تعالیٰ اس کے لیے جنت کا راستہ آسان فرما دیتا ہے۔ (صحیح مسلم: 2699)
                  </p>
                  <div className="text-[10px] text-emerald-800 font-semibold border-t border-gray-100 pt-2 text-left font-sans">
                    — Hadith of the Day
                  </div>
                </div>
              </div>

              {/* Direct WhatsApp Call to Action Widget */}
              <div className="bg-[#EBF7F2] p-6 rounded-2xl border border-emerald-200 text-right space-y-4 shadow-sm">
                <div className="space-y-1">
                  <h4 className="text-[#1a5c38] font-bold text-sm urdu-text flex items-center justify-end gap-1.5">
                    <span>علمی و شرعی مشاورتی ڈیسک</span>
                    <Phone size={15} className="text-emerald-700 animate-pulse" />
                  </h4>
                  <p className="text-[10px] text-emerald-950/75 urdu-text leading-relaxed">
                    شریعت کے مسائل، سماجی مسائل کا حل، معاشی مشورے، اور تعلیمی موضوعات سے متعلق سوالات کے لیے واٹس ایپ ریسرچ ڈیسک سے رجوع فرمائیں۔
                  </p>
                </div>
                <a
                  href="https://wa.me/923000000000?text=السلام علیکم! مجھے علم و عمل پورٹل کے حوالے سے دینی مسائل اور اصلاحی گائیڈ لائنز کے بارے میں گفتگو کرنی ہے۔"
                  target="_blank"
                  referrerPolicy="no-referrer"
                  className="w-full py-2.5 bg-[#25D366] hover:bg-[#20ba5a] text-white font-bold rounded-xl transition-all cursor-pointer text-xs urdu-text shadow flex items-center justify-center gap-2"
                  id="btn-whatsapp-sidebar"
                >
                  <Phone size={14} />
                  <span>علمی گفتگو بذریعہ واٹس ایپ</span>
                </a>
              </div>

              {/* Categorical Filtering Menu Widget */}
              <div className="bg-white p-6 rounded-2xl border border-gray-150 shadow-sm space-y-3">
                <h3 className="text-[#1a5c38] font-extrabold text-sm text-right border-b border-gray-100 pb-2.5 urdu-text">مضامین کی کیٹیگریز</h3>
                <div className="flex flex-col gap-1" id="category-filter-list">
                  <button
                    id="filter-cat-all"
                    onClick={() => handleCategorySelect("all")}
                    className={`w-full p-2.5 rounded-lg text-right text-xs transition-all cursor-pointer urdu-text flex items-center justify-between ${
                      activeCategoryId === "all"
                        ? "bg-[#EBF7F2] text-[#1a5c38] font-bold border-r-4 border-[#1a5c38]"
                        : "hover:bg-gray-50 text-gray-700"
                    }`}
                  >
                    <span>تمام مضامین (All)</span>
                    <ArrowRight size={12} className="transform rotate-180 opacity-40" />
                  </button>
                  {wpCategories.map(cat => (
                    <button
                      key={cat.id}
                      id={`filter-cat-${cat.id}`}
                      onClick={() => handleCategorySelect(cat.id)}
                      className={`w-full p-2.5 rounded-lg text-right text-xs transition-all cursor-pointer urdu-text flex items-center justify-between ${
                        activeCategoryId === cat.id
                          ? "bg-[#EBF7F2] text-[#1a5c38] font-bold border-r-4 border-[#1a5c38]"
                          : "hover:bg-gray-50 text-gray-700"
                      }`}
                    >
                      <span>{cat.name} ({cat.count})</span>
                      <ArrowRight size={12} className="transform rotate-180 opacity-40" />
                    </button>
                  ))}
                </div>
              </div>

            </div>

            {/* LEFT MAIN AREA: ARTICLES LIST & FEATURED BANNER (LG: COL-SPAN-8) */}
            <div className="lg:col-span-8 space-y-8">
              
              {/* Beautiful WordPress-style Hero Slider Box */}
              <div className="bg-white border border-gray-150 rounded-2xl p-6 md:p-8 flex flex-col md:flex-row items-center justify-between gap-6 shadow-sm relative overflow-hidden">
                <div className="absolute -top-10 -left-10 opacity-[0.03] text-9xl font-bold font-serif text-[#1a5c38] pointer-events-none select-none">
                  الامیر
                </div>

                <div className="space-y-4 md:max-w-xl text-center md:text-right relative z-10">
                  <span className="bg-[#1a5c38] text-amber-300 text-[10px] px-2.5 py-1 rounded-full uppercase tracking-wider inline-block font-bold font-sans">
                    Ilm-o-Amal Digital Hub
                  </span>
                  <h2 className="text-2xl md:text-3xl font-bold text-gray-800 leading-tight font-urdu">
                    قرآن و سنت کی روشنی میں علمی و معاشرتی اصلاح کی مہم
                  </h2>
                  <p className="text-gray-600 leading-relaxed text-xs md:text-sm urdu-text">
                    علم و عمل پورٹل کا مقصد بہترین معاشرہ کی تشکیل میں فعال کردار ادا کرنا ہے اور قرآن و سنت پر عمل پیرا ہونے کے لیے عوام و خواص میں تحریک پیدا کرنا ہے۔ آپ ہمارے آرٹیفیشل انٹیلیجنس علمی مشیر (AI Advisor) سے سوال پوچھ کر رہنمائی حاصل کر سکتے ہیں۔
                  </p>
                  <div className="flex flex-wrap items-center justify-center md:justify-start gap-3 pt-1">
                    <button
                      onClick={() => setActiveTab("advisor")}
                      id="btn-hero-advisor"
                      className="px-5 py-2.5 bg-[#1a5c38] hover:bg-emerald-800 text-amber-300 font-semibold rounded-xl transition-all shadow-sm cursor-pointer text-xs urdu-text"
                    >
                      علمی و شرعی مشیر (AI Advisor) سے پوچھیں
                    </button>
                  </div>
                </div>

                {/* Decorative Emblem */}
                <div className="w-28 h-28 md:w-36 md:h-36 bg-amber-50 rounded-full flex items-center justify-center border border-amber-200 relative shrink-0">
                  <Star className="text-amber-500 w-10 h-10 fill-amber-500 animate-pulse" />
                </div>
              </div>

              {/* Real Blog Posts Listing */}
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                  <h3 className="font-extrabold text-[#1a5c38] text-lg urdu-text">تازہ ترین علمی و اصلاحی مقالات</h3>
                  <span className="text-[10px] text-gray-400 font-sans font-medium uppercase tracking-wider">
                    Total: {wpPosts.length} Posts (Page {currentPage} of {totalPages})
                  </span>
                </div>

                {isLoading ? (
                  <div className="flex flex-col items-center justify-center py-24 text-gray-400 space-y-4 bg-white rounded-2xl border border-gray-100 shadow-sm">
                    <RefreshCw className="animate-spin text-[#1a5c38] w-8 h-8" />
                    <span className="urdu-text text-sm font-semibold text-[#1a5c38]">تحریریں لی جا رہی ہیں...</span>
                  </div>
                ) : apiError ? (
                  <div className="flex flex-col items-center justify-center py-24 text-gray-400 space-y-4 bg-white rounded-2xl border border-red-100 shadow-sm text-center px-4">
                    <div className="w-12 h-12 rounded-full bg-red-50 flex items-center justify-center text-red-500 mb-2">
                      <X size={24} />
                    </div>
                    <span className="urdu-text text-sm font-bold text-red-600">{apiError}</span>
                    <button
                      onClick={() => fetchWpPosts(currentPage, activeCategoryId, searchQuery)}
                      className="px-5 py-2 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold rounded-xl border border-red-200 transition-all cursor-pointer urdu-text"
                    >
                      دوبارہ کوشش کریں
                    </button>
                  </div>
                ) : (
                  <div className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6" id="home-articles-list">
                      {wpPosts.map((art) => {
                        const cat = getPostCategory(art);
                        const imgUrl = getPostImageUrl(art);
                        const cleanedTitle = cleanHtmlText(art.title.rendered);
                        const cleanedExcerpt = cleanHtmlText(art.excerpt.rendered);
                        const urduDate = formatUrduDateString(art.date);

                        return (
                          <motion.div
                            key={art.id}
                            id={`art-card-${art.id}`}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            onClick={() => setSelectedArticle(art)}
                            className="bg-white rounded-xl border border-gray-150 hover:border-amber-400 shadow-sm hover:shadow-md transition-all text-right flex flex-col overflow-hidden group cursor-pointer"
                          >
                            {/* Image container */}
                            <div className="relative h-48 w-full bg-gray-100 overflow-hidden shrink-0">
                              <img
                                src={imgUrl}
                                alt={cleanedTitle}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                                onError={(e) => {
                                  e.currentTarget.src = "https://images.unsplash.com/photo-1541963463532-d68292c34b19?w=800&auto=format&fit=crop&q=60";
                                }}
                              />
                              <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent"></div>
                              
                              {/* Category Badge */}
                              {cat && (
                                <span className="absolute top-3 right-3 bg-[#1a5c38] text-amber-300 px-3 py-1 rounded-full font-bold text-[10px] urdu-text border border-emerald-600/30 shadow-md">
                                  {cat.name}
                                </span>
                              )}
                            </div>

                            {/* Content */}
                            <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                              <div className="space-y-2.5">
                                <span className="text-[10px] text-gray-400 font-sans font-medium block">
                                  {urduDate}
                                </span>

                                <h3 className="font-bold text-[#1a5c38] text-base md:text-lg hover:text-amber-700 transition-colors urdu-text leading-tight line-clamp-2">
                                  {cleanedTitle}
                                </h3>

                                <p className="text-gray-600 text-xs md:text-sm leading-relaxed urdu-text line-clamp-3">
                                  {cleanedExcerpt}
                                </p>
                              </div>

                              {/* Card footer */}
                              <div className="border-t border-gray-100 pt-3.5 flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setSelectedArticle(art);
                                    }}
                                    className="px-4 py-2 bg-[#1a5c38] hover:bg-[#134429] text-white font-bold rounded-lg transition-all text-xs urdu-text shadow-sm flex items-center gap-1.5 cursor-pointer"
                                  >
                                    <BookOpen size={13} />
                                    <span>تفصیلی مطالعہ</span>
                                  </button>

                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleShare(cleanedTitle, art.link);
                                    }}
                                    className="px-3 py-2 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 hover:border-amber-300 rounded-lg transition-all shadow-sm flex items-center gap-1.5 cursor-pointer text-xs font-semibold"
                                    title="مضمون شیئر کریں"
                                    id={`share-btn-${art.id}`}
                                  >
                                    <Share2 size={13} />
                                    <span className="urdu-text text-[10px] font-bold">شیئر کریں</span>
                                  </button>

                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      toggleBookmark(art);
                                    }}
                                    className={`px-3 py-2 border rounded-lg transition-all shadow-sm flex items-center gap-1.5 cursor-pointer text-xs font-semibold ${
                                      isBookmarked(art.id)
                                        ? "bg-red-50 hover:bg-red-100 text-red-800 border-red-200 hover:border-red-300"
                                        : "bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-200 hover:border-emerald-300"
                                    }`}
                                    title={isBookmarked(art.id) ? "محفوظ شدہ فہرست سے ہٹائیں" : "بک مارک کریں"}
                                    id={`bookmark-btn-${art.id}`}
                                  >
                                    <Bookmark size={13} className={isBookmarked(art.id) ? "fill-red-700" : ""} />
                                    <span className="urdu-text text-[10px] font-bold">
                                      {isBookmarked(art.id) ? "محفوظ شدہ" : "محفوظ کریں"}
                                    </span>
                                  </button>
                                </div>
                                
                                <span className="urdu-text font-semibold text-gray-400 text-[10px]">
                                  علم و عمل پبلیکیشن
                                </span>
                              </div>
                            </div>
                          </motion.div>
                        );
                      })}
                    </div>

                    {wpPosts.length === 0 && (
                      <div className="bg-white p-16 rounded-2xl border border-gray-150 text-center text-gray-400 urdu-text text-sm shadow-sm">
                        تلاش کردہ مواد یا کیٹیگری میں کوئی مضمون دستیاب نہیں ہے۔
                      </div>
                    )}

                    {/* Pagination */}
                    {totalPages > 1 && (
                      <div className="flex items-center justify-center gap-3 pt-6 border-t border-gray-100">
                        <button
                          disabled={currentPage === 1}
                          onClick={() => {
                            setCurrentPage(prev => Math.max(prev - 1, 1));
                            window.scrollTo({ top: 0, behavior: "smooth" });
                          }}
                          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 border ${
                            currentPage === 1
                              ? "bg-gray-50 text-gray-300 border-gray-100 cursor-not-allowed"
                              : "bg-white text-[#1a5c38] border-gray-200 hover:bg-gray-50 shadow-sm cursor-pointer"
                          }`}
                        >
                          <ArrowRight size={14} />
                          <span className="urdu-text leading-none">پچھلا صفحہ</span>
                        </button>

                        <span className="text-xs font-sans font-semibold text-gray-500">
                          {currentPage} / {totalPages}
                        </span>

                        <button
                          disabled={currentPage === totalPages}
                          onClick={() => {
                            setCurrentPage(prev => Math.min(prev + 1, totalPages));
                            window.scrollTo({ top: 0, behavior: "smooth" });
                          }}
                          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 border ${
                            currentPage === totalPages
                              ? "bg-gray-50 text-gray-300 border-gray-100 cursor-not-allowed"
                              : "bg-white text-[#1a5c38] border-gray-200 hover:bg-gray-50 shadow-sm cursor-pointer"
                          }`}
                        >
                          <span className="urdu-text leading-none">اگلا صفحہ</span>
                          <ArrowLeft size={14} />
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>

            </div>

          </div>
        )}

        {/* VIEW 3: DIGITAL TASBEEH COUNTER */}
        {activeTab === "tasbeeh" && (
          <div className="space-y-6 animate-fade-in">
            <div className="text-center max-w-xl mx-auto space-y-1 mb-2">
              <h2 className="text-2xl font-bold text-[#1a5c38] font-urdu">ڈیجیٹل تسبیح کاؤنٹر</h2>
              <p className="text-xs text-gray-500 urdu-text leading-relaxed">مستند کلماتِ تسبیح منتخب کریں، وِرد شروع کریں اور اپنے مسنون اذکار کو ریکارڈ کریں۔</p>
            </div>
            <Tasbeeh />
          </div>
        )}

        {/* VIEW 4: AI SCHOLARLY COUNSELOR */}
        {activeTab === "advisor" && (
          <div className="space-y-6 animate-fade-in">
            <div className="text-center max-w-xl mx-auto space-y-1 mb-2">
              <h2 className="text-2xl font-bold text-[#1a5c38] font-urdu">علمی و شرعی مشیر (AI Advisor) سے پوچھیں</h2>
              <p className="text-xs text-gray-500 urdu-text leading-relaxed">کوئی بھی علمی یا دینی موضوع، معاشرتی یا معاشی مسائل کا حل، اور اخلاقی رہنمائی حاصل کریں۔ جیمنی اے آئی قرآن و سنت کی روشنی میں رہنمائی فرمائے گا۔</p>
            </div>
            <AIAdvisor />
          </div>
        )}

        {/* VIEW 5: SAVED ARTICLES LIST */}
        {activeTab === "saved" && (
          <div className="space-y-8 animate-fade-in text-right">
            <div className="text-center max-w-xl mx-auto space-y-1 mb-2">
              <h2 className="text-2xl font-bold text-[#1a5c38] font-urdu">محفوظ کردہ مضامین (Saved Articles)</h2>
              <p className="text-xs text-gray-500 urdu-text leading-relaxed">بک مارک کیے گئے مضامین کی فہرست۔ آپ انہیں مطالعہ اور حوالہ کے لیے محفوظ رکھ سکتے ہیں۔</p>
            </div>

            {savedArticles.length === 0 ? (
              <div className="bg-white p-12 md:p-16 rounded-2xl border border-gray-150 text-center max-w-lg mx-auto shadow-sm flex flex-col items-center gap-4">
                <div className="w-16 h-16 bg-amber-50 rounded-full flex items-center justify-center text-amber-500">
                  <Bookmark size={28} />
                </div>
                <h3 className="urdu-text font-bold text-gray-800 text-lg">آپ کی محفوظ کردہ فہرست خالی ہے!</h3>
                <p className="urdu-text text-xs text-gray-500 leading-relaxed max-w-xs mx-auto">
                  آپ علمی پورٹل پر کسی بھی مضمون کے نیچے موجود "محفوظ کریں" بٹن پر کلک کر کے اسے یہاں شامل کر سکتے ہیں۔
                </p>
                <button
                  onClick={() => setActiveTab("home")}
                  className="px-6 py-2.5 bg-[#054432] hover:bg-emerald-950 text-white text-xs font-bold rounded-xl transition-all shadow cursor-pointer urdu-text"
                >
                  تمام مضامین دیکھیں
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" id="saved-articles-list">
                {savedArticles.map((art) => {
                  const cat = getPostCategory(art);
                  const imgUrl = getPostImageUrl(art);
                  const cleanedTitle = cleanHtmlText(art.title.rendered);
                  const cleanedExcerpt = cleanHtmlText(art.excerpt.rendered);
                  const urduDate = formatUrduDateString(art.date);

                  return (
                    <motion.div
                      key={art.id}
                      id={`saved-card-${art.id}`}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      onClick={() => setSelectedArticle(art)}
                      className="bg-white rounded-xl border border-gray-150 hover:border-amber-400 shadow-sm hover:shadow-md transition-all text-right flex flex-col overflow-hidden group cursor-pointer"
                    >
                      {/* Image container */}
                      <div className="relative h-44 w-full bg-gray-100 overflow-hidden shrink-0">
                        <img
                          src={imgUrl}
                          alt={cleanedTitle}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                          onError={(e) => {
                            e.currentTarget.src = "https://images.unsplash.com/photo-1541963463532-d68292c34b19?w=800&auto=format&fit=crop&q=60";
                          }}
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent"></div>
                        
                        {/* Category Badge */}
                        {cat && (
                          <span className="absolute top-3 right-3 bg-[#1a5c38] text-amber-300 px-3 py-1 rounded-full font-bold text-[10px] urdu-text border border-emerald-600/30 shadow-md">
                            {cat.name}
                          </span>
                        )}
                      </div>

                      {/* Content */}
                      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                        <div className="space-y-2">
                          <span className="text-[10px] text-gray-400 font-sans font-medium block">
                            {urduDate}
                          </span>

                          <h3 className="font-bold text-[#1a5c38] text-sm md:text-base hover:text-amber-700 transition-colors urdu-text leading-tight line-clamp-2">
                            {cleanedTitle}
                          </h3>

                          <p className="text-gray-600 text-xs leading-relaxed urdu-text line-clamp-2">
                            {cleanedExcerpt}
                          </p>
                        </div>

                        {/* Card footer */}
                        <div className="border-t border-gray-100 pt-3 flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedArticle(art);
                              }}
                              className="px-3 py-1.5 bg-[#1a5c38] hover:bg-[#134429] text-white font-bold rounded-lg transition-all text-[11px] urdu-text shadow-sm flex items-center gap-1 cursor-pointer"
                            >
                              <BookOpen size={11} />
                              <span>تفصیلی مطالعہ</span>
                            </button>

                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleShare(cleanedTitle, art.link);
                              }}
                              className="p-1.5 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-lg transition-all shadow-sm flex items-center justify-center cursor-pointer text-xs font-semibold"
                              title="مضمون شیئر کریں"
                            >
                              <Share2 size={11} />
                            </button>

                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleBookmark(art);
                              }}
                              className="p-1.5 bg-red-50 hover:bg-red-100 text-red-800 border border-red-200 rounded-lg transition-all shadow-sm flex items-center justify-center cursor-pointer text-xs font-semibold"
                              title="محفوظ فہرست سے ہٹائیں"
                            >
                              <Bookmark size={11} className="fill-red-700 text-red-700" />
                            </button>
                          </div>
                          
                          <span className="urdu-text font-semibold text-gray-400 text-[9px]">
                            علم و عمل پبلیکیشن
                          </span>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* VIEW 6: WP-ADMIN ADMINISTRATIVE WORKSPACE */}
        {activeTab === "admin" && (
          <div className="space-y-6 animate-fade-in">
            <AdminPanel onArticleChange={fetchArticles} />
          </div>
        )}

      </main>

      {/* 5. FOOTER SECTION */}
      <footer className="bg-[#1a5c38] text-emerald-100 border-t-2 border-amber-500 py-10 px-4 md:px-8 mt-12 z-10 relative">
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8 text-center md:text-right items-center">
          
          <div className="space-y-2 order-3 md:order-1">
            <p className="urdu-text text-[11px] text-emerald-200">© ۲۰۲۶ علم و عمل ایپ۔ تمام جملہ حقوق محفوظ ہیں۔ (Inspired by alamir.in)</p>
            <p className="font-sans text-[10px] tracking-wide opacity-50">Providing trusted academic and religious guidance for seekers worldwide.</p>
          </div>

          <div className="flex flex-col items-center justify-center space-y-2 order-1 md:order-2">
            <div className="w-10 h-10 rounded-full bg-amber-500/10 border border-amber-500/30 flex items-center justify-center">
              <Star className="text-amber-300 w-5 h-5 animate-pulse" />
            </div>
            <span className="font-urdu font-bold text-amber-300 text-xl tracking-wider">علم و عمل</span>
          </div>

          <div className="text-[10px] text-emerald-200/80 leading-relaxed urdu-text space-y-1 max-w-sm md:mr-auto order-2 md:order-3">
            <p>تبلیغ اور اشاعتِ دین کی مخلصانہ نیت سے اس پورٹل پر موجود تمام اصلاحی مکتوبات اور تعلیمی تحاریر کو آگے شیئر کرنے کی مکمل اجازت ہے۔</p>
            <p className="text-[9px] text-amber-300/60 font-sans">Developed securely with full React & Express capability.</p>
          </div>

        </div>
      </footer>

      {/* 6. FLOATING WHATSAPP CHAT BUTTON */}
      <a
        href="https://wa.me/923000000000?text=السلام علیکم! میں نے آپ کی علم و عمل ایپ ملاحظہ فرمائی۔ مجھے شرعی مسائل اور اصلاحی گائیڈ لائنز کے متعلق رہنمائی درکار ہے۔"
        target="_blank"
        referrerPolicy="no-referrer"
        className="fixed bottom-6 right-6 bg-[#25D366] hover:bg-[#20ba5a] text-white p-4 rounded-full shadow-2xl transition-all cursor-pointer hover:scale-110 z-50 flex items-center justify-center border-2 border-white animate-bounce"
        style={{ animationDuration: '4s' }}
        title="واٹس ایپ پر علمی رابطہ کریں"
        id="whatsapp-floating-trigger"
      >
        <Phone size={24} className="fill-white" />
      </a>

      {/* Article Focus Mode / Reader Modal */}
      <AnimatePresence>
        {selectedArticle && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-3 md:p-6" id="focus-mode-modal-portal">
            {/* Backdrop Overlay */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedArticle(null)}
              className="absolute inset-0 bg-black/70 backdrop-blur-sm"
              id="focus-modal-backdrop"
            ></motion.div>

            {/* Modal Box */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 30 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 30 }}
              transition={{ type: "spring", duration: 0.5 }}
              className="relative bg-[#FDFDFB] border border-gray-200 w-full max-w-4xl h-[85vh] md:h-[80vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden z-10"
              onClick={(e) => e.stopPropagation()}
              id="focus-modal-box"
            >
              {/* Modal Sticky Header with Controls */}
              <div className="bg-[#054432] text-white py-3.5 px-4 md:px-6 flex items-center justify-between border-b border-amber-400/30 shrink-0">
                
                {/* Right controls: Title and Back */}
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setSelectedArticle(null)}
                    className="p-1.5 hover:bg-emerald-900 rounded-lg text-emerald-100 hover:text-white transition-colors cursor-pointer"
                    title="بند کریں"
                    id="focus-modal-close-btn"
                  >
                    <ArrowLeft size={18} />
                  </button>
                  <span className="font-urdu text-sm font-bold text-amber-300">تفصیلی مطالعہ (Focus Mode)</span>
                </div>

                {/* Left controls: Font Size & Actions */}
                <div className="flex items-center gap-3">
                  {/* Font Size Adjusters */}
                  <div className="bg-emerald-950/60 p-1 rounded-lg border border-emerald-800 flex items-center gap-1">
                    <span className="text-[10px] text-emerald-200 font-bold px-1.5 hidden sm:inline">فونٹ سائز:</span>
                    <button
                      onClick={() => setReaderFontSize("small")}
                      className={`px-2 py-1 rounded text-xs transition-all cursor-pointer font-bold ${
                        readerFontSize === "small" ? "bg-amber-400 text-[#054432]" : "text-emerald-100 hover:text-white"
                      }`}
                    >
                      چھوٹا
                    </button>
                    <button
                      onClick={() => setReaderFontSize("medium")}
                      className={`px-2 py-1 rounded text-xs transition-all cursor-pointer font-bold ${
                        readerFontSize === "medium" ? "bg-amber-400 text-[#054432]" : "text-emerald-100 hover:text-white"
                      }`}
                    >
                      درمیانہ
                    </button>
                    <button
                      onClick={() => setReaderFontSize("large")}
                      className={`px-2 py-1 rounded text-xs transition-all cursor-pointer font-bold ${
                        readerFontSize === "large" ? "bg-amber-400 text-[#054432]" : "text-emerald-100 hover:text-white"
                      }`}
                    >
                      بڑا
                    </button>
                  </div>

                  {/* Bookmark Button */}
                  <button
                    onClick={() => toggleBookmark(selectedArticle)}
                    className={`p-1.5 rounded-lg border transition-all cursor-pointer flex items-center gap-1.5 ${
                      isBookmarked(selectedArticle.id)
                        ? "bg-amber-400 border-amber-500 text-[#054432] hover:bg-amber-500 font-bold"
                        : "bg-emerald-950/60 border-emerald-800 text-emerald-100 hover:text-white"
                    }`}
                    title={isBookmarked(selectedArticle.id) ? "محفوظ شدہ فہرست سے ہٹائیں" : "بک مارک کریں"}
                    id="focus-modal-bookmark-btn"
                  >
                    <Bookmark size={15} className={isBookmarked(selectedArticle.id) ? "fill-[#054432]" : ""} />
                    <span className="text-[10px] font-bold urdu-text hidden sm:inline">
                      {isBookmarked(selectedArticle.id) ? "محفوظ شدہ" : "محفوظ کریں"}
                    </span>
                  </button>

                  {/* Close Cross */}
                  <button
                    onClick={() => setSelectedArticle(null)}
                    className="p-1.5 bg-emerald-950 hover:bg-red-900/60 rounded-lg text-emerald-200 hover:text-white transition-colors cursor-pointer border border-emerald-800"
                    title="بند کریں"
                  >
                    <X size={16} />
                  </button>
                </div>

              </div>

              {/* Scroll Progress Bar */}
              <div className="w-full bg-[#054432]/20 h-1.5 shrink-0 relative overflow-hidden" id="focus-scroll-progress-bar-container">
                <div 
                  className="bg-amber-400 h-full transition-all duration-75 ease-out absolute right-0" 
                  style={{ width: `${scrollProgress}%` }}
                  id="focus-scroll-progress-bar-fill"
                />
              </div>

              {/* Scrollable Content Area */}
              <div 
                ref={focusModalScrollRef}
                className="flex-1 overflow-y-auto p-5 md:p-8 space-y-6 text-right select-text custom-scrollbar"
                onScroll={(e) => {
                  const element = e.currentTarget;
                  const totalHeight = element.scrollHeight - element.clientHeight;
                  const percent = totalHeight > 0 ? (element.scrollTop / totalHeight) * 100 : 0;
                  setScrollProgress(percent);
                }}
              >
                
                {/* Large Featured Image */}
                <div className="relative h-60 md:h-80 w-full rounded-xl overflow-hidden shadow-md shrink-0 bg-gray-100">
                  <img
                    src={getPostImageUrl(selectedArticle)}
                    alt={cleanHtmlText(selectedArticle.title.rendered)}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.currentTarget.src = "https://images.unsplash.com/photo-1541963463532-d68292c34b19?w=800&auto=format&fit=crop&q=60";
                    }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent"></div>
                  
                  {/* Category Badge */}
                  {getPostCategory(selectedArticle) && (
                    <span className="absolute bottom-4 right-4 bg-amber-400 text-[#054432] px-4 py-1.5 rounded-full font-bold text-xs urdu-text shadow-lg border border-amber-500/20">
                      {getPostCategory(selectedArticle)?.name}
                    </span>
                  )}
                </div>

                {/* Post Metadata & Headings */}
                <div className="space-y-3.5 border-b border-gray-100 pb-5">
                  <span className="text-xs md:text-sm text-[#1a5c38] font-bold block bg-[#EBF7F2] w-fit px-3 py-1 rounded-md border border-emerald-100/60">
                    تاریخ اشاعت: {formatUrduDateString(selectedArticle.date)}
                  </span>

                  <h1 className="text-2xl md:text-4xl font-extrabold text-[#054432] leading-tight font-urdu">
                    {cleanHtmlText(selectedArticle.title.rendered)}
                  </h1>
                </div>

                {/* HTML Render Body */}
                <div 
                  className={`urdu-text text-right text-gray-700 leading-relaxed font-sans space-y-6 break-words tracking-wide
                    ${readerFontSize === "small" ? "text-sm md:text-base [&_p]:mb-4 [&_p]:leading-relaxed" : ""}
                    ${readerFontSize === "medium" ? "text-base md:text-lg [&_p]:mb-5 [&_p]:leading-loose" : ""}
                    ${readerFontSize === "large" ? "text-lg md:text-2xl [&_p]:mb-6 [&_p]:leading-loose" : ""}
                    [&_a]:text-emerald-700 [&_a]:underline hover:[&_a]:text-amber-700 [&_a]:transition-colors
                    [&_blockquote]:border-r-4 [&_blockquote]:border-amber-400 [&_blockquote]:bg-amber-50/40 [&_blockquote]:p-4 [&_blockquote]:my-6 [&_blockquote]:rounded-l-lg [&_blockquote]:text-gray-800 [&_blockquote]:font-serif
                    [&_ul]:list-disc [&_ul]:list-inside [&_ul]:my-4 [&_ul]:space-y-2
                    [&_ol]:list-decimal [&_ol]:list-inside [&_ol]:my-4 [&_ol]:space-y-2
                    [&_li]:text-right
                    [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-[#054432] [&_h2]:mt-6 [&_h2]:mb-3
                    [&_h3]:text-lg [&_h3]:font-bold [&_h3]:text-[#054432] [&_h3]:mt-4 [&_h3]:mb-2
                    [&_img]:rounded-2xl [&_img]:shadow-md [&_img]:mx-auto [&_img]:my-6 [&_img]:max-w-full
                  `}
                  dangerouslySetInnerHTML={{
                    __html: selectedArticle.content?.rendered || selectedArticle.excerpt?.rendered || ""
                  }}
                />

                {/* Decorative End Motif */}
                <div className="flex items-center justify-center py-6">
                  <div className="h-px bg-gray-200 w-16"></div>
                  <Star className="text-amber-500 w-4 h-4 mx-3 fill-amber-500" />
                  <div className="h-px bg-gray-200 w-16"></div>
                </div>

                {/* Call To Action Buttons inside Reader */}
                <div className="bg-[#F6F9F8] border border-emerald-100 p-5 rounded-2xl flex flex-col md:flex-row items-center justify-between gap-4">
                  <div className="text-right space-y-1">
                    <h4 className="text-[#1a5c38] font-bold text-sm urdu-text">کیا آپ کو اس مضمون کے حوالے سے کوئی سوال پوچھنا ہے؟</h4>
                    <p className="text-[11px] text-gray-500 urdu-text">مفت شرعی مشاورت اور رہنبائی کے لیے ہمارے واٹس ایپ ریسرچ ڈیسک پر رابطہ کریں۔</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto justify-end">
                    {/* Share */}
                    <button
                      onClick={() => handleShare(cleanHtmlText(selectedArticle.title.rendered), selectedArticle.link)}
                      className="px-4 py-2.5 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-xl transition-all shadow-sm flex items-center gap-1.5 cursor-pointer text-xs font-semibold"
                    >
                      <Share2 size={13} />
                      <span className="urdu-text font-bold">مضمون شیئر کریں</span>
                    </button>

                    {/* Bookmark */}
                    <button
                      onClick={() => toggleBookmark(selectedArticle)}
                      className={`px-4 py-2.5 border rounded-xl transition-all shadow-sm flex items-center gap-1.5 cursor-pointer text-xs font-semibold ${
                        isBookmarked(selectedArticle.id)
                          ? "bg-red-50 hover:bg-red-100 text-red-800 border-red-200"
                          : "bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-200"
                      }`}
                      title={isBookmarked(selectedArticle.id) ? "محفوظ شدہ فہرست سے ہٹائیں" : "بک مارک کریں"}
                    >
                      <Bookmark size={13} className={isBookmarked(selectedArticle.id) ? "fill-red-700" : ""} />
                      <span className="urdu-text font-bold">
                        {isBookmarked(selectedArticle.id) ? "محفوظ شدہ" : "محفوظ کریں"}
                      </span>
                    </button>

                    {/* WhatsApp */}
                    <a
                      href={`https://wa.me/923000000000?text=${encodeURIComponent(
                        `السلام علیکم! میں نے علم و عمل ایپ پر آپ کا مضمون پڑھا: "${cleanHtmlText(selectedArticle.title.rendered)}"\nمجھے اس کے متعلق گفتگو کرنی ہے۔`
                      )}`}
                      target="_blank"
                      referrerPolicy="no-referrer"
                      className="px-4 py-2.5 bg-[#25D366] hover:bg-[#20ba5a] text-white rounded-xl transition-all shadow-sm flex items-center gap-1.5 cursor-pointer text-xs font-semibold"
                    >
                      <Phone size={13} />
                      <span className="urdu-text">واٹس ایپ پر علمی رابطہ</span>
                    </a>

                    {/* Original Source link */}
                    <a
                      href={selectedArticle.link}
                      target="_blank"
                      referrerPolicy="no-referrer"
                      className="px-4 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl transition-all shadow-sm flex items-center gap-1.5 cursor-pointer text-xs font-semibold"
                    >
                      <BookOpen size={13} />
                      <span className="urdu-text">اصل ویب سائٹ پر دیکھیں</span>
                    </a>
                  </div>
                </div>

                {/* Related Articles Section */}
                <div className="border-t border-gray-150 pt-8 mt-8 space-y-5" id="focus-related-articles-section">
                  <div className="flex items-center gap-2 justify-between border-b border-gray-100 pb-3">
                    <span className="text-xs text-[#1a5c38] font-bold font-sans">
                      {isRelatedLoading ? "تلاش جاری ہے..." : `${relatedArticles.length} مضامین دستیاب ہیں`}
                    </span>
                    <h3 className="text-lg font-bold text-[#054432] font-urdu flex items-center gap-2">
                      <Sparkles size={16} className="text-amber-500 animate-pulse" />
                      <span>متعلقہ مضامین (Related Articles)</span>
                    </h3>
                  </div>

                  {isRelatedLoading ? (
                    <div className="flex flex-col items-center justify-center py-10 gap-3">
                      <RefreshCw className="animate-spin text-emerald-700" size={24} />
                      <span className="urdu-text text-xs text-gray-500">متعلقہ مضامین لوڈ ہو رہے ہیں...</span>
                    </div>
                  ) : relatedArticles.length === 0 ? (
                    <div className="bg-gray-50/50 rounded-xl p-6 text-center border border-dashed border-gray-200">
                      <p className="urdu-text text-xs text-gray-400">اس زمرے میں فی الحال کوئی دوسرا متعلقہ مضمون دستیاب نہیں ہے۔</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4" id="related-articles-grid">
                      {relatedArticles.map((relArt) => {
                        const relImg = getPostImageUrl(relArt);
                        const relTitle = cleanHtmlText(relArt.title.rendered);
                        const relDate = formatUrduDateString(relArt.date);

                        return (
                          <motion.div
                            key={relArt.id}
                            whileHover={{ y: -3 }}
                            onClick={() => setSelectedArticle(relArt)}
                            className="bg-white border border-gray-150 hover:border-amber-400 p-3 rounded-xl shadow-sm hover:shadow-md transition-all flex flex-col gap-2.5 cursor-pointer text-right group"
                          >
                            {/* Image inside related card */}
                            <div className="relative h-28 w-full bg-gray-50 rounded-lg overflow-hidden shrink-0">
                              <img
                                src={relImg}
                                alt={relTitle}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                onError={(e) => {
                                  e.currentTarget.src = "https://images.unsplash.com/photo-1541963463532-d68292c34b19?w=800&auto=format&fit=crop&q=60";
                                }}
                              />
                            </div>

                            {/* Info */}
                            <div className="space-y-1 flex-1 flex flex-col justify-between">
                              <h4 className="urdu-text font-bold text-xs text-[#054432] leading-snug line-clamp-2 group-hover:text-amber-700 transition-colors">
                                {relTitle}
                              </h4>
                              <div className="flex items-center justify-between text-[9px] text-gray-400 font-sans border-t border-gray-50 pt-1.5 mt-1.5">
                                <span className="flex items-center gap-1 text-[#1a5c38] font-bold urdu-text">
                                  <BookOpen size={9} />
                                  مطالعہ کریں
                                </span>
                                <span>{relDate}</span>
                              </div>
                            </div>
                          </motion.div>
                        );
                      })}
                    </div>
                  )}
                </div>

              </div>

              {/* Bottom Sticky Bar for easy reading confirmation */}
              <div className="bg-gray-50 border-t border-gray-100 py-3 px-6 flex items-center justify-between text-xs shrink-0">
                <span className="text-gray-400 font-sans">Ilm-o-Amal Reader Platform</span>
                <button
                  onClick={() => setSelectedArticle(null)}
                  className="px-4 py-1.5 bg-[#054432] hover:bg-emerald-950 text-amber-300 font-bold rounded-lg transition-all cursor-pointer urdu-text"
                >
                  مطالعہ مکمل
                </button>
              </div>

            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Toast Notification */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ duration: 0.25 }}
            className="fixed bottom-24 left-1/2 -translate-x-1/2 bg-emerald-950 text-amber-300 px-6 py-3.5 rounded-2xl shadow-2xl border border-amber-400/30 z-50 flex items-center gap-3"
            id="toast-notification-panel"
          >
            <div className="w-2 h-2 rounded-full bg-amber-400 animate-ping"></div>
            <span className="urdu-text text-xs font-bold leading-none">{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
