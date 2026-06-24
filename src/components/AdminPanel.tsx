import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  LayoutDashboard, FileText, Calendar, TrendingUp, Users, Eye, 
  Settings, LogOut, CheckCircle, Clock, Edit3, Trash2, PlusCircle, 
  ChevronRight, Save, Send, ShieldAlert, Check, Loader2, RefreshCw 
} from "lucide-react";
import { Article } from "../types";

export default function AdminPanel({ onArticleChange }: { onArticleChange?: () => void }) {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [username, setUsername] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [loginError, setLoginError] = useState<string>("");
  
  // Navigation tabs within Admin
  const [activeTab, setActiveTab] = useState<"dashboard" | "articles" | "settings">("dashboard");

  // Dynamic server data state
  const [articles, setArticles] = useState<Article[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  // Form states for creating/editing articles
  const [editingArticle, setEditingArticle] = useState<Article | null>(null);
  const [isArticleFormOpen, setIsArticleFormOpen] = useState<boolean>(false);
  const [articleForm, setArticleForm] = useState({
    title: "",
    titleUrdu: "",
    category: "academic" as Article["category"],
    categoryUrdu: "علمی و تحقیقی",
    excerpt: "",
    content: "",
    arabic: "",
    benefits: "",
    readTime: "5 min read",
    author: "علم و عمل ریسرچ ڈیسک"
  });

  // Authenticate
  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (username.trim().toLowerCase() === "alamir" && password === "amal") {
      setIsAuthenticated(true);
      setLoginError("");
      fetchAdminData();
    } else {
      setLoginError("غلط یوزر نیم یا پاس ورڈ درج کیا گیا ہے۔ دوبارہ کوشش کریں۔");
    }
  };

  const bypassLogin = () => {
    setUsername("alamir");
    setPassword("amal");
    setIsAuthenticated(true);
    fetchAdminData();
  };

  // Fetch all articles and stats
  const fetchAdminData = async () => {
    setIsLoading(true);
    try {
      const articlesRes = await fetch("/api/articles");
      const articlesData = await articlesRes.json();
      setArticles(articlesData);

      const statsRes = await fetch("/api/stats");
      const statsData = await statsRes.json();
      setStats(statsData);
    } catch (e) {
      console.error("Error fetching admin console data:", e);
    } finally {
      setIsLoading(false);
    }
  };

  // Article Actions: Create or Edit
  const handleArticleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const isEdit = !!editingArticle;
      const url = isEdit ? `/api/articles/${editingArticle.id}` : "/api/articles";
      const method = isEdit ? "PUT" : "POST";

      const payload = {
        ...articleForm,
        id: isEdit ? editingArticle.id : undefined,
        categoryUrdu: 
          articleForm.category === "islamiat" ? "اسلامیات" :
          articleForm.category === "adab-tarikh" ? "ادب و تاریخ" :
          articleForm.category === "tanqeed-tajziya" ? "تنقید و تجزیہ" :
          articleForm.category === "intikhab-mutalaa" ? "انتخاب مطالعہ" :
          articleForm.category === "sabaq-amooz" ? "سبق آموز واقعات" :
          articleForm.category === "khawateen-atfaal" ? "خواتین و اطفال" :
          articleForm.category === "shakhsiyat" ? "شخصیات" :
          articleForm.category === "mutafarriqat" ? "متفرقات" : "ملٹی میڈیا"
      };

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        setIsArticleFormOpen(false);
        setEditingArticle(null);
        resetArticleForm();
        fetchAdminData();
        if (onArticleChange) onArticleChange();
      }
    } catch (error) {
      console.error("Failed to save article:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleEditArticleClick = (art: Article) => {
    setEditingArticle(art);
    setArticleForm({
      title: art.title,
      titleUrdu: art.titleUrdu,
      category: art.category,
      categoryUrdu: art.categoryUrdu,
      excerpt: art.excerpt,
      content: art.content,
      arabic: art.arabic || "",
      benefits: art.benefits || "",
      readTime: art.readTime,
      author: art.author
    });
    setIsArticleFormOpen(true);
  };

  const handleDeleteArticleClick = async (id: string) => {
    if (!window.confirm("کیا آپ واقعی اس مضمون کو مستقل طور پر حذف کرنا چاہتے ہیں؟")) return;
    setIsLoading(true);
    try {
      const res = await fetch(`/api/articles/${id}`, { method: "DELETE" });
      if (res.ok) {
        fetchAdminData();
        if (onArticleChange) onArticleChange();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  const resetArticleForm = () => {
    setArticleForm({
      title: "",
      titleUrdu: "",
      category: "islamiat",
      categoryUrdu: "اسلامیات",
      excerpt: "",
      content: "",
      arabic: "",
      benefits: "",
      readTime: "5 min read",
      author: "امیر معاویہ قاسمی دربھنگوی"
    });
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    setUsername("");
    setPassword("");
  };

  // Login Screen
  if (!isAuthenticated) {
    return (
      <div className="w-full max-w-md mx-auto my-12 p-8 bg-white rounded-3xl border border-emerald-100 shadow-xl" id="wp-login-screen">
        <div className="text-center mb-6">
          <div className="w-16 h-16 bg-[#064E3B] rounded-2xl flex items-center justify-center text-white text-3xl font-bold mx-auto mb-3 shadow-md border-2 border-amber-400">
            W
          </div>
          <h2 className="text-xl font-bold text-emerald-950 font-serif">Al-Amir WP-Admin Console</h2>
          <p className="text-xs text-gray-400 urdu-text mt-1">ویب سائٹ اور ایپ مینجمنٹ پورٹل</p>
        </div>

        {loginError && (
          <div className="mb-4 p-3 bg-red-50 border-r-4 border-red-500 text-xs text-red-800 rounded-lg text-right urdu-text">
            {loginError}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-gray-700 text-right mb-1 urdu-text">یوزر نیم (Username)</label>
            <input
              type="text"
              id="admin-username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Username"
              className="w-full p-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-800 focus:outline-none"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 text-right mb-1 urdu-text">پاس ورڈ (Password)</label>
            <input
              type="password"
              id="admin-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              className="w-full p-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-800 focus:outline-none"
              required
            />
          </div>

          <button
            type="submit"
            id="btn-admin-login"
            className="w-full py-3 bg-[#064E3B] hover:bg-emerald-800 text-white font-bold rounded-xl transition-all cursor-pointer urdu-text text-sm"
          >
            لاگ ان کریں (Log In)
          </button>
        </form>

        <div className="relative my-6 text-center">
          <hr className="border-gray-200" />
          <span className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 bg-white px-3 text-xs text-gray-400 font-sans">OR</span>
        </div>

        <button
          onClick={bypassLogin}
          id="btn-bypass-login"
          className="w-full py-2.5 bg-amber-50 hover:bg-amber-100 text-amber-900 font-semibold rounded-xl border border-amber-200 transition-all cursor-pointer text-xs urdu-text"
        >
          فوری ایڈمن لاگ ان (ڈیمو بائی پاس)
        </button>

        <div className="text-center mt-6 text-xs text-gray-400">
          <span className="urdu-text">یوزر نیم: <code className="font-mono bg-gray-50 px-1 py-0.5 rounded text-emerald-800">alamir</code> | پاس ورڈ: <code className="font-mono bg-gray-50 px-1 py-0.5 rounded text-emerald-800">amal</code></span>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full bg-white min-h-[600px] rounded-3xl border border-slate-200 shadow-md flex flex-col md:flex-row overflow-hidden" id="admin-panel-main">
      
      {/* SIDEBAR */}
      <div className="w-full md:w-64 bg-[#064E3B] text-slate-100 p-5 space-y-6 flex flex-col border-r border-emerald-900">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-4">
          <div className="text-right">
            <h3 className="font-bold text-white text-sm">حضرت علامہ الامیر</h3>
            <span className="text-[10px] text-amber-400 bg-amber-400/10 px-2 py-0.5 rounded-full mt-1 inline-block">سپر ایڈمن</span>
          </div>
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center font-bold text-slate-950 font-serif shadow-sm">
            A
          </div>
        </div>

        <nav className="space-y-1.5 flex-1" id="admin-sidebar-nav">
          <button
            onClick={() => { setActiveTab("dashboard"); setIsArticleFormOpen(false); }}
            className={`w-full p-3 rounded-xl flex items-center justify-end gap-3 transition-all cursor-pointer text-sm ${
              activeTab === "dashboard" ? "bg-emerald-850 text-white shadow-md" : "hover:bg-slate-800/60"
            }`}
          >
            <span className="urdu-text">ڈیش بورڈ</span>
            <LayoutDashboard size={18} />
          </button>

          <button
            onClick={() => { setActiveTab("articles"); setIsArticleFormOpen(false); }}
            className={`w-full p-3 rounded-xl flex items-center justify-end gap-3 transition-all cursor-pointer text-sm ${
              activeTab === "articles" ? "bg-emerald-850 text-white shadow-md" : "hover:bg-slate-800/60"
            }`}
          >
            <span className="urdu-text">مضامین و تحاریر</span>
            <FileText size={18} />
          </button>

          <button
            onClick={() => { setActiveTab("settings"); setIsArticleFormOpen(false); }}
            className={`w-full p-3 rounded-xl flex items-center justify-end gap-3 transition-all cursor-pointer text-sm ${
              activeTab === "settings" ? "bg-emerald-850 text-white shadow-md" : "hover:bg-slate-800/60"
            }`}
          >
            <span className="urdu-text">ترتیبات کنٹرول</span>
            <Settings size={18} />
          </button>
        </nav>

        <button
          onClick={handleLogout}
          id="btn-admin-logout"
          className="w-full p-3 hover:bg-red-950 hover:text-red-300 rounded-xl flex items-center justify-end gap-3 transition-all text-slate-400 mt-auto border-t border-slate-800 pt-4 cursor-pointer text-sm"
        >
          <span className="urdu-text">لاگ آؤٹ کریں</span>
          <LogOut size={18} />
        </button>
      </div>

      {/* CONTENT PANEL */}
      <div className="flex-1 p-6 md:p-8 overflow-y-auto space-y-6">
        
        {/* Header toolbar */}
        <div className="flex items-center justify-between border-b border-slate-200 pb-4">
          <button
            onClick={fetchAdminData}
            id="btn-admin-refresh"
            className="p-2 hover:bg-slate-100 rounded-xl transition-all cursor-pointer text-slate-500 flex items-center gap-1 text-xs font-medium"
            title="ریش فریش ڈیٹا"
          >
            <RefreshCw size={14} className={isLoading ? "animate-spin" : ""} />
            <span>ری فریش</span>
          </button>

          <div className="text-right">
            <h1 className="font-bold text-slate-800 text-xl md:text-2xl font-serif">
              {activeTab === "dashboard" && "ایڈمنسٹریشن پینل ڈیش بورڈ"}
              {activeTab === "articles" && "مضامین کی مینجمنٹ"}
              {activeTab === "settings" && "سسٹم کی ترتیبات کنٹرول"}
            </h1>
            <p className="text-xs text-slate-400 urdu-text mt-1">علم و عمل الیکٹرانک پورٹل ڈیٹا بیس مینیجر</p>
          </div>
        </div>

        {/* LOADING INDICATOR */}
        {isLoading && !isArticleFormOpen && (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="animate-spin text-emerald-800 w-10 h-10" />
            <span className="urdu-text text-sm ml-3">ڈیٹا لوڈ ہو رہا ہے...</span>
          </div>
        )}

        {/* TAB 1: DASHBOARD */}
        {!isLoading && activeTab === "dashboard" && (
          <div className="space-y-6">
            {/* Stat Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4" id="admin-stats-grid">
              <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex items-center justify-between">
                <div className="w-10 h-10 rounded-xl bg-indigo-50 flex items-center justify-center text-indigo-600">
                  <FileText size={20} />
                </div>
                <div className="text-right">
                  <div className="text-2xl font-bold text-slate-900">{stats?.totalArticles || 0}</div>
                  <div className="text-xs text-slate-400 urdu-text mt-1">کل علمی مضامین</div>
                </div>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex items-center justify-between">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600">
                  <Eye size={20} />
                </div>
                <div className="text-right">
                  <div className="text-2xl font-bold text-slate-900">{stats?.totalViews || 0}</div>
                  <div className="text-xs text-slate-400 urdu-text mt-1">تحاریر کے کل نظارے</div>
                </div>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex items-center justify-between">
                <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center text-amber-600">
                  <LayoutDashboard size={20} />
                </div>
                <div className="text-right">
                  <div className="text-2xl font-bold text-amber-600">۵</div>
                  <div className="text-xs text-slate-400 urdu-text mt-1">فعال علمی کیٹیگریز</div>
                </div>
              </div>
            </div>

            {/* Simulated graph / Visitors chart using CSS bars */}
            <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
              <h3 className="text-slate-800 font-bold text-sm text-right mb-4 urdu-text flex items-center justify-end gap-1.5">
                <span>صارفین کی ہفتہ وار آمد (ٹریفک لاگ)</span>
                <TrendingUp size={16} className="text-emerald-600" />
              </h3>

              <div className="flex items-end justify-between h-48 pt-6 pb-2 px-4 border-b border-slate-100" id="admin-traffic-chart">
                {stats?.simulatedTraffic?.map((day: any, idx: number) => {
                  const maxVal = Math.max(...stats.simulatedTraffic.map((d: any) => d.visitors));
                  const heightPct = (day.visitors / maxVal) * 100;
                  return (
                    <div key={idx} className="flex flex-col items-center w-8 group">
                      <div className="text-[10px] font-bold text-slate-600 mb-1 opacity-0 group-hover:opacity-100 transition-all">
                        {day.visitors}
                      </div>
                      <div
                        style={{ height: `${heightPct || 10}%` }}
                        className="w-5 bg-emerald-700/80 hover:bg-emerald-800 rounded-t-md transition-all shadow-inner"
                      ></div>
                      <div className="text-[11px] text-slate-400 urdu-text mt-2 font-medium">
                        {day.day}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Two column lists: Recent Articles, System Log */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Recent Articles */}
              <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-4">
                <div className="flex items-center justify-between border-b border-slate-50 pb-2">
                  <button
                    onClick={() => setActiveTab("articles")}
                    className="text-xs text-emerald-700 hover:text-emerald-950 font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <span>سب دیکھیں</span>
                    <ChevronRight size={14} />
                  </button>
                  <h4 className="text-slate-800 font-bold text-sm urdu-text">حالیہ شائع شدہ مضامین</h4>
                </div>

                <div className="space-y-3">
                  {articles.slice(0, 4).map((art) => (
                    <div
                      key={art.id}
                      onClick={() => { setActiveTab("articles"); }}
                      className="p-3 hover:bg-slate-50 border border-slate-50 hover:border-slate-100 rounded-xl flex items-center justify-between text-right cursor-pointer transition-all"
                    >
                      <span className="text-[10px] bg-emerald-50 text-emerald-800 px-2.5 py-0.5 rounded-full font-bold urdu-text">
                        {art.categoryUrdu}
                      </span>
                      <div className="space-y-0.5">
                        <div className="text-xs font-bold text-slate-800 urdu-text">{art.titleUrdu}</div>
                        <div className="text-[10px] text-gray-400 font-sans">{art.author} - {art.date}</div>
                      </div>
                    </div>
                  ))}

                  {articles.length === 0 && (
                    <div className="text-center py-6 text-xs text-slate-400 urdu-text">
                      ابھی تک کوئی مضمون شائع نہیں ہوا۔
                    </div>
                  )}
                </div>
              </div>

              {/* System Security and logs */}
              <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-4">
                <div className="border-b border-slate-50 pb-2 text-right">
                  <h4 className="text-slate-800 font-bold text-sm urdu-text">سسٹم سیکیورٹی اور پورٹل لاگ فائلز</h4>
                </div>
                <div className="space-y-2 max-h-52 overflow-y-auto font-mono text-[10px] text-slate-400 bg-slate-900 p-4 rounded-xl text-left border border-slate-950">
                  <div className="text-emerald-400">[2026-06-24 06:12] SUCCESS: Express v4 Router mounted successfully.</div>
                  <div className="text-emerald-400">[2026-06-24 06:15] SUCCESS: SQLite-JSON database loaded from data/articles.json</div>
                  <div className="text-emerald-400">[2026-06-24 06:18] SECURE: GoogleGenAI client initiated on 'gemini-3.5-flash' alias.</div>
                  <div className="text-amber-400">[2026-06-24 06:22] WATCHDOG: Request frame camera & micro-phone permissions configured off.</div>
                  <div className="text-slate-300">[2026-06-24 06:28] API: GET /api/stats handled in 4.2ms.</div>
                  <div className="text-slate-300">[2026-06-24 06:30] API: GET /api/articles fetch OK.</div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: ARTICLES MANAGEMENT */}
        {!isLoading && activeTab === "articles" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <button
                onClick={() => { resetArticleForm(); setEditingArticle(null); setIsArticleFormOpen(true); }}
                id="btn-new-article"
                className="px-4 py-2.5 bg-emerald-800 hover:bg-emerald-900 text-white font-bold rounded-xl shadow-sm transition-all cursor-pointer flex items-center gap-2 text-xs urdu-text"
              >
                <PlusCircle size={16} />
                <span>نیا مضمون شامل کریں</span>
              </button>
              <span className="text-xs text-slate-400 urdu-text font-bold">کل مضامین: {articles.length}</span>
            </div>

            {/* Article form modal/sheet inside panel */}
            <AnimatePresence>
              {isArticleFormOpen && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="bg-white p-6 rounded-2xl border-2 border-emerald-800 shadow-lg space-y-4 text-right"
                  id="admin-article-form-panel"
                >
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <button
                      onClick={() => { setIsArticleFormOpen(false); setEditingArticle(null); }}
                      className="text-xs text-red-500 hover:text-red-700 font-bold cursor-pointer urdu-text"
                    >
                      بند کریں (Cancel)
                    </button>
                    <h3 className="text-slate-800 font-bold text-lg urdu-text">
                      {editingArticle ? "مضمون کی تدوین (Edit)" : "نیا روحانی مضمون تحریر کریں"}
                    </h3>
                  </div>

                  <form onSubmit={handleArticleSubmit} className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-gray-700 mb-1 urdu-text">مضمون کی کیٹیگری</label>
                        <select
                          value={articleForm.category}
                          id="form-article-category"
                          onChange={(e) => setArticleForm({ ...articleForm, category: e.target.value })}
                          className="w-full p-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-800 focus:outline-none bg-slate-50 text-right urdu-text text-xs"
                        >
                          <option value="islamiat">اسلامیات</option>
                          <option value="adab-tarikh">ادب و تاریخ</option>
                          <option value="tanqeed-tajziya">تنقید و تجزیہ</option>
                          <option value="intikhab-mutalaa">انتخاب مطالعہ</option>
                          <option value="sabaq-amooz">سبق آموز واقعات</option>
                          <option value="khawateen-atfaal">خواتین و اطفال</option>
                          <option value="shakhsiyat">شخصیات</option>
                          <option value="mutafarriqat">متفرقات</option>
                          <option value="multimedia">ملٹی میڈیا</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-gray-700 mb-1 urdu-text">مضمون کا عنوان (اردو)</label>
                        <input
                          type="text"
                          id="form-article-title-urdu"
                          value={articleForm.titleUrdu}
                          onChange={(e) => setArticleForm({ ...articleForm, titleUrdu: e.target.value })}
                          placeholder="مثلاً: کاروبار میں ترقی کا خاص ترین عمل"
                          className="w-full p-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-800 focus:outline-none text-right urdu-text text-sm"
                          required
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-gray-700 mb-1 urdu-text">پڑھنے کا دورانیہ (مثلاً 5 min read)</label>
                        <input
                          type="text"
                          id="form-article-readtime"
                          value={articleForm.readTime}
                          onChange={(e) => setArticleForm({ ...articleForm, readTime: e.target.value })}
                          className="w-full p-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-800 focus:outline-none"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-gray-700 mb-1 urdu-text">مضمون کا عنوان (انگلش)</label>
                        <input
                          type="text"
                          id="form-article-title-en"
                          value={articleForm.title}
                          onChange={(e) => setArticleForm({ ...articleForm, title: e.target.value })}
                          placeholder="English Title for URL"
                          className="w-full p-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-800 focus:outline-none"
                          required
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1 urdu-text">مختصر خلاصہ (Excerpt)</label>
                      <textarea
                        value={articleForm.excerpt}
                        id="form-article-excerpt"
                        onChange={(e) => setArticleForm({ ...articleForm, excerpt: e.target.value })}
                        placeholder="یہاں مضمون کا ایک یا دو سطر پر مشتمل مختصر تعارف لکھیں جو کارڈ پر ظاہر ہو..."
                        className="w-full p-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-800 focus:outline-none text-right urdu-text text-xs"
                        rows={2}
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1 urdu-text">عربی آیات یا کلمات (اختیاری - Arabic Verse)</label>
                      <input
                        type="text"
                        id="form-article-arabic"
                        value={articleForm.arabic}
                        onChange={(e) => setArticleForm({ ...articleForm, arabic: e.target.value })}
                        placeholder="یا ارحم الراحمین یا ذالجلال والاکرام"
                        className="w-full p-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-800 focus:outline-none text-center arabic-text text-base"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1 urdu-text">وظائف کے فوائد و برکات (اختیاری - Benefits)</label>
                      <input
                        type="text"
                        id="form-article-benefits"
                        value={articleForm.benefits}
                        onChange={(e) => setArticleForm({ ...articleForm, benefits: e.target.value })}
                        placeholder="دشمن سے حفاظت، دلی مراد پوری کرنے، یا گناہوں سے بچنے کے لیے..."
                        className="w-full p-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-800 focus:outline-none text-right urdu-text text-xs animate-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1 urdu-text">مکمل تفصیلی مضمون (Markdown content)</label>
                      <textarea
                        value={articleForm.content}
                        id="form-article-content"
                        onChange={(e) => setArticleForm({ ...articleForm, content: e.target.value })}
                        placeholder="یہاں مضمون کا پورا مواد لکھیں۔ سرخیوں کے لیے ### اور پیراگراف کے لیے مناسب خالی لائنیں استعمال کریں۔"
                        className="w-full p-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-800 focus:outline-none text-right urdu-text text-xs"
                        rows={8}
                        required
                      />
                    </div>

                    <button
                      type="submit"
                      id="btn-submit-article-form"
                      className="w-full py-3 bg-emerald-850 hover:bg-emerald-900 text-white font-bold rounded-xl transition-all cursor-pointer flex items-center justify-center gap-2 urdu-text text-sm shadow"
                    >
                      <Save size={16} />
                      <span>مضمون محفوظ کریں (Publish)</span>
                    </button>
                  </form>
                </motion.div>
              )}
            </AnimatePresence>

            {/* List of current articles */}
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-right" id="admin-articles-table">
                  <thead>
                    <tr className="bg-slate-100 border-b border-slate-200 text-slate-700 text-xs urdu-text font-bold">
                      <th className="p-4">حذف/تدوین</th>
                      <th className="p-4">نظارے (Views)</th>
                      <th className="p-4">کیٹیگری</th>
                      <th className="p-4">مضمون کا عنوان (اردو)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs text-slate-800">
                    {articles.map((art) => (
                      <tr key={art.id} className="hover:bg-slate-50/50">
                        <td className="p-4 flex items-center gap-2 justify-start">
                          <button
                            onClick={() => handleDeleteArticleClick(art.id)}
                            id={`delete-art-${art.id}`}
                            className="p-1.5 hover:bg-red-50 text-red-500 rounded-lg hover:text-red-700 transition-all cursor-pointer"
                            title="حذف کریں"
                          >
                            <Trash2 size={14} />
                          </button>
                          <button
                            onClick={() => handleEditArticleClick(art)}
                            id={`edit-art-${art.id}`}
                            className="p-1.5 hover:bg-slate-100 text-slate-600 rounded-lg hover:text-slate-800 transition-all cursor-pointer"
                            title="تدوین کریں"
                          >
                            <Edit3 size={14} />
                          </button>
                        </td>
                        <td className="p-4 font-mono font-medium text-slate-500">{art.views || 0}</td>
                        <td className="p-4">
                          <span className="bg-emerald-50 text-emerald-800 px-2 py-0.5 rounded-full font-bold urdu-text text-[10px]">
                            {art.categoryUrdu}
                          </span>
                        </td>
                        <td className="p-4 font-bold text-emerald-950 urdu-text text-sm">{art.titleUrdu}</td>
                      </tr>
                    ))}

                    {articles.length === 0 && (
                      <tr>
                        <td colSpan={4} className="p-8 text-center text-slate-400 urdu-text">
                          کوئی تحریر نہیں ملی۔
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: SYSTEM SETTINGS */}
        {!isLoading && activeTab === "settings" && (
          <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-6 text-right">
            <div>
              <h3 className="font-bold text-lg text-slate-800 urdu-text flex items-center justify-end gap-1.5 border-b border-slate-100 pb-2 mb-4">
                <span>علم و عمل ایپ اور پورٹل کی ترتیبات</span>
                <Settings size={18} className="text-emerald-800" />
              </h3>

              <div className="space-y-4">
                <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-100 text-right">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 bg-emerald-500 rounded-full"></span>
                    <span className="text-xs text-slate-500 font-sans">Active</span>
                  </div>
                  <div className="space-y-0.5">
                    <div className="text-sm font-bold text-slate-800 urdu-text">جیمنی سرور-سائیڈ انٹیگریشن (Scholarly AI Advisor)</div>
                    <p className="text-[10px] text-gray-400 urdu-text">Gemini 3.5 Flash ماڈل کے ذریعے آن لائن علمی و شرعی مسائل پر رہنمائی فراہم کرنا۔</p>
                  </div>
                </div>

                <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-100 text-right">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 bg-emerald-500 rounded-full"></span>
                    <span className="text-xs text-slate-500 font-sans">SQLite JSON Active</span>
                  </div>
                  <div className="space-y-0.5">
                    <div className="text-sm font-bold text-slate-800 urdu-text">لوکل فائل پرسسٹینس (Local Database Storage)</div>
                    <p className="text-[10px] text-gray-400 urdu-text">data/articles.json فائل میں تمام علمی مضامین کا محفوظ ذخیرہ۔</p>
                  </div>
                </div>

                <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-100 text-right">
                  <span className="text-xs text-slate-400 font-mono">http://localhost:3000/api</span>
                  <div className="space-y-0.5">
                    <div className="text-sm font-bold text-slate-800 urdu-text">پورٹل اے پی آئی جڑواں لنک (Gateway API URL)</div>
                    <p className="text-[10px] text-gray-400 urdu-text">تمام موبائل اور ویب درخواستوں کا مشترکہ روٹر سروس لنک۔</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-red-50/50 p-4 rounded-xl border border-red-100 space-y-2 text-right">
              <h4 className="text-red-800 font-bold text-xs urdu-text flex items-center justify-end gap-1.5">
                <span>اہم وارننگ اور کنٹرول</span>
                <ShieldAlert size={14} />
              </h4>
              <p className="text-[10px] text-red-700/80 urdu-text">ایڈمن لاگ ان کی معلومات یا مضامین کی ترتیبات بدلنے کے لیے ڈیٹا بیس فائلز میں تبدیلی ضروری ہے، برائے کرم محتاط رہیں۔</p>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
