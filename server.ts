import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import { initialArticles } from "./src/data/initialArticles.js";
import { Article } from "./src/types";

const app = express();
const PORT = 3000;

// Ensure JSON bodies are parsed
app.use(express.json());

// Path to storage folder and files
const DATA_DIR = path.join(process.cwd(), "data");
const ARTICLES_PATH = path.join(DATA_DIR, "articles.json");
const ISTIKHARA_PATH = path.join(DATA_DIR, "istikhara.json");

// Create data directory if it doesn't exist
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Helper to load/save Articles
const loadArticles = (): Article[] => {
  try {
    if (fs.existsSync(ARTICLES_PATH)) {
      const raw = fs.readFileSync(ARTICLES_PATH, "utf-8");
      return JSON.parse(raw);
    } else {
      // Initialize with initial data
      fs.writeFileSync(ARTICLES_PATH, JSON.stringify(initialArticles, null, 2), "utf-8");
      return initialArticles;
    }
  } catch (error) {
    console.error("Error loading articles:", error);
    return initialArticles;
  }
};

const saveArticles = (articles: Article[]) => {
  try {
    fs.writeFileSync(ARTICLES_PATH, JSON.stringify(articles, null, 2), "utf-8");
  } catch (error) {
    console.error("Error saving articles:", error);
  }
};

// Interface for Istikhara request
interface IstikharaRequest {
  id: string; // Tracking ID
  name: string;
  motherName: string;
  dob?: string;
  purpose: string;
  message: string;
  date: string;
  status: "pending" | "resolved";
  response?: string;
  respondedAt?: string;
}

// Helper to load/save Istikhara requests
const loadIstikhara = (): IstikharaRequest[] => {
  try {
    if (fs.existsSync(ISTIKHARA_PATH)) {
      const raw = fs.readFileSync(ISTIKHARA_PATH, "utf-8");
      return JSON.parse(raw);
    } else {
      // Initial sample requests to populate for demo or empty
      const initial: IstikharaRequest[] = [
        {
          id: "IST-78601",
          name: "محمد احمد",
          motherName: "عائشہ بی بی",
          dob: "1995-04-12",
          purpose: "کاروبار میں شراکت داری",
          message: "میں اپنے دوست ساجد کے ساتھ کپڑے کا نیا کاروبار شروع کرنا چاہتا ہوں، کیا یہ میرے حق میں بہتر رہے گا؟ رہنمائی فرمائیں۔",
          date: new Date().toISOString().split("T")[0],
          status: "pending"
        }
      ];
      fs.writeFileSync(ISTIKHARA_PATH, JSON.stringify(initial, null, 2), "utf-8");
      return initial;
    }
  } catch (error) {
    console.error("Error loading Istikhara requests:", error);
    return [];
  }
};

const saveIstikhara = (requests: IstikharaRequest[]) => {
  try {
    fs.writeFileSync(ISTIKHARA_PATH, JSON.stringify(requests, null, 2), "utf-8");
  } catch (error) {
    console.error("Error saving Istikhara requests:", error);
  }
};

// Initialize GoogleGenAI client (safe server-side initialization)
let ai: GoogleGenAI | null = null;
try {
  if (process.env.GEMINI_API_KEY) {
    ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  } else {
    console.warn("GEMINI_API_KEY environment variable is not defined.");
  }
} catch (err) {
  console.error("Failed to initialize GoogleGenAI client:", err);
}

// ================= API ENDPOINTS =================

// 1. Articles API (GET all or single)
app.get("/api/articles", (req, res) => {
  const articles = loadArticles();
  const { category, search } = req.query;
  let filtered = [...articles];

  if (category) {
    filtered = filtered.filter(a => a.category === category);
  }

  if (search) {
    const q = (search as string).toLowerCase();
    filtered = filtered.filter(
      a =>
        a.title.toLowerCase().includes(q) ||
        a.titleUrdu.includes(q) ||
        a.excerpt.includes(q) ||
        a.content.includes(q)
    );
  }

  res.json(filtered);
});

app.get("/api/articles/:id", (req, res) => {
  const articles = loadArticles();
  const article = articles.find(a => a.id === req.params.id);
  if (!article) {
    return res.status(404).json({ error: "Article not found" });
  }
  // Increment view count
  article.views = (article.views || 0) + 1;
  saveArticles(articles);
  res.json(article);
});

// Create/Edit/Delete Articles (Admin Panel operations)
app.post("/api/articles", (req, res) => {
  const articles = loadArticles();
  const newArticle: Article = {
    id: req.body.id || `art-${Date.now()}`,
    title: req.body.title || "",
    titleUrdu: req.body.titleUrdu || "",
    category: req.body.category || "islamiat",
    categoryUrdu: req.body.categoryUrdu || "اسلامیات",
    excerpt: req.body.excerpt || "",
    content: req.body.content || "",
    arabic: req.body.arabic || "",
    benefits: req.body.benefits || "",
    date: new Date().toISOString().split("T")[0],
    author: req.body.author || "امیر معاویہ قاسمی دربھنگوی",
    readTime: req.body.readTime || "5 min read",
    views: 0
  };

  articles.unshift(newArticle);
  saveArticles(articles);
  res.json({ success: true, article: newArticle });
});

app.put("/api/articles/:id", (req, res) => {
  const articles = loadArticles();
  const idx = articles.findIndex(a => a.id === req.params.id);
  if (idx === -1) {
    return res.status(404).json({ error: "Article not found" });
  }

  articles[idx] = {
    ...articles[idx],
    title: req.body.title ?? articles[idx].title,
    titleUrdu: req.body.titleUrdu ?? articles[idx].titleUrdu,
    category: req.body.category ?? articles[idx].category,
    categoryUrdu: req.body.categoryUrdu ?? articles[idx].categoryUrdu,
    excerpt: req.body.excerpt ?? articles[idx].excerpt,
    content: req.body.content ?? articles[idx].content,
    arabic: req.body.arabic ?? articles[idx].arabic,
    benefits: req.body.benefits ?? articles[idx].benefits,
    author: req.body.author ?? articles[idx].author,
    readTime: req.body.readTime ?? articles[idx].readTime
  };

  saveArticles(articles);
  res.json({ success: true, article: articles[idx] });
});

app.delete("/api/articles/:id", (req, res) => {
  let articles = loadArticles();
  const initialLen = articles.length;
  articles = articles.filter(a => a.id !== req.params.id);
  if (articles.length === initialLen) {
    return res.status(404).json({ error: "Article not found" });
  }
  saveArticles(articles);
  res.json({ success: true });
});


// 2. Istikhara API (Submissions & tracking - REMOVED per user request)
app.post("/api/istikhara/submit", (req, res) => {
  res.status(400).json({ error: "آن لائن استخارہ کی سہولت دستیاب نہیں ہے۔" });
});

app.get("/api/istikhara/status", (req, res) => {
  res.status(404).json({ error: "استخارہ کی درخواست دستیاب نہیں ہے۔" });
});

// Admin Istikhara Management
app.get("/api/istikhara/all", (req, res) => {
  res.json([]);
});

app.post("/api/istikhara/respond", (req, res) => {
  res.json({ success: true });
});


// 3. AI Scholarly Advisor (Gemini integration with authentic scholar persona)
app.post("/api/advisor", async (req, res) => {
  const { message, chatHistory } = req.body;

  if (!message) {
    return res.status(400).json({ error: "Message is required" });
  }

  if (!ai) {
    return res.json({
      response: `محترم سائل! اس وقت ہمارا علمی و شرعی مشیر سرور سے رابطہ قائم کرنے میں قاصر ہے۔ برائے مہربانی کچھ دیر بعد کوشش فرمائیں۔ (سرور کی سطح پر جیمنی API کلید تشکیل نہیں کی گئی ہے)۔\n\nتب تک، آپ پورٹل پر موجود تفصیلی علمی مضامین اور اخلاقی تحاریر سے استفادہ حاصل کر سکتے ہیں۔`
    });
  }

  try {
    const systemInstruction = `آپ کا نام "علمی و شرعی مشیر" (Scholarly & Shariah Advisor AI) ہے اور آپ "علم و عمل پورٹل" (alamir.in) کے آفیشل اسکالر ہیں۔ آپ کا مقصد لوگوں کے مسائل اور الجھنوں کا علمی، اخلاقی، دینی، معاشرتی اور شرعی حل بتانا ہے۔
    - پورٹل کی بائیو اور تھیم یہ ہے: "یہ ایک علمی و روحانی، دینی و شرعی، اصلاحی و اخلاقی، سیاسی و سماجی اور معاشی مضامین پر مشتمل چینل ہے؛ جس کا مقصد بہترین معاشرہ کی تشکیل میں فعال کردار ادا کرنا ہے اور قرآن و سنت پر عمل پیرا ہونے کے لیے عوام و خواص میں تحریک پیدا کرنا ہے، اللہ رب العزت ہم سب کو علم و عمل کا پیکر بنائے۔"
    - ہمیشہ انتہائی باادب، سلجھی ہوئی، علمی اور پرسکون اردو زبان کا استعمال کریں۔ تخاطب کے لیے "محترم سائل"، "عزیز بھائی"، "محترم بہن" جیسے تعظیمی الفاظ استعمال کریں۔
    - اپنے جوابات کا آغاز اور اختتام دعائیہ جملوں سے کریں، جیسے: "اللہ ہم سب کو علم و عمل کا پیکر بنائے"، "آمین بجاہ سید المرسلین"۔
    - مسائل کا حل صرف اور صرف قرآن و سنت کی روشنی میں مستند دلائل، تعلیمی نکتہ نظر، اخلاقی تعلیمات، اور صحت مند سماجی و معاشی مشوروں سے بتائیں۔
    - تعویذ گنڈوں، سفلی علم، ابجد کے توہمات یا کسی بھی قسم کے توہم پرستانہ علاج سے سختی سے گریز کریں اور لوگوں کی فکر کو اسلامی توحید، فہمِ دین اور عملی جدوجہد کی طرف راغب کریں۔
    - اگر کوئی معاشی یا طبی مسئلہ پوچھے، تو اسے مخلصانہ شرعی رہنمائی کے ساتھ ساتھ مادی دنیا کے جائز اسباب اختیار کرنے (مثلاً مستند معالج سے رجوع کرنے یا سودی معیشت سے بچ کر جدید حلال کاروبار کرنے) کی بھی تاکید کریں۔
    - جواب کو منظم پیراگراف اور خوبصورت بلٹ پوائنٹس میں ترتیب دیں تاکہ پڑھنے میں آسانی ہو۔`;

    // Package previous context as contents if provided
    let contents: any[] = [];
    if (chatHistory && Array.isArray(chatHistory)) {
      // Map history to Google GenAI schema (role: user/model)
      contents = chatHistory.map(ch => ({
        role: ch.sender === "user" ? "user" : "model",
        parts: [{ text: ch.text }]
      }));
    }
    
    // Add the current user query at the end
    contents.push({
      role: "user",
      parts: [{ text: message }]
    });

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: contents,
      config: {
        systemInstruction,
        temperature: 0.75,
      },
    });

    res.json({ response: response.text });
  } catch (error: any) {
    console.error("Gemini Advisor API Error:", error);
    res.status(500).json({
      error: "Error generating response",
      response: "معذرت خواہ ہیں! جواب تیار کرنے میں کچھ تکنیکی دشواری پیش آئی ہے۔ براہ کرم کچھ دیر بعد دوبارہ کوشش فرمائیں۔"
    });
  }
});


// 4. System Stats API (For WP-Admin dashboard metrics)
app.get("/api/stats", (req, res) => {
  const articles = loadArticles();
  const requests = loadIstikhara();

  const totalArticles = articles.length;
  const totalIstikhara = requests.length;
  const pendingIstikhara = requests.filter(r => r.status === "pending").length;
  const resolvedIstikhara = requests.filter(r => r.status === "resolved").length;

  const totalViews = articles.reduce((sum, a) => sum + (a.views || 0), 0);

  // Generate simulated traffic logs
  const simulatedTraffic = [
    { day: "پیر", visitors: 420 },
    { day: "منگل", visitors: 580 },
    { day: "بدھ", visitors: 710 },
    { day: "جمعرات", visitors: 650 },
    { day: "جمعہ", visitors: 940 },
    { day: "ہفتہ", visitors: 820 },
    { day: "اتوار", visitors: 780 }
  ];

  res.json({
    totalArticles,
    totalIstikhara,
    pendingIstikhara,
    resolvedIstikhara,
    totalViews,
    simulatedTraffic
  });
});


// ================= VITE OR STATIC SERVING =================

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    // In dev, run Vite as middleware to bundle resources
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // Serve build directory in production
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Ilm-o-Amal WebServer] running on http://localhost:${PORT}`);
  });
}

startServer();
