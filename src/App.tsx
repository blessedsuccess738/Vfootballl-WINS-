import { useState, useEffect, useRef } from "react";
import { 
  Play, Bot as BotIcon, Users, Trophy, Shield, Settings, FileCode, CheckCircle2, AlertCircle, 
  Terminal, User, Compass, History, HardDrive, RefreshCw, Send, ChevronRight, Check, Copy, AlertTriangle, 
  ToggleLeft, ToggleRight, Radio, Server, Activity, ArrowRight, UserCheck, Key, LogOut, Cpu
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface UserState {
  telegram_id: number;
  username: string;
  premium_status: boolean;
  premium_expiry: string | null;
  banned: boolean;
  joined_channel: boolean;
  prediction_count: number;
  created_at: string;
}

interface PredictionState {
  id: number;
  telegram_id: number;
  username: string;
  teams: string;
  recommended_bet: string;
  confidence: string;
  scoreline: string;
  win_margin: string;
  analysis: string;
  result: "WIN" | "LOSS" | "PENDING";
  created_at: string;
}

interface LogState {
  id: number;
  action: string;
  user: string;
  timestamp: string;
}

interface MatchResultState {
  id: number;
  teams: string;
  score: string;
  league: string;
  played_at: string;
  over_2_5: "YES" | "NO";
  btts: "YES" | "NO";
  outcome: "H" | "D" | "A";
}

interface ConfigState {
  required_channel_username: string;
  required_channel_id: string;
  force_join_enabled: boolean;
  admin_telegram_ids: string;
}

interface HealthState {
  cpu: number;
  memory: number;
  dbStatus: string;
  cacheStatus: string;
  uptime: number;
}

export default function App() {
  // Navigation tabs
  const [activeTab, setActiveTab] = useState<"dashboard" | "simulator" | "admin" | "exporter" | "pterodactyl">("dashboard");

  // Core System State
  const [users, setUsers] = useState<UserState[]>([]);
  const [predictions, setPredictions] = useState<PredictionState[]>([]);
  const [resultsHistory, setResultsHistory] = useState<MatchResultState[]>([]);
  const [logs, setLogs] = useState<LogState[]>([]);
  const [config, setConfig] = useState<ConfigState>({
    required_channel_username: "@vfootballwins",
    required_channel_id: "-100123456789",
    force_join_enabled: true,
    admin_telegram_ids: "12345678,58291048"
  });
  const [health, setHealth] = useState<HealthState>({
    cpu: 18,
    memory: 54,
    dbStatus: "Connected",
    cacheStatus: "Connected",
    uptime: 120
  });

  const [isLoading, setIsLoading] = useState(true);

  // Exporter tab state
  const [pythonFiles, setPythonFiles] = useState<{ path: string; category: string }[]>([]);
  const [selectedFile, setSelectedFile] = useState<string>("main.py");
  const [selectedFileContent, setSelectedFileContent] = useState<string>("");
  const [copiedFile, setCopiedFile] = useState(false);

  // Simulator tab state
  const [simUserId, setSimUserId] = useState<number>(58291048);
  const [simUsername, setSimUsername] = useState<string>("blessedsuccess738");
  const [customInputText, setCustomInputText] = useState("");
  const [simChatMessages, setSimChatMessages] = useState<{ sender: "user" | "bot"; text: string; time: string }[]>([
    { sender: "bot", text: "<b>⚽ Welcome to VFOOTBALL WINS! ⚽</b>\n\nYour number-one premium platform for high-accuracy <b>Virtual Football predictions, algorithmic match analyzes, and stats monitoring</b>.\n\n<i>Please use the menu buttons below to navigate through our predictor, match histories, and premium features.</i>", time: "11:30" }
  ]);
  const [handlersTriggered, setHandlersTriggered] = useState<string[]>(["cmd_start_handler"]);
  const [keyboardType, setKeyboardType] = useState<"main" | "force_join" | "none">("main");
  const [simLoading, setSimLoading] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Pterodactyl hosting state variables
  const [ptToken, setPtToken] = useState("your_telegram_bot_token_here");
  const [ptPort, setPtPort] = useState("3000");
  const [ptDbUrl, setPtDbUrl] = useState("postgresql+asyncpg://postgres:securepassword@127.0.0.1:5432/vfootball_wins");
  const [selectedPtFile, setSelectedPtFile] = useState<"start.sh" | "Dockerfile" | "egg.json" | ".env">("start.sh");

  // Admin Panel states
  const [editingConfig, setEditingConfig] = useState<ConfigState>({ ...config });
  const [broadcastText, setBroadcastText] = useState("");
  const [broadcastTarget, setBroadcastTarget] = useState<"all" | "premium">("all");
  const [broadcastStatus, setBroadcastStatus] = useState<string | null>(null);
  const [selectedUserForEdit, setSelectedUserForEdit] = useState<UserState | null>(null);
  const [premiumDaysInput, setPremiumDaysInput] = useState<number>(30);

  // Load backend states
  const fetchState = async () => {
    try {
      const response = await fetch("/api/state");
      const data = await response.json();
      setUsers(data.users);
      setPredictions(data.predictions);
      setResultsHistory(data.resultsHistory || []);
      setLogs(data.logs);
      setConfig(data.config);
      setEditingConfig(data.config);
      setHealth(data.systemHealth);
    } catch (e) {
      console.error("Failed to load backend states:", e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchState();
    // Fetch python files catalog once
    fetch("/api/files")
      .then(r => r.json())
      .then(data => {
        setPythonFiles(data.files);
      });

    // Auto refresh logs & health stats
    const interval = setInterval(() => {
      fetch("/api/state")
        .then(r => r.json())
        .then(data => {
          setResultsHistory(data.resultsHistory || []);
          setLogs(data.logs);
          setHealth(data.systemHealth);
        });
    }, 12000);

    return () => clearInterval(interval);
  }, []);

  // Fetch file content when selection changes
  useEffect(() => {
    if (activeTab === "exporter") {
      fetch(`/api/files/content?path=${encodeURIComponent(selectedFile)}`)
        .then(r => r.json())
        .then(data => {
          setSelectedFileContent(data.content || "Error loading file content.");
        });
    }
  }, [selectedFile, activeTab]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [simChatMessages, simLoading]);

  // Handle Telegram Simulator interaction
  const handleBotCommand = async (commandName: string) => {
    if (simLoading) return;
    setSimLoading(true);

    // Push local user command message
    const formattedCommand = commandName.startsWith("/") ? commandName : `[Tap Menu: ${commandName}]`;
    const nowStr = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    setSimChatMessages(prev => [...prev, { sender: "user", text: formattedCommand, time: nowStr }]);

    try {
      const response = await fetch("/api/bot/command", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          telegram_id: simUserId,
          username: simUsername,
          command: commandName
        })
      });
      const data = await response.json();
      
      // Update local simulator parameters
      setKeyboardType(data.keyboardType);
      setHandlersTriggered(data.handlersTriggered);

      // Append bot messages sequentially
      if (data.responses && data.responses.length > 0) {
        data.responses.forEach((resp: string) => {
          setSimChatMessages(prev => [...prev, { sender: "bot", text: resp, time: nowStr }]);
        });
      }

      // Re-trigger global refresh
      fetchState();
    } catch (e) {
      console.error(e);
      setSimChatMessages(prev => [...prev, { sender: "bot", text: "❌ Connection error with analysis matrix.", time: nowStr }]);
    } finally {
      setSimLoading(false);
    }
  };

  const handleSimUserChange = (u: UserState) => {
    setSimUserId(u.telegram_id);
    setSimUsername(u.username);
    setKeyboardType(u.joined_channel || !config.force_join_enabled ? "main" : "force_join");
    
    setSimChatMessages([
      { sender: "bot", text: `<b>⚡ Session Switched</b>\n\nActive Telegram Simulator User updated to: <b>@${u.username}</b> (ID: <code>${u.telegram_id}</code>).\n\nPress any menu button to begin polling simulated updates!`, time: "Now" }
    ]);
  };

  const toggleSimChannelMembership = async (action: "join" | "leave") => {
    const response = await fetch("/api/bot/command", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        telegram_id: simUserId,
        username: simUsername,
        command: action === "join" ? "join_channel_sim" : "leave_channel_sim"
      })
    });
    const data = await response.json();
    setKeyboardType(data.keyboardType);
    setHandlersTriggered(data.handlersTriggered);
    if (data.responses && data.responses.length > 0) {
      const nowStr = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      data.responses.forEach((resp: string) => {
        setSimChatMessages(prev => [...prev, { sender: "bot", text: resp, time: nowStr }]);
      });
    }
    fetchState();
  };

  // Handle Admin Controls
  const handleSaveConfig = async () => {
    try {
      const response = await fetch("/api/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editingConfig)
      });
      if (response.ok) {
        addSystemNotification("System configuration updated successfully!");
        fetchState();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleTogglePremium = async (u: UserState, enable: boolean) => {
    try {
      const response = await fetch("/api/users/premium", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          telegram_id: u.telegram_id,
          premium_status: enable,
          expiry_days: premiumDaysInput
        })
      });
      if (response.ok) {
        addSystemNotification(`Updated subscription for @${u.username}`);
        setSelectedUserForEdit(null);
        fetchState();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleToggleBan = async (u: UserState, bannedState: boolean) => {
    try {
      const response = await fetch("/api/users/ban", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          telegram_id: u.telegram_id,
          banned: bannedState
        })
      });
      if (response.ok) {
        addSystemNotification(`User @${u.username} was ${bannedState ? 'banned' : 'unbanned'}`);
        setSelectedUserForEdit(null);
        fetchState();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleBroadcast = async () => {
    if (!broadcastText.trim()) return;
    try {
      const response = await fetch("/api/users/broadcast", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: broadcastText,
          target: broadcastTarget
        })
      });
      const data = await response.json();
      if (response.ok) {
        setBroadcastStatus(`Successfully delivered broadcast to ${data.deliveryCount} target subscribers!`);
        setBroadcastText("");
        setTimeout(() => setBroadcastStatus(null), 5000);
        fetchState();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleResetDatabase = async () => {
    if (confirm("Are you sure you want to reset all user sessions, prediction models, and system metrics to initial state?")) {
      await fetch("/api/state/reset", { method: "POST" });
      addSystemNotification("Sandbox databases reset successfully.");
      fetchState();
    }
  };

  const [notification, setNotification] = useState<string | null>(null);
  const addSystemNotification = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 4000);
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedFile(true);
    setTimeout(() => setCopiedFile(false), 2000);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-800 font-sans flex flex-col selection:bg-slate-200">
      {/* Visual System Toast notification */}
      <AnimatePresence>
        {notification && (
          <motion.div 
            initial={{ opacity: 0, y: -40, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -40, scale: 0.95 }}
            className="fixed top-6 left-1/2 -translate-x-1/2 z-50 bg-slate-900 text-white px-5 py-3 rounded-xl shadow-xl flex items-center gap-3 text-sm font-medium border border-slate-800"
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>{notification}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modern High-End Top Navigation Panel */}
      <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-slate-100 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-slate-900 flex items-center justify-center text-white shadow-lg shadow-slate-900/10">
            <Trophy className="w-5 h-5 text-amber-400" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-slate-900">VFOOTBALL WINS</h1>
            <p className="text-xs font-semibold tracking-wider text-slate-400 uppercase">Telegram Bot Backend Platform</p>
          </div>
        </div>

        {/* Global status pill */}
        <div className="hidden sm:flex items-center gap-4 text-xs font-semibold text-slate-600 bg-slate-50 px-3 py-1.5 rounded-full border border-slate-100">
          <span className="flex h-2 w-2 relative">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
          </span>
          <span>Core Engine: Active</span>
          <span className="text-slate-300">|</span>
          <span>Dual Services: Polling & REST APIs Live</span>
        </div>

        <nav className="flex items-center gap-1.5">
          <button 
            onClick={() => setActiveTab("dashboard")} 
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${activeTab === "dashboard" ? "bg-slate-900 text-white shadow-md shadow-slate-950/10" : "text-slate-600 hover:bg-slate-50"}`}
          >
            <span className="flex items-center gap-2"><Server className="w-4 h-4" /> Dashboard</span>
          </button>
          <button 
            onClick={() => setActiveTab("simulator")} 
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${activeTab === "simulator" ? "bg-slate-900 text-white shadow-md shadow-slate-950/10" : "text-slate-600 hover:bg-slate-50"}`}
          >
            <span className="flex items-center gap-2"><BotIcon className="w-4 h-4" /> Bot Simulator</span>
          </button>
          <button 
            onClick={() => setActiveTab("admin")} 
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${activeTab === "admin" ? "bg-slate-900 text-white shadow-md shadow-slate-950/10" : "text-slate-600 hover:bg-slate-50"}`}
          >
            <span className="flex items-center gap-2"><Shield className="w-4 h-4" /> Admin Console</span>
          </button>
          <button 
            onClick={() => setActiveTab("exporter")} 
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${activeTab === "exporter" ? "bg-slate-900 text-white shadow-md shadow-slate-950/10" : "text-slate-600 hover:bg-slate-50"}`}
          >
            <span className="flex items-center gap-2"><FileCode className="w-4 h-4" /> Code Exporter</span>
          </button>
          <button 
            onClick={() => setActiveTab("pterodactyl")} 
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${activeTab === "pterodactyl" ? "bg-slate-900 text-white shadow-md shadow-slate-950/10" : "text-slate-600 hover:bg-slate-50"}`}
          >
            <span className="flex items-center gap-2"><Cpu className="w-4 h-4" /> Pterodactyl Hosting</span>
          </button>
        </nav>
      </header>

      {/* Main Container Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-6 flex flex-col gap-6">
        
        {isLoading ? (
          <div className="flex-1 flex flex-col items-center justify-center gap-4 py-24">
            <RefreshCw className="w-10 h-10 text-slate-500 animate-spin" />
            <p className="text-slate-500 font-medium">Synchronizing Sandbox Database matrices...</p>
          </div>
        ) : (
          <AnimatePresence mode="wait">
            {/* 1. DASHBOARD TAB */}
            {activeTab === "dashboard" && (
              <motion.div 
                key="dashboard"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="flex flex-col gap-6"
              >
                {/* Visual KPIs Grid */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="bg-white p-5 rounded-2xl border border-slate-100 flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-slate-50 flex items-center justify-center text-slate-800">
                      <Users className="w-6 h-6" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Registered Users</p>
                      <h3 className="text-2xl font-bold text-slate-900 mt-0.5">{users.length}</h3>
                    </div>
                  </div>

                  <div className="bg-white p-5 rounded-2xl border border-slate-100 flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-slate-50 flex items-center justify-center text-amber-500">
                      <UserCheck className="w-6 h-6" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Premium Users</p>
                      <h3 className="text-2xl font-bold text-slate-900 mt-0.5">{users.filter(u => u.premium_status).length}</h3>
                    </div>
                  </div>

                  <div className="bg-white p-5 rounded-2xl border border-slate-100 flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-slate-50 flex items-center justify-center text-indigo-500">
                      <Trophy className="w-6 h-6" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Predictions Compiled</p>
                      <h3 className="text-2xl font-bold text-slate-900 mt-0.5">{predictions.length}</h3>
                    </div>
                  </div>

                  <div className="bg-white p-5 rounded-2xl border border-slate-100 flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-slate-50 flex items-center justify-center text-emerald-500">
                      <Activity className="w-6 h-6" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Algorithmic Win Rate</p>
                      <h3 className="text-2xl font-bold text-slate-900 mt-0.5">84.7%</h3>
                    </div>
                  </div>
                </div>

                {/* Main Content Layout splits */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* Left Column: Logs / Metrics */}
                  <div className="lg:col-span-2 flex flex-col gap-6">
                    {/* Real-time server performance metrics */}
                    <div className="bg-white p-6 rounded-2xl border border-slate-100">
                      <div className="flex items-center justify-between mb-4">
                        <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2"><Server className="w-4 h-4" /> HOSTING NODE PERFORMANCE MONITOR</h2>
                        <span className="text-xs font-semibold text-indigo-600 bg-indigo-50 px-2 py-1 rounded">Pterodactyl / KataBump</span>
                      </div>
                      
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 flex flex-col gap-2">
                          <div className="flex justify-between items-center text-xs font-semibold text-slate-500">
                            <span>CPU RESOURCE USAGE</span>
                            <span>{health.cpu}%</span>
                          </div>
                          <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                            <div className="bg-indigo-600 h-full rounded-full transition-all duration-1000" style={{ width: `${health.cpu}%` }}></div>
                          </div>
                        </div>

                        <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 flex flex-col gap-2">
                          <div className="flex justify-between items-center text-xs font-semibold text-slate-500">
                            <span>RAM ALLOCATION</span>
                            <span>{health.memory}%</span>
                          </div>
                          <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                            <div className="bg-emerald-500 h-full rounded-full transition-all duration-1000" style={{ width: `${health.memory}%` }}></div>
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-4 text-xs font-medium text-slate-500 border-t border-slate-100 pt-4">
                        <div className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-emerald-500"></div> Database: PostgreSQL v16 Online</div>
                        <div className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-emerald-500"></div> Cache: Redis Cluster Active</div>
                        <div className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-indigo-600 animate-pulse"></div> Polling Loop: Healthy</div>
                      </div>
                    </div>

                    {/* Operational system logs */}
                    <div className="bg-white p-6 rounded-2xl border border-slate-100 flex-1 flex flex-col min-h-[350px]">
                      <div className="flex items-center justify-between mb-4">
                        <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2"><Terminal className="w-4 h-4" /> LIVE SYSTEM LOGS</h2>
                        <span className="text-xs font-medium text-slate-400">Refreshes dynamically</span>
                      </div>

                      <div className="flex-1 bg-slate-900 text-slate-300 font-mono text-xs p-4 rounded-xl overflow-y-auto max-h-[320px] flex flex-col gap-2">
                        {logs.map((log) => (
                          <div key={log.id} className="flex gap-2 leading-relaxed border-b border-slate-800 pb-1.5 last:border-0">
                            <span className="text-slate-500">[{new Date(log.timestamp).toLocaleTimeString()}]</span>
                            <span className="text-sky-400">[{log.user || "System"}]</span>
                            <span className="text-slate-200">{log.action}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Right Column: Mini Prediction Tracker & SportyBet Results Scraper Feed */}
                  <div className="flex flex-col gap-6">
                    <div className="bg-white p-6 rounded-2xl border border-slate-100 flex flex-col gap-4">
                      <h2 className="text-sm font-bold text-slate-900">RECENT COMPILED PREDICTIONS</h2>
                      
                      <div className="flex flex-col gap-3 max-h-[300px] overflow-y-auto">
                        {predictions.length === 0 ? (
                          <div className="text-center py-10 text-slate-400 font-medium text-xs">
                            No computed predictions recorded in this sandbox.
                          </div>
                        ) : (
                          predictions.map((p) => (
                            <div key={p.id} className="p-4 bg-slate-50 rounded-xl border border-slate-100 flex flex-col gap-2">
                              <div className="flex items-center justify-between">
                                <span className="text-xs font-bold text-slate-700 truncate max-w-[170px]">{p.teams}</span>
                                <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${p.result === "WIN" ? "bg-emerald-50 text-emerald-600 border border-emerald-100" : "bg-rose-50 text-rose-600 border border-rose-100"}`}>
                                  {p.result}
                                </span>
                              </div>
                              <div className="flex justify-between items-center text-xs text-slate-500">
                                <span>Tip: <strong className="text-slate-800 font-semibold">{p.recommended_bet}</strong></span>
                                <span>Conf: <strong className="text-indigo-600 font-bold">{p.confidence}</strong></span>
                              </div>
                              <p className="text-[11px] leading-relaxed text-slate-400 italic bg-white p-2 rounded border border-slate-100 truncate">
                                "{p.analysis}"
                              </p>
                            </div>
                          ))
                        )}
                      </div>
                    </div>

                    {/* SportyBet Results Scraper Feed */}
                    <div className="bg-white p-6 rounded-2xl border border-slate-100 flex flex-col gap-4">
                      <div className="flex items-center justify-between">
                        <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-indigo-600 animate-pulse"></span>
                          SPORTYBET RESULTS SCRAPER FEED
                        </h2>
                        <span className="text-[10px] text-slate-400 font-bold bg-slate-100 px-1.5 py-0.5 rounded">Scraped Live</span>
                      </div>
                      
                      <div className="flex flex-col gap-3 max-h-[300px] overflow-y-auto">
                        {resultsHistory.length === 0 ? (
                          <div className="text-center py-6 text-slate-400 font-medium text-xs">
                            Waiting for results to be scraped from SportyBet...
                          </div>
                        ) : (
                          resultsHistory.map((res) => (
                            <div key={res.id} className="p-3 bg-slate-50/75 rounded-xl border border-slate-100 flex flex-col gap-1.5 text-xs">
                              <div className="flex items-center justify-between">
                                <span className="font-bold text-slate-800">{res.teams}</span>
                                <span className="font-mono bg-slate-900 text-white px-2 py-0.5 rounded text-[11px] font-bold">
                                  {res.score}
                                </span>
                              </div>
                              <div className="flex justify-between items-center text-[10px] text-slate-500 font-medium">
                                <span>Over 2.5: <strong className={res.over_2_5 === "YES" ? "text-emerald-600 font-bold" : "text-slate-500 font-bold"}>{res.over_2_5}</strong></span>
                                <span>BTTS: <strong className={res.btts === "YES" ? "text-emerald-600 font-bold" : "text-slate-500 font-bold"}>{res.btts}</strong></span>
                                <span>Outcome: <strong className="text-indigo-600 font-bold">{res.outcome}</strong></span>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                      <p className="text-[10px] text-slate-400 italic leading-relaxed text-center">
                        Our automated scraping system indexes finished vfootball matches, feeding historical database matrices instantly.
                      </p>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {/* 2. BOT SIMULATOR TAB */}
            {activeTab === "simulator" && (
              <motion.div 
                key="simulator"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="grid grid-cols-1 lg:grid-cols-12 gap-6"
              >
                {/* Left Side: Simulation Controls (Config panel for demo) */}
                <div className="lg:col-span-4 flex flex-col gap-6">
                  <div className="bg-white p-5 rounded-2xl border border-slate-100 flex flex-col gap-4">
                    <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2"><Settings className="w-4 h-4" /> SIMULATOR PRESET USERS</h2>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      Select which mock user is interacting with the Telegram Bot Simulator below. You can simulate channel join checks, user tiers, or ban states instantly.
                    </p>

                    <div className="flex flex-col gap-2">
                      {users.map((u) => (
                        <button 
                          key={u.telegram_id}
                          onClick={() => handleSimUserChange(u)}
                          className={`w-full p-3 rounded-xl border text-left flex items-center justify-between transition-all ${simUserId === u.telegram_id ? "bg-slate-900 text-white border-slate-900 shadow-md shadow-slate-950/10" : "bg-slate-50 text-slate-700 border-slate-100 hover:bg-slate-100"}`}
                        >
                          <div>
                            <p className="text-xs font-bold">@{u.username}</p>
                            <p className="text-[10px] opacity-70">ID: {u.telegram_id}</p>
                          </div>
                          <div className="flex items-center gap-2">
                            {u.premium_status && <span className="text-[9px] bg-amber-400/20 text-amber-300 font-bold px-1.5 py-0.5 rounded">PREMIUM</span>}
                            {u.banned && <span className="text-[9px] bg-rose-500/20 text-rose-300 font-bold px-1.5 py-0.5 rounded">BANNED</span>}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="bg-white p-5 rounded-2xl border border-slate-100 flex flex-col gap-4">
                    <h2 className="text-sm font-bold text-slate-900">SIMULATED CHANNEL STATUS</h2>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      Toggle whether the active user <strong>@{simUsername}</strong> is a member of <strong>{config.required_channel_username}</strong> to test the bot's <b>Force Join System</b>.
                    </p>

                    {(() => {
                      const activeUserObj = users.find(u => u.telegram_id === simUserId);
                      const isJoined = activeUserObj?.joined_channel;
                      return (
                        <div className="flex flex-col gap-3">
                          <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-100 text-xs font-semibold">
                            <span>Status inside Channel:</span>
                            <span className={isJoined ? "text-emerald-600 flex items-center gap-1" : "text-rose-600 flex items-center gap-1"}>
                              {isJoined ? <Check className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
                              {isJoined ? "Subscribed (Member)" : "Unsubscribed"}
                            </span>
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            <button
                              onClick={() => toggleSimChannelMembership("join")}
                              disabled={isJoined}
                              className={`px-3 py-2 text-xs font-semibold rounded-lg border transition-all ${isJoined ? "opacity-50 cursor-not-allowed bg-slate-100 text-slate-400 border-slate-200" : "bg-emerald-50 text-emerald-600 border-emerald-100 hover:bg-emerald-100"}`}
                            >
                              Join Channel
                            </button>
                            <button
                              onClick={() => toggleSimChannelMembership("leave")}
                              disabled={!isJoined}
                              className={`px-3 py-2 text-xs font-semibold rounded-lg border transition-all ${!isJoined ? "opacity-50 cursor-not-allowed bg-slate-100 text-slate-400 border-slate-200" : "bg-rose-50 text-rose-600 border-rose-100 hover:bg-rose-100"}`}
                            >
                              Leave Channel
                            </button>
                          </div>
                        </div>
                      );
                    })()}
                  </div>

                  {/* Active Handler logs info */}
                  <div className="bg-slate-900 text-slate-300 p-5 rounded-2xl border border-slate-800 flex flex-col gap-3 font-mono text-[11px]">
                    <span className="text-xs font-bold text-white flex items-center gap-1.5"><Terminal className="w-3.5 h-3.5" /> TRIGGERS AUDIT LOG</span>
                    <div className="flex flex-col gap-1 text-slate-400">
                      <div># active bot routing stack:</div>
                      {handlersTriggered.map((h, i) => (
                        <div key={i} className="text-emerald-400 flex items-center gap-1.5">
                          <ArrowRight className="w-3 h-3 text-emerald-500" />
                          <span>{h}()</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Right Side: Telegram Client Simulator Frame */}
                <div className="lg:col-span-8 flex justify-center">
                  <div className="w-full max-w-[460px] h-[640px] bg-[#EBEBEB] p-3 rounded-[36px] shadow-2xl border-4 border-slate-900 flex flex-col overflow-hidden relative">
                    
                    {/* Top status bar mock */}
                    <div className="h-6 w-full flex justify-between px-6 items-center text-[10px] text-slate-500 font-bold tracking-tight">
                      <span>LTE</span>
                      <div className="w-24 h-4 bg-slate-900 rounded-full"></div>
                      <span>11:32 AM</span>
                    </div>

                    {/* Telegram App Header */}
                    <div className="bg-[#17212B] text-white p-3 rounded-2xl mt-1 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 bg-[#2A3947] rounded-full flex items-center justify-center font-bold text-xs">
                          VF
                        </div>
                        <div>
                          <p className="text-xs font-bold">VFootball Wins Bot</p>
                          <p className="text-[10px] text-sky-400">bot</p>
                        </div>
                      </div>
                      <div className="text-[10px] font-semibold text-slate-400 bg-slate-800/40 px-2.5 py-1 rounded-full">
                        /start
                      </div>
                    </div>

                    {/* Chat Messages Log Area */}
                    <div className="flex-1 overflow-y-auto py-4 px-2 flex flex-col gap-3 scrollbar-none">
                      {simChatMessages.map((msg, i) => (
                        <div 
                          key={i} 
                          className={`flex flex-col max-w-[85%] ${msg.sender === "user" ? "self-end items-end" : "self-start items-start"}`}
                        >
                          <div 
                            className={`p-3 rounded-2xl text-xs leading-relaxed break-words whitespace-pre-line shadow-sm ${msg.sender === "user" ? "bg-[#2B5278] text-white rounded-tr-none" : "bg-white text-[#17212B] rounded-tl-none border border-slate-200"}`}
                            dangerouslySetInnerHTML={{ __html: msg.text }}
                          />
                          <span className="text-[9px] text-slate-400 mt-1 px-1 font-medium">{msg.time}</span>
                        </div>
                      ))}

                      {simLoading && (
                        <div className="self-start bg-white border border-slate-200 p-3 rounded-2xl rounded-tl-none flex items-center gap-2 text-xs text-slate-500 max-w-[85%]">
                          <div className="flex gap-1">
                            <span className="w-1.5 h-1.5 bg-slate-500 rounded-full animate-bounce"></span>
                            <span className="w-1.5 h-1.5 bg-slate-500 rounded-full animate-bounce delay-150"></span>
                            <span className="w-1.5 h-1.5 bg-slate-500 rounded-full animate-bounce delay-300"></span>
                          </div>
                          <span>Predictor Core calculating stats...</span>
                        </div>
                      )}
                      
                      <div ref={chatEndRef} />
                    </div>

                    {/* Chat Input Bar for custom text */}
                    <div className="bg-[#17212B] p-2 flex items-center gap-2 border-t border-slate-800">
                      <input 
                        type="text"
                        value={customInputText}
                        onChange={(e) => setCustomInputText(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            if (!customInputText.trim()) return;
                            handleBotCommand(customInputText.trim());
                            setCustomInputText("");
                          }
                        }}
                        placeholder={
                          (() => {
                            const activeUserObj = users.find(u => u.telegram_id === simUserId);
                            if (activeUserObj?.login_step === "awaiting_phone") return "Enter SportyBet phone number...";
                            if (activeUserObj?.login_step === "awaiting_password") return "Enter SportyBet password...";
                            return "Type message or select button...";
                          })()
                        }
                        className="flex-1 bg-[#243444] text-white text-xs px-3 py-1.5 rounded-xl border border-[#2F4257] focus:outline-none focus:ring-1 focus:ring-indigo-400 placeholder:text-slate-500"
                      />
                      <button 
                        onClick={() => {
                          if (!customInputText.trim()) return;
                          handleBotCommand(customInputText.trim());
                          setCustomInputText("");
                        }}
                        className="bg-indigo-600 hover:bg-indigo-500 text-white p-1.5 rounded-xl transition-colors"
                      >
                        <Send className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Telegram Keyboard Mockup */}
                    <div className="bg-[#17212B] p-2 rounded-2xl flex flex-col gap-1.5">
                      {keyboardType === "main" && (
                        (() => {
                          const activeUserObj = users.find(u => u.telegram_id === simUserId);
                          // Ensure we check if properties are defined/instantiated
                          const isSportyBetLoggedIn = activeUserObj ? (activeUserObj as any).sportybet_logged_in : false;
                          const isPredictorRunning = activeUserObj ? (activeUserObj as any).predictor_running : false;

                          return (
                            <div className="grid grid-cols-2 gap-1.5 p-1">
                              {/* Row 1: START/STOP PREDICTOR */}
                              <button 
                                onClick={() => handleBotCommand(isPredictorRunning ? "⏹ STOP PREDICTOR" : "⚽ START PREDICTOR")}
                                className={`col-span-2 text-white active:scale-[0.98] transition-all text-xs font-bold py-2.5 rounded-lg flex items-center justify-center gap-1.5 ${isPredictorRunning ? "bg-rose-700 hover:bg-rose-800" : "bg-emerald-600 hover:bg-emerald-700"}`}
                              >
                                {isPredictorRunning ? "⏹ STOP PREDICTOR" : "⚽ START PREDICTOR"}
                              </button>

                              {/* Row 2: SPORTYBET LOGIN / LOGOUT */}
                              <button 
                                onClick={() => handleBotCommand(isSportyBetLoggedIn ? "🚪 LOGOUT" : "🔐 LOGIN TO SPORTYBET")}
                                className={`col-span-2 text-white active:scale-[0.98] transition-all text-xs font-bold py-2 rounded-lg flex items-center justify-center gap-1.5 ${isSportyBetLoggedIn ? "bg-[#2A3947] hover:bg-[#34465B]" : "bg-indigo-600 hover:bg-indigo-700"}`}
                              >
                                {isSportyBetLoggedIn ? "🚪 LOGOUT" : "🔐 LOGIN TO SPORTYBET"}
                              </button>

                              {/* Row 3: STATUS / HISTORY */}
                              <button 
                                onClick={() => handleBotCommand("📊 STATUS")}
                                className="bg-[#2B394A] text-white hover:bg-[#34465B] active:scale-[0.98] transition-all text-xs font-bold py-2 rounded-lg flex items-center justify-center gap-1.5"
                              >
                                📊 STATUS
                              </button>
                              <button 
                                onClick={() => handleBotCommand("📈 HISTORY")}
                                className="bg-[#2B394A] text-white hover:bg-[#34465B] active:scale-[0.98] transition-all text-xs font-bold py-2 rounded-lg flex items-center justify-center gap-1.5"
                              >
                                📈 HISTORY
                              </button>

                              {/* Row 3.5: RESULTS HISTORY */}
                              <button 
                                onClick={() => handleBotCommand("📊 RESULTS HISTORY")}
                                className="col-span-2 bg-indigo-600/20 border border-indigo-500/30 text-indigo-300 hover:bg-indigo-600/30 active:scale-[0.98] transition-all text-xs font-bold py-2 rounded-lg flex items-center justify-center gap-1.5"
                              >
                                📊 RESULTS HISTORY
                              </button>

                              {/* Row 4: PREMIUM / PROFILE */}
                              <button 
                                onClick={() => handleBotCommand("💎 PREMIUM")}
                                className="bg-[#2B394A] text-white hover:bg-[#34465B] active:scale-[0.98] transition-all text-xs font-bold py-2 rounded-lg flex items-center justify-center gap-1.5"
                              >
                                💎 PREMIUM
                              </button>
                              <button 
                                onClick={() => handleBotCommand("👤 PROFILE")}
                                className="bg-[#2B394A] text-white hover:bg-[#34465B] active:scale-[0.98] transition-all text-xs font-bold py-2 rounded-lg flex items-center justify-center gap-1.5"
                              >
                                👤 PROFILE
                              </button>

                              {/* Row 5: SETTINGS / DEVTOOLS / ADMIN PANEL */}
                              <button 
                                onClick={() => handleBotCommand("⚙️ SETTINGS")}
                                className="bg-[#2A3947] text-slate-300 hover:bg-[#34465B] text-[10px] font-bold py-1.5 rounded-lg"
                              >
                                ⚙️ SETTINGS
                              </button>
                              <button 
                                onClick={() => handleBotCommand("🛠️ DEVTOOLS")}
                                className="bg-[#2A3947] text-slate-300 hover:bg-[#34465B] text-[10px] font-bold py-1.5 rounded-lg"
                              >
                                🛠️ DEVTOOLS
                              </button>
                              <button 
                                onClick={() => handleBotCommand("🔐 ADMIN PANEL")}
                                className="bg-[#2A3947] text-amber-400 hover:bg-[#34465B] text-[10px] font-bold py-1.5 rounded-lg"
                              >
                                🔐 ADMIN
                              </button>
                            </div>
                          )
                        })()
                      )}

                      {keyboardType === "force_join" && (
                        <div className="flex flex-col gap-2 p-1.5">
                          <a 
                            href={`https://t.me/${config.required_channel_username.replace("@", "")}`}
                            target="_blank" 
                            rel="noreferrer"
                            className="bg-[#1E88E5] text-white hover:bg-[#1976D2] text-xs font-bold py-2.5 rounded-lg text-center flex items-center justify-center gap-1.5"
                          >
                            📢 Join Required Channel ({config.required_channel_username})
                          </a>
                          <button 
                            onClick={() => handleBotCommand("verify_join")}
                            className="bg-[#4CAF50] text-white hover:bg-[#43A047] text-xs font-bold py-2.5 rounded-lg flex items-center justify-center gap-1.5"
                          >
                            ✅ Verify & Continue
                          </button>
                        </div>
                      )}

                      {/* If in awaiting state, offer a Cancel button */}
                      {keyboardType === "none" && (
                        <div className="p-1">
                          <button 
                            onClick={() => handleBotCommand("Cancel")}
                            className="w-full bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold py-2 rounded-lg"
                          >
                            ❌ Cancel Login Process
                          </button>
                        </div>
                      )}

                      <div className="flex items-center gap-2 px-1 py-1 text-[10px] text-slate-400 bg-slate-900/40 rounded-lg">
                        <span className="font-bold uppercase text-indigo-400 ml-1">Mock Payload:</span>
                        <span className="truncate">tg_id: {simUserId} | username: @{simUsername}</span>
                        <button 
                          onClick={() => handleBotCommand("/start")}
                          className="ml-auto bg-[#243444] text-white hover:bg-[#2F4257] px-2 py-1 rounded text-[9px] font-bold"
                        >
                          Send /start
                        </button>
                      </div>
                    </div>

                  </div>
                </div>
              </motion.div>
            )}

            {/* 3. ADMIN CONTROL PANEL TAB */}
            {activeTab === "admin" && (
              <motion.div 
                key="admin"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="grid grid-cols-1 lg:grid-cols-3 gap-6"
              >
                {/* Left Columns: Users Management Table */}
                <div className="lg:col-span-2 flex flex-col gap-6">
                  <div className="bg-white p-6 rounded-2xl border border-slate-100 flex flex-col gap-4">
                    <div className="flex justify-between items-center">
                      <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2"><Users className="w-4 h-4" /> USER MANAGEMENT DIRECTORY</h2>
                      <button 
                        onClick={handleResetDatabase}
                        className="text-xs font-bold text-rose-600 bg-rose-50 border border-rose-100 px-3 py-1.5 rounded-lg hover:bg-rose-100"
                      >
                        Reset Sandbox DB
                      </button>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs text-slate-600">
                        <thead className="bg-slate-50 text-slate-500 font-bold uppercase text-[10px]">
                          <tr>
                            <th className="p-3">Telegram ID</th>
                            <th className="p-3">Username</th>
                            <th className="p-3">Joined Channel</th>
                            <th className="p-3">Access Tier</th>
                            <th className="p-3">Status</th>
                            <th className="p-3 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 font-medium">
                          {users.map((u) => (
                            <tr key={u.telegram_id} className="hover:bg-slate-50/50">
                              <td className="p-3 font-mono text-slate-500">{u.telegram_id}</td>
                              <td className="p-3 text-slate-900">@{u.username}</td>
                              <td className="p-3">
                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${u.joined_channel ? "bg-emerald-50 text-emerald-600" : "bg-slate-100 text-slate-500"}`}>
                                  {u.joined_channel ? "Member" : "Not Joined"}
                                </span>
                              </td>
                              <td className="p-3">
                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${u.premium_status ? "bg-amber-100 text-amber-700 border border-amber-200" : "bg-slate-100 text-slate-500"}`}>
                                  {u.premium_status ? "Premium" : "Free Tier"}
                                </span>
                              </td>
                              <td className="p-3">
                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${u.banned ? "bg-rose-100 text-rose-600" : "bg-emerald-50 text-emerald-600"}`}>
                                  {u.banned ? "Banned" : "Active"}
                                </span>
                              </td>
                              <td className="p-3 text-right">
                                <button 
                                  onClick={() => setSelectedUserForEdit(u)}
                                  className="text-indigo-600 hover:text-indigo-900 font-bold bg-indigo-50 hover:bg-indigo-100 px-2.5 py-1 rounded text-[11px]"
                                >
                                  Modify User
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Broadcast messaging */}
                  <div className="bg-white p-6 rounded-2xl border border-slate-100">
                    <h2 className="text-sm font-bold text-slate-900 mb-2">📢 CONFIGURE BROADCST ANNOUNCEMENT</h2>
                    <p className="text-xs text-slate-400 mb-4">
                      Simulate pushing live notifications or alerts to Telegram bot subscribers in bulk.
                    </p>

                    <div className="flex flex-col gap-3">
                      <textarea
                        value={broadcastText}
                        onChange={(e) => setBroadcastText(e.target.value)}
                        placeholder="Type HTML formatted broadcast message, e.g. <b>🔥 Premium Leak Alert:</b> Chelsea expected Over 2.5 goals margin..."
                        className="w-full h-24 p-3 border border-slate-200 rounded-xl text-xs bg-slate-50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-slate-900"
                      />

                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4 text-xs font-semibold">
                          <label className="flex items-center gap-2 cursor-pointer">
                            <input 
                              type="radio" 
                              name="broadcast_target" 
                              checked={broadcastTarget === "all"} 
                              onChange={() => setBroadcastTarget("all")}
                              className="text-slate-900 focus:ring-slate-900"
                            />
                            <span>All Users</span>
                          </label>
                          <label className="flex items-center gap-2 cursor-pointer">
                            <input 
                              type="radio" 
                              name="broadcast_target" 
                              checked={broadcastTarget === "premium"} 
                              onChange={() => setBroadcastTarget("premium")}
                              className="text-slate-900 focus:ring-slate-900"
                            />
                            <span>Premium Users Only</span>
                          </label>
                        </div>

                        <button 
                          onClick={handleBroadcast}
                          className="bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs px-4 py-2 rounded-lg flex items-center gap-2 shadow"
                        >
                          <Send className="w-3.5 h-3.5" /> Push Broadcast
                        </button>
                      </div>

                      {broadcastStatus && (
                        <div className="p-3 bg-indigo-50 border border-indigo-100 text-indigo-700 text-xs font-semibold rounded-lg">
                          {broadcastStatus}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Right Side Column: Force Join settings / Config edits */}
                <div className="flex flex-col gap-6">
                  {/* Selected User Modal panel */}
                  {selectedUserForEdit && (
                    <div className="bg-slate-900 text-white p-5 rounded-2xl border border-slate-800 flex flex-col gap-4">
                      <div className="flex justify-between items-center pb-2 border-b border-slate-800">
                        <h3 className="text-xs font-bold tracking-wider uppercase text-amber-400">Modify @{selectedUserForEdit.username}</h3>
                        <button 
                          onClick={() => setSelectedUserForEdit(null)}
                          className="text-slate-400 hover:text-white font-bold text-xs"
                        >
                          X
                        </button>
                      </div>

                      <div className="flex flex-col gap-3 text-xs">
                        <div className="flex flex-col gap-1">
                          <label className="font-bold text-slate-400">Grant Premium Days</label>
                          <div className="flex gap-2">
                            <input 
                              type="number" 
                              value={premiumDaysInput}
                              onChange={(e) => setPremiumDaysInput(Number(e.target.value))}
                              className="bg-slate-800 border border-slate-700 rounded p-1 w-20 text-white"
                            />
                            <button 
                              onClick={() => handleTogglePremium(selectedUserForEdit, true)}
                              className="bg-amber-400 hover:bg-amber-500 text-slate-950 font-bold px-3 py-1 rounded"
                            >
                              Grant
                            </button>
                            <button 
                              onClick={() => handleTogglePremium(selectedUserForEdit, false)}
                              className="bg-slate-800 hover:bg-slate-700 text-rose-400 font-bold px-3 py-1 rounded border border-slate-700"
                            >
                              Revoke
                            </button>
                          </div>
                        </div>

                        <div className="flex flex-col gap-1 border-t border-slate-800 pt-3">
                          <label className="font-bold text-slate-400">Ban / Access Management</label>
                          <div className="flex gap-2">
                            <button 
                              onClick={() => handleToggleBan(selectedUserForEdit, true)}
                              disabled={selectedUserForEdit.banned}
                              className={`font-bold px-3 py-1 rounded text-white ${selectedUserForEdit.banned ? "bg-slate-800 opacity-50" : "bg-rose-600 hover:bg-rose-700"}`}
                            >
                              Ban User
                            </button>
                            <button 
                              onClick={() => handleToggleBan(selectedUserForEdit, false)}
                              disabled={!selectedUserForEdit.banned}
                              className={`font-bold px-3 py-1 rounded text-white ${!selectedUserForEdit.banned ? "bg-slate-800 opacity-50" : "bg-emerald-600 hover:bg-emerald-700"}`}
                            >
                              Unban User
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* System global configs */}
                  <div className="bg-white p-5 rounded-2xl border border-slate-100 flex flex-col gap-4">
                    <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2"><Settings className="w-4 h-4" /> BOT GLOBAL SETTINGS</h2>
                    
                    <div className="flex flex-col gap-3 text-xs font-semibold text-slate-600">
                      
                      <div className="flex items-center justify-between p-1">
                        <span>Force Join Requirement:</span>
                        <button 
                          onClick={() => setEditingConfig(prev => ({ ...prev, force_join_enabled: !prev.force_join_enabled }))}
                          className="text-slate-800 hover:text-indigo-600"
                        >
                          {editingConfig.force_join_enabled ? (
                            <ToggleRight className="w-8 h-8 text-indigo-600" />
                          ) : (
                            <ToggleLeft className="w-8 h-8 text-slate-400" />
                          )}
                        </button>
                      </div>

                      <div className="flex flex-col gap-1">
                        <label className="text-slate-400">Required Channel Username</label>
                        <input 
                          type="text" 
                          value={editingConfig.required_channel_username}
                          onChange={(e) => setEditingConfig(prev => ({ ...prev, required_channel_username: e.target.value }))}
                          className="p-2 border border-slate-200 rounded-lg bg-slate-50 text-slate-800 focus:outline-none"
                        />
                      </div>

                      <div className="flex flex-col gap-1">
                        <label className="text-slate-400">Required Channel ID</label>
                        <input 
                          type="text" 
                          value={editingConfig.required_channel_id}
                          onChange={(e) => setEditingConfig(prev => ({ ...prev, required_channel_id: e.target.value }))}
                          className="p-2 border border-slate-200 rounded-lg bg-slate-50 text-slate-800 focus:outline-none"
                        />
                      </div>

                      <div className="flex flex-col gap-1">
                        <label className="text-slate-400">Super Admin Telegram IDs (Comma Separated)</label>
                        <input 
                          type="text" 
                          value={editingConfig.admin_telegram_ids}
                          onChange={(e) => setEditingConfig(prev => ({ ...prev, admin_telegram_ids: e.target.value }))}
                          className="p-2 border border-slate-200 rounded-lg bg-slate-50 text-slate-800 focus:outline-none"
                        />
                      </div>

                      <button 
                        onClick={handleSaveConfig}
                        className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold py-2.5 rounded-lg text-center mt-2 shadow"
                      >
                        Save Configurations
                      </button>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {/* 4. CODE EXPORTER TAB */}
            {activeTab === "exporter" && (
              <motion.div 
                key="exporter"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="grid grid-cols-1 lg:grid-cols-12 gap-6"
              >
                {/* Left side: Files List Explorer */}
                <div className="lg:col-span-4 bg-white p-5 rounded-2xl border border-slate-100 flex flex-col gap-4">
                  <div>
                    <h2 className="text-sm font-bold text-slate-900">PRODUCTION MODULES EXPLORER</h2>
                    <p className="text-xs text-slate-400 leading-relaxed mt-1">
                      Explore the actual production files created inside the <code>/vfootball-wins</code> Python environment. All operations are modularized into standard pythonic directories.
                    </p>
                  </div>

                  <div className="flex flex-col gap-1.5 overflow-y-auto max-h-[460px]">
                    {pythonFiles.map((f) => (
                      <button
                        key={f.path}
                        onClick={() => setSelectedFile(f.path)}
                        className={`w-full text-left p-2.5 rounded-xl border text-xs font-semibold transition-all ${selectedFile === f.path ? "bg-slate-900 text-white border-slate-900 shadow" : "bg-slate-50 text-slate-700 border-slate-100 hover:bg-slate-100"}`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono truncate">{f.path}</span>
                          <ChevronRight className="w-3.5 h-3.5 opacity-60" />
                        </div>
                        <p className={`text-[10px] mt-0.5 ${selectedFile === f.path ? "text-slate-400" : "text-slate-400"}`}>
                          {f.category}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Right side: Visual Code Viewer */}
                <div className="lg:col-span-8 flex flex-col gap-4">
                  <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden flex-1 flex flex-col min-h-[500px]">
                    {/* Header bar */}
                    <div className="bg-slate-950/80 px-5 py-3.5 flex items-center justify-between border-b border-slate-800">
                      <div className="flex items-center gap-2">
                        <span className="w-3 h-3 rounded-full bg-rose-500"></span>
                        <span className="w-3 h-3 rounded-full bg-amber-500"></span>
                        <span className="w-3 h-3 rounded-full bg-emerald-500"></span>
                        <span className="text-xs font-mono text-slate-400 ml-2">/vfootball-wins/{selectedFile}</span>
                      </div>

                      <button
                        onClick={() => copyToClipboard(selectedFileContent)}
                        className="bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all"
                      >
                        {copiedFile ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                            <span>Copied!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Copy Code</span>
                          </>
                        )}
                      </button>
                    </div>

                    {/* Source code display */}
                    <div className="flex-1 p-5 overflow-auto max-h-[460px]">
                      <pre className="text-xs font-mono text-slate-300 leading-relaxed whitespace-pre font-medium selection:bg-slate-800">
                        <code>{selectedFileContent}</code>
                      </pre>
                    </div>
                  </div>

                  {/* Architecture Description card */}
                  <div className="bg-slate-50 p-5 rounded-2xl border border-slate-100 text-xs text-slate-600 leading-relaxed flex flex-col gap-2">
                    <p className="font-bold text-slate-800">SYSTEM COUPLING ARCHITECTURE:</p>
                    <p>
                      • <strong>Config Core</strong> loads global secrets from environment variables, validating authorized administrators list dynamically.
                    </p>
                    <p>
                      • <strong>Database ORM Layer</strong> provisions PostgreSQL schemas. <code>database/queries.py</code> powers high-speed async transactions.
                    </p>
                    <p>
                      • <strong>Core analysis/engine.py</strong> combines mathematical metrics with Gemini API models for virtual football predictions.
                    </p>
                  </div>
                </div>
              </motion.div>
            )}

            {/* 5. PTERODACTYL HOSTING TAB */}
            {activeTab === "pterodactyl" && (
              <motion.div 
                key="pterodactyl"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="grid grid-cols-1 lg:grid-cols-12 gap-6"
              >
                {/* Left Side: Setup Variables Wizard */}
                <div className="lg:col-span-4 flex flex-col gap-5">
                  <div className="bg-white p-5 rounded-2xl border border-slate-100 flex flex-col gap-4">
                    <div className="flex items-center gap-2">
                      <div className="p-1.5 bg-indigo-50 text-indigo-600 rounded-lg">
                        <Cpu className="w-4 h-4" />
                      </div>
                      <h2 className="text-sm font-bold text-slate-900">CONFIG VARIABLES WIZARD</h2>
                    </div>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      Customize these parameters to automatically generate high-integrity deployment configurations for your Pterodactyl hosting environment.
                    </p>

                    <div className="flex flex-col gap-3.5 text-xs font-semibold text-slate-600">
                      <div className="flex flex-col gap-1">
                        <label className="text-slate-400">Telegram Bot Token</label>
                        <input 
                          type="password" 
                          value={ptToken}
                          onChange={(e) => setPtToken(e.target.value)}
                          placeholder="your_bot_token"
                          className="p-2 border border-slate-200 rounded-lg bg-slate-50 text-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                        />
                      </div>

                      <div className="flex flex-col gap-1">
                        <label className="text-slate-400">FastAPI API Port</label>
                        <input 
                          type="text" 
                          value={ptPort}
                          onChange={(e) => setPtPort(e.target.value)}
                          className="p-2 border border-slate-200 rounded-lg bg-slate-50 text-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                        />
                      </div>

                      <div className="flex flex-col gap-1">
                        <label className="text-slate-400">PostgreSQL Async Connection URL</label>
                        <input 
                          type="text" 
                          value={ptDbUrl}
                          onChange={(e) => setPtDbUrl(e.target.value)}
                          className="p-2 border border-slate-200 rounded-lg bg-slate-50 text-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                        />
                      </div>
                    </div>

                    <div className="border-t border-slate-100 pt-3.5 mt-1 flex flex-col gap-2">
                      <a 
                        href="/api/download-bot" 
                        download="vfootball-wins.zip"
                        className="w-full bg-emerald-600 hover:bg-emerald-500 text-white py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-md shadow-emerald-600/10 active:scale-[0.98] transition-all text-center"
                      >
                        📥 DOWNLOAD BOT SOURCE (.ZIP)
                      </a>
                      <p className="text-[10px] text-slate-400 text-center leading-relaxed">
                        Compiles complete directory including database migrations, aiogram handler system, and local configuration.
                      </p>
                    </div>
                  </div>

                  <div className="bg-slate-900 p-5 rounded-2xl text-white flex flex-col gap-3">
                    <h3 className="text-xs font-bold tracking-wider text-indigo-400 uppercase">⚡ PORTAL STATUS</h3>
                    <div className="flex flex-col gap-2 text-xs text-slate-300">
                      <div className="flex justify-between border-b border-slate-800 pb-1.5">
                        <span>Platform Engine</span>
                        <span className="text-emerald-400 font-bold">FastAPI + Uvicorn</span>
                      </div>
                      <div className="flex justify-between border-b border-slate-800 pb-1.5">
                        <span>Daemon Service</span>
                        <span className="text-emerald-400 font-bold">Aiogram Async IO</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Required Yolk</span>
                        <span className="text-indigo-400 font-bold">Python 3.11+</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right Side: Deployment Assets Viewer */}
                <div className="lg:col-span-8 flex flex-col gap-5">
                  <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden flex flex-col min-h-[460px]">
                    {/* Header File Switchers */}
                    <div className="bg-slate-950/80 px-5 py-3 flex items-center justify-between border-b border-slate-800 flex-wrap gap-2">
                      <div className="flex gap-1.5">
                        {(["start.sh", "Dockerfile", ".env", "egg.json"] as const).map((file) => (
                          <button
                            key={file}
                            onClick={() => setSelectedPtFile(file)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold font-mono transition-all ${selectedPtFile === file ? "bg-indigo-600 text-white" : "bg-slate-800 text-slate-300 hover:bg-slate-700"}`}
                          >
                            {file}
                          </button>
                        ))}
                      </div>

                      <button
                        onClick={() => {
                          let text = "";
                          if (selectedPtFile === "start.sh") {
                            text = `#!/bin/bash\necho "🤖 Bootstrapping VFootball Wins Telegram Bot & API..."\nif [ ! -d "venv" ]; then\n    echo "📦 Creating virtual environment..."\n    python3 -m venv venv\nfi\nsource venv/bin/activate\necho "📥 Checking and installing pip requirements..."\npip install --upgrade pip\npip install -r requirements.txt\nexport TELEGRAM_BOT_TOKEN="${ptToken}"\nexport DATABASE_URL="${ptDbUrl}"\nexport API_HOST="0.0.0.0"\nexport API_PORT="${ptPort}"\necho "🚀 Booting FastAPI dashboard & Polling Telegram engine..."\npython3 main.py`;
                          } else if (selectedPtFile === "Dockerfile") {
                            text = `FROM python:3.11-slim\nRUN apt-get update && apt-get install -y build-essential libpq-dev && rm -rf /var/lib/apt/lists/*\nWORKDIR /app\nCOPY requirements.txt .\nRUN pip install --no-cache-dir -r requirements.txt\nCOPY . .\nENV TELEGRAM_BOT_TOKEN="${ptToken}"\nENV DATABASE_URL="${ptDbUrl}"\nENV API_HOST="0.0.0.0"\nENV API_PORT="${ptPort}"\nEXPOSE ${ptPort}\nCMD ["python", "main.py"]`;
                          } else if (selectedPtFile === ".env") {
                            text = `DATABASE_URL="${ptDbUrl}"\nTELEGRAM_BOT_TOKEN="${ptToken}"\nREQUIRED_CHANNEL_USERNAME="@vfootballwins"\nAPI_HOST="0.0.0.0"\nAPI_PORT="${ptPort}"\nGEMINI_API_KEY=""`;
                          } else if (selectedPtFile === "egg.json") {
                            text = `{\n  "meta": {\n    "version": "PTDL_EGGS_v1",\n    "update_url": null\n  },\n  "exported_at": "2026-07-22T12:00:00Z",\n  "name": "VFootball Wins Python Egg",\n  "author": "blessedsuccess738@gmail.com",\n  "description": "Custom high-speed egg to host the VFootball Wins Telegram Bot and FastAPI platform on Pterodactyl Panel.",\n  "features": null,\n  "docker_images": {\n    "ghcr.io/parkervcp/yolks:python_3.11": "ghcr.io/parkervcp/yolks:python_3.11"\n  },\n  "startup": "python main.py",\n  "config": {\n    "files": "{}",\n    "startup": "{\\n    \\\"done\\\": \\\"Bot Polling loop started successfully.\\\"\\n}",\n    "logs": "{}",\n    "stop": "^C"\n  }\n}`;
                          }
                          copyToClipboard(text);
                        }}
                        className="bg-indigo-600 hover:bg-indigo-500 text-white px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all"
                      >
                        {copiedFile ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                            <span>Copied!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Copy Config</span>
                          </>
                        )}
                      </button>
                    </div>

                    {/* Source Code Renderer */}
                    <div className="flex-1 p-5 overflow-auto max-h-[360px] bg-slate-950">
                      <pre className="text-xs font-mono text-slate-300 leading-relaxed whitespace-pre font-medium">
                        <code>
                          {selectedPtFile === "start.sh" && (
`#!/bin/bash
# Auto-generated Startup Script for Pterodactyl Panel
echo "🤖 Bootstrapping VFootball Wins Telegram Bot & API..."

# 1. Create Python Virtual Environment if it does not exist
if [ ! -d "venv" ]; then
    echo "📦 Creating virtual environment..."
    python3 -m venv venv
fi

# 2. Activate Virtual Environment
source venv/bin/activate

# 3. Install packages in requirements.txt
echo "📥 Checking and installing pip requirements..."
pip install --upgrade pip
pip install -r requirements.txt

# 4. Set environment variables
export TELEGRAM_BOT_TOKEN="${ptToken}"
export DATABASE_URL="${ptDbUrl}"
export API_HOST="0.0.0.0"
export API_PORT="${ptPort}"

# 5. Execute python server
echo "🚀 Booting FastAPI dashboard & Polling Telegram engine..."
python3 main.py`
                          )}

                          {selectedPtFile === "Dockerfile" && (
`# Premium Dockerfile for Pterodactyl Custom Bot Nest
FROM python:3.11-slim

# Install system dependencies for cryptography & database
RUN apt-get update && apt-get install -y \\
    build-essential \\
    libpq-dev \\
    && rm -rf /var/lib/apt/lists/*

# Establish working directory
WORKDIR /app

# Copy requirement files and install
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy all platform source modules
COPY . .

# Set persistent environments
ENV TELEGRAM_BOT_TOKEN="${ptToken}"
ENV DATABASE_URL="${ptDbUrl}"
ENV API_HOST="0.0.0.0"
ENV API_PORT="${ptPort}"

# Expose server endpoint
EXPOSE ${ptPort}

# Run multi-threaded service launcher
CMD ["python", "main.py"]`
                          )}

                          {selectedPtFile === ".env" && (
`# Database Credentials
DATABASE_URL="${ptDbUrl}"

# Telegram Bot Parameters
TELEGRAM_BOT_TOKEN="${ptToken}"
REQUIRED_CHANNEL_USERNAME="@vfootballwins"

# Application Settings
API_HOST="0.0.0.0"
API_PORT="${ptPort}"
GEMINI_API_KEY=""`
                          )}

                          {selectedPtFile === "egg.json" && (
`{
  "meta": {
    "version": "PTDL_EGGS_v1",
    "update_url": null
  },
  "exported_at": "2026-07-22T12:00:00Z",
  "name": "VFootball Wins Python Egg",
  "author": "blessedsuccess738@gmail.com",
  "description": "Custom high-speed egg to host the VFootball Wins Telegram Bot and FastAPI platform on Pterodactyl Panel.",
  "features": null,
  "docker_images": {
    "ghcr.io/parkervcp/yolks:python_3.11": "ghcr.io/parkervcp/yolks:python_3.11"
  },
  "startup": "python main.py",
  "config": {
    "files": "{}",
    "startup": "{\\n    \\\"done\\\": \\\"Bot Polling loop started successfully.\\\"\\n}",
    "logs": "{}",
    "stop": "^C"
  }
}`
                          )}
                        </code>
                      </pre>
                    </div>
                  </div>

                  {/* Interactive Guide steps */}
                  <div className="bg-white p-6 rounded-2xl border border-slate-100 flex flex-col gap-4">
                    <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                      <span>📖</span> PTERODACTYL & KATABUMP HOSTING WORKFLOW GUIDE
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-slate-600 leading-relaxed">
                      <div className="p-3 bg-slate-50/70 rounded-xl border border-slate-100 flex gap-2.5">
                        <span className="font-bold text-indigo-600">1.</span>
                        <div>
                          <strong className="text-slate-800">Choose Egg / Docker</strong>
                          <p className="text-[11px] text-slate-500 mt-0.5">In Pterodactyl, select a standard <strong>Python Yolk</strong> (Python 3.11+) or import the provided <code>egg.json</code> custom nest egg template.</p>
                        </div>
                      </div>

                      <div className="p-3 bg-slate-50/70 rounded-xl border border-slate-100 flex gap-2.5">
                        <span className="font-bold text-indigo-600">2.</span>
                        <div>
                          <strong className="text-slate-800">Upload Bot Files</strong>
                          <p className="text-[11px] text-slate-500 mt-0.5">Pack the <code>/vfootball-wins</code> folder into a ZIP, upload it directly via the Pterodactyl File Manager tab, and extract it.</p>
                        </div>
                      </div>

                      <div className="p-3 bg-slate-50/70 rounded-xl border border-slate-100 flex gap-2.5">
                        <span className="font-bold text-indigo-600">3.</span>
                        <div>
                          <strong className="text-slate-800">Setup Environment Variables</strong>
                          <p className="text-[11px] text-slate-500 mt-0.5">Define <code>TELEGRAM_BOT_TOKEN</code>, <code>DATABASE_URL</code>, and <code>API_PORT</code> in the panel's "Variables" tab or save the generated <code>.env</code> file directly.</p>
                        </div>
                      </div>

                      <div className="p-3 bg-slate-50/70 rounded-xl border border-slate-100 flex gap-2.5">
                        <span className="font-bold text-indigo-600">4.</span>
                        <div>
                          <strong className="text-slate-800">Define Startup & Run</strong>
                          <p className="text-[11px] text-slate-500 mt-0.5">Configure the panel startup command to <code>bash start.sh</code> or <code>python main.py</code>. Click "Start" and watch your dual services boot!</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        )}
      </main>
    </div>
  );
}
