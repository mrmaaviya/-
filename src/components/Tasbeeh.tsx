import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { RotateCcw, Volume2, VolumeX, Smartphone, Trophy, History, Plus, Check } from "lucide-react";

interface ZikrPreset {
  name: string;
  urdu: string;
  arabic: string;
}

const ZIKR_PRESETS: ZikrPreset[] = [
  { name: "SubhanAllah", urdu: "سبحان اللہ", arabic: "سُبْحَانَ اللَّهِ" },
  { name: "Alhamdulillah", urdu: "الحمد للہ", arabic: "الْحَمْدُ لِلَّهِ" },
  { name: "AllahuAkbar", urdu: "اللہ اکبر", arabic: "اللَّهُ أَكْبَرُ" },
  { name: "Astaghfirullah", urdu: "استغفر اللہ", arabic: "أَسْتَغْفِرُ اللَّهَ" },
  { name: "Darood Shareef", urdu: "درود شریف", arabic: "اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ" },
  { name: "La Ilaha Illallah", urdu: "لا الہ الا اللہ", arabic: "لَا إِلٰهَ إِلَّا اللّٰهُ" },
];

export default function Tasbeeh() {
  const [count, setCount] = useState<number>(0);
  const [selectedZikr, setSelectedZikr] = useState<ZikrPreset>(ZIKR_PRESETS[0]);
  const [customZikr, setCustomZikr] = useState<string>("");
  const [isCustomMode, setIsCustomMode] = useState<boolean>(false);
  const [target, setTarget] = useState<number>(33);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [vibeEnabled, setVibeEnabled] = useState<boolean>(true);
  const [history, setHistory] = useState<{ zikr: string; count: number; date: string }[]>([]);
  const [showHistory, setShowHistory] = useState<boolean>(false);
  const [isCompleted, setIsCompleted] = useState<boolean>(false);

  // Load history on mount
  useEffect(() => {
    const saved = localStorage.getItem("tasbeeh_history");
    if (saved) {
      try {
        setHistory(JSON.parse(saved));
      } catch (e) {
        console.error(e);
      }
    }
  }, []);

  const playBeep = (freq = 600, duration = 0.08) => {
    if (!soundEnabled) return;
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + duration);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + duration);
    } catch (e) {
      console.warn("Audio Context failed:", e);
    }
  };

  const triggerVibe = () => {
    if (!vibeEnabled) return;
    if (navigator.vibrate) {
      navigator.vibrate(50);
    }
  };

  const handleIncrement = () => {
    if (count >= target && target !== -1) {
      // Loop or reset
      setCount(1);
      setIsCompleted(false);
      playBeep(450, 0.1);
      return;
    }

    const nextCount = count + 1;
    setCount(nextCount);
    triggerVibe();

    // Check target reached
    if (target !== -1 && nextCount === target) {
      setIsCompleted(true);
      playBeep(880, 0.3); // High celebratory beep
      // Save to history
      const activeZikrText = isCustomMode ? customZikr || "میرا تذکرہ" : selectedZikr.urdu;
      const entry = {
        zikr: activeZikrText,
        count: target,
        date: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + " - " + new Date().toLocaleDateString('ur-PK')
      };
      const updatedHistory = [entry, ...history.slice(0, 19)];
      setHistory(updatedHistory);
      localStorage.setItem("tasbeeh_history", JSON.stringify(updatedHistory));
    } else {
      playBeep(600, 0.08); // Standard click beep
    }
  };

  const handleReset = () => {
    if (count > 0) {
      // Promptly save current progress if significant
      if (count > 5) {
        const activeZikrText = isCustomMode ? customZikr || "میرا تذکرہ" : selectedZikr.urdu;
        const entry = {
          zikr: activeZikrText + " (مکمل نہیں ہوا)",
          count: count,
          date: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + " - " + new Date().toLocaleDateString('ur-PK')
        };
        const updated = [entry, ...history.slice(0, 19)];
        setHistory(updated);
        localStorage.setItem("tasbeeh_history", JSON.stringify(updated));
      }
      setCount(0);
      setIsCompleted(false);
      playBeep(300, 0.15);
    }
  };

  const selectPreset = (p: ZikrPreset) => {
    setSelectedZikr(p);
    setIsCustomMode(false);
    setCount(0);
    setIsCompleted(false);
    playBeep(500, 0.05);
  };

  const toggleCustomMode = () => {
    setIsCustomMode(!isCustomMode);
    setCount(0);
    setIsCompleted(false);
    playBeep(500, 0.05);
  };

  const clearHistory = () => {
    setHistory([]);
    localStorage.removeItem("tasbeeh_history");
    playBeep(250, 0.1);
  };

  const progressPercentage = target === -1 ? 100 : Math.min((count / target) * 100, 100);

  return (
    <div className="w-full max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-12 gap-8 items-start p-4 md:p-6" id="tasbeeh-container">
      
      {/* LEFT: Target selection, sound/vibration toggles & Zikr presets */}
      <div className="md:col-span-5 space-y-6">
        {/* Preset Selector */}
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-emerald-100/50">
          <h3 className="text-emerald-900 font-medium text-lg mb-4 text-right urdu-text flex items-center justify-end gap-2 border-b border-emerald-50 pb-2">
            <span>تسبیح کا انتخاب کریں</span>
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
          </h3>
          <div className="grid grid-cols-2 gap-2" id="zikr-preset-grid">
            {ZIKR_PRESETS.map((preset) => (
              <button
                key={preset.name}
                id={`preset-${preset.name.replace(/\s+/g, '-')}`}
                onClick={() => selectPreset(preset)}
                className={`p-3 rounded-xl transition-all text-center border cursor-pointer ${
                  !isCustomMode && selectedZikr.name === preset.name
                    ? "bg-emerald-800 text-white border-emerald-800 shadow-md"
                    : "bg-emerald-50/30 hover:bg-emerald-50 text-emerald-900 border-emerald-100/70"
                }`}
              >
                <div className="text-sm font-arabic font-bold">{preset.arabic}</div>
                <div className="text-xs urdu-text mt-1">{preset.urdu}</div>
              </button>
            ))}
          </div>

          <button
            onClick={toggleCustomMode}
            id="btn-custom-zikr"
            className={`w-full mt-3 p-3 rounded-xl border font-medium text-sm transition-all cursor-pointer flex items-center justify-center gap-2 ${
              isCustomMode
                ? "bg-amber-600 text-white border-amber-600"
                : "bg-amber-50/50 hover:bg-amber-50 text-amber-900 border-amber-100"
            }`}
          >
            <Plus size={16} />
            <span className="urdu-text text-sm">اپنا مخصوص ذکر درج کریں</span>
          </button>

          {isCustomMode && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-3"
            >
              <input
                type="text"
                id="input-custom-zikr"
                placeholder="یہاں ذکر لکھیں... (مثلاً یا حسیبُ)"
                value={customZikr}
                onChange={(e) => setCustomZikr(e.target.value)}
                className="w-full p-2.5 border border-amber-200 rounded-xl focus:ring-2 focus:ring-amber-500 focus:outline-none text-right urdu-text text-amber-950 bg-amber-50/20"
              />
            </motion.div>
          )}
        </div>

        {/* Target and Feedback Settings */}
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-emerald-100/50 space-y-4">
          <h3 className="text-emerald-900 font-medium text-lg text-right urdu-text flex items-center justify-end gap-2 border-b border-emerald-50 pb-2">
            <span>تعداد اور سیٹنگز</span>
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
          </h3>

          <div>
            <div className="text-xs text-emerald-800 text-right urdu-text mb-2">حد مقرر کریں (ٹارگٹ):</div>
            <div className="grid grid-cols-5 gap-1.5" id="target-selections">
              {[33, 100, 313, 1000, -1].map((val) => (
                <button
                  key={val}
                  id={`target-val-${val}`}
                  onClick={() => {
                    setTarget(val);
                    setCount(0);
                    setIsCompleted(false);
                    playBeep(520, 0.05);
                  }}
                  className={`p-2 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                    target === val
                      ? "bg-amber-500 text-white border-amber-500 shadow-sm"
                      : "bg-emerald-50/10 hover:bg-emerald-50/30 text-emerald-900 border-emerald-100"
                  }`}
                >
                  {val === -1 ? "غیرمحدود" : val}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-emerald-50 pt-3">
            {/* Sound Toggle */}
            <button
              onClick={() => {
                setSoundEnabled(!soundEnabled);
                if (!soundEnabled) setTimeout(() => playBeep(600, 0.08), 50);
              }}
              id="toggle-sound"
              className={`p-2 rounded-xl border flex items-center gap-1.5 transition-all cursor-pointer text-xs ${
                soundEnabled
                  ? "bg-emerald-50 text-emerald-900 border-emerald-200"
                  : "bg-gray-50 text-gray-400 border-gray-200"
              }`}
            >
              {soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
              <span className="urdu-text">آواز</span>
            </button>

            {/* Vibe Toggle */}
            <button
              onClick={() => {
                setVibeEnabled(!vibeEnabled);
                triggerVibe();
              }}
              id="toggle-vibration"
              className={`p-2 rounded-xl border flex items-center gap-1.5 transition-all cursor-pointer text-xs ${
                vibeEnabled
                  ? "bg-emerald-50 text-emerald-900 border-emerald-200"
                  : "bg-gray-50 text-gray-400 border-gray-200"
              }`}
            >
              <Smartphone size={16} />
              <span className="urdu-text">لرزش</span>
            </button>

            {/* History Toggle */}
            <button
              onClick={() => setShowHistory(!showHistory)}
              id="toggle-history"
              className={`p-2 rounded-xl border flex items-center gap-1.5 transition-all cursor-pointer text-xs ${
                showHistory
                  ? "bg-amber-50 text-amber-900 border-amber-200"
                  : "bg-emerald-50/30 text-emerald-900 border-emerald-100"
              }`}
            >
              <History size={16} />
              <span className="urdu-text">تاریخ</span>
            </button>
          </div>
        </div>
      </div>

      {/* RIGHT: Animated Tasbeeh clicker and count displays */}
      <div className="md:col-span-7 flex flex-col items-center justify-center space-y-6">
        <div className="relative w-72 h-72 md:w-80 md:h-80 bg-emerald-900/10 rounded-full flex items-center justify-center p-3 border-4 border-amber-500/20 shadow-inner">
          {/* Circular progress SVG */}
          <svg className="absolute inset-0 w-full h-full transform -rotate-90">
            <circle
              cx="50%"
              cy="50%"
              r="47%"
              className="stroke-emerald-950/5 stroke-2 fill-none"
            />
            <motion.circle
              cx="50%"
              cy="50%"
              r="47%"
              className="stroke-amber-500 fill-none"
              strokeWidth="6"
              strokeLinecap="round"
              initial={{ strokeDasharray: "0 1000" }}
              animate={{
                strokeDasharray: `${(progressPercentage * (2 * Math.PI * 140)) / 100} 1000`,
              }}
              transition={{ type: "spring", stiffness: 60, damping: 15 }}
            />
          </svg>

          {/* Central touch zone */}
          <motion.button
            whileTap={{ scale: 0.95 }}
            onClick={handleIncrement}
            id="btn-increment-tasbeeh"
            className="w-[90%] h-[90%] rounded-full bg-gradient-to-br from-emerald-850 to-emerald-950 flex flex-col items-center justify-center text-white border-2 border-amber-400/40 shadow-xl cursor-pointer select-none active:outline-none relative overflow-hidden group"
          >
            {/* Decorative Islamic Star Pattern overlay */}
            <div className="absolute inset-0 opacity-5 bg-[radial-gradient(#ffffff_1px,transparent_1px)] [background-size:16px_16px]"></div>

            <div className="text-amber-400 font-arabic text-xl md:text-2xl mt-4 font-bold h-8 flex items-center justify-center text-center">
              {isCustomMode ? customZikr || "ذکر الٰہی" : selectedZikr.arabic}
            </div>

            <div className="text-6xl md:text-7xl font-bold tracking-wider font-sans my-2 text-amber-50">
              {count}
            </div>

            <div className="text-amber-400/80 urdu-text text-sm">
              {target === -1 ? "غیر محدود ورد" : `ٹارگٹ: ${target}`}
            </div>

            {/* Ripple & Sparkle Effects on Completion */}
            <AnimatePresence>
              {isCompleted && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 bg-amber-500/20 flex flex-col items-center justify-center text-amber-100"
                >
                  <Trophy size={48} className="text-amber-400 mb-2 animate-bounce" />
                  <span className="urdu-text text-sm font-bold">مبارک ہو! ذکر مکمل ہوا</span>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.button>
        </div>

        {/* Counter Utilities (Reset and Adders) */}
        <div className="flex items-center gap-4 w-full justify-center">
          <button
            onClick={handleReset}
            id="btn-reset-tasbeeh"
            className="p-3 bg-red-50 hover:bg-red-100 text-red-600 rounded-2xl shadow-sm border border-red-100 transition-all flex items-center gap-2 cursor-pointer"
            title="دوبارہ شروع کریں"
          >
            <RotateCcw size={18} />
            <span className="urdu-text text-sm font-bold">دوبارہ شروع کریں</span>
          </button>
        </div>

        {/* History Modal / Drawer (Inline dropdown) */}
        <AnimatePresence>
          {showHistory && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="w-full bg-white rounded-2xl border border-emerald-100/70 p-5 shadow-sm overflow-hidden"
              id="tasbeeh-history-panel"
            >
              <div className="flex items-center justify-between border-b border-emerald-50 pb-2 mb-3">
                <button
                  onClick={clearHistory}
                  id="btn-clear-history"
                  className="text-xs text-red-500 hover:text-red-700 font-semibold cursor-pointer urdu-text"
                >
                  تمام ریکارڈ مٹائیں
                </button>
                <h4 className="text-sm font-bold text-emerald-900 urdu-text">ذکر الٰہی کی حالیہ تاریخ</h4>
              </div>

              {history.length === 0 ? (
                <div className="text-center py-6 text-gray-400 urdu-text text-sm">
                  ابھی تک کوئی تسبیح ریکارڈ نہیں کی گئی۔ تسبیح شروع کیجیے!
                </div>
              ) : (
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {history.map((item, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between p-2 bg-emerald-50/20 rounded-xl text-xs text-right border border-emerald-50/50"
                    >
                      <span className="font-mono text-gray-400 text-[10px]">{item.date}</span>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-emerald-900 bg-emerald-100/50 px-2 py-0.5 rounded-md font-sans">
                          {item.count}
                        </span>
                        <span className="urdu-text font-medium text-emerald-950">{item.zikr}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
