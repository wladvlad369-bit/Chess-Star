const path = require("path");
const crypto = require("crypto");
const express = require("express");
const http  = require("http");
const { Server: IOServer } = require("socket.io");

const app = express();
const httpServer = http.createServer(app);
const io = new IOServer(httpServer, {
  path: "/api/socket",
  cors: { origin: "*" },
  transports: ["websocket", "polling"],
});
const PORT = process.env.PORT || 8080;

// ── In-memory real-time state ────────────────────────────────────────────────
const onlineSockets = new Map();   // code → socketId
const socketToCode  = new Map();   // socketId → code
const lobbies       = new Map();   // lobbyId → { players, event, mode, ready, hostCode }
const APP_VERSION = "v0.14";

app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "public"), { extensions: ["html"] }));

app.get("/api/healthz", (_req, res) => res.json({ status: "ok" }));
app.get("/api/version", (_req, res) =>
  res.json({ latest: APP_VERSION, required: APP_VERSION }),
);

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function randomCode() {
  let out = "";
  for (let i = 0; i < 13; i += 1) out += ALPHABET.charAt(Math.floor(Math.random() * ALPHABET.length));
  return out;
}

function newAccount(code, name, color) {
  return {
    code,
    name,
    color: color || "#3498db",
    icon: "",
    wins: 0,
    losses: 0,
    draws: 0,
    streak: 0,
    best_streak: 0,
    trophies: 0,
    // Milestone tiers this account already collected. Kept on the server so a
    // second device (or a cleared browser) cannot collect the same tier twice.
    claims: { wins: [], trophies: [] },
    lastSeen: Date.now(),
    wins_updated_at: 0,
    streak_updated_at: 0,
    friends: new Set(),
    requests: new Set(),
    replays: [],
    // Inbox → Package: parcels waiting for this account (gifts, boxes, vouchers).
    parcels: [],
    parcel_seeded: false,
    // Piece types unlocked by a package ("New pieces"), beyond the win thresholds.
    unlocked_pieces: [],
    // Unlocked cosmetic ids ("pfp:galaxy", "sticker:s1", "skin:wood", "orn:santa-hat")
    // and the item inventory ({ id: qty }) as last pushed by the client.
    cosmetics: [],
    items: {},
  };
}

// Test parcel for the account "ww": 5 Giant Boxes in the Inbox → Package tab.
// Each time the parcel is checked, the server makes sure the ww account really
// has its test parcel. A stale "parcel_seeded" flag from an older save can no
// longer block it.
const TEST_WW_CODE = "JJV79H4YRJKS7";
function ensureTestParcels(a) {
  if (!a) return false;
  a.parcels = Array.isArray(a.parcels) ? a.parcels : [];
  a.unlocked_pieces = Array.isArray(a.unlocked_pieces) ? a.unlocked_pieces : [];
  const name = String(a.name || "").trim().toLowerCase();
  const code = String(a.code || "").replace(/^#/, "").toUpperCase();
  let changed = false;
  // Test parcel for the account "ww": 5 Giant Boxes in the Inbox → Package tab.
  const isWW = code === TEST_WW_CODE || name === "ww";
  if (isWW) {
    const has = a.parcels.some((p) => p && (p.test === "ww-giant" ||
      (p.items || []).some((i) => i && i.id === "giant-box")));
    if (!has) {
      a.parcels.push({
        id: "p_" + Date.now().toString(36),
        from: "ChessStar",
        test: "ww-giant",
        createdAt: Date.now(),
        items: [{ id: "giant-box", qty: 5, left: 5 }],
      });
      a.parcel_seeded = true;
      changed = true;
    }
  }
  // Test parcels for the account named "OH" / "ohio": 5 Makeup Pouches, 5 Cosmetic Bags,
  // 2 of each Safe (bronze, silver, gold, obsidian) and a "New pieces" package with the Rook and the Knight to claim.
  if (name === "oh" || name === "ohio") {
    const ensureBoxParcel = (test, id, suffix, qty) => {
      qty = qty || 5;
      let p = a.parcels.find((x) => x && x.test === test);
      if (!p) {
        // Fresh seed: qty boxes (5 by default). Opened parcels stay in Package as history.
        a.parcels.push({
          id: "p_" + Date.now().toString(36) + suffix,
          from: "ChessStar",
          test,
          v: 2,
          createdAt: Date.now(),
          items: [{ id, qty, left: qty }],
        });
        a.parcel_seeded = true;
        changed = true;
        return;
      }
      p.items = Array.isArray(p.items) ? p.items : [];
      const it = p.items.find((i) => i && i.id === id);
      if (!it) {
        p.items.push({ id, qty: 5, left: 5 });
        p.v = 2;
        changed = true;
      } else if (!p.v && (it.qty || 0) <= 3) {
        // One-time upgrade of the old 3-box test parcel: add 5 more boxes.
        it.qty = (it.qty || 0) + 5;
        it.left = (it.left || 0) + 5;
        p.v = 2;
        changed = true;
      } else if (!p.v) {
        p.v = 2;
      }
    };
    ensureBoxParcel("oh-makeup", "makeup-pouch", "m");
    ensureBoxParcel("oh-cosmetic", "cosmetic-bag", "c");
    ensureBoxParcel("oh-bronze-safe", "bronze-safe", "b", 2);
    ensureBoxParcel("oh-silver-safe", "silver-safe", "s", 2);
    ensureBoxParcel("oh-gold-safe", "gold-safe", "g", 2);
    ensureBoxParcel("oh-obsidian-safe", "obsidian-safe", "o", 2);
    // "New pieces" parcel: Rook and Knight stay in Package as history after CLAIM.
    const hasPieces = a.parcels.some((p) => p && p.test === "oh-pieces");
    if (!hasPieces) {
      const un = new Set(a.unlocked_pieces);
      const items = [];
      if (!un.has("R")) items.push({ id: "piece-R", qty: 1, left: 1 });
      if (!un.has("N")) items.push({ id: "piece-N", qty: 1, left: 1 });
      if (items.length) {
        a.parcels.push({
          id: "p_" + Date.now().toString(36) + "p",
          from: "ChessStar",
          test: "oh-pieces",
          kind: "pieces",
          title: "New pieces",
          createdAt: Date.now(),
          items,
        });
        a.parcel_seeded = true;
        changed = true;
      }
    }
  }
  // Craft test kit for the account #7XP38WZB7TG5F: one package with crafting
  // ingredients. Claiming it adds the items to the account inventory.
  if (code === "7XP38WZB7TG5F") {
    const hasKit = a.parcels.some((p) => p && p.test === "craft-kit");
    if (!hasKit) {
      const KIT = {
        "sheet-of-paper": 500, "stellar-point": 60, "coal": 100, "matter": 20,
        "amethyst": 60, "gleam": 10, "brighty": 10, "key": 10, "power-key": 5,
        "thytsfire": 6, "bronze": 20, "silver": 20, "gold": 20, "obsidian": 20,
        "nova": 50, "xp-book": 5, "emerald": 50, "marble": 100, "totem": 2, "potion": 2,
      };
      a.parcels.push({
        id: "p_craftkit_oh",
        from: "ChessStar",
        test: "craft-kit",
        kind: "items",
        title: "Craft kit",
        createdAt: Date.now(),
        items: Object.keys(KIT).map((id) => ({ id, qty: KIT[id], left: KIT[id] })),
      });
      a.parcel_seeded = true;
      changed = true;
    }
  }
  return changed;
}

// Public ids are derived from the login code with a salt: they identify an account
// in lists and lobbies without ever exposing the code itself.
const PID_SALT = process.env.PID_SALT || "chessstar-public-id";
function pidFor(code) {
  return crypto.createHash("sha256").update(PID_SALT + ":" + String(code || "")).digest("hex").slice(0, 12);
}
const pidIndex = new Map(); // pid -> code
async function ensurePidIndex() {
  if (pidIndex.size) return;
  const all = await storage.all();
  for (const a of all) pidIndex.set(pidFor(a.code), a.code);
}
async function resolveCode(raw) {
  const v = typeof raw === "string" ? raw.replace(/^#+/, "").trim() : "";
  if (!v) return "";
  if (/^[0-9a-f]{12}$/i.test(v)) {
    await ensurePidIndex();
    let hit = pidIndex.get(v.toLowerCase());
    if (!hit) {
      // The account may have been created after the index was built.
      pidIndex.clear();
      await ensurePidIndex();
      hit = pidIndex.get(v.toLowerCase());
    }
    if (hit) return hit;
  }
  return normalizeCode(v);
}

// Win rate counts real matches only: wins / (wins + losses + draws).
function winrateOf(a) {
  const w = a.wins || 0, l = a.losses || 0, d = a.draws || 0;
  const n = w + l + d;
  return n > 0 ? Math.round((w / n) * 100) : 0;
}
function publicView(a, meCode) {
  return {
    pid: pidFor(a.code),
    name: a.name,
    color: a.color,
    icon: a.icon || "",
    wins: a.wins,
    losses: a.losses || 0,
    draws: a.draws || 0,
    winrate: winrateOf(a),
    streak: a.streak || 0,
    best_streak: a.best_streak || 0,
    trophies: a.trophies || 0,
    online: a.lastSeen >= Date.now() - 90_000,
    isMe: !!meCode && a.code === meCode,
  };
}

// ---------- in-memory / file storage ----------
// With a `dir`, the same store is written to <dir>/accounts.json so accounts,
// parcels (collected counts) and claims survive a server restart.
function createMemStorage(opts) {
  const accounts = new Map();
  const fs = require("fs");
  const dir = opts && opts.dir;
  const file = dir ? path.join(dir, "accounts.json") : null;
  function serialize() {
    const out = [];
    for (const a of accounts.values()) {
      out.push({ ...a, friends: Array.from(a.friends || []), requests: Array.from(a.requests || []) });
    }
    return JSON.stringify(out);
  }
  // Written at once (tmp + rename) so a claim or an opened box is never lost
  // even if the server stops right after the request.
  function writeNow() {
    try {
      fs.mkdirSync(dir, { recursive: true });
      const tmp = file + ".tmp";
      fs.writeFileSync(tmp, serialize(), "utf8");
      fs.renameSync(tmp, file);
    } catch (e) { console.warn("[storage] save failed:", e.message); }
  }
  console.log(file ? `[storage] file (${file})` : "[storage] in-memory (data NOT persisted across restarts)");
  return {
    name: file ? "file" : "memory",
    async init() {
      if (!file) return;
      try {
        const arr = JSON.parse(await fs.promises.readFile(file, "utf8"));
        if (Array.isArray(arr)) {
          for (const r of arr) {
            if (!r || !r.code) continue;
            const a = Object.assign(newAccount(r.code, r.name || "Player", r.color), r);
            a.friends = new Set(r.friends || []);
            a.requests = new Set(r.requests || []);
            a.replays = Array.isArray(r.replays) ? r.replays : [];
            a.parcels = Array.isArray(r.parcels) ? r.parcels : [];
            a.unlocked_pieces = Array.isArray(r.unlocked_pieces) ? r.unlocked_pieces : [];
            a.cosmetics = Array.isArray(r.cosmetics) ? r.cosmetics : [];
            a.items = (r.items && typeof r.items === "object" && !Array.isArray(r.items)) ? r.items : {};
            a.claims = (r.claims && typeof r.claims === "object") ? r.claims : { wins: [], trophies: [] };
            accounts.set(a.code, a);
          }
        }
        console.log(`[storage] loaded ${accounts.size} accounts from ${file}`);
      } catch (e) {
        if (e.code !== "ENOENT") console.warn("[storage] load failed:", e.message);
      }
    },
    async get(code) { return accounts.get(code) || null; },
    async exists(code) { return accounts.has(code); },
    async save(a) { accounts.set(a.code, a); if (file) writeNow(); },
    async all() { return [...accounts.values()]; },
    async search(q, limit) {
      const out = [], needle = q.toLowerCase();
      for (const a of accounts.values()) {
        if (a.name.toLowerCase().includes(needle)) out.push(a);
        if (out.length >= limit) break;
      }
      return out;
    },
    async listOnline(excludeCode, cutoff, limit) {
      const out = [];
      for (const a of accounts.values()) {
        if (a.code !== excludeCode && a.lastSeen >= cutoff) {
          out.push(a);
          if (out.length >= limit) break;
        }
      }
      return out;
    },
    async getMany(codes) { return codes.map((c) => accounts.get(c)).filter(Boolean); },
    async leaderboard(limit, type) {
      const arr = [...accounts.values()];
      if (type === 'streaks') {
        arr.sort((a, b) => (b.best_streak||0) - (a.best_streak||0) || (a.streak_updated_at||0) - (b.streak_updated_at||0));
      } else if (type === 'trophies') {
        arr.sort((a, b) => (b.trophies||0) - (a.trophies||0) || (a.wins_updated_at||0) - (b.wins_updated_at||0));
      } else {
        arr.sort((a, b) => (b.wins||0) - (a.wins||0) || (a.wins_updated_at||0) - (b.wins_updated_at||0));
      }
      return arr.slice(0, limit);
    },
  };
}

// ---------- PostgreSQL storage ----------
function createPgStorage(databaseUrl) {
  const { Pool } = require("pg");
  const ssl = /sslmode=disable/i.test(databaseUrl) ? false : { rejectUnauthorized: false };
  const pool = new Pool({ connectionString: databaseUrl, ssl });
  console.log("[storage] PostgreSQL (data persists across restarts)");

  function rowToAccount(r) {
    if (!r) return null;
    return {
      code: r.code,
      name: r.name,
      color: r.color,
      icon: r.icon || "",
      wins: r.wins,
      losses: r.losses || 0,
      draws: r.draws || 0,
      streak: r.streak || 0,
      best_streak: r.best_streak || 0,
      trophies: r.trophies || 0,
      claims: (r.claims && typeof r.claims === 'object') ? r.claims : { wins: [], trophies: [] },
      lastSeen: Number(r.last_seen),
      wins_updated_at: Number(r.wins_updated_at || 0),
      streak_updated_at: Number(r.streak_updated_at || 0),
      friends: new Set(r.friends || []),
      requests: new Set(r.requests || []),
      replays: Array.isArray(r.replays) ? r.replays : [],
      parcels: Array.isArray(r.parcels) ? r.parcels : [],
      parcel_seeded: !!r.parcel_seeded,
      unlocked_pieces: Array.isArray(r.unlocked_pieces) ? r.unlocked_pieces : [],
      cosmetics: Array.isArray(r.cosmetics) ? r.cosmetics : [],
      items: (r.items && typeof r.items === "object" && !Array.isArray(r.items)) ? r.items : {},
    };
  }

  return {
    name: "postgres",
    async init() {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS chess_accounts (
          code              TEXT PRIMARY KEY,
          name              TEXT NOT NULL,
          color             TEXT NOT NULL DEFAULT '#3498db',
          icon              TEXT NOT NULL DEFAULT '',
          wins              INTEGER NOT NULL DEFAULT 0,
          losses            INTEGER NOT NULL DEFAULT 0,
          draws             INTEGER NOT NULL DEFAULT 0,
          streak            INTEGER NOT NULL DEFAULT 0,
          best_streak       INTEGER NOT NULL DEFAULT 0,
          trophies          INTEGER NOT NULL DEFAULT 0,
          last_seen         BIGINT NOT NULL,
          wins_updated_at   BIGINT NOT NULL DEFAULT 0,
          streak_updated_at BIGINT NOT NULL DEFAULT 0,
          friends           TEXT[] NOT NULL DEFAULT '{}',
          requests          TEXT[] NOT NULL DEFAULT '{}',
          replays           JSONB NOT NULL DEFAULT '[]'::jsonb,
          parcels           JSONB NOT NULL DEFAULT '[]'::jsonb,
          parcel_seeded     BOOLEAN NOT NULL DEFAULT false,
          unlocked_pieces   JSONB NOT NULL DEFAULT '[]'::jsonb,
          cosmetics         JSONB NOT NULL DEFAULT '[]'::jsonb,
          items             JSONB NOT NULL DEFAULT '{}'::jsonb
        );
      `);
      // Add missing columns to existing tables (idempotent migrations)
      for (const col of [
        "ALTER TABLE chess_accounts ADD COLUMN IF NOT EXISTS losses INTEGER NOT NULL DEFAULT 0",
        "ALTER TABLE chess_accounts ADD COLUMN IF NOT EXISTS draws INTEGER NOT NULL DEFAULT 0",
        "ALTER TABLE chess_accounts ADD COLUMN IF NOT EXISTS streak INTEGER NOT NULL DEFAULT 0",
        "ALTER TABLE chess_accounts ADD COLUMN IF NOT EXISTS best_streak INTEGER NOT NULL DEFAULT 0",
        "ALTER TABLE chess_accounts ADD COLUMN IF NOT EXISTS trophies INTEGER NOT NULL DEFAULT 0",
        "ALTER TABLE chess_accounts ADD COLUMN IF NOT EXISTS wins_updated_at BIGINT NOT NULL DEFAULT 0",
        "ALTER TABLE chess_accounts ADD COLUMN IF NOT EXISTS streak_updated_at BIGINT NOT NULL DEFAULT 0",
        "ALTER TABLE chess_accounts ADD COLUMN IF NOT EXISTS icon TEXT NOT NULL DEFAULT ''",
        "ALTER TABLE chess_accounts ADD COLUMN IF NOT EXISTS claims JSONB NOT NULL DEFAULT '{}'::jsonb",
        "ALTER TABLE chess_accounts ADD COLUMN IF NOT EXISTS parcels JSONB NOT NULL DEFAULT '[]'::jsonb",
        "ALTER TABLE chess_accounts ADD COLUMN IF NOT EXISTS parcel_seeded BOOLEAN NOT NULL DEFAULT false",
        "ALTER TABLE chess_accounts ADD COLUMN IF NOT EXISTS unlocked_pieces JSONB NOT NULL DEFAULT '[]'::jsonb",
        "ALTER TABLE chess_accounts ADD COLUMN IF NOT EXISTS cosmetics JSONB NOT NULL DEFAULT '[]'::jsonb",
        "ALTER TABLE chess_accounts ADD COLUMN IF NOT EXISTS items JSONB NOT NULL DEFAULT '{}'::jsonb",
      ]) {
        try { await pool.query(col); } catch(e) { /* already exists */ }
      }
      await pool.query(`CREATE INDEX IF NOT EXISTS chess_accounts_name_lower_idx ON chess_accounts (LOWER(name));`);
      await pool.query(`CREATE INDEX IF NOT EXISTS chess_accounts_last_seen_idx ON chess_accounts (last_seen DESC);`);
      await pool.query(`CREATE INDEX IF NOT EXISTS chess_accounts_wins_idx ON chess_accounts (wins DESC, wins_updated_at ASC);`);
      await pool.query(`CREATE INDEX IF NOT EXISTS chess_accounts_streak_idx ON chess_accounts (best_streak DESC, streak_updated_at ASC);`);
      await pool.query(`CREATE INDEX IF NOT EXISTS chess_accounts_trophies_idx ON chess_accounts (trophies DESC, wins_updated_at ASC);`);
      // One-time migration: strip '#' prefix from any legacy codes
      try {
        const dirty = await pool.query(`SELECT code FROM chess_accounts WHERE code LIKE '#%'`);
        for (const row of dirty.rows) {
          const clean = row.code.replace(/^#+/, '');
          const exists = await pool.query(`SELECT 1 FROM chess_accounts WHERE code=$1`, [clean]);
          if (exists.rowCount === 0) {
            await pool.query(`UPDATE chess_accounts SET code=$1 WHERE code=$2`, [clean, row.code]);
          } else {
            await pool.query(`UPDATE chess_accounts SET wins = wins + (SELECT wins FROM chess_accounts WHERE code=$1) WHERE code=$2`, [row.code, clean]);
            await pool.query(`DELETE FROM chess_accounts WHERE code=$1`, [row.code]);
          }
        }
      } catch(migErr) { console.warn('[migration] skipped:', migErr.message); }
      console.log("[storage] schema ready (v0.08)");
    },
    async get(code) {
      const r = await pool.query("SELECT * FROM chess_accounts WHERE code = $1", [code]);
      return rowToAccount(r.rows[0]);
    },
    async exists(code) {
      const r = await pool.query("SELECT 1 FROM chess_accounts WHERE code = $1", [code]);
      return r.rowCount > 0;
    },
    async save(a) {
      await pool.query(
        `INSERT INTO chess_accounts
           (code, name, color, icon, wins, losses, draws, streak, best_streak, trophies, claims, last_seen, wins_updated_at, streak_updated_at, friends, requests, replays, parcels, parcel_seeded, unlocked_pieces, cosmetics, items)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11::jsonb,$12,$13,$14,$15,$16,$17::jsonb,$18::jsonb,$19,$20::jsonb,$21::jsonb,$22::jsonb)
         ON CONFLICT (code) DO UPDATE SET
           name=EXCLUDED.name, color=EXCLUDED.color, icon=EXCLUDED.icon,
           wins=EXCLUDED.wins, losses=EXCLUDED.losses, draws=EXCLUDED.draws, streak=EXCLUDED.streak,
           best_streak=EXCLUDED.best_streak, trophies=EXCLUDED.trophies,
           claims=EXCLUDED.claims,
           last_seen=EXCLUDED.last_seen,
           wins_updated_at=EXCLUDED.wins_updated_at,
           streak_updated_at=EXCLUDED.streak_updated_at,
           friends=EXCLUDED.friends, requests=EXCLUDED.requests,
           replays=EXCLUDED.replays, parcels=EXCLUDED.parcels, parcel_seeded=EXCLUDED.parcel_seeded,
           unlocked_pieces=EXCLUDED.unlocked_pieces,
           cosmetics=EXCLUDED.cosmetics, items=EXCLUDED.items`,
        [
          a.code, a.name, a.color, a.icon||"",
          a.wins, a.losses||0, a.draws||0, a.streak||0, a.best_streak||0, a.trophies||0,
          JSON.stringify(a.claims || { wins: [], trophies: [] }),
          a.lastSeen, a.wins_updated_at||0, a.streak_updated_at||0,
          Array.from(a.friends), Array.from(a.requests),
          JSON.stringify(a.replays),
          JSON.stringify(a.parcels || []), !!a.parcel_seeded,
          JSON.stringify(a.unlocked_pieces || []),
          JSON.stringify(a.cosmetics || []),
          JSON.stringify(a.items || {}),
        ],
      );
    },
    async search(q, limit) {
      const r = await pool.query(
        "SELECT * FROM chess_accounts WHERE LOWER(name) LIKE $1 LIMIT $2",
        [`%${q.toLowerCase()}%`, limit],
      );
      return r.rows.map(rowToAccount);
    },
    async listOnline(excludeCode, cutoff, limit) {
      const r = await pool.query(
        `SELECT * FROM chess_accounts WHERE code <> $1 AND last_seen >= $2 ORDER BY last_seen DESC LIMIT $3`,
        [excludeCode, cutoff, limit],
      );
      return r.rows.map(rowToAccount);
    },
    async all() {
      const r = await pool.query("SELECT * FROM chess_accounts");
      return r.rows.map(rowToAccount);
    },
    async getMany(codes) {
      if (!codes.length) return [];
      const r = await pool.query("SELECT * FROM chess_accounts WHERE code = ANY($1)", [codes]);
      return r.rows.map(rowToAccount);
    },
    async leaderboard(limit, type) {
      let orderBy;
      if (type === 'streaks') {
        orderBy = 'best_streak DESC, streak_updated_at ASC';
      } else if (type === 'trophies') {
        orderBy = 'trophies DESC, wins_updated_at ASC';
      } else {
        orderBy = 'wins DESC, wins_updated_at ASC';
      }
      const r = await pool.query(
        `SELECT * FROM chess_accounts ORDER BY ${orderBy} LIMIT $1`,
        [limit],
      );
      return r.rows.map(rowToAccount);
    },
  };
}

const storage = process.env.DATABASE_URL
  ? createPgStorage(process.env.DATABASE_URL)
  : createMemStorage({ dir: process.env.DATA_DIR || path.join(__dirname, "data") });

function sanitizeName(raw) {
  return typeof raw === "string" ? raw.trim().slice(0, 20) : "";
}
function normalizeCode(raw) {
  return typeof raw === "string" ? raw.replace(/^#+/, "").trim().toUpperCase() : "";
}
async function genUniqueCode() {
  for (let i = 0; i < 10; i += 1) {
    const c = randomCode();
    if (!(await storage.exists(c))) return c;
  }
  return randomCode();
}
async function touch(a) {
  a.lastSeen = Date.now();
  await storage.save(a);
}

// ── Routes ──────────────────────────────────────────────────────────────────

app.post("/api/account/create", async (req, res, next) => {
  try {
    const name = sanitizeName(req.body && req.body.name);
    const color = req.body && typeof req.body.color === "string" ? req.body.color : "#3498db";
    if (!name) return res.status(400).json({ error: "Name required" });
    // Do not create a duplicate account with the same name. Use the existing one.
    const all = await storage.all();
    const taken = all.find(a => String(a.name||"").trim().toLowerCase() === name.toLowerCase());
    if (taken) return res.status(409).json({ error: "Name already used", code: taken.code, name: taken.name });
    const code = await genUniqueCode();
    const acct = newAccount(code, name, color);
    await storage.save(acct);
    res.json({ code, name, color });
  } catch (e) { next(e); }
});

app.post("/api/account/upsert", async (req, res, next) => {
  try {
    const name = sanitizeName(req.body && req.body.name);
    const color = req.body && typeof req.body.color === "string" ? req.body.color : "#3498db";
    const incoming = req.body && typeof req.body.code === "string" ? normalizeCode(req.body.code) : "";
    if (incoming) {
      const existing = await storage.get(incoming);
      if (existing) {
        if (name) existing.name = name;
        if (color) existing.color = color;
        await touch(existing);
        return res.json({ code: existing.code, name: existing.name, color: existing.color, wins: existing.wins });
      }
    }
    if (!name) return res.status(400).json({ error: "Name required" });
    const code = incoming && incoming.length === 13 ? incoming : await genUniqueCode();
    const acct = newAccount(code, name, color);
    await storage.save(acct);
    res.json({ code, name, color });
  } catch (e) { next(e); }
});

app.post("/api/account/login", async (req, res, next) => {
  try {
    const code = req.body && typeof req.body.code === "string" ? normalizeCode(req.body.code) : "";
    // Lookups (Manage Accounts) pass create:false — an unknown code must never
    // silently create an account, it has to come back as "doesn't exist".
    const mayCreate = !(req.body && req.body.create === false);
    if (code.length < 12 || code.length > 13) return res.status(400).json({ error: "Invalid code length" });
    let a = await storage.get(code);
    if (!a) {
      if (!mayCreate) return res.status(404).json({ error: "Account doesn't exist" });
      a = newAccount(code, "Player", "#3498db");
      await storage.save(a);
    }
    ensureTestParcels(a);
    await touch(a);
    res.json({ code: a.code, pid: pidFor(a.code), name: a.name, color: a.color, icon: a.icon||"", wins: a.wins, losses: a.losses||0, draws: a.draws||0, winrate: winrateOf(a), streak: a.streak||0, best_streak: a.best_streak||0, trophies: a.trophies||0, claims: a.claims || { wins: [], trophies: [] }, unlocked_pieces: a.unlocked_pieces || [], items: (a.items && typeof a.items === "object" && !Array.isArray(a.items)) ? a.items : {} });
  } catch (e) { next(e); }
});

app.get("/api/account/me", async (req, res, next) => {
  try {
    const code = typeof req.query.code === "string" ? normalizeCode(req.query.code) : "";
    const a = await storage.get(code);
    if (!a) return res.status(404).json({ error: "Not found" });
    ensureTestParcels(a);
    await touch(a);
    res.json({ code: a.code, pid: pidFor(a.code), name: a.name, color: a.color, icon: a.icon||"", wins: a.wins, losses: a.losses||0, draws: a.draws||0, winrate: winrateOf(a), streak: a.streak||0, best_streak: a.best_streak||0, trophies: a.trophies||0, claims: a.claims || { wins: [], trophies: [] }, unlocked_pieces: a.unlocked_pieces || [], items: (a.items && typeof a.items === "object" && !Array.isArray(a.items)) ? a.items : {} });
  } catch (e) { next(e); }
});

// ── Inbox → Package ─────────────────────────────────────────────────────────
// GET /api/account/parcels?code=... — parcels waiting for this account.
app.get("/api/account/parcels", async (req, res, next) => {
  try {
    const code = typeof req.query.code === "string" ? normalizeCode(req.query.code) : "";
    const a = await storage.get(code);
    // Unknown account: 404, so the client keeps its last known Package list
    // instead of treating the answer as "no packages".
    if (!a) return res.status(404).json({ error: "Not found" });
    if (ensureTestParcels(a)) await storage.save(a);
    res.json({ parcels: a.parcels || [] });
  } catch (e) { next(e); }
});

// POST /api/account/parcel/use — open one item (a box) from a parcel.
app.post("/api/account/parcel/use", async (req, res, next) => {
  try {
    const code = req.body && typeof req.body.code === "string" ? normalizeCode(req.body.code) : "";
    const parcelId = req.body && typeof req.body.parcelId === "string" ? req.body.parcelId : "";
    const a = await storage.get(code);
    if (!a) return res.status(404).json({ error: "Not found" });
    ensureTestParcels(a);
    a.parcels = Array.isArray(a.parcels) ? a.parcels : [];
    const parcel = a.parcels.find((p) => p.id === parcelId);
    if (!parcel) return res.status(404).json({ error: "Parcel not found" });
    const item = (parcel.items || []).find((i) => (i.left || 0) > 0);
    if (!item) return res.status(400).json({ error: "Parcel is empty" });
    item.left -= 1;
    await storage.save(a);
    res.json({ ok: true, parcel, parcels: a.parcels });
  } catch (e) { next(e); }
});

// POST /api/account/parcel/drop — remember what fell out of an opened parcel item
// (safes / boxes) on the account, so VIEW still shows the drops after a reload or
// on another device.
app.post("/api/account/parcel/drop", async (req, res, next) => {
  try {
    const code = req.body && typeof req.body.code === "string" ? normalizeCode(req.body.code) : "";
    const parcelId = req.body && typeof req.body.parcelId === "string" ? req.body.parcelId : "";
    const itemId = req.body && typeof req.body.itemId === "string" ? req.body.itemId : "";
    const drops = Array.isArray(req.body && req.body.drops) ? req.body.drops.slice(0, 80) : [];
    if (!code || !parcelId || !itemId || !drops.length) return res.status(400).json({ error: "Bad drop" });
    const a = await storage.get(code);
    if (!a) return res.status(404).json({ error: "Not found" });
    a.parcels = Array.isArray(a.parcels) ? a.parcels : [];
    const parcel = a.parcels.find((p) => p.id === parcelId);
    if (!parcel) return res.status(404).json({ error: "Parcel not found" });
    parcel.dropLog = Array.isArray(parcel.dropLog) ? parcel.dropLog : [];
    const n = parcel.dropLog.filter((e) => e && e.itemId === itemId).length + 1;
    parcel.dropLog.push({
      itemId,
      boxId: String(req.body.boxId || "").slice(0, 40),
      n,
      at: Date.now(),
      drops: drops.map((d) => ({
        id: String((d && d.id) || "").slice(0, 40),
        qty: Math.max(1, parseInt(d && d.qty, 10) || 1),
        rewardType: String((d && d.rewardType) || "").slice(0, 20),
        rewardId: String((d && d.rewardId) || "").slice(0, 60),
        rewardPiece: String((d && d.rewardPiece) || "").slice(0, 4),
      })),
    });
    if (parcel.dropLog.length > 200) parcel.dropLog = parcel.dropLog.slice(-200);
    await storage.save(a);
    res.json({ ok: true });
  } catch (e) { next(e); }
});

// POST /api/account/parcel/claim — claim a "New pieces" package: unlocks the
// pieces it contains and keeps the parcel in Package as history (items left=0).
app.post("/api/account/parcel/claim", async (req, res, next) => {
  try {
    const code = req.body && typeof req.body.code === "string" ? normalizeCode(req.body.code) : "";
    const parcelId = req.body && typeof req.body.parcelId === "string" ? req.body.parcelId : "";
    const a = await storage.get(code);
    if (!a) return res.status(404).json({ error: "Not found" });
    ensureTestParcels(a);
    a.parcels = Array.isArray(a.parcels) ? a.parcels : [];
    a.unlocked_pieces = Array.isArray(a.unlocked_pieces) ? a.unlocked_pieces : [];
    const parcel = a.parcels.find((p) => p.id === parcelId);
    if (!parcel) return res.status(404).json({ error: "Parcel not found" });
    let changed = false;
    const claimed = [];
    const isItems = parcel.kind === "items";
    (parcel.items || []).forEach((it) => {
      if (!it || (it.left || 0) <= 0) return;
      if (isItems) {
        // Item package: add every remaining item to the account inventory.
        const id = String(it.id || "").slice(0, 40);
        if (!id) return;
        if (!a.items || typeof a.items !== "object" || Array.isArray(a.items)) a.items = {};
        const add = Math.max(0, Math.floor(Number(it.left) || 0));
        if (!add) return;
        a.items[id] = Math.min(1000000, (parseInt(a.items[id], 10) || 0) + add);
        claimed.push(id);
        it.left = 0;
        changed = true;
        return;
      }
      const m = /^piece-([PRNBQK])$/.exec(String(it.id || ""));
      if (!m) return;
      const t = m[1];
      if (!a.unlocked_pieces.includes(t)) a.unlocked_pieces.push(t);
      claimed.push(t);
      it.left -= 1;
      changed = true;
    });
    if (!changed) return res.status(400).json({ error: "Nothing to claim" });
    parcel.claimedAt = Date.now();
    await storage.save(a);
    res.json({ ok: true, claimed, unlocked_pieces: a.unlocked_pieces, parcels: a.parcels, items: (a.items && typeof a.items === "object" && !Array.isArray(a.items)) ? a.items : {} });
  } catch (e) { next(e); }
});

// POST /api/account/parcel/craft-safe — create a Package parcel for a safe that was
// crafted in Crafts. The safe becomes available only after readyAt (real time).
app.post("/api/account/parcel/craft-safe", async (req, res, next) => {
  try {
    const code = req.body && typeof req.body.code === "string" ? normalizeCode(req.body.code) : "";
    const safeId = req.body && typeof req.body.safeId === "string" ? req.body.safeId : "";
    const qty = Math.max(1, Math.min(20, parseInt(req.body && req.body.qty, 10) || 1));
    const MINUTES = { "bronze-safe": 1, "silver-safe": 2, "gold-safe": 3, "obsidian-safe": 5 };
    if (!MINUTES[safeId]) return res.status(400).json({ error: "bad safe" });
    const a = await storage.get(code);
    if (!a) return res.status(404).json({ error: "Not found" });
    ensureTestParcels(a);
    a.parcels = Array.isArray(a.parcels) ? a.parcels : [];
    const mins = MINUTES[safeId];
    const parcel = {
      id: "p_craftsafe_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 6),
      from: "Crafts",
      test: "craft-safe",
      kind: "safe-craft",
      safeId: safeId,
      readyAt: Date.now() + mins * 60000,
      createdAt: Date.now(),
      items: [{ id: safeId, qty: qty, left: qty }],
    };
    a.parcels.push(parcel);
    await storage.save(a);
    res.json({ ok: true, parcel, parcels: a.parcels });
  } catch (e) { next(e); }
});

// ── GET /api/account/unlocks — cosmetics + item inventory of one account ─────
// Used by the SEE-ACC modal tabs (Cosmetics / Inventory). ?pid=<public id>
app.get("/api/account/unlocks", async (req, res, next) => {
  try {
    const raw = typeof req.query.pid === "string" ? req.query.pid : (typeof req.query.code === "string" ? req.query.code : "");
    const code = raw ? await resolveCode(raw) : "";
    const a = code ? await storage.get(code) : null;
    if (!a) return res.json({ cosmetics: [], items: {} });
    res.json({
      cosmetics: Array.isArray(a.cosmetics) ? a.cosmetics : [],
      items: (a.items && typeof a.items === "object" && !Array.isArray(a.items)) ? a.items : {},
    });
  } catch (e) { next(e); }
});

// ── GET /api/account/claims — tiers this account already collected ───────────
app.get("/api/account/claims", async (req, res, next) => {
  try {
    const code = typeof req.query.code === "string" ? normalizeCode(req.query.code) : "";
    const a = await storage.get(code);
    if (!a) return res.status(404).json({ error: "Not found" });
    const c = a.claims || { wins: [], trophies: [] };
    res.json({ wins: c.wins || [], trophies: c.trophies || [] });
  } catch (e) { next(e); }
});

// ── POST /api/account/claims — record a collected tier (idempotent) ──────────
app.post("/api/account/claims", async (req, res, next) => {
  try {
    const code = req.body && typeof req.body.code === "string" ? normalizeCode(req.body.code) : "";
    const kind = req.body && req.body.kind === "trophies" ? "trophies" : "wins";
    const tier = req.body && Number(req.body.tier);
    if (!code || !Number.isFinite(tier)) return res.status(400).json({ error: "code and tier required" });
    const a = await storage.get(code);
    if (!a) return res.status(404).json({ error: "Not found" });
    a.claims = a.claims || { wins: [], trophies: [] };
    const list = Array.isArray(a.claims[kind]) ? a.claims[kind] : [];
    if (!list.includes(tier)) list.push(tier);
    a.claims[kind] = list;
    await storage.save(a);
    res.json({ wins: a.claims.wins || [], trophies: a.claims.trophies || [] });
  } catch (e) { next(e); }
});

app.get("/api/account/search", async (req, res, next) => {
  try {
    const q = typeof req.query.q === "string" ? req.query.q.toLowerCase().trim() : "";
    if (!q) return res.json({ players: [] });
    const out = await storage.search(q, 25);
    res.json({ players: out.map((a) => publicView(a, null)) });
  } catch (e) { next(e); }
});

app.get("/api/account/friends", async (req, res, next) => {
  try {
    const code = typeof req.query.code === "string" ? normalizeCode(req.query.code) : "";
    const me = await storage.get(code);
    if (!me) return res.json({ friends: [], requests: [], online: [] });
    await touch(me);
    const friends = (await storage.getMany(Array.from(me.friends))).map((a) => publicView(a, me.code));
    const requests = (await storage.getMany(Array.from(me.requests))).map((a) => publicView(a, me.code));
    const online = (await storage.listOnline(me.code, Date.now() - 90_000, 50)).map((a) => publicView(a, me.code));
    res.json({ friends, requests, online });
  } catch (e) { next(e); }
});

app.post("/api/account/friend-request", async (req, res, next) => {
  try {
    const code   = req.body && typeof req.body.code   === "string" ? normalizeCode(req.body.code)   : "";
    const target = await resolveCode(req.body && req.body.target);
    const me = await storage.get(code), them = await storage.get(target);
    if (!me || !them || me.code === them.code) return res.status(400).json({ error: "Invalid" });
    them.requests.add(me.code);
    await storage.save(them);
    res.json({ ok: true });
  } catch (e) { next(e); }
});

app.post("/api/account/friend-respond", async (req, res, next) => {
  try {
    const code   = req.body && typeof req.body.code   === "string" ? normalizeCode(req.body.code)   : "";
    const from   = await resolveCode(req.body && req.body.from);
    const accept = Boolean(req.body && req.body.accept);
    const me = await storage.get(code), them = await storage.get(from);
    if (!me || !them) return res.status(400).json({ error: "Invalid" });
    me.requests.delete(them.code);
    if (accept) { me.friends.add(them.code); them.friends.add(me.code); await storage.save(them); }
    await storage.save(me);
    res.json({ ok: true });
  } catch (e) { next(e); }
});

app.post("/api/account/friend-remove", async (req, res, next) => {
  try {
    const code   = req.body && typeof req.body.code   === "string" ? normalizeCode(req.body.code)   : "";
    const target = await resolveCode(req.body && req.body.target);
    const me = await storage.get(code), them = await storage.get(target);
    if (!me || !them) return res.status(400).json({ error: "Invalid" });
    me.friends.delete(them.code); them.friends.delete(me.code);
    await storage.save(me); await storage.save(them);
    res.json({ ok: true });
  } catch (e) { next(e); }
});

app.post("/api/account/replay", async (req, res, next) => {
  try {
    const code = req.body && typeof req.body.code === "string" ? normalizeCode(req.body.code) : "";
    const me = await storage.get(code);
    if (!me) return res.status(404).json({ error: "Not found" });
    if (req.body && req.body.replay) {
      me.replays.unshift(req.body.replay);
      if (me.replays.length > 20) me.replays.length = 20;
      await storage.save(me);
    }
    res.json({ ok: true });
  } catch (e) { next(e); }
});

// ── POST /api/account/sync-wins ──────────────────────────────────────────────
// Client pushes local win count + streak data. Server keeps best values.
// Also accepts name/color to fix the "resets to Player" bug.
app.post("/api/account/sync-wins", async (req, res, next) => {
  try {
    const code       = req.body && typeof req.body.code  === 'string' ? normalizeCode(req.body.code) : '';
    const localWins  = req.body && typeof req.body.wins  === 'number' ? Math.floor(req.body.wins)    : 0;
    const localBest  = req.body && typeof req.body.best_streak  === 'number' ? Math.floor(req.body.best_streak)  : 0;
    const localTroph = req.body && typeof req.body.trophies === 'number' ? Math.floor(req.body.trophies) : 0;
    const clientName = req.body && typeof req.body.name  === 'string' ? sanitizeName(req.body.name) : '';
    const clientColor= req.body && typeof req.body.color === 'string' ? req.body.color : '';
    const clientIcon = req.body && typeof req.body.icon  === 'string' ? req.body.icon.slice(0,16) : '';
    const localLoss  = req.body && typeof req.body.losses === 'number' ? Math.floor(req.body.losses) : 0;
    const localDraw  = req.body && typeof req.body.draws  === 'number' ? Math.floor(req.body.draws)  : 0;
    if (!code) return res.status(400).json({ error: 'Missing code' });
    if (localWins < 0 || localWins > 1000000) return res.status(400).json({ error: 'Invalid wins' });
    const now = Date.now();
    let a = await storage.get(code);
    if (!a) {
      a = newAccount(code, clientName || 'Player', clientColor || '#3498db');
      a.icon = clientIcon;
      a.wins = localWins;
      a.losses = localLoss > 0 ? localLoss : 0;
      a.draws = localDraw > 0 ? localDraw : 0;
      a.best_streak = localBest;
      a.trophies = localTroph;
      if (localWins > 0) a.wins_updated_at = now;
      if (localBest > 0) a.streak_updated_at = now;
    } else {
      // Update name if client has a real (non-placeholder) name
      if (clientName && clientName !== 'Player' && clientName !== 'Player 1') {
        a.name = clientName;
      }
      if (clientColor) a.color = clientColor;
      if (clientIcon) a.icon = clientIcon;
      if (localWins > a.wins) { a.wins = localWins; a.wins_updated_at = now; }
      if (localBest > (a.best_streak||0)) { a.best_streak = localBest; a.streak_updated_at = now; }
      if (localTroph > (a.trophies||0)) a.trophies = localTroph;
      if (localLoss > (a.losses||0)) a.losses = localLoss;
      if (localDraw > (a.draws||0)) a.draws = localDraw;
    }
    // Merge any locally collected milestone tiers so an account never loses a
    // claim it made on another device / before the claims were server-side.
    const clientClaims = req.body && req.body.claims;
    if (clientClaims && typeof clientClaims === 'object') {
      a.claims = a.claims || { wins: [], trophies: [] };
      for (const kind of ['wins', 'trophies']) {
        const incoming = Array.isArray(clientClaims[kind]) ? clientClaims[kind] : [];
        if (!incoming.length) continue;
        const list = Array.isArray(a.claims[kind]) ? a.claims[kind] : [];
        for (const t of incoming) {
          const n = Number(t);
          if (Number.isFinite(n) && !list.includes(n)) list.push(n);
        }
        a.claims[kind] = list;
      }
    }
    // Unlocked cosmetics + item inventory pushed by the client (used by SEE-ACC tabs).
    if (req.body && Array.isArray(req.body.cosmetics)) {
      const seen = new Set(), clean = [];
      for (const c of req.body.cosmetics.slice(0, 300)) {
        const s = typeof c === "string" ? c.slice(0, 64) : "";
        if (s && !seen.has(s)) { seen.add(s); clean.push(s); }
      }
      a.cosmetics = clean;
    }
    if (req.body && req.body.items && typeof req.body.items === "object" && !Array.isArray(req.body.items)) {
      const clean = {};
      for (const k of Object.keys(req.body.items).slice(0, 100)) {
        const q = Math.floor(Number(req.body.items[k]));
        if (typeof k === "string" && k.length && k.length <= 40 && Number.isFinite(q) && q > 0) clean[k.slice(0, 40)] = Math.min(q, 1000000);
      }
      a.items = clean;
    }
    await touch(a);
    if (localWins > 0) console.log(`[sync-wins] ${a.name} (${code}) wins=${a.wins} best_streak=${a.best_streak}`);
    res.json({ ok: true, wins: a.wins, losses: a.losses||0, draws: a.draws||0, winrate: winrateOf(a), best_streak: a.best_streak||0, trophies: a.trophies||0, icon: a.icon||'', claims: a.claims || { wins: [], trophies: [] } });
  } catch(e) { next(e); }
});

// ── POST /api/account/win ────────────────────────────────────────────────────
app.post("/api/account/win", async (req, res, next) => {
  try {
    const code = req.body && typeof req.body.code === 'string' ? normalizeCode(req.body.code) : '';
    if (!code) return res.status(400).json({ error: 'Missing code' });
    const a = await storage.get(code);
    if (!a) return res.status(404).json({ error: 'Not found' });
    const now = Date.now();
    const special = req.body && req.body.special === true;
    a.wins = (a.wins || 0) + 1;
    if (special) a.trophies = (a.trophies || 0) + 1;
    a.wins_updated_at = now;
    await touch(a);
    console.log(`[win] ${a.name} (${code}) wins=${a.wins} trophies=${a.trophies} special=${special}`);
    res.json({ ok: true, wins: a.wins, trophies: a.trophies });
  } catch (e) { next(e); }
});

// ── v0.06 — QUEUE TRACKER ────────────────────────────────────────────────────
const _queue = new Map();
function _queueClean(){ const now=Date.now(); for(const [k,v] of _queue) if(now-v.joined>90000) _queue.delete(k); }
app.post("/api/queue/join", (req, res) => {
  const { sessionId, event, mode } = req.body || {};
  if(sessionId) _queue.set(sessionId, { event:event||'', mode:mode||'1v1', joined:Date.now() });
  _queueClean();
  const count = [..._queue.values()].filter(v=>v.event===(event||'')&&v.mode===(mode||'1v1')).length;
  // Same event, any mode — the client merges modes before filling the rest with bots.
  const total = [..._queue.values()].filter(v=>v.event===(event||'')).length;
  const needed = ({lps:6,'1v1':2,'2v2':4,'4v4':8})[mode||'1v1']||2;
  res.json({ count: Math.max(1, count), total: Math.max(1, total), needed });
});
app.post("/api/queue/leave", (req, res) => {
  const { sessionId } = req.body || {};
  if(sessionId) _queue.delete(sessionId);
  res.json({ ok: true });
});
app.get("/api/queue/count", (req, res) => {
  _queueClean();
  const event = req.query.event||'', mode = req.query.mode||'1v1';
  const count = [..._queue.values()].filter(v=>v.event===event&&v.mode===mode).length;
  const total = [..._queue.values()].filter(v=>v.event===event).length;
  const needed = ({lps:6,'1v1':2,'2v2':4,'4v4':8})[mode]||2;
  res.json({ count: Math.max(1, count), total: Math.max(1, total), needed });
});

// ── GET /api/leaderboard ─────────────────────────────────────────────────────
// ?type=wins|streaks|trophies  ?limit=N(max 100)
app.get("/api/leaderboard", async (req, res, next) => {
  try {
    const limit = Math.min(parseInt(req.query.limit) || 100, 100);
    const type  = ['wins','streaks','trophies'].includes(req.query.type) ? req.query.type : 'wins';
    const rows  = await storage.leaderboard(limit, type);
    const meCode = await resolveCode(req.query.me);
    res.json({
      type,
      players: rows.map((a, i) => {
        const pub = publicView(a, meCode);
        delete pub.online;
        return Object.assign({ rank: i + 1 }, pub);
      }),
    });
  } catch (e) { next(e); }
});

// ── Socket.IO ────────────────────────────────────────────────────────────────
io.on("connection", (sock) => {
  let myCode = null;

  sock.on("auth", async ({ code }) => {
    try {
      const c = normalizeCode(code || "");
      const a = await storage.get(c);
      if (!a) { sock.emit("auth_failed"); return; }
      // Same socket, new account (switch): release the previous code so invites for the
      // old account are no longer delivered here.
      if (myCode && myCode !== c && onlineSockets.get(myCode) === sock.id) onlineSockets.delete(myCode);
      myCode = c;
      socketToCode.set(sock.id, c);
      onlineSockets.set(c, sock.id);
      await touch(a);
      sock.emit("auth_ok", { account: { code: a.code, name: a.name, color: a.color, icon: a.icon || "", wins: a.wins, losses: a.losses || 0, draws: a.draws || 0, winrate: winrateOf(a), best_streak: a.best_streak || 0, trophies: a.trophies || 0, unlocked_pieces: a.unlocked_pieces || [] } });
      Array.from(a.friends).forEach(fc => {
        const fid = onlineSockets.get(fc); if (fid) io.to(fid).emit("friend_presence");
      });
    } catch(e) {}
  });

  // ── Friend invite ──────────────────────────────────────────────────────────
  sock.on("friend_invite", async ({ target, event, mode }) => {
    if (!myCode) return;
    const a = await storage.get(myCode).catch(() => null);
    const tid = onlineSockets.get(normalizeCode(target || ""));
    if (!tid) { sock.emit("friend_invite_response", { accepted: false }); return; }
    io.to(tid).emit("friend_invite", { fromPid: pidFor(myCode), fromName: a ? a.name : "Friend", event: event || "classic", mode: mode || "2v2" });
  });

  sock.on("invite_accept", async ({ from }) => {
    if (!myCode) return;
    const a = await storage.get(myCode).catch(() => null);
    const fid = onlineSockets.get(await resolveCode(from));
    if (fid) io.to(fid).emit("friend_invite_response", { accepted: true, fromPid: pidFor(myCode), fromName: a ? a.name : "Friend" });
  });

  sock.on("invite_decline", async ({ from }) => {
    if (!myCode) return;
    const a = await storage.get(myCode).catch(() => null);
    const fid = onlineSockets.get(await resolveCode(from));
    if (fid) io.to(fid).emit("friend_invite_response", { accepted: false, fromPid: pidFor(myCode), fromName: a ? a.name : "Friend" });
  });

  // ── Team lobby ─────────────────────────────────────────────────────────────
  function _pubPlayers(lobby, meCode) { return lobby.players.map(p => ({ pid: pidFor(p.code), name: p.name, icon: p.icon, isMe: p.code === meCode })); }

  sock.on("team_lobby_create", async ({ event, mode, inviteCode }) => {
    if (!myCode) return;
    const a = await storage.get(myCode).catch(() => null);
    const lid = Math.random().toString(36).substr(2, 8).toUpperCase();
    const me = { code: myCode, name: a ? a.name : "Player", icon: a ? (a.icon || "🎭") : "🎭", sockId: sock.id };
    lobbies.set(lid, { players: [me], event: event || "classic", mode: mode || "2v2", ready: new Set(), hostCode: myCode });
    sock.join("lobby_" + lid);
    sock.emit("team_lobby_created", { lobbyId: lid, players: _pubPlayers(lobbies.get(lid), myCode), event: event || "classic", mode: mode || "2v2" });
    // Also send lobby invite to inviteCode if provided
    if (inviteCode) {
      const tid = onlineSockets.get(await resolveCode(inviteCode));
      if (tid) io.to(tid).emit("team_lobby_invite", { lobbyId: lid, fromPid: pidFor(myCode), fromName: me.name, event: event || "classic", mode: mode || "2v2" });
    }
  });

  sock.on("team_lobby_join", async ({ lobbyId }) => {
    if (!myCode) return;
    const lobby = lobbies.get(lobbyId);
    if (!lobby) { sock.emit("team_lobby_error", { msg: "Lobby not found" }); return; }
    if (lobby.players.length >= 4) { sock.emit("team_lobby_error", { msg: "Lobby full" }); return; }
    const a = await storage.get(myCode).catch(() => null);
    if (!lobby.players.find(p => p.code === myCode)) {
      lobby.players.push({ code: myCode, name: a ? a.name : "Player", icon: a ? (a.icon || "🎭") : "🎭", sockId: sock.id });
    }
    sock.join("lobby_" + lobbyId);
    io.to("lobby_" + lobbyId).emit("team_lobby_update", { lobbyId, players: _pubPlayers(lobby, myCode), event: lobby.event, mode: lobby.mode, hostPid: pidFor(lobby.hostCode) });
  });

  sock.on("team_lobby_set_event", ({ lobbyId, event, mode }) => {
    if (!myCode) return;
    const lobby = lobbies.get(lobbyId);
    if (!lobby || lobby.hostCode !== myCode) return;
    lobby.event = event || "classic";
    lobby.mode  = mode  || "2v2";
    lobby.ready = new Set();
    io.to("lobby_" + lobbyId).emit("team_lobby_update", { lobbyId, players: _pubPlayers(lobby, myCode), event: lobby.event, mode: lobby.mode, hostPid: pidFor(lobby.hostCode) });
  });

  sock.on("team_lobby_ready", ({ lobbyId }) => {
    if (!myCode) return;
    const lobby = lobbies.get(lobbyId);
    if (!lobby) return;
    lobby.ready.add(myCode);
    if (lobby.ready.size >= lobby.players.length && lobby.players.length >= 2) {
      io.to("lobby_" + lobbyId).emit("team_lobby_start", { event: lobby.event, mode: lobby.mode, lobbyId, players: _pubPlayers(lobby, myCode) });
      lobbies.delete(lobbyId);
    } else {
      io.to("lobby_" + lobbyId).emit("team_lobby_ready_update", { readyCount: lobby.ready.size, total: lobby.players.length });
    }
  });

  sock.on("team_lobby_leave", ({ lobbyId }) => {
    const lobby = lobbies.get(lobbyId);
    if (lobby) {
      lobby.players = lobby.players.filter(p => p.code !== myCode);
      lobby.ready.delete(myCode);
      sock.leave("lobby_" + lobbyId);
      if (!lobby.players.length) lobbies.delete(lobbyId);
      else io.to("lobby_" + lobbyId).emit("team_lobby_update", { lobbyId, players: _pubPlayers(lobby, myCode), event: lobby.event, mode: lobby.mode, hostPid: pidFor(lobby.hostCode) });
    }
  });

  // ── Team move relay ────────────────────────────────────────────────────────
  sock.on("team_move", ({ lobbyId, move }) => {
    if (!myCode) return;
    sock.to("lobby_" + lobbyId).emit("team_move", { move, fromPid: pidFor(myCode) });
  });

  // ── Suggest-walk relay ─────────────────────────────────────────────────────
  sock.on("suggest_walk", (data) => {
    if (!myCode) return;
    Array.from(sock.rooms).filter(r => r.startsWith("lobby_")).forEach(room => {
      sock.to(room).emit("suggest_walk", { ...data, fromPid: pidFor(myCode) });
    });
  });

  sock.on("suggest_walk_response", (data) => {
    if (!myCode) return;
    Array.from(sock.rooms).filter(r => r.startsWith("lobby_")).forEach(room => {
      sock.to(room).emit("suggest_walk_response", { ...data, fromPid: pidFor(myCode) });
    });
  });

  // ── Disconnect cleanup ─────────────────────────────────────────────────────
  sock.on("disconnect", () => {
    if (!myCode) return;
    onlineSockets.delete(myCode);
    socketToCode.delete(sock.id);
    for (const [lid, lobby] of lobbies) {
      if (!lobby.players.find(p => p.code === myCode)) continue;
      lobby.players = lobby.players.filter(p => p.code !== myCode);
      lobby.ready.delete(myCode);
      if (!lobby.players.length) { lobbies.delete(lid); continue; }
      io.to("lobby_" + lid).emit("team_lobby_update", { lobbyId: lid, players: _pubPlayers(lobby, myCode), event: lobby.event, mode: lobby.mode, hostPid: pidFor(lobby.hostCode) });
    }
  });
});

// SPA fallback
app.get(/^(?!\/api\/).*/, (_req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.use((err, _req, res, _next) => {
  console.error("[error]", err && err.message ? err.message : err);
  res.status(500).json({ error: "Internal error" });
});

// Neon's free compute scales to zero, so the database can be unreachable for a few
// seconds while the service boots. Bind the port immediately and bootstrap the schema
// in the background with retries, instead of serving account routes against no table.
(async () => {
  for (let attempt = 1; attempt <= 6; attempt += 1) {
    try { await storage.init(); return; } catch (e) {
      console.error(`[storage] init failed (attempt ${attempt}/6):`, e.message);
      await new Promise((r) => setTimeout(r, 5000));
    }
  }
  console.error("[storage] giving up — retrying on next restart");
})();

httpServer.listen(PORT, "0.0.0.0", () => {
  console.log(`Chess Star ${APP_VERSION} listening on http://0.0.0.0:${PORT} (storage: ${storage.name})`);
});
