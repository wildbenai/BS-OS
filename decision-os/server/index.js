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
const GROUP_ROLES = ["owner", "adult", "member", "child"];

function id(prefix) {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function defaultStore() {
  const now = new Date().toISOString();
  const ownerId = "user_owner";
  const groupId = "group_family";
  return {
    settings: {
      defaultReviewMode: "score",
      reviewPromptTemplates: {
        quick: "How well did this task go: {{title}}?",
        reflect: "What worked, what failed, and what to adjust next time for {{title}}?",
        decision: "What decision did this task validate or invalidate for {{title}}?"
      },
      defaultReviewPromptTemplate: "quick",
      googleAdapter: {
        enabled: false,
        readEnabled: true,
        writeEnabled: false,
        calendarId: "primary",
        mockMode: true,
        sourceLabel: "google"
      },
      councilHooksEnabled: true
    },
    users: [
      { id: ownerId, displayName: "Owner", email: "owner@local", isPlaceholder: false, createdAt: now },
      { id: "user_placeholder_1", displayName: "Placeholder Adult", email: "adult.placeholder@local", isPlaceholder: true, createdAt: now },
      { id: "user_placeholder_2", displayName: "Placeholder Member", email: "member.placeholder@local", isPlaceholder: true, createdAt: now }
    ],
    groups: [{ id: groupId, name: "Default Group", createdAt: now }],
    memberships: [
      { id: id("mem"), userId: ownerId, groupId, role: "owner", createdAt: now },
      { id: id("mem"), userId: "user_placeholder_1", groupId, role: "adult", createdAt: now },
      { id: id("mem"), userId: "user_placeholder_2", groupId, role: "member", createdAt: now }
    ],
    cards: [],
    blocks: [],
    feedback: [],
    reviewQueue: [],
    reviewResults: [],
    activity: [],
    integrations: {
      google: {
        lastImportAt: null,
        lastImportStatus: "never",
        importedCount: 0,
        credentialsPresent: false
      }
    }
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
    reviewTemplateKey: String(card.reviewTemplateKey || "").trim() || null,
    reviewRequired: card.reviewRequired !== undefined ? Boolean(card.reviewRequired) : true,
    decisionContext: String(card.decisionContext || "").trim(),
    ownerUserId: String(card.ownerUserId || "").trim(),
    taskStatus: String(card.taskStatus || (card.lane === "Done" ? "done" : "todo")).trim(),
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

function normalizeBlock(block) {
  return {
    id: block.id || id("block"),
    title: String(block.title || "").trim(),
    date: String(block.date || "").trim(),
    start: String(block.start || "").trim(),
    end: String(block.end || "").trim(),
    notes: String(block.notes || "").trim(),
    source: String(block.source || "local").trim() || "local",
    sourceId: String(block.sourceId || "").trim(),
    linkedCardId: String(block.linkedCardId || "").trim(),
    ownerUserId: String(block.ownerUserId || "").trim(),
    eventType: String(block.eventType || "family").trim(),
    createdAt: block.createdAt || new Date().toISOString()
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
  const baseline = defaultStore();
  const store = {
    ...baseline,
    ...raw,
    settings: {
      ...baseline.settings,
      ...(raw.settings || {}),
      reviewPromptTemplates: {
        ...baseline.settings.reviewPromptTemplates,
        ...(raw.settings?.reviewPromptTemplates || {})
      },
      googleAdapter: {
        ...baseline.settings.googleAdapter,
        ...(raw.settings?.googleAdapter || {})
      }
    },
    integrations: {
      ...baseline.integrations,
      ...(raw.integrations || {}),
      google: {
        ...baseline.integrations.google,
        ...(raw.integrations?.google || {})
      }
    }
  };

  store.cards = Array.isArray(store.cards) ? store.cards.map(normalizeCard).filter((c) => c.title) : [];
  store.blocks = Array.isArray(store.blocks) ? store.blocks.map(normalizeBlock).filter((b) => b.title) : [];
  store.feedback = Array.isArray(store.feedback) ? store.feedback : [];
  store.reviewQueue = Array.isArray(store.reviewQueue) ? store.reviewQueue : [];
  store.reviewResults = Array.isArray(store.reviewResults) ? store.reviewResults : [];
  store.activity = Array.isArray(store.activity) ? store.activity : [];
  store.users = Array.isArray(store.users) ? store.users : baseline.users;
  store.groups = Array.isArray(store.groups) ? store.groups : baseline.groups;
  store.memberships = Array.isArray(store.memberships) ? store.memberships : baseline.memberships;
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
  if (store.activity.length > 2500) store.activity = store.activity.slice(-2500);
}

function resolvePrompt(card, settings) {
  if (card.reviewPrompt) return card.reviewPrompt;
  const key = card.reviewTemplateKey || settings.defaultReviewPromptTemplate || "quick";
  const tmpl = settings.reviewPromptTemplates?.[key] || "How well did this task go: {{title}}?";
  return tmpl.replaceAll("{{title}}", card.title || "this task");
}

function createReviewQueueItem(store, card) {
  const pending = store.reviewQueue.find((q) => q.cardId === card.id && q.status === "pending");
  if (pending) return pending;

  const completedChecklist = (card.checklist || [])
    .filter((item) => item.done)
    .map((item) => `Checklist completion: ${item.text}`);

  const mode = card.reviewMode || store.settings.defaultReviewMode || "score";
  const item = {
    id: id("rvq"),
    cardId: card.id,
    cardTitle: card.title,
    mode: REVIEW_MODES.includes(mode) ? mode : "score",
    prompts: [resolvePrompt(card, store.settings), ...completedChecklist],
    templateKey: card.reviewTemplateKey || store.settings.defaultReviewPromptTemplate,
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

function getIdentity(req, store) {
  const ownerId = store.memberships.find((m) => m.role === "owner")?.userId || store.users[0]?.id;
  const userId = String(req.header("x-user-id") || ownerId || "user_owner").trim();
  const defaultGroupId = store.groups[0]?.id || "group_family";
  const groupId = String(req.header("x-group-id") || defaultGroupId).trim();
  const membership = store.memberships.find((m) => m.userId === userId && m.groupId === groupId);
  return {
    userId,
    groupId,
    role: membership?.role || "member",
    hasMembership: Boolean(membership)
  };
}

function requireRole(write = false) {
  return (req, res, next) => {
    const store = readStore();
    const identity = getIdentity(req, store);
    req.store = store;
    req.identity = identity;

    if (!identity.hasMembership && write) {
      return res.status(403).json({ error: "No group membership. Read-only denied for write endpoint." });
    }

    if (write && identity.role !== "owner") {
      return res.status(403).json({ error: "Only group owner can write. Non-owner is read-only by default." });
    }

    next();
  };
}

function parseTimeMinutes(v) {
  if (!v || !/^\d{2}:\d{2}$/.test(v)) return null;
  const [h, m] = v.split(":").map(Number);
  return h * 60 + m;
}

function detectConflicts(store) {
  const entries = [];

  for (const block of store.blocks) {
    entries.push({
      kind: "block",
      id: block.id,
      title: block.title,
      date: block.date,
      start: block.start,
      end: block.end
    });
  }

  for (const card of store.cards.filter((c) => c.scheduledDate && c.scheduledStart && c.scheduledEnd)) {
    entries.push({
      kind: "task",
      id: card.id,
      title: card.title,
      date: card.scheduledDate,
      start: card.scheduledStart,
      end: card.scheduledEnd
    });
  }

  const conflicts = [];
  for (let i = 0; i < entries.length; i++) {
    for (let j = i + 1; j < entries.length; j++) {
      const a = entries[i];
      const b = entries[j];
      if (a.date !== b.date) continue;
      const aS = parseTimeMinutes(a.start);
      const aE = parseTimeMinutes(a.end);
      const bS = parseTimeMinutes(b.start);
      const bE = parseTimeMinutes(b.end);
      if ([aS, aE, bS, bE].some((x) => x === null)) continue;
      if (aS < bE && bS < aE) {
        const moveTarget = b.kind === "task" ? b : a;
        conflicts.push({
          id: id("conf"),
          date: a.date,
          a,
          b,
          severity: "overlap",
          suggestion: `Move \"${moveTarget.title}\" to ${a.end}-${b.start > a.end ? b.start : "later"}, or convert one item to flexible window.`
        });
      }
    }
  }

  return conflicts;
}

const app = express();
app.use(express.json());
app.use(express.static(path.join(root, "client")));

app.get("/api/meta", requireRole(false), (req, res) => {
  const store = req.store;
  res.json({
    lanes: LANES,
    todayCap: TODAY_CAP,
    todayCount: countToday(store.cards),
    defaultReviewMode: store.settings.defaultReviewMode,
    reviewModes: REVIEW_MODES,
    identity: req.identity,
    reviewPromptTemplates: store.settings.reviewPromptTemplates,
    defaultReviewPromptTemplate: store.settings.defaultReviewPromptTemplate,
    googleAdapter: store.settings.googleAdapter,
    integrations: store.integrations
  });
});

app.get("/api/access", requireRole(false), (req, res) => {
  const store = req.store;
  res.json({
    identity: req.identity,
    users: store.users,
    groups: store.groups,
    memberships: store.memberships
  });
});

app.post("/api/access/placeholders", requireRole(true), (req, res) => {
  const store = req.store;
  const name = String(req.body.displayName || "").trim();
  const groupId = String(req.body.groupId || req.identity.groupId).trim();
  const role = String(req.body.role || "member").trim();
  if (!name) return res.status(400).json({ error: "displayName required" });
  if (!GROUP_ROLES.includes(role) || role === "owner") return res.status(400).json({ error: "role must be adult/member/child" });

  const user = {
    id: id("user"),
    displayName: name,
    email: `${name.toLowerCase().replace(/[^a-z0-9]/g, ".")}@placeholder.local`,
    isPlaceholder: true,
    createdAt: new Date().toISOString()
  };

  const membership = {
    id: id("mem"),
    userId: user.id,
    groupId,
    role,
    createdAt: new Date().toISOString()
  };

  store.users.push(user);
  store.memberships.push(membership);
  appendActivity(store, {
    type: "group.member.placeholder.added",
    message: `Added placeholder ${name} (${role}) to group ${groupId}`
  });
  writeStore(store);
  res.status(201).json({ user, membership });
});

app.patch("/api/settings", requireRole(true), (req, res) => {
  const store = req.store;

  const nextMode = req.body.defaultReviewMode !== undefined
    ? String(req.body.defaultReviewMode || "").trim()
    : store.settings.defaultReviewMode;
  if (!REVIEW_MODES.includes(nextMode)) return res.status(400).json({ error: "Invalid review mode" });

  store.settings.defaultReviewMode = nextMode;

  if (req.body.defaultReviewPromptTemplate !== undefined) {
    const key = String(req.body.defaultReviewPromptTemplate || "").trim();
    if (!store.settings.reviewPromptTemplates[key]) return res.status(400).json({ error: "Unknown default review prompt template" });
    store.settings.defaultReviewPromptTemplate = key;
  }

  if (req.body.reviewPromptTemplates && typeof req.body.reviewPromptTemplates === "object") {
    for (const [k, v] of Object.entries(req.body.reviewPromptTemplates)) {
      if (!k.trim() || !String(v || "").trim()) continue;
      store.settings.reviewPromptTemplates[k.trim()] = String(v).trim();
    }
  }

  if (req.body.googleAdapter && typeof req.body.googleAdapter === "object") {
    store.settings.googleAdapter = {
      ...store.settings.googleAdapter,
      ...req.body.googleAdapter,
      writeEnabled: false
    };
  }

  writeStore(store);
  res.json(store.settings);
});

app.get("/api/cards", requireRole(false), (req, res) => {
  res.json(req.store.cards);
});

app.post("/api/cards", requireRole(true), (req, res) => {
  const store = req.store;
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
  if (next.lane === "Done" && next.reviewRequired) createReviewQueueItem(store, next);
  writeStore(store);
  res.status(201).json(next);
});

app.patch("/api/cards/:id", requireRole(true), (req, res) => {
  const store = req.store;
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

  if (card.lane !== updated.lane) {
    appendActivity(store, {
      type: "card.moved",
      cardId: card.id,
      message: `Moved \"${updated.title}\" from ${card.lane} to ${updated.lane}`,
      meta: { from: card.lane, to: updated.lane }
    });
  }

  const doneTransition = card.lane !== "Done" && updated.lane === "Done";
  const staysDone = card.lane === "Done" && updated.lane === "Done";
  if ((doneTransition || staysDone) && updated.reviewRequired) {
    createReviewQueueItem(store, updated);
  }

  writeStore(store);
  res.json(updated);
});

app.delete("/api/cards/:id", requireRole(true), (req, res) => {
  const store = req.store;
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

app.post("/api/cards/:id/comments", requireRole(true), (req, res) => {
  const store = req.store;
  const card = store.cards.find((c) => c.id === req.params.id);
  if (!card) return res.status(404).json({ error: "Card not found" });
  const text = String(req.body.text || "").trim();
  if (!text) return res.status(400).json({ error: "Comment text required" });

  const comment = { id: id("cmt"), text, createdAt: new Date().toISOString() };
  card.comments.push(comment);
  card.updatedAt = new Date().toISOString();
  writeStore(store);
  res.status(201).json(comment);
});

app.post("/api/cards/:id/checklist", requireRole(true), (req, res) => {
  const store = req.store;
  const card = store.cards.find((c) => c.id === req.params.id);
  if (!card) return res.status(404).json({ error: "Card not found" });
  const text = String(req.body.text || "").trim();
  if (!text) return res.status(400).json({ error: "Checklist text required" });

  const item = { id: id("chk"), text, done: false, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
  card.checklist.push(item);
  card.updatedAt = new Date().toISOString();
  writeStore(store);
  res.status(201).json(item);
});

app.patch("/api/cards/:id/checklist/:itemId", requireRole(true), (req, res) => {
  const store = req.store;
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
  writeStore(store);
  res.json(updated);
});

app.delete("/api/cards/:id/checklist/:itemId", requireRole(true), (req, res) => {
  const store = req.store;
  const card = store.cards.find((c) => c.id === req.params.id);
  if (!card) return res.status(404).json({ error: "Card not found" });
  const before = card.checklist.length;
  card.checklist = card.checklist.filter((x) => x.id !== req.params.itemId);
  if (card.checklist.length === before) return res.status(404).json({ error: "Checklist item not found" });
  card.updatedAt = new Date().toISOString();
  writeStore(store);
  res.status(204).send();
});

app.get("/api/activity", requireRole(false), (req, res) => {
  const store = req.store;
  const cardId = String(req.query.cardId || "").trim();
  const limit = Number(req.query.limit || 100);
  const rows = cardId ? store.activity.filter((x) => x.cardId === cardId) : store.activity;
  res.json(rows.slice(-limit).reverse());
});

app.get("/api/blocks", requireRole(false), (req, res) => res.json(req.store.blocks));

app.post("/api/blocks", requireRole(true), (req, res) => {
  const store = req.store;
  const block = normalizeBlock(req.body || {});
  if (!block.title || !block.date || !block.start || !block.end) {
    return res.status(400).json({ error: "title/date/start/end required" });
  }

  store.blocks.push(block);
  store.blocks.sort((a, b) => `${a.date} ${a.start}`.localeCompare(`${b.date} ${b.start}`));
  writeStore(store);
  res.status(201).json(block);
});

app.patch("/api/blocks/:id", requireRole(true), (req, res) => {
  const store = req.store;
  const idx = store.blocks.findIndex((b) => b.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: "Block not found" });
  const block = store.blocks[idx];

  const updated = normalizeBlock({ ...block, ...req.body, id: block.id, createdAt: block.createdAt });
  if (!updated.title || !updated.date || !updated.start || !updated.end) {
    return res.status(400).json({ error: "title/date/start/end required" });
  }

  store.blocks[idx] = updated;
  store.blocks.sort((a, b) => `${a.date} ${a.start}`.localeCompare(`${b.date} ${b.start}`));
  writeStore(store);
  res.json(updated);
});

app.delete("/api/blocks/:id", requireRole(true), (req, res) => {
  const store = req.store;
  const prev = store.blocks.length;
  store.blocks = store.blocks.filter((b) => b.id !== req.params.id);
  if (store.blocks.length === prev) return res.status(404).json({ error: "Block not found" });
  writeStore(store);
  res.status(204).send();
});

app.get("/api/review/queue", requireRole(false), (req, res) => {
  const queue = req.store.reviewQueue
    .filter((x) => x.status === "pending")
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  res.json(queue);
});

app.post("/api/review/respond", requireRole(true), (req, res) => {
  const queueId = String(req.body.queueId || "").trim();
  const value = String(req.body.value || "").trim();
  const note = String(req.body.note || "").trim();
  if (!queueId || !value) return res.status(400).json({ error: "queueId and value required" });

  const store = req.store;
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
    templateKey: item.templateKey,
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

app.get("/api/review/results", requireRole(false), (req, res) => {
  const store = req.store;
  const limit = Number(req.query.limit || 50);
  res.json(store.reviewResults.slice(-limit).reverse());
});

app.get("/api/insights/conflicts", requireRole(false), (req, res) => {
  const store = req.store;
  res.json({ conflicts: detectConflicts(store) });
});

app.post("/api/planner/night-before", requireRole(true), (req, res) => {
  const store = req.store;
  const targetDate = String(req.body.date || new Date(Date.now() + 86400000).toISOString().slice(0, 10));
  const unscheduled = store.cards.filter((c) => c.lane !== "Done" && !c.scheduledDate).slice(0, TODAY_CAP);

  const plan = unscheduled.map((card, i) => ({
    cardId: card.id,
    title: card.title,
    suggestedLane: i < TODAY_CAP ? "Today" : "This Week",
    suggestedStart: `${String(9 + i).padStart(2, "0")}:00`,
    suggestedEnd: `${String(10 + i).padStart(2, "0")}:00`,
    targetDate
  }));

  res.json({
    generatedAt: new Date().toISOString(),
    targetDate,
    cap: TODAY_CAP,
    suggestions: plan
  });
});

app.get("/api/planner/council-summary", requireRole(false), (req, res) => {
  const store = req.store;
  const doneToday = store.cards.filter((c) => c.lane === "Done").length;
  const dueSoon = store.cards.filter((c) => c.scheduledDate).length;
  const conflicts = detectConflicts(store).length;

  res.json({
    hooksEnabled: Boolean(store.settings.councilHooksEnabled),
    summary: {
      rook: `Operational load: ${dueSoon} scheduled tasks, ${conflicts} conflicts detected.`,
      ledger: `Delivery status: ${doneToday} done cards, ${store.reviewQueue.filter((q) => q.status === "pending").length} reviews pending.`,
      forge: `Reshape recommendation: move high-impact unscheduled cards into time blocks before 10:00 local.`,
      north: `Prioritize decisions tied to calendar context to reduce reactive work.`
    }
  });
});

app.post("/api/integrations/google/import", requireRole(true), (req, res) => {
  const store = req.store;
  const conf = store.settings.googleAdapter;
  if (!conf.readEnabled) return res.status(400).json({ error: "Google read pathway disabled" });

  const credentialsPresent = Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
  const imported = [];

  if (credentialsPresent && !conf.mockMode) {
    // scaffold only: real adapter intentionally deferred
  }

  if (!credentialsPresent || conf.mockMode) {
    imported.push(
      normalizeBlock({
        title: "[Google] Placeholder sync event",
        date: new Date().toISOString().slice(0, 10),
        start: "10:00",
        end: "11:00",
        notes: "Mock import because credentials are missing or mock mode is enabled.",
        source: conf.sourceLabel || "google",
        sourceId: "mock_google_event_1"
      })
    );
  }

  const existingSourceIds = new Set(store.blocks.map((b) => b.sourceId).filter(Boolean));
  const newlyAdded = imported.filter((item) => !existingSourceIds.has(item.sourceId));
  store.blocks.push(...newlyAdded);
  store.blocks.sort((a, b) => `${a.date} ${a.start}`.localeCompare(`${b.date} ${b.start}`));

  store.integrations.google.lastImportAt = new Date().toISOString();
  store.integrations.google.lastImportStatus = "ok";
  store.integrations.google.importedCount += newlyAdded.length;
  store.integrations.google.credentialsPresent = credentialsPresent;

  appendActivity(store, {
    type: "integration.google.import",
    message: `Imported ${newlyAdded.length} calendar items from Google (${credentialsPresent ? "credentials" : "mock"}).`
  });

  writeStore(store);
  res.json({
    imported: newlyAdded.length,
    mode: credentialsPresent && !conf.mockMode ? "credentialed-scaffold" : "mock",
    writeBackEnabled: false,
    items: newlyAdded
  });
});

app.get("*", (req, res) => {
  res.sendFile(path.join(root, "client", "index.html"));
});

const port = Number(process.env.PORT || 3100);
app.listen(port, () => {
  console.log(`decision-os listening on http://localhost:${port}`);
});
