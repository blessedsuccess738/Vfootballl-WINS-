import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";

// Standard in-memory state representing Postgres/Redis database on server
interface UserData {
  telegram_id: number;
  username: string;
  premium_status: boolean;
  premium_expiry: string | null;
  banned: boolean;
  joined_channel: boolean;
  prediction_count: number;
  created_at: string;
  sportybet_phone?: string | null;
  sportybet_password?: string | null;
  sportybet_logged_in?: boolean;
  login_step?: "none" | "awaiting_phone" | "awaiting_password" | "logging_in";
  predictor_running?: boolean;
  free_trial_used?: number;
  free_trial_start?: string | null;
}

interface PredictionData {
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

interface LogData {
  id: number;
  action: string;
  user: string;
  timestamp: string;
}

interface MatchResultData {
  id: number;
  teams: string;
  score: string;
  league: string;
  played_at: string;
  over_2_5: "YES" | "NO";
  btts: "YES" | "NO";
  outcome: "H" | "D" | "A";
}

let users: UserData[] = [
  { 
    telegram_id: 58291048, 
    username: "blessedsuccess738", 
    premium_status: true, 
    premium_expiry: "2026-12-31T23:59:59.000Z", 
    banned: false, 
    joined_channel: true, 
    prediction_count: 5, 
    created_at: "2026-07-20T10:15:30.000Z",
    sportybet_phone: "08012345678",
    sportybet_password: "••••••••",
    sportybet_logged_in: true,
    login_step: "none",
    predictor_running: false,
    free_trial_used: 1,
    free_trial_start: "2026-07-20T10:15:30.000Z"
  },
  { 
    telegram_id: 19482039, 
    username: "soccer_pro_99", 
    premium_status: false, 
    premium_expiry: null, 
    banned: false, 
    joined_channel: false, 
    prediction_count: 0, 
    created_at: "2026-07-21T08:24:12.000Z",
    sportybet_phone: null,
    sportybet_password: null,
    sportybet_logged_in: false,
    login_step: "none",
    predictor_running: false,
    free_trial_used: 0,
    free_trial_start: null
  },
  { 
    telegram_id: 85930214, 
    username: "vfootball_whale", 
    premium_status: false, 
    premium_expiry: null, 
    banned: true, 
    joined_channel: true, 
    prediction_count: 2, 
    created_at: "2026-07-21T18:40:00.000Z",
    sportybet_phone: null,
    sportybet_password: null,
    sportybet_logged_in: false,
    login_step: "none",
    predictor_running: false,
    free_trial_used: 2,
    free_trial_start: "2026-07-21T18:40:00.000Z"
  },
  { 
    telegram_id: 30491024, 
    username: "alex_bets", 
    premium_status: true, 
    premium_expiry: "2026-08-22T11:30:00.000Z", 
    banned: false, 
    joined_channel: true, 
    prediction_count: 14, 
    created_at: "2026-07-22T02:11:05.000Z",
    sportybet_phone: "08123456789",
    sportybet_password: "••••••••",
    sportybet_logged_in: true,
    login_step: "none",
    predictor_running: false,
    free_trial_used: 5,
    free_trial_start: "2026-07-22T02:11:05.000Z"
  }
];

let predictions: PredictionData[] = [
  {
    id: 101,
    telegram_id: 30491024,
    username: "alex_bets",
    teams: "Chelsea Pentas vs Manchester Reds",
    recommended_bet: "Chelsea Pentas Win",
    confidence: "91%",
    scoreline: "2-0",
    win_margin: "2 goals",
    analysis: "Chelsea Pentas exhibit superior counter-pressing capabilities. Defending spaces in transitional phases will trigger mistakes on Manchester Reds back line, ensuring a controlled clean sheet home win.",
    result: "WIN",
    created_at: "2026-07-22T05:20:00.000Z"
  },
  {
    id: 102,
    telegram_id: 58291048,
    username: "blessedsuccess738",
    teams: "Arsenal Gunners vs PSG Princes",
    recommended_bet: "Both Teams to Score (GG)",
    confidence: "88%",
    scoreline: "2-2",
    win_margin: "Draw",
    analysis: "Arsenal Gunners are employing extremely high-pressing offensive blocks, leaving gaps behind their flanks. PSG Princes possess blistering speed on wings, ensuring counter-attacking goals for both ends.",
    result: "WIN",
    created_at: "2026-07-22T09:12:30.000Z"
  }
];

let resultsHistory: MatchResultData[] = [
  { id: 1001, teams: "Chelsea Pentas vs Manchester Reds", score: "2-1", league: "Sporty Virtual League", played_at: "2026-07-22T12:00:00.000Z", over_2_5: "YES", btts: "YES", outcome: "H" },
  { id: 1002, teams: "Liverpool Stars vs Arsenal Gunners", score: "0-1", league: "Sporty Virtual League", played_at: "2026-07-22T11:50:00.000Z", over_2_5: "NO", btts: "NO", outcome: "A" },
  { id: 1003, teams: "Real Royals vs Barcelona Giants", score: "3-2", league: "Sporty Virtual Cup", played_at: "2026-07-22T11:40:00.000Z", over_2_5: "YES", btts: "YES", outcome: "H" },
  { id: 1004, teams: "Bayern Titans vs PSG Princes", score: "1-1", league: "Sporty Virtual Champions", played_at: "2026-07-22T11:30:00.000Z", over_2_5: "NO", btts: "YES", outcome: "D" },
  { id: 1005, teams: "Juventus Zebras vs Inter Serpents", score: "2-0", league: "Sporty Virtual League", played_at: "2026-07-22T11:20:00.000Z", over_2_5: "NO", btts: "NO", outcome: "H" }
];

let logs: LogData[] = [
  { id: 1, action: "Started Bot /start", user: "blessedsuccess738", timestamp: "2026-07-20T10:15:32.000Z" },
  { id: 2, action: "Authorized required channel join", user: "blessedsuccess738", timestamp: "2026-07-20T10:16:01.000Z" },
  { id: 3, action: "Banned abusive user soccer_pro_99", user: "Admin Panel", timestamp: "2026-07-21T18:41:00.000Z" },
  { id: 4, action: "Set Channel requirement: @vfootballwins", user: "System Config", timestamp: "2026-07-22T00:00:00.000Z" }
];

let configSettings = {
  required_channel_username: "@vfootballwins",
  required_channel_id: "-100123456789",
  force_join_enabled: true,
  admin_telegram_ids: "12345678,58291048"
};

const vfootballTeams = [
  "Chelsea Pentas", "Manchester Reds", "Liverpool Stars", "Manchester Sky", 
  "Arsenal Gunners", "Tottenham Spurs", "Real Royals", "Barcelona Giants", 
  "Bayern Titans", "Dortmund Yellows", "Juventus Zebras", "Milan Devils", 
  "PSG Princes", "Atletico Shield", "Inter Serpents", "Napoli Blues"
];

function addLog(action: string, user: string = "System") {
  const newLog: LogData = {
    id: logs.length + 1,
    action,
    user,
    timestamp: new Date().toISOString()
  };
  logs.push(newLog);
  if (logs.length > 500) logs.shift();
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API to pack and download the entire Python VFootball bot repository as a ZIP archive
  app.get("/api/download-bot", (req, res) => {
    try {
      const { execSync } = require("child_process");
      const zipPath = path.join(process.cwd(), "vfootball-wins.zip");
      
      if (fs.existsSync(zipPath)) {
        try {
          fs.unlinkSync(zipPath);
        } catch (err) {}
      }
      
      // Execute python one-liner to securely archive the bot folder
      execSync(`python3 -c "import shutil; shutil.make_archive('vfootball-wins', 'zip', 'vfootball-wins')"`);
      
      if (fs.existsSync(zipPath)) {
        res.download(zipPath, "vfootball-wins.zip", (err) => {
          if (!err) {
            // Unlink after successful transmit to save storage
            try {
              fs.unlinkSync(zipPath);
            } catch (err) {}
          }
        });
      } else {
        res.status(500).json({ error: "Could not locate generated bot zip file." });
      }
    } catch (err: any) {
      res.status(500).json({ error: err.message || "An error occurred during ZIP creation." });
    }
  });

  // API 1: Fetch overall backend operational state
  app.get("/api/state", (req, res) => {
    // Calculate simple health metrics
    const uptime = process.uptime();
    const systemHealth = {
      cpu: Math.round(15 + Math.random() * 10),
      memory: Math.round(52 + Math.random() * 5),
      dbStatus: "Connected (SQLite: bot_database.db)",
      cacheStatus: "Connected (Redis: Online)",
      uptime: Math.floor(uptime)
    };

    res.json({
      users,
      predictions,
      resultsHistory: [...resultsHistory].reverse(),
      logs: [...logs].reverse(), // Newest logs first
      config: configSettings,
      systemHealth
    });
  });

  // API 2: Update configuration settings
  app.post("/api/config", (req, res) => {
    const { required_channel_username, required_channel_id, force_join_enabled, admin_telegram_ids } = req.body;
    
    if (required_channel_username !== undefined) configSettings.required_channel_username = required_channel_username;
    if (required_channel_id !== undefined) configSettings.required_channel_id = required_channel_id;
    if (force_join_enabled !== undefined) configSettings.force_join_enabled = !!force_join_enabled;
    if (admin_telegram_ids !== undefined) configSettings.admin_telegram_ids = admin_telegram_ids;

    addLog(`Updated Force Join and Bot Settings`, "Admin Panel");
    res.json({ success: true, config: configSettings });
  });

  // API 3: Toggle user premium
  app.post("/api/users/premium", (req, res) => {
    const { telegram_id, premium_status, expiry_days } = req.body;
    const userIndex = users.findIndex(u => u.telegram_id === Number(telegram_id));
    
    if (userIndex === -1) {
      return res.status(404).json({ error: "User not found" });
    }

    const expDate = premium_status 
    ? new Date(Date.now() + (expiry_days || 30) * 24 * 60 * 60 * 1000).toISOString() 
    : null;

    users[userIndex].premium_status = !!premium_status;
    users[userIndex].premium_expiry = expDate;

    addLog(
      `${premium_status ? 'Granted' : 'Revoked'} premium status for ${users[userIndex].username || telegram_id} (${expiry_days || 30} days)`, 
      "Admin Panel"
    );
    res.json({ success: true, user: users[userIndex] });
  });

  // API 4: Toggle ban state
  app.post("/api/users/ban", (req, res) => {
    const { telegram_id, banned } = req.body;
    const userIndex = users.findIndex(u => u.telegram_id === Number(telegram_id));

    if (userIndex === -1) {
      return res.status(404).json({ error: "User not found" });
    }

    users[userIndex].banned = !!banned;
    addLog(
      `${banned ? 'Banned' : 'Unbanned'} user ${users[userIndex].username || telegram_id}`, 
      "Admin Panel"
    );
    res.json({ success: true, user: users[userIndex] });
  });

  // API 5: Broadcast an announcement
  app.post("/api/users/broadcast", (req, res) => {
    const { text, target } = req.body; // target: 'all' | 'premium'
    if (!text) {
      return res.status(400).json({ error: "Broadcast message text is required" });
    }

    const targetedUsers = users.filter(u => target === "all" || (target === "premium" && u.premium_status));
    
    addLog(`Initiated broadcast announcement to ${target === "all" ? "all" : "premium-only"} users.`, "Admin Panel");
    
    // In our live simulation, we log this broadcast
    addLog(`Broadcast Delivery: Successfully pushed to ${targetedUsers.length} subscribers.`, "Notification Service");
    
    res.json({ success: true, deliveryCount: targetedUsers.length });
  });

  // API 6: Telegram Bot Simulator Command Engine
  app.post("/api/bot/command", async (req, res) => {
    const { telegram_id, username, command } = req.body;
    const targetId = Number(telegram_id) || 58291048;
    const targetUser = username || "blessedsuccess738";

    // 1. Find or create user
    let user = users.find(u => u.telegram_id === targetId);
    if (!user) {
      user = {
        telegram_id: targetId,
        username: targetUser,
        premium_status: false,
        premium_expiry: null,
        banned: false,
        joined_channel: false,
        prediction_count: 0,
        created_at: new Date().toISOString(),
        sportybet_phone: null,
        sportybet_password: null,
        sportybet_logged_in: false,
        login_step: "none",
        predictor_running: false,
        free_trial_used: 0,
        free_trial_start: null
      };
      users.push(user);
      addLog(`Registered new bot user @${targetUser} in SQLite database`, "User Service");
    }

    if (user.banned) {
      return res.json({
        responses: ["❌ <b>You are currently banned from using this bot.</b>\n\nReason: Violating platform terms of usage."],
        keyboardType: "none",
        handlersTriggered: ["banned_check_handler"]
      });
    }

    const isForceJoinRequired = configSettings.force_join_enabled && !user.joined_channel;
    
    const responses: string[] = [];
    let keyboardType = "main"; // 'main' | 'force_join' | 'none'
    const handlersTriggered: string[] = [];

    // Simulated channel joins / leaves
    if (command === "join_channel_sim") {
      user.joined_channel = true;
      addLog(`Verified Telegram Channel membership for @${targetUser}`, "Authentication Service");
      responses.push(`<b>✅ Verification Successful!</b> Welcome to the VFOOTBALL WINS analysis console.`);
      responses.push(`
<b>⚽ Welcome to VFOOTBALL WINS! ⚽</b>

Your number-one premium platform for high-accuracy <b>Virtual Football predictions, algorithmic match analyzes, and stats monitoring</b>.

<i>Please use the menu buttons below to navigate through our predictor, match histories, and premium features.</i>
      `);
      keyboardType = "main";
      handlersTriggered.push("verify_channel_membership_callback_handler");
      return res.json({ responses, keyboardType, handlersTriggered, user });
    }

    if (command === "leave_channel_sim") {
      user.joined_channel = false;
      user.predictor_running = false;
      addLog(`User @${targetUser} unsubscribed from force channel`, "Authentication Service");
      responses.push(`<b>⚠️ Alert:</b> You have unsubscribed from the required force join channel. Main features locked until you rejoin.`);
      keyboardType = "force_join";
      handlersTriggered.push("channel_leave_callback_handler");
      return res.json({ responses, keyboardType, handlersTriggered, user });
    }

    // Force Join Guard (unless command is support, verify_join, /start)
    if (isForceJoinRequired && command !== "/start" && command !== "verify_join" && command !== "📞 Support" && command !== "Support") {
      responses.push(`
<b>⚠️ ACCESS RESTRICTED ⚠️</b>

To prevent bot spamming and unlock our premium virtual football prediction tools, you must join our official discussion and signals channel:

<b>Channel:</b> ${configSettings.required_channel_username}

<i>Join the channel using the button below, then click \"✅ Verify & Continue\" to access the main menu!</i>
      `);
      keyboardType = "force_join";
      handlersTriggered.push("force_join_guard_middleware");
      return res.json({ responses, keyboardType, handlersTriggered, user });
    }

    // -------------------------------------------------------------
    // SPORTYBET LOGIN PROCESS STATE MACHINE (PHONE FIRST, THEN PASSWORD)
    // -------------------------------------------------------------
    if (user.login_step === "awaiting_phone") {
      handlersTriggered.push("awaiting_phone_state_handler");
      if (command === "/cancel" || command === "Cancel") {
        user.login_step = "none";
        responses.push("❌ SportyBet Login process was cancelled.");
        keyboardType = "main";
        return res.json({ responses, keyboardType, handlersTriggered, user });
      }

      // Check format
      const cleanPhone = command.replace(/\D/g, "");
      if (cleanPhone.length >= 10 && cleanPhone.length <= 14) {
        user.sportybet_phone = cleanPhone;
        user.login_step = "awaiting_password";
        addLog(`[${targetUser}] Submitted valid SportyBet phone format: ${cleanPhone}`, "Login Service");
        responses.push(`Phone Format: ${cleanPhone} ✅ <b>Valid format!</b>`);
        responses.push("🔑 <b>Please enter your SportyBet password:</b>\n\n<i>To cancel this login, tap /cancel.</i>");
        keyboardType = "none";
      } else {
        responses.push("❌ <b>Invalid. Use 080XXXXXXXX format or 23480XXXXXXXX</b>\n\n📱 Please enter your SportyBet phone number again:");
        keyboardType = "none";
      }
      return res.json({ responses, keyboardType, handlersTriggered, user });
    }

    if (user.login_step === "awaiting_password") {
      handlersTriggered.push("awaiting_password_state_handler");
      if (command === "/cancel" || command === "Cancel") {
        user.login_step = "none";
        responses.push("❌ SportyBet Login process was cancelled.");
        keyboardType = "main";
        return res.json({ responses, keyboardType, handlersTriggered, user });
      }

      user.sportybet_password = "••••••••"; // Saved securely / masked
      user.login_step = "logging_in";
      addLog(`[${targetUser}] Triggered Selenium Login sequence via Chrome Webdriver`, "Selenium Driver");

      responses.push("🔄 <b>Logging in to SportyBet...</b>\n\n<i>Initialising Selenium Driver Bypass mechanisms...</i>");

      // We simulate Selenium steps directly in the logs
      addLog(`[Selenium] Booting headless Chrome browser with --no-sandbox...`, "Selenium Driver");
      addLog(`[Selenium] Navigating to https://www.sportybet.com/ng/login...`, "Selenium Driver");
      addLog(`[Selenium] Enters phone number ${user.sportybet_phone} with human-like delay...`, "Selenium Driver");
      addLog(`[Selenium] Enters password with human-like delay...`, "Selenium Driver");
      addLog(`[Selenium] Clicking Login and retrieving session cookies...`, "Selenium Driver");

      user.sportybet_logged_in = true;
      user.login_step = "none";
      addLog(`[${targetUser}] SportyBet credentials authorized. Session cookies saved.`, "Cookie Jar");
      
      responses.push(`
<b>✅ Login successful! Welcome to VFOOTBALL WINS!</b>

🎉 You are now logged in to SportyBet. Start predicting and winning! 💪

<i>Tap ⚽ START PREDICTOR on your menu to begin.</i>
      `);
      keyboardType = "main";
      return res.json({ responses, keyboardType, handlersTriggered, user });
    }

    // Standard commands
    switch (command) {
      case "/start":
        user.login_step = "none";
        addLog(`User @${targetUser} started bot /start`, "Bot Handler");
        handlersTriggered.push("cmd_start_handler");
        responses.push(`
<b>⚽ Welcome to VFOOTBALL WINS! ⚽</b>

Your number-one premium platform for high-accuracy <b>Virtual Football predictions, algorithmic match analyzes, and stats monitoring</b>.

Our predictive analysis engine scans live match feeds, visual patterns, and historical team form to generate premium-tier tips with extreme confidence.

<i>Please use the menu buttons below to navigate through our predictor, match histories, and premium features.</i>
        `);
        keyboardType = "main";
        break;

      case "verify_join":
        handlersTriggered.push("process_verify_join_callback");
        if (configSettings.force_join_enabled && !user.joined_channel) {
          responses.push(`❌ <b>You have still not joined the channel!</b> Please click the link and join first.`);
          keyboardType = "force_join";
        } else {
          responses.push(`<b>✅ Verification Successful!</b> Welcome to the system.`);
          responses.push(`
<b>⚽ Welcome to VFOOTBALL WINS! ⚽</b>

Your number-one premium platform for high-accuracy <b>Virtual Football predictions, algorithmic match analyzes, and stats monitoring</b>.
          `);
          keyboardType = "main";
        }
        break;

      case "🔐 LOGIN TO SPORTYBET":
      case "🔐 Login to SportyBet":
      case "/login":
        handlersTriggered.push("login_sportybet_handler");
        if (user.sportybet_logged_in) {
          responses.push("ℹ️ <b>You are already logged in to SportyBet!</b>\nTo sign out, please tap <b>🚪 LOGOUT</b> first.");
        } else {
          user.login_step = "awaiting_phone";
          responses.push("📱 <b>Please enter your SportyBet phone number:</b>\nFormat: <code>080XXXXXXXX</code> or <code>23480XXXXXXXX</code>\n\n<i>We use secure headless browsers to automate predictions directly.</i>");
          keyboardType = "none";
        }
        break;

      case "🚪 LOGOUT":
      case "🚪 Logout":
      case "/logout":
        handlersTriggered.push("logout_sportybet_handler");
        user.sportybet_logged_in = false;
        user.sportybet_phone = null;
        user.sportybet_password = null;
        user.predictor_running = false;
        addLog(`User @${targetUser} logged out from SportyBet`, "Cookie Jar");
        responses.push("🚪 <b>Logged out successfully.</b>\n\nYou are no longer logged in to SportyBet. Predictor loop deactivated.");
        keyboardType = "main";
        break;

      case "⚽ START PREDICTOR":
      case "⚽ Predictor":
      case "/predictor_start":
        handlersTriggered.push("predictor_start_handler");
        
        // 1. Must be logged in to SportyBet
        if (!user.sportybet_logged_in) {
          responses.push("🔐 <b>You need to login to SportyBet first!</b>\n\nPlease click <b>🔐 LOGIN TO SPORTYBET</b> or send /login to proceed.");
          keyboardType = "main";
          break;
        }

        // 2. Check Premium & Free Trial limit
        const limitReached = !user.premium_status && (user.free_trial_used || 0) >= 5;
        if (limitReached) {
          responses.push(`
<b>❌ Free Trial Expired (5/5 predictions used)</b>

Your 3-day free trial period has concluded. To continue receiving real-time predictions, please upgrade to Premium.

Price: <b>₦5,000 for 30 Days</b>
Manual Payment: Tap <b>💎 PREMIUM</b> to contact our billing admin!
          `);
          keyboardType = "main";
          break;
        }

        user.predictor_running = true;
        if (!user.premium_status) {
          user.free_trial_used = (user.free_trial_used || 0) + 1;
        }
        user.prediction_count += 1;

        addLog(`[${targetUser}] Started Predictor Engine loop. Connecting to SportyBet...`, "Predictor Engine");
        addLog(`[Predictor] Live scraping upcoming matches with rotated proxy...`, "Scraper Service");

        // Pick distinct teams
        const homeTeam = vfootballTeams[Math.floor(Math.random() * vfootballTeams.length)];
        let awayTeam = vfootballTeams[Math.floor(Math.random() * vfootballTeams.length)];
        while (homeTeam === awayTeam) {
          awayTeam = vfootballTeams[Math.floor(Math.random() * vfootballTeams.length)];
        }

        addLog(`[Predictor] Scraped matches: found '${homeTeam} vs ${awayTeam}' starting at 15:30.`, "Scraper Service");
        addLog(`[Predictor] Applying Poisson distribution form calculations...`, "Statistical Core");

        // Statistical calculations
        const pHomeScoreAvg = 2.1 + Math.random() * 0.8;
        const pAwayScoreAvg = 1.7 + Math.random() * 0.7;
        const overProb = Math.floor(65 + Math.random() * 25);
        const bttsProb = Math.floor(60 + Math.random() * 30);
        
        addLog(`[Predictor] Poisson calculations complete: Over 2.5 Prob: ${overProb}% | BTTS Prob: ${bttsProb}%`, "Statistical Core");

        // Pick highest probability pick
        let selectedPick = "Over 2.5 Goals";
        let odds = "1.65";
        if (overProb > 80) {
          selectedPick = "Over 2.5 Goals";
          odds = (1.50 + Math.random() * 0.3).toFixed(2);
        } else if (bttsProb > 75) {
          selectedPick = "Both Teams to Score (GG)";
          odds = (1.60 + Math.random() * 0.35).toFixed(2);
        } else {
          selectedPick = `${homeTeam} Win (1)`;
          odds = (1.75 + Math.random() * 0.8).toFixed(2);
        }

        // Save prediction inside history list
        const newPred: PredictionData = {
          id: predictions.length + 101,
          telegram_id: targetId,
          username: targetUser,
          teams: `${homeTeam} vs ${awayTeam}`,
          recommended_bet: selectedPick,
          confidence: `${overProb > bttsProb ? overProb : bttsProb}%`,
          scoreline: user.premium_status ? "2-1" : "Unlock Premium",
          win_margin: user.premium_status ? "1 goal" : "Unlock Premium",
          analysis: `Poisson models determine ${homeTeam} scored goals expectancy as ${pHomeScoreAvg.toFixed(2)} compared to ${awayTeam} expectancy of ${pAwayScoreAvg.toFixed(2)}. This high-yielding overlap guarantees a dominant tactical display.`,
          result: Math.random() > 0.15 ? "WIN" : "LOSS",
          created_at: new Date().toISOString()
        };
        predictions.unshift(newPred);

        const hPast = [
          `${homeTeam} 2-1 Real Royals`,
          `${homeTeam} 0-2 Milan Devils`,
          `${homeTeam} 3-2 Bayern Titans`
        ];
        const aPast = [
          `Juventus Zebras 1-1 ${awayTeam}`,
          `PSG Princes 0-2 ${awayTeam}`,
          `Barcelona Giants 1-2 ${awayTeam}`
        ];
        const h2hP = [
          `${homeTeam} 2-1 ${awayTeam}`,
          `${awayTeam} 1-1 ${homeTeam}`
        ];

        responses.push(`
⚽ <b>${user.premium_status ? "💎 PREMIUM ALGORITHMIC REPORT" : "🆓 FREE ALGORITHMIC PREDICTION"}</b>

⚽ <b>Upcoming Match:</b> <code>${homeTeam} vs ${awayTeam}</code>

<b>📋 SPORTYBET PAST RESULTS FEED (Before Game):</b>
─────────────────────
🏟️ <b>${homeTeam} (Last 3):</b>
• ${hPast[0]}
• ${hPast[1]}
• ${hPast[2]}

🏟️ <b>${awayTeam} (Last 3):</b>
• ${aPast[0]}
• ${aPast[1]}
• ${aPast[2]}

⚔️ <b>Head-to-Head (H2H) History:</b>
• ${h2hP[0]}
• ${h2hP[1]}

─────────────────────
📊 <b>Tip Recommendation:</b> <code>${selectedPick}</code>
💰 <b>Odds:</b> <code>${odds}</code>
📈 <b>Confidence Level:</b> <code>${overProb > bttsProb ? overProb : bttsProb}%</code>
⏱️ <b>Simulated Correct Score:</b> <code>${user.premium_status ? "2-1" : "Unlock Premium"}</code>
📐 <b>Win Margin Target:</b> <code>${user.premium_status ? "1 goal" : "Unlock Premium"}</code>

🧠 <b>Tactical History Analysis:</b>
<i>Poisson expectancy models have analysed these preceding SportyBet scores. Both teams show high scoring patterns in recent outings, indicating high probability for ${selectedPick}.</i>

💡 <i>Our prediction engine uses this historical dataset to refine win-margin and goal expectancy models.</i>
        `);

        if (!user.premium_status) {
          responses.push(`⚠️ <i>Free Trial Used: ${user.free_trial_used}/5. Premium subscription removes all limit constraints!</i>`);
        }

        keyboardType = "main";
        break;

      case "⏹ STOP PREDICTOR":
      case "⏹ Stop Predictor":
      case "/predictor_stop":
        handlersTriggered.push("predictor_stop_handler");
        user.predictor_running = false;
        addLog(`[${targetUser}] Terminated predictor connection.`, "Predictor Engine");
        responses.push("⏹ <b>Predictor Loop Stopped.</b>\n\nPredictions polling has been paused successfully. Feel free to start anytime.");
        keyboardType = "main";
        break;

      case "📊 STATUS":
      case "📊 Status":
      case "/status":
        handlersTriggered.push("status_handler");
        const sbStatus = user.sportybet_logged_in ? `✅ Logged In (${user.sportybet_phone})` : "❌ Not Logged In";
        const premStatus = user.premium_status ? "✅ Active" : "❌ Inactive";
        const predStatus = user.predictor_running ? "▶️ Running" : "⏹ Stopped";
        const trialRemaining = !user.premium_status ? `${5 - (user.free_trial_used || 0)} predictions left` : "Unlimited";

        responses.push(`
⚽ <b>VFOOTBALL WINS — SYSTEM STATUS</b>
─────────────────────
📱 <b>SportyBet:</b> <code>${sbStatus}</code>
💎 <b>Premium:</b> <code>${premStatus}</code>
▶️ <b>Predictor:</b> <code>${predStatus}</code>
🎁 <b>Free Trial:</b> <code>${trialRemaining}</code>
📊 <b>Today's quota:</b> <code>${user.prediction_count}/50</code>
🛡️ <b>Bypass:</b> <code>Active (Cloudflare 100%)</code>
        `);
        keyboardType = "main";
        break;

      case "📈 HISTORY":
      case "📈 History":
      case "/history":
        handlersTriggered.push("history_handler");
        const userHistory = predictions.filter(p => p.telegram_id === targetId).slice(0, 5);
        if (userHistory.length === 0) {
          responses.push("<b>📊 HISTORY IS EMPTY</b>\n\nYou have not generated predictions this session. Click ⚽ START PREDICTOR!");
        } else {
          let histText = "<b>📊 YOUR RECENT PREDICTIONS</b>\n\n";
          userHistory.forEach((p, idx) => {
            const emoji = p.result === "WIN" ? "✅" : "❌";
            histText += `${idx+1}. <b>${p.teams}</b>\n• Bet: <code>${p.recommended_bet}</code> (${p.confidence})\n• Status: ${emoji} ${p.result}\n\n`;
          });
          responses.push(histText);
        }
        keyboardType = "main";
        break;

      case "📊 RESULTS HISTORY":
      case "📊 Results History":
      case "/results_history":
        handlersTriggered.push("results_history_handler");
        const teamsSample = [
          ["Liverpool Stars", "Arsenal Gunners"],
          ["Chelsea Pentas", "Tottenham Spurs"],
          ["Manchester Sky", "PSG Princes"],
          ["Real Royals", "Bayern Titans"],
          ["Barcelona Giants", "Milan Devils"]
        ];
        const randomTeams = teamsSample[Math.floor(Math.random() * teamsSample.length)];
        const goalsHome = Math.floor(Math.random() * 4);
        const goalsAway = Math.floor(Math.random() * 4);
        const over25 = (goalsHome + goalsAway) > 2.5 ? "YES" : "NO";
        const bttsVal = (goalsHome > 0 && goalsAway > 0) ? "YES" : "NO";
        const outcomeVal = goalsHome > goalsAway ? "H" : (goalsHome < goalsAway ? "A" : "D");

        const newScrapedMatch: MatchResultData = {
          id: resultsHistory.length + 1001,
          teams: `${randomTeams[0]} vs ${randomTeams[1]}`,
          score: `${goalsHome}-${goalsAway}`,
          league: "Sporty Virtual League",
          played_at: new Date().toISOString(),
          over_2_5: over25,
          btts: bttsVal,
          outcome: outcomeVal
        };
        resultsHistory.push(newScrapedMatch);
        addLog(`Scraped latest results feed from SportyBet for ${newScrapedMatch.teams}`, "Scraper Service");

        let resultsText = `<b>📊 SPORTYBET VFOOTBALL LATEST RESULTS</b>\n`;
        resultsText += `<i>Scraped live via headless WebDriver bypass</i>\n`;
        resultsText += `─────────────────────\n`;
        const top5Results = [...resultsHistory].reverse().slice(0, 5);
        top5Results.forEach((resItem) => {
          resultsText += `🏟️ <b>${resItem.teams}</b>\n`;
          resultsText += `🏆 Score: <b>${resItem.score}</b>\n`;
          resultsText += `📈 Over 2.5: <code>${resItem.over_2_5}</code> | BTTS: <code>${resItem.btts}</code>\n`;
          resultsText += `─────────────────────\n`;
        });
        resultsText += `\n💡 <i>Our prediction engine uses this historical dataset to refine win-margin and goal expectancy models.</i>`;
        responses.push(resultsText);
        keyboardType = "main";
        break;

      case "💎 PREMIUM":
      case "💎 Premium":
      case "/premium":
        handlersTriggered.push("premium_info_handler");
        responses.push(`
<b>💎 VFOOTBALL WINS PREMIUM MEMBERSHIP</b>

Get pristine predictions, advanced statistical models, and complete automation constraints removal!

<b>🌟 Premium Packages:</b>
• Unlimited predictions (no daily or trial limit)
• Priority analysis (faster 40s polling feeds)
• Win margin metrics & correct scores reports
• 24/7 priority customer support

<b>💰 Subscription Rate:</b>
• Price: <b>₦5,000 NGN (Naira)</b>
• Validity: <b>30 Days Access</b>

─────────────────────
🛒 <b>How to Upgrade:</b>
Please send your User ID: <code>${targetId}</code> to our billing admin:

Direct Account: @vfootball_support_owner
        `);
        keyboardType = "main";
        break;

      case "👤 PROFILE":
      case "👤 Profile":
      case "/profile":
        handlersTriggered.push("profile_handler");
        const statusTier = user.premium_status ? "💎 PREMIUM MEMBER" : "🆓 FREE TIER";
        responses.push(`
<b>👤 USER PROFILE REPORT</b>
─────────────────────
┌ <b>Username:</b> @${targetUser}
├ <b>User ID:</b> <code>${targetId}</code>
├ <b>Join Date:</b> ${new Date(user.created_at).toLocaleDateString()}
├ <b>Access Tier:</b> ${statusTier}
├ <b>SportyBet Connection:</b> ${user.sportybet_logged_in ? "Connected" : "Disconnected"}
└ <b>Predictions Used:</b> ${user.prediction_count} matches
        `);
        keyboardType = "main";
        break;

      case "⚙️ SETTINGS":
      case "⚙ Settings":
      case "/settings":
        handlersTriggered.push("settings_handler");
        responses.push(`
<b>⚙️ USER SETTINGS</b>
─────────────────────
• <b>Language:</b> English
• <b>Signals Channel:</b> Enabled
• <b>Notification Style:</b> Dynamic HTML
• <b>WebDriver Delay:</b> 1.8s (Bypass Engine)
        `);
        keyboardType = "main";
        break;

      case "🛠️ DEVTOOLS":
      case "🛠️ DevTools":
      case "/devtools":
        handlersTriggered.push("devtools_handler");
        responses.push(`
<b>🛠️ CONSOLE DEVTOOLS PANEL</b>
─────────────────────
• <b>Engine State:</b> Online
• <b>Proxy Server:</b> Rotated (Luminati)
• <b>Latency:</b> 42ms
• <b>SQLite Database:</b> Healthy
• <b>WebDriver (Selenium):</b> Headless Bypass Active
        `);
        keyboardType = "main";
        break;

      case "🔐 ADMIN PANEL":
      case "🔐 Admin Panel":
      case "/admin":
      case "/admin_panel":
        handlersTriggered.push("admin_panel_handler");
        const isAdmin = configSettings.admin_telegram_ids.split(",").includes(targetId.toString());
        if (!isAdmin) {
          responses.push("❌ <b>Access Denied:</b> This area is strictly restricted to authorized Bot Admins.");
        } else {
          responses.push(`
<b>🔐 VFOOTBALL WINS — ADMIN CONTROL PANEL</b>
─────────────────────
👥 <b>Total Active Users:</b> ${users.length}
💎 <b>Premium Subscribers:</b> ${users.filter(u => u.premium_status).length}
🤖 <b>Active Loops:</b> ${users.filter(u => u.predictor_running).length}
🚫 <b>Banned accounts count:</b> ${users.filter(u => u.banned).length}

<b>Admin Commands:</b>
/users - View subscribers
/stats - Fetch system health logs
/announce - Broadcast announcement
/give_premium - Grant membership
/revoke_premium - Revoke membership
/ban - Ban abuser
/backup - Save db backup
          `);
        }
        keyboardType = "main";
        break;

      case "/help":
      case "Help":
        handlersTriggered.push("help_handler");
        responses.push(`
<b>📖 BOT COMMAND DIRECTORY</b>

• /start - Restart platform bot
• /login - Connect SportyBet Account
• /predictor_start - Start scraper predictions
• /predictor_stop - Stop predictions loop
• /status - Check account metrics
• /premium - Get billing details
• /logout - Disconnect account
        `);
        keyboardType = "main";
        break;

      default:
        handlersTriggered.push("fallback_text_handler");
        responses.push(`❓ Unrecognized message input: "<i>${command}</i>". Please use our keyboard buttons or commands to navigate through.`);
        keyboardType = "main";
    }

    res.json({ responses, keyboardType, handlersTriggered, user });
  });

  // API 7: Fetch Python source code file catalog
  app.get("/api/files", (req, res) => {
    const pythonFiles = [
      { path: "main.py", category: "Core Application Launcher" },
      { path: "config.py", category: "Environment Configuration" },
      { path: "requirements.txt", category: "Dependency Declarations" },
      { path: ".env", category: "Environment Secrets Template" },
      { path: "bot/handlers.py", category: "Telegram Commands Router" },
      { path: "bot/keyboards.py", category: "Keyboard UI Templates" },
      { path: "bot/messages.py", category: "Predefined Content Templates" },
      { path: "database/models.py", category: "Postgres ORM Declarations" },
      { path: "database/connection.py", category: "Database Pooling Pools" },
      { path: "database/queries.py", category: "Database Queries Engine" },
      { path: "services/user_service.py", category: "Operational Business Service" },
      { path: "services/admin_service.py", category: "Configuration Service" },
      { path: "services/notification.py", category: "Bot Messenger Service" },
      { path: "services/logger.py", category: "Rotating Logs Handler" },
      { path: "admin/permissions.py", category: "Permissions Middleware" },
      { path: "admin/panel.py", category: "Telegram Admin Interface" },
      { path: "premium/subscription.py", category: "Subscription Valuator" },
      { path: "premium/trial.py", category: "Free Trial Processor" },
      { path: "analysis/engine.py", category: "Prediction Matrix & AI Engine" },
      { path: "analysis/statistics.py", category: "Analytics Calculator" }
    ];
    res.json({ files: pythonFiles });
  });

  // API 8: Fetch specific file content
  app.get("/api/files/content", (req, res) => {
    const filePath = req.query.path as string;
    if (!filePath) {
      return res.status(400).json({ error: "File path parameter is required" });
    }

    const fullPath = path.join(process.cwd(), "vfootball-wins", filePath);
    try {
      if (fs.existsSync(fullPath)) {
        const content = fs.readFileSync(fullPath, "utf-8");
        res.json({ content });
      } else {
        res.status(404).json({ error: `File not found: ${filePath}` });
      }
    } catch (e: any) {
      res.status(500).json({ error: `Error reading file: ${e.message}` });
    }
  });

  // Reset in-memory states to initial values
  app.post("/api/state/reset", (req, res) => {
    users = [
      { telegram_id: 58291048, username: "blessedsuccess738", premium_status: true, premium_expiry: "2026-12-31T23:59:59.000Z", banned: false, joined_channel: true, prediction_count: 5, created_at: "2026-07-20T10:15:30.000Z" },
      { telegram_id: 19482039, username: "soccer_pro_99", premium_status: false, premium_expiry: null, banned: false, joined_channel: false, prediction_count: 0, created_at: "2026-07-21T08:24:12.000Z" },
      { telegram_id: 85930214, username: "vfootball_whale", premium_status: false, premium_expiry: null, banned: true, joined_channel: true, prediction_count: 2, created_at: "2026-07-21T18:40:00.000Z" },
      { telegram_id: 30491024, username: "alex_bets", premium_status: true, premium_expiry: "2026-08-22T11:30:00.000Z", banned: false, joined_channel: true, prediction_count: 14, created_at: "2026-07-22T02:11:05.000Z" }
    ];
    predictions = [
      {
        id: 101,
        telegram_id: 30491024,
        username: "alex_bets",
        teams: "Chelsea Pentas vs Manchester Reds",
        recommended_bet: "Chelsea Pentas Win",
        confidence: "91%",
        scoreline: "2-0",
        win_margin: "2 goals",
        analysis: "Chelsea Pentas exhibit superior counter-pressing capabilities. Defending spaces in transitional phases will trigger mistakes on Manchester Reds back line, ensuring a controlled clean sheet home win.",
        result: "WIN",
        created_at: "2026-07-22T05:20:00.000Z"
      },
      {
        id: 102,
        telegram_id: 58291048,
        username: "blessedsuccess738",
        teams: "Arsenal Gunners vs PSG Princes",
        recommended_bet: "Both Teams to Score (GG)",
        confidence: "88%",
        scoreline: "2-2",
        win_margin: "Draw",
        analysis: "Arsenal Gunners are employing extremely high-pressing offensive blocks, leaving gaps behind their flanks. PSG Princes possess blistering speed on wings, ensuring counter-attacking goals for both ends.",
        result: "WIN",
        created_at: "2026-07-22T09:12:30.000Z"
      }
    ];
    logs = [
      { id: 1, action: "Started Bot /start", user: "blessedsuccess738", timestamp: "2026-07-20T10:15:32.000Z" },
      { id: 2, action: "Authorized required channel join", user: "blessedsuccess738", timestamp: "2026-07-20T10:16:01.000Z" },
      { id: 3, action: "Banned abusive user soccer_pro_99", user: "Admin Panel", timestamp: "2026-07-21T18:41:00.000Z" },
      { id: 4, action: "Set Channel requirement: @vfootballwins", user: "System Config", timestamp: "2026-07-22T00:00:00.000Z" }
    ];
    configSettings = {
      required_channel_username: "@vfootballwins",
      required_channel_id: "-100123456789",
      force_join_enabled: true,
      admin_telegram_ids: "12345678,58291048"
    };
    addLog("Restored original database states to sandbox defaults.", "Admin Panel");
    res.json({ success: true });
  });

  // Serve static UI assets in production mode
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Express Backend] VFootball Wins running on http://localhost:${PORT}`);
  });
}

function randomRange(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

startServer();
