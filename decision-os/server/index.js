import express from "express";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const root = path.resolve(__dirname, "..");
const dataDir = path.join(root, "data");
const dataFile = path.join(dataDir, "store.json");

const LANES = ["Inbox", "This Week", "Today", "Doing", "Waiting", "Delegated", "Done"];
const TODAY_CAP = 5;

function ensureStore() {
  if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
  if (!fs.existsSync(dataFile)) {
    const seed = { cards: [], blocks: [], feedback: [] };
    fs.writeFileSync(dataFile, JSON.stringify(seed, null, 2));
  }
}

function readStore() {
  ensureStore();
  return JSON.parse(fs.readFileSync(dataFile, "utf8"));
}

function writeStore(data) {
  fs.writeFileSync(dataFile, JSON.stringify(data, null, 2));
}

function id(prefix) {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function countToday(cards) {
  return cards.filter((c) => c.lane === "Today").length;
}

const app = express();
app.use(express.json());
app.use(express.static(path.join(root, "client")));

app.get("/api/meta", (req, res) => {
  const store = readStore();
  res.json({ lanes: LANES, todayCap: TODAY_CAP, todayCount: countToday(store.cards) });
});

app.get("/api/cards", (req, res) => {
  res.json(readStore().cards);
});

app.post("/api/cards", (req, res) => {
  const store = readStore();
  const title = (req.body.title || "").trim();
  const lane = req.body.lane || "Inbox";
  const notes = (req.body.notes || "").trim();

  if (!title) return res.status(400).json({ error: "Title required" });
  if (!LANES.includes(lane)) return res.status(400).json({ error: "Invalid lane" });
  if (lane === "Today" && countToday(store.cards) >= TODAY_CAP) {
    return res.status(409).json({ error: `Today lane cap is ${TODAY_CAP}` });
  }

  const card = {
    id: id("card"),
    title,
    notes,
    lane,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  store.cards.push(card);
  writeStore(store);
  res.status(201).json(card);
});

app.patch("/api/cards/:id", (req, res) => {
  const store = readStore();
  const idx = store.cards.findIndex((c) => c.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: "Card not found" });

  const card = store.cards[idx];
  const nextLane = req.body.lane ?? card.lane;
  if (!LANES.includes(nextLane)) return res.status(400).json({ error: "Invalid lane" });

  if (nextLane === "Today" && card.lane !== "Today") {
    if (countToday(store.cards) >= TODAY_CAP) {
      return res.status(409).json({ error: `Today lane cap is ${TODAY_CAP}` });
    }
  }

  const nextTitle = req.body.title !== undefined ? String(req.body.title).trim() : card.title;
  const nextNotes = req.body.notes !== undefined ? String(req.body.notes).trim() : card.notes;
  if (!nextTitle) return res.status(400).json({ error: "Title required" });

  store.cards[idx] = { ...card, title: nextTitle, notes: nextNotes, lane: nextLane, updatedAt: new Date().toISOString() };
  writeStore(store);
  res.json(store.cards[idx]);
});

app.delete("/api/cards/:id", (req, res) => {
  const store = readStore();
  const prev = store.cards.length;
  store.cards = store.cards.filter((c) => c.id !== req.params.id);
  if (store.cards.length === prev) return res.status(404).json({ error: "Card not found" });
  writeStore(store);
  res.status(204).send();
});

app.get("/api/blocks", (req, res) => res.json(readStore().blocks));

app.post("/api/blocks", (req, res) => {
  const title = String(req.body.title || "").trim();
  const date = String(req.body.date || "").trim();
  const start = String(req.body.start || "").trim();
  const end = String(req.body.end || "").trim();
  const notes = String(req.body.notes || "").trim();
  if (!title || !date || !start || !end) return res.status(400).json({ error: "title/date/start/end required" });

  const store = readStore();
  const block = { id: id("block"), title, date, start, end, notes, createdAt: new Date().toISOString() };
  store.blocks.push(block);
  store.blocks.sort((a, b) => `${a.date} ${a.start}`.localeCompare(`${b.date} ${b.start}`));
  writeStore(store);
  res.status(201).json(block);
});

app.patch("/api/blocks/:id", (req, res) => {
  const store = readStore();
  const idx = store.blocks.findIndex((b) => b.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: "Block not found" });
  const block = store.blocks[idx];

  const updated = {
    ...block,
    title: req.body.title !== undefined ? String(req.body.title).trim() : block.title,
    date: req.body.date !== undefined ? String(req.body.date).trim() : block.date,
    start: req.body.start !== undefined ? String(req.body.start).trim() : block.start,
    end: req.body.end !== undefined ? String(req.body.end).trim() : block.end,
    notes: req.body.notes !== undefined ? String(req.body.notes).trim() : block.notes
  };

  if (!updated.title || !updated.date || !updated.start || !updated.end) {
    return res.status(400).json({ error: "title/date/start/end required" });
  }

  store.blocks[idx] = updated;
  store.blocks.sort((a, b) => `${a.date} ${a.start}`.localeCompare(`${b.date} ${b.start}`));
  writeStore(store);
  res.json(updated);
});

app.delete("/api/blocks/:id", (req, res) => {
  const store = readStore();
  const prev = store.blocks.length;
  store.blocks = store.blocks.filter((b) => b.id !== req.params.id);
  if (store.blocks.length === prev) return res.status(404).json({ error: "Block not found" });
  writeStore(store);
  res.status(204).send();
});

app.get("/api/feedback", (req, res) => {
  const limit = Number(req.query.limit || 20);
  const rows = readStore().feedback.slice(-limit).reverse();
  res.json(rows);
});

app.post("/api/feedback", (req, res) => {
  const mode = String(req.body.mode || "").trim();
  const value = String(req.body.value || "").trim();
  const note = String(req.body.note || "").trim();
  if (!mode || !value) return res.status(400).json({ error: "mode and value required" });

  const store = readStore();
  const item = { id: id("fb"), mode, value, note, createdAt: new Date().toISOString() };
  store.feedback.push(item);
  writeStore(store);
  res.status(201).json(item);
});

app.get("*", (req, res) => {
  res.sendFile(path.join(root, "client", "index.html"));
});

const port = Number(process.env.PORT || 3000);
app.listen(port, () => {
  console.log(`decision-os listening on http://localhost:${port}`);
});
