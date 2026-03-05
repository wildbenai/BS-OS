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
const REVIEW_MODES = ["yesno", "score", "emoji"];
const TODAY_CAP = 5;

function id(prefix) {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function defaultStore() {
  return {
    settings: { defaultReviewMode: "score" },
    cards: [],
    blocks: [],
    feedback: [],
    reviewQueue: [],
    reviewResults: [],
    activity: []
  };
}

function normalizeCard(card) {
  const now = new Date().toISOString();
  return {
    id: card.id || id("card"),
    title: String(card.title || "").trim(),
    notes: String(card.notes || "").trim(),
    description: String(card.description || "").trim(),
    lane: LANES.includes(card.lane) ? card.lane : "Inbox",
    reviewMode: REVIEW_MODES.includes(card.reviewMode) ? card.reviewMode : null,
    reviewPrompt: String(card.reviewPrompt || "").trim(),
    scheduledDate: card.scheduledDate ? String(card.scheduledDate) : "",
    scheduledStart: card.scheduledStart ? String(card.scheduledStart) : "",
    scheduledEnd: card.scheduledEnd ? String(card.scheduledEnd) : "",
    checklist: Array.isArray(card.checklist)
      ? card.checklist.map((item) => ({
          id: item.id || id("chk"),
          text: String(item.text || "").trim(),
          done: Boolean(item.done),
          createdAt: item.createdAt || now,
          updatedAt: item.updatedAt || now
        })).filter((x) => x.text)
      : [],
    comments: Array.isArray(card.comments)
      ? card.comments.map((comment) => ({
          id: comment.id || id("cmt"),
          text: String(comment.text || "").trim(),
          createdAt: comment.createdAt || now
        })).filter((x) => x.text)
      : [],
    createdAt: card.createdAt || now,
    updatedAt: card.updatedAt || now
  };
}

function ensureStore() {
  if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
  if (!fs.existsSync(dataFile)) {
    fs.writeFileSync(dataFile, JSON.stringify(defaultStore(), null, 2));
  }
}

function readStore() {
  ensureStore();
  const raw = JSON.parse(fs.readFileSync(dataFile, "utf8"));
  const store = {
    ...defaultStore(),
    ...raw,
    settings: { ...defaultStore().settings, ...(raw.settings || {}) }
  };
  store.cards = Array.isArray(store.cards) ? store.cards.map(normalizeCard).filter((c) => c.title) : [];
  store.blocks = Array.isArray(store.blocks) ? store.blocks : [];
  store.feedback = Array.isArray(store.feedback) ? store.feedback : [];
  store.reviewQueue = Array.isArray(store.reviewQueue) ? store.reviewQueue : [];
  store.reviewResults = Array.isArray(store.reviewResults) ? store.reviewResults : [];
  store.activity = Array.isArray(store.activity) ? store.activity : [];
  return store;
}

function writeStore(data) {
  fs.writeFileSync(dataFile, JSON.stringify(data, null, 2));
}

function countToday(cards) {
  return cards.filter((c) => c.lane === "Today").length;
}

function appendActivity(store, event) {
  store.activity.push({
    id: id("act"),
    createdAt: new Date().toISOString(),
    ...event
  });
  if (store.activity.length > 2000) store.activity = store.activity.slice(-2000);
}

function createReviewQueueItem(store, card) {
  const pending = store.reviewQueue.find((q) => q.cardId === card.id && q.status === "pending");
  if (pending) return pending;

  const checklistPrompts = (card.checklist || [])
    .filter((item) => item.done)
    .map((item) => `Checklist: ${item.text}`);
  const prompts = [
    card.reviewPrompt || `How well did this task go: ${card.title}?`,
    ...checklistPrompts
  ];

  const mode = card.reviewMode || store.settings.defaultReviewMode || "score";
  const item = {
    id: id("rvq"),
    cardId: card.id,
    cardTitle: card.title,
    mode: REVIEW_MODES.includes(mode) ? mode : "score",
    prompts,
    status: "pending",
    createdAt: new Date().toISOString()
  };

  store.reviewQueue.push(item);
  appendActivity(store, {
    type: "review.queue.created",
    cardId: card.id,
    message: `Queued review for \"${card.title}\"`,
    meta: { queueId: item.id, mode: item.mode }
  });
  return item;
}

const app = express();
app.use(express.json());
app.use(express.static(path.join(root, "client")));

app.get("/api/meta", (req, res) => {
  const store = readStore();
  res.json({
    lanes: LANES,
    todayCap: TODAY_CAP,
    todayCount: countToday(store.cards),
    defaultReviewMode: store.settings.defaultReviewMode,
    reviewModes: REVIEW_MODES
  });
});

app.patch("/api/settings", (req, res) => {
  const store = readStore();
  const next = String(req.body.defaultReviewMode || "").trim();
  if (!REVIEW_MODES.includes(next)) return res.status(400).json({ error: "Invalid review mode" });
  store.settings.defaultReviewMode = next;
  writeStore(store);
  res.json(store.settings);
});

app.get("/api/cards", (req, res) => {
  res.json(readStore().cards);
});

app.post("/api/cards", (req, res) => {
  const store = readStore();
  const next = normalizeCard({
    ...req.body,
    lane: req.body.lane || "Inbox",
    reviewMode: req.body.reviewMode || store.settings.defaultReviewMode
  });

  if (!next.title) return res.status(400).json({ error: "Title required" });
  if (!LANES.includes(next.lane)) return res.status(400).json({ error: "Invalid lane" });
  if (next.lane === "Today" && countToday(store.cards) >= TODAY_CAP) {
    return res.status(409).json({ error: `Today lane cap is ${TODAY_CAP}` });
  }

  store.cards.push(next);
  appendActivity(store, {
    type: "card.created",
    cardId: next.id,
    message: `Created card \"${next.title}\" in ${next.lane}`
  });
  if (next.lane === "Done") createReviewQueueItem(store, next);
  writeStore(store);
  res.status(201).json(next);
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

  const updated = normalizeCard({
    ...card,
    ...req.body,
    id: card.id,
    createdAt: card.createdAt,
    updatedAt: new Date().toISOString()
  });

  if (!updated.title) return res.status(400).json({ error: "Title required" });

  store.cards[idx] = updated;

  if (card.title !== updated.title || card.notes !== updated.notes || card.description !== updated.description) {
    appendActivity(store, {
      type: "card.edited",
      cardId: card.id,
      message: `Edited card \"${updated.title}\"`
    });
  }

  if (card.lane !== updated.lane) {
    appendActivity(store, {
      type: "card.moved",
      cardId: card.id,
      message: `Moved \"${updated.title}\" from ${card.lane} to ${updated.lane}`,
      meta: { from: card.lane, to: updated.lane }
    });
    if (updated.lane === "Done") createReviewQueueItem(store, updated);
  }

  writeStore(store);
  res.json(updated);
});

app.delete("/api/cards/:id", (req, res) => {
  const store = readStore();
  const card = store.cards.find((c) => c.id === req.params.id);
  const prev = store.cards.length;
  store.cards = store.cards.filter((c) => c.id !== req.params.id);
  if (store.cards.length === prev) return res.status(404).json({ error: "Card not found" });
  store.reviewQueue = store.reviewQueue.filter((x) => x.cardId !== req.params.id || x.status !== "pending");
  appendActivity(store, {
    type: "card.deleted",
    cardId: req.params.id,
    message: `Deleted card \"${card?.title || req.params.id}\"`
  });
  writeStore(store);
  res.status(204).send();
});

app.post("/api/cards/:id/comments", (req, res) => {
  const store = readStore();
  const card = store.cards.find((c) => c.id === req.params.id);
  if (!card) return res.status(404).json({ error: "Card not found" });
  const text = String(req.body.text || "").trim();
  if (!text) return res.status(400).json({ error: "Comment text required" });

  const comment = { id: id("cmt"), text, createdAt: new Date().toISOString() };
  card.comments.push(comment);
  card.updatedAt = new Date().toISOString();
  appendActivity(store, {
    type: "card.comment.added",
    cardId: card.id,
    message: `Added comment to \"${card.title}\"`
  });
  writeStore(store);
  res.status(201).json(comment);
});

app.post("/api/cards/:id/checklist", (req, res) => {
  const store = readStore();
  const card = store.cards.find((c) => c.id === req.params.id);
  if (!card) return res.status(404).json({ error: "Card not found" });
  const text = String(req.body.text || "").trim();
  if (!text) return res.status(400).json({ error: "Checklist text required" });

  const item = { id: id("chk"), text, done: false, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
  card.checklist.push(item);
  card.updatedAt = new Date().toISOString();
  appendActivity(store, {
    type: "card.checklist.added",
    cardId: card.id,
    message: `Added checklist item to \"${card.title}\"`,
    meta: { checklistId: item.id }
  });
  writeStore(store);
  res.status(201).json(item);
});

app.patch("/api/cards/:id/checklist/:itemId", (req, res) => {
  const store = readStore();
  const card = store.cards.find((c) => c.id === req.params.id);
  if (!card) return res.status(404).json({ error: "Card not found" });
  const idx = card.checklist.findIndex((x) => x.id === req.params.itemId);
  if (idx === -1) return res.status(404).json({ error: "Checklist item not found" });

  const current = card.checklist[idx];
  const updated = {
    ...current,
    text: req.body.text !== undefined ? String(req.body.text).trim() : current.text,
    done: req.body.done !== undefined ? Boolean(req.body.done) : current.done,
    updatedAt: new Date().toISOString()
  };
  if (!updated.text) return res.status(400).json({ error: "Checklist text required" });

  card.checklist[idx] = updated;
  card.updatedAt = new Date().toISOString();
  appendActivity(store, {
    type: "card.checklist.updated",
    cardId: card.id,
    message: `${updated.done ? "Completed" : "Updated"} checklist item on \"${card.title}\"`,
    meta: { checklistId: updated.id, done: updated.done }
  });
  writeStore(store);
  res.json(updated);
});

app.delete("/api/cards/:id/checklist/:itemId", (req, res) => {
  const store = readStore();
  const card = store.cards.find((c) => c.id === req.params.id);
  if (!card) return res.status(404).json({ error: "Card not found" });
  const before = card.checklist.length;
  card.checklist = card.checklist.filter((x) => x.id !== req.params.itemId);
  if (card.checklist.length === before) return res.status(404).json({ error: "Checklist item not found" });
  card.updatedAt = new Date().toISOString();
  appendActivity(store, {
    type: "card.checklist.deleted",
    cardId: card.id,
    message: `Removed checklist item from \"${card.title}\"`
  });
  writeStore(store);
  res.status(204).send();
});

app.get("/api/activity", (req, res) => {
  const store = readStore();
  const cardId = String(req.query.cardId || "").trim();
  const limit = Number(req.query.limit || 100);
  const rows = cardId ? store.activity.filter((x) => x.cardId === cardId) : store.activity;
  res.json(rows.slice(-limit).reverse());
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

app.get("/api/review/queue", (req, res) => {
  const store = readStore();
  const queue = store.reviewQueue
    .filter((x) => x.status === "pending")
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  res.json(queue);
});

app.post("/api/review/respond", (req, res) => {
  const queueId = String(req.body.queueId || "").trim();
  const value = String(req.body.value || "").trim();
  const note = String(req.body.note || "").trim();
  if (!queueId || !value) return res.status(400).json({ error: "queueId and value required" });

  const store = readStore();
  const item = store.reviewQueue.find((x) => x.id === queueId && x.status === "pending");
  if (!item) return res.status(404).json({ error: "Review item not found" });

  item.status = "done";
  item.completedAt = new Date().toISOString();

  const result = {
    id: id("rvr"),
    queueId: item.id,
    cardId: item.cardId,
    mode: item.mode,
    value,
    note,
    prompts: item.prompts,
    createdAt: item.completedAt
  };

  store.reviewResults.push(result);
  appendActivity(store, {
    type: "review.completed",
    cardId: item.cardId,
    message: `Completed ${item.mode} review for \"${item.cardTitle}\"`,
    meta: { queueId: item.id, value }
  });
  writeStore(store);
  res.status(201).json(result);
});

app.get("/api/review/results", (req, res) => {
  const store = readStore();
  const limit = Number(req.query.limit || 30);
  res.json(store.reviewResults.slice(-limit).reverse());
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

const port = Number(process.env.PORT || 3100);
app.listen(port, () => {
  console.log(`decision-os listening on http://localhost:${port}`);
});
