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
const RECURRENCE_FREQ = ["none", "daily", "weekly", "monthly"];
const MEMBER_WRITE_SCOPES = ["none", "own", "shared"];
const FAMILY_THEMES = ["default", "wife", "kid-unicorn", "kid-sunshine", "unicorn", "rainbow", "space", "dino"];

function inDays(days, hour = 9, minute = 0) {
  const d = new Date();
  d.setHours(hour, minute, 0, 0);
  d.setDate(d.getDate() + days);
  return d;
}
function fmtDate(d) { return d.toISOString().slice(0, 10); }

function familyDemoSeed(now) {
  const ownerId = "user_owner";
  const jordiId = "user_jordi";
  const issyId = "user_issy";
  const sophieId = "user_sophie";
  const d0 = inDays(0), d1 = inDays(1), d2 = inDays(2), d5 = inDays(5), d7 = inDays(7);
  return {
    users: [
      { id: ownerId, displayName: "Parent Admin", email: "owner@local", isPlaceholder: false, createdAt: now },
      { id: jordiId, displayName: "Jordi (Parent)", email: "jordi.placeholder@local", isPlaceholder: true, createdAt: now },
      { id: issyId, displayName: "Issy", email: "issy.placeholder@local", isPlaceholder: true, createdAt: now },
      { id: sophieId, displayName: "Sophie", email: "sophie.placeholder@local", isPlaceholder: true, createdAt: now }
    ],
    memberships: [
      { id: id("mem"), userId: ownerId, groupId: "group_family", role: "owner", createdAt: now },
      { id: id("mem"), userId: jordiId, groupId: "group_family", role: "adult", createdAt: now },
      { id: id("mem"), userId: issyId, groupId: "group_family", role: "child", createdAt: now },
      { id: id("mem"), userId: sophieId, groupId: "group_family", role: "child", createdAt: now }
    ],
    memberProfiles: [
      { id: id("mbr"), userId: ownerId, groupId: "group_family", displayName: "Parent Admin", color: "#4f8cff", role: "owner", theme: "default", animationsEnabled: true, birthday: "", createdAt: now, updatedAt: now },
      { id: id("mbr"), userId: jordiId, groupId: "group_family", displayName: "Jordi", color: "#12b886", role: "adult", theme: "wife", animationsEnabled: true, birthday: "", createdAt: now, updatedAt: now },
      { id: id("mbr"), userId: issyId, groupId: "group_family", displayName: "Issy", color: "#ff6ec7", role: "child", theme: "kid-unicorn", animationsEnabled: true, birthday: "", createdAt: now, updatedAt: now },
      { id: id("mbr"), userId: sophieId, groupId: "group_family", displayName: "Sophie", color: "#64d2ff", role: "child", theme: "kid-sunshine", animationsEnabled: true, birthday: "", createdAt: now, updatedAt: now }
    ],
    blocks: [
      { title: "School drop-off", date: fmtDate(d1), start: "08:15", end: "08:45", ownerUserId: ownerId, eventType: "school", notes: "Lunchboxes + library books" },
      { title: "Piano lesson", date: fmtDate(d1), start: "16:00", end: "16:45", ownerUserId: issyId, eventType: "school", notes: "Bring music folder" },
      { title: "Soccer training", date: fmtDate(d2), start: "17:00", end: "18:00", ownerUserId: sophieId, eventType: "health", notes: "Shin pads + water" },
      { title: "Family dinner (grandma)", date: fmtDate(d5), start: "18:30", end: "20:00", ownerUserId: jordiId, eventType: "family", notes: "Birthday week dinner" },
      { title: "Saturday park picnic", date: fmtDate(d7), start: "11:30", end: "13:30", ownerUserId: "", eventType: "family", notes: "Pack sunscreen" }
    ],
    cards: [
      { title: "Pack school bags", lane: "Today", ownerUserId: ownerId, scheduledDate: fmtDate(d0), scheduledStart: "19:15", scheduledEnd: "19:40", taskStatus: "todo", notes: "Check permission slips" },
      { title: "Buy birthday gift", lane: "This Week", ownerUserId: jordiId, scheduledDate: fmtDate(d2), scheduledStart: "12:30", scheduledEnd: "13:00", taskStatus: "inprogress", notes: "Sophie party for classmate" },
      { title: "Library return", lane: "Today", ownerUserId: issyId, scheduledDate: fmtDate(d0), scheduledStart: "18:45", scheduledEnd: "19:00", taskStatus: "todo", notes: "Find dinosaur book" },
      { title: "Wash soccer kit", lane: "Doing", ownerUserId: sophieId, scheduledDate: fmtDate(d1), scheduledStart: "20:00", scheduledEnd: "20:20", taskStatus: "todo", notes: "Need clean socks for Wednesday" }
    ]
  };
}

function id(prefix) {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function defaultStore() {
  const now = new Date().toISOString();
  const groupId = "group_family";
  const seed = familyDemoSeed(now);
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
      councilHooksEnabled: true,
      permissions: {
        adultWriteScope: "own",
        memberWriteScope: "none",
        childWriteScope: "none"
      },
      printTemplateConfig: {
        showLegend: true,
        showConflicts: true,
        showTasks: true,
        showBlocks: true,
        density: "comfortable",
        branding: "SuttonOS"
      }
    },
    users: seed.users,
    groups: [{ id: groupId, name: "Default Group", createdAt: now }],
    memberships: seed.memberships,
    memberProfiles: seed.memberProfiles,
    cards: seed.cards.map(normalizeCard),
    blocks: seed.blocks.map(normalizeBlock),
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

function normalizeRecurrence(v) {
  if (!v || typeof v !== "object") return null;
  const freq = String(v.freq || "none").toLowerCase();
  if (!RECURRENCE_FREQ.includes(freq) || freq === "none") return null;
  return {
    freq,
    interval: Math.max(1, Number(v.interval || 1)),
    count: Math.max(1, Number(v.count || 1)),
    until: v.until ? String(v.until) : ""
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
    seriesId: String(block.seriesId || "").trim(),
    occurrenceIndex: Number.isFinite(Number(block.occurrenceIndex)) ? Number(block.occurrenceIndex) : 0,
    recurrence: normalizeRecurrence(block.recurrence),
    recurrenceScope: ["single", "future", "all"].includes(String(block.recurrenceScope || "")) ? String(block.recurrenceScope) : "single",
    recurrenceUpdatedFromId: String(block.recurrenceUpdatedFromId || "").trim(),
    createdAt: block.createdAt || new Date().toISOString(),
    updatedAt: block.updatedAt || new Date().toISOString()
  };
}

function ensureStore() {
  if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
  if (!fs.existsSync(dataFile)) fs.writeFileSync(dataFile, JSON.stringify(defaultStore(), null, 2));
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
      },
      permissions: {
        ...baseline.settings.permissions,
        ...(raw.settings?.permissions || {})
      },
      printTemplateConfig: {
        ...baseline.settings.printTemplateConfig,
        ...(raw.settings?.printTemplateConfig || {})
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
  store.memberProfiles = Array.isArray(store.memberProfiles) ? store.memberProfiles : [];
  for (const m of store.memberships) {
    const user = store.users.find((u) => u.id === m.userId);
    const existing = store.memberProfiles.find((p) => p.userId === m.userId && p.groupId === m.groupId);
    if (!existing) {
      const now = new Date().toISOString();
      store.memberProfiles.push({ id: id("mbr"), userId: m.userId, groupId: m.groupId, displayName: user?.displayName || m.userId, color: "#6e7781", role: m.role, theme: "default", animationsEnabled: true, birthday: "", createdAt: now, updatedAt: now });
    }
  }
  store.memberProfiles = store.memberProfiles.map((m) => ({
    ...m,
    theme: FAMILY_THEMES.includes(m.theme) ? m.theme : "default",
    animationsEnabled: m.animationsEnabled !== false,
    birthday: String(m.birthday || "")
  }));
  applyFamilySeedIfEmpty(store);
  return store;
}

function applyFamilySeedIfEmpty(store) {
  if (store.cards.length || store.blocks.length) return store;
  const now = new Date().toISOString();
  const seed = familyDemoSeed(now);
  const userIds = new Set(store.users.map((u) => u.id));
  seed.users.forEach((u) => { if (!userIds.has(u.id)) store.users.push(u); });
  const memberKeys = new Set(store.memberships.map((m) => `${m.userId}:${m.groupId}`));
  seed.memberships.forEach((m) => { if (!memberKeys.has(`${m.userId}:${m.groupId}`)) store.memberships.push(m); });
  const profileKeys = new Set(store.memberProfiles.map((m) => `${m.userId}:${m.groupId}`));
  seed.memberProfiles.forEach((m) => { if (!profileKeys.has(`${m.userId}:${m.groupId}`)) store.memberProfiles.push(m); });
  store.cards = seed.cards.map(normalizeCard);
  store.blocks = seed.blocks.map(normalizeBlock);
  return store;
}

function writeStore(data) { fs.writeFileSync(dataFile, JSON.stringify(data, null, 2)); }
function countToday(cards) { return cards.filter((c) => c.lane === "Today").length; }
function parseTimeMinutes(v) { if (!v || !/^\d{2}:\d{2}$/.test(v)) return null; const [h, m] = v.split(":").map(Number); return h * 60 + m; }
function minutesToTime(minutes) { const m = Math.max(0, Math.min(23 * 60 + 59, minutes)); return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`; }

function appendActivity(store, event) {
  store.activity.push({ id: id("act"), createdAt: new Date().toISOString(), ...event });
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
  const mode = card.reviewMode || store.settings.defaultReviewMode || "score";
  const item = {
    id: id("rvq"),
    cardId: card.id,
    cardTitle: card.title,
    mode: REVIEW_MODES.includes(mode) ? mode : "score",
    prompts: [resolvePrompt(card, store.settings), ...(card.checklist || []).filter((c) => c.done).map((c) => `Checklist completion: ${c.text}`)],
    templateKey: card.reviewTemplateKey || store.settings.defaultReviewPromptTemplate,
    status: "pending",
    createdAt: new Date().toISOString()
  };
  store.reviewQueue.push(item);
  appendActivity(store, { type: "review.queue.created", cardId: card.id, message: `Queued review for \"${card.title}\"`, meta: { queueId: item.id, mode: item.mode } });
  return item;
}

function getIdentity(req, store) {
  const ownerId = store.memberships.find((m) => m.role === "owner")?.userId || store.users[0]?.id;
  const userId = String(req.header("x-user-id") || ownerId || "user_owner").trim();
  const defaultGroupId = store.groups[0]?.id || "group_family";
  const groupId = String(req.header("x-group-id") || defaultGroupId).trim();
  const membership = store.memberships.find((m) => m.userId === userId && m.groupId === groupId);
  return { userId, groupId, role: membership?.role || "member", hasMembership: Boolean(membership) };
}

function requireRole(write = false) {
  return (req, res, next) => {
    const store = readStore();
    const identity = getIdentity(req, store);
    req.store = store;
    req.identity = identity;
    if (!identity.hasMembership && write) return res.status(403).json({ error: "No group membership. Read-only denied for write endpoint." });
    next();
  };
}

function roleWriteScope(identity, store) {
  if (identity.role === "owner") return "all";
  const permissions = store.settings.permissions || {};
  if (identity.role === "adult") return permissions.adultWriteScope || "own";
  if (identity.role === "member") return permissions.memberWriteScope || "none";
  return permissions.childWriteScope || "none";
}

function canWriteForOwner(identity, store, ownerUserId) {
  const scope = roleWriteScope(identity, store);
  if (scope === "all") return true;
  if (scope === "none") return false;
  if (scope === "own") return !ownerUserId || ownerUserId === identity.userId;
  return false;
}

function addDays(dateStr, days) {
  const d = new Date(`${dateStr}T00:00:00`);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

function addMonths(dateStr, months) {
  const d = new Date(`${dateStr}T00:00:00`);
  d.setMonth(d.getMonth() + months);
  return d.toISOString().slice(0, 10);
}

function recurrenceDates(startDate, recurrence, maxCount = 52) {
  if (!recurrence) return [startDate];
  const count = Math.min(maxCount, Math.max(1, Number(recurrence.count || 1)));
  const out = [];
  for (let i = 0; i < count; i++) {
    const date = recurrence.freq === "daily"
      ? addDays(startDate, i * recurrence.interval)
      : recurrence.freq === "weekly"
        ? addDays(startDate, i * 7 * recurrence.interval)
        : addMonths(startDate, i * recurrence.interval);
    if (recurrence.until && date > recurrence.until) break;
    out.push(date);
  }
  return out;
}

function detectConflicts(store, memberId = "") {
  const entries = [];
  for (const block of store.blocks) {
    if (memberId && block.ownerUserId !== memberId) continue;
    entries.push({ kind: "block", id: block.id, title: block.title, date: block.date, start: block.start, end: block.end, ownerUserId: block.ownerUserId });
  }
  for (const card of store.cards.filter((c) => c.scheduledDate && c.scheduledStart && c.scheduledEnd)) {
    if (memberId && card.ownerUserId !== memberId) continue;
    entries.push({ kind: "task", id: card.id, title: card.title, date: card.scheduledDate, start: card.scheduledStart, end: card.scheduledEnd, ownerUserId: card.ownerUserId });
  }

  const conflicts = [];
  for (let i = 0; i < entries.length; i++) {
    for (let j = i + 1; j < entries.length; j++) {
      const a = entries[i]; const b = entries[j];
      if (a.date !== b.date) continue;
      const aS = parseTimeMinutes(a.start); const aE = parseTimeMinutes(a.end); const bS = parseTimeMinutes(b.start); const bE = parseTimeMinutes(b.end);
      if ([aS, aE, bS, bE].some((x) => x === null)) continue;
      if (!(aS < bE && bS < aE)) continue;

      const moveTarget = b.kind === "task" ? b : (a.kind === "task" ? a : b);
      const blocker = moveTarget.id === b.id ? a : b;
      const targetStart = parseTimeMinutes(moveTarget.start);
      const targetEnd = parseTimeMinutes(moveTarget.end);
      const blockerEnd = parseTimeMinutes(blocker.end);
      const duration = targetEnd - targetStart;
      const shiftedStart = blockerEnd;
      const shiftedEnd = blockerEnd + duration;
      const safe = moveTarget.kind === "task" && shiftedEnd <= 23 * 60 + 30;
      const conflictId = `conf_${a.date}_${[a.kind, a.id, b.kind, b.id].sort().join("_")}`;

      conflicts.push({
        id: conflictId,
        date: a.date,
        a,
        b,
        severity: "overlap",
        suggestion: safe
          ? `Shift task \"${moveTarget.title}\" to ${minutesToTime(shiftedStart)}-${minutesToTime(shiftedEnd)}.`
          : "Manual resolve: move one item later or convert to flexible window.",
        actions: safe
          ? [{ type: "shift-task", targetId: moveTarget.id, toDate: moveTarget.date, toStart: minutesToTime(shiftedStart), toEnd: minutesToTime(shiftedEnd), label: `Shift ${moveTarget.title}` }]
          : []
      });
    }
  }
  return conflicts;
}

function escapeHtml(v) { return String(v || "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#039;"); }
function getWeekStart(dateStr) { const d = new Date(`${dateStr}T00:00:00`); const day = d.getDay(); d.setDate(d.getDate() - day); return d.toISOString().slice(0, 10); }
function getWeekRange(weekStart) { return Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)); }

function printDto(store, { memberId = "", mode = "weekly", weekStart = "", month = "" }) {
  const range = mode === "weekly"
    ? getWeekRange(weekStart)
    : (() => { const [y, m] = month.split("-").map(Number); const days = new Date(y, m, 0).getDate(); return Array.from({ length: days }, (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`); })();
  const member = store.memberProfiles.find((p) => p.userId === memberId) || null;
  const blocks = store.blocks.filter((b) => range.includes(b.date) && (!memberId || b.ownerUserId === memberId));
  const tasks = store.cards.filter((c) => range.includes(c.scheduledDate) && (!memberId || c.ownerUserId === memberId));
  const conflicts = detectConflicts(store, memberId).filter((c) => range.includes(c.date));
  const members = store.memberProfiles.filter((p) => p.groupId === (member?.groupId || store.groups[0]?.id));
  return {
    meta: { mode, generatedAt: new Date().toISOString(), memberId, memberName: member?.displayName || "All members", rangeStart: range[0], rangeEnd: range[range.length - 1] },
    config: store.settings.printTemplateConfig,
    members,
    days: range.map((date) => ({ date, blocks: blocks.filter((b) => b.date === date), tasks: tasks.filter((t) => t.scheduledDate === date), conflicts: conflicts.filter((c) => c.date === date) }))
  };
}

function printHtml(dto) {
  const densityPad = dto.config.density === "compact" ? "4px" : "8px";
  return `<!doctype html><html><head><meta charset="utf-8"/><style>
    @page{size:A4;margin:12mm;} body{font-family:Inter,Arial,sans-serif;font-size:12px;color:#111;} h1{margin:0 0 8px;} h2{margin:10px 0 4px;border-bottom:1px solid #ddd;padding-bottom:2px;} .muted{color:#666;font-size:11px;} .day{margin-bottom:8px;} .row{display:flex;gap:8px;padding:${densityPad};border-bottom:1px dashed #ddd;} .time{width:78px;color:#555;} .legend{display:flex;flex-wrap:wrap;gap:8px;margin:6px 0;} .pill{padding:2px 6px;border-radius:999px;color:#fff;font-size:10px;} .conflict{color:#a40e26;font-weight:600;}
  </style></head><body>
  <h1>${escapeHtml(dto.config.branding || "SuttonOS")} — ${escapeHtml(dto.meta.mode)} print</h1>
  <div class="muted">Member: ${escapeHtml(dto.meta.memberName)} · ${escapeHtml(dto.meta.rangeStart)} → ${escapeHtml(dto.meta.rangeEnd)} · generated ${escapeHtml(dto.meta.generatedAt)}</div>
  ${dto.config.showLegend ? `<div class="legend">${dto.members.map((m) => `<span class="pill" style="background:${escapeHtml(m.color || "#6e7781")}">${escapeHtml(m.displayName)} (${escapeHtml(m.role)})</span>`).join("")}</div>` : ""}
  ${dto.days.map((day) => `<section class="day"><h2>${escapeHtml(day.date)}</h2>
    ${(dto.config.showBlocks ? day.blocks : []).map((b) => `<div class="row"><div class="time">${escapeHtml(b.start)}-${escapeHtml(b.end)}</div><div><strong>${escapeHtml(b.title)}</strong> <span class="muted">[block]</span></div></div>`).join("")}
    ${(dto.config.showTasks ? day.tasks : []).map((t) => `<div class="row"><div class="time">${escapeHtml(t.scheduledStart || "--:--")}-${escapeHtml(t.scheduledEnd || "--:--")}</div><div><strong>${escapeHtml(t.title)}</strong> <span class="muted">[task]</span></div></div>`).join("")}
    ${(dto.config.showConflicts ? day.conflicts : []).map((c) => `<div class="row conflict">⚠ Conflict: ${escapeHtml(c.a.title)} ↔ ${escapeHtml(c.b.title)}</div>`).join("")}
  </section>`).join("")}
  </body></html>`;
}

async function renderPdfFromHtml(html) {
  const playwright = await import("playwright");
  const browser = await playwright.chromium.launch({ headless: true });
  const page = await browser.newPage();
  await page.setContent(html, { waitUntil: "networkidle" });
  const buffer = await page.pdf({ format: "A4", printBackground: true });
  await browser.close();
  return buffer;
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
app.get("/api/access", requireRole(false), (req, res) => res.json({ identity: req.identity, users: req.store.users, groups: req.store.groups, memberships: req.store.memberships }));
app.post("/api/access/placeholders", requireRole(true), (req, res) => {
  const store = req.store;
  if (req.identity.role !== "owner") return res.status(403).json({ error: "Owner only" });
  const name = String(req.body.displayName || "").trim();
  const groupId = String(req.body.groupId || req.identity.groupId).trim();
  const role = String(req.body.role || "member").trim();
  if (!name) return res.status(400).json({ error: "displayName required" });
  if (!GROUP_ROLES.includes(role) || role === "owner") return res.status(400).json({ error: "role must be adult/member/child" });
  const user = { id: id("user"), displayName: name, email: `${name.toLowerCase().replace(/[^a-z0-9]/g, ".")}@placeholder.local`, isPlaceholder: true, createdAt: new Date().toISOString() };
  const membership = { id: id("mem"), userId: user.id, groupId, role, createdAt: new Date().toISOString() };
  const now = new Date().toISOString();
  store.users.push(user); store.memberships.push(membership);
  store.memberProfiles.push({ id: id("mbr"), userId: user.id, groupId, displayName: name, color: "#6e7781", role, createdAt: now, updatedAt: now });
  writeStore(store);
  res.status(201).json({ user, membership });
});

app.get("/api/members", requireRole(false), (req, res) => {
  const groupId = String(req.query.groupId || req.identity.groupId);
  const members = req.store.memberProfiles.filter((p) => p.groupId === groupId);
  res.json(members);
});

app.post("/api/members", requireRole(true), (req, res) => {
  if (req.identity.role !== "owner") return res.status(403).json({ error: "Owner only" });
  const store = req.store;
  const userId = String(req.body.userId || "").trim();
  const groupId = String(req.body.groupId || req.identity.groupId).trim();
  const role = String(req.body.role || "member").trim();
  if (!userId) return res.status(400).json({ error: "userId required" });
  if (!GROUP_ROLES.includes(role)) return res.status(400).json({ error: "invalid role" });
  if (store.memberProfiles.find((p) => p.userId === userId && p.groupId === groupId)) return res.status(409).json({ error: "member profile exists" });
  const now = new Date().toISOString();
  const profile = { id: id("mbr"), userId, groupId, displayName: String(req.body.displayName || userId).trim(), color: String(req.body.color || "#6e7781").trim(), role, theme: FAMILY_THEMES.includes(String(req.body.theme || "default").trim()) ? String(req.body.theme || "default").trim() : "default", animationsEnabled: req.body.animationsEnabled !== false, birthday: String(req.body.birthday || ""), createdAt: now, updatedAt: now };
  store.memberProfiles.push(profile);
  writeStore(store);
  res.status(201).json(profile);
});

app.patch("/api/members/:id", requireRole(true), (req, res) => {
  if (req.identity.role !== "owner") return res.status(403).json({ error: "Owner only" });
  const store = req.store;
  const idx = store.memberProfiles.findIndex((m) => m.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: "Member profile not found" });
  const current = store.memberProfiles[idx];
  const nextRole = req.body.role !== undefined ? String(req.body.role).trim() : current.role;
  if (!GROUP_ROLES.includes(nextRole)) return res.status(400).json({ error: "invalid role" });
  const nextTheme = req.body.theme !== undefined ? String(req.body.theme).trim() : (current.theme || "default");
  const updated = {
    ...current,
    displayName: req.body.displayName !== undefined ? String(req.body.displayName).trim() : current.displayName,
    color: req.body.color !== undefined ? String(req.body.color).trim() : current.color,
    role: nextRole,
    theme: FAMILY_THEMES.includes(nextTheme) ? nextTheme : "default",
    animationsEnabled: req.body.animationsEnabled !== undefined ? Boolean(req.body.animationsEnabled) : current.animationsEnabled !== false,
    birthday: req.body.birthday !== undefined ? String(req.body.birthday).trim() : String(current.birthday || ""),
    updatedAt: new Date().toISOString()
  };
  store.memberProfiles[idx] = updated;
  const membership = store.memberships.find((m) => m.userId === updated.userId && m.groupId === updated.groupId);
  if (membership) membership.role = updated.role;
  const user = store.users.find((u) => u.id === updated.userId);
  if (user && updated.displayName) user.displayName = updated.displayName;
  writeStore(store);
  res.json(updated);
});

app.patch("/api/settings", requireRole(true), (req, res) => {
  const store = req.store;
  if (req.identity.role !== "owner") return res.status(403).json({ error: "Owner only" });
  const nextMode = req.body.defaultReviewMode !== undefined ? String(req.body.defaultReviewMode || "").trim() : store.settings.defaultReviewMode;
  if (!REVIEW_MODES.includes(nextMode)) return res.status(400).json({ error: "Invalid review mode" });
  store.settings.defaultReviewMode = nextMode;
  if (req.body.defaultReviewPromptTemplate !== undefined) {
    const key = String(req.body.defaultReviewPromptTemplate || "").trim();
    if (!store.settings.reviewPromptTemplates[key]) return res.status(400).json({ error: "Unknown default review prompt template" });
    store.settings.defaultReviewPromptTemplate = key;
  }
  if (req.body.googleAdapter && typeof req.body.googleAdapter === "object") store.settings.googleAdapter = { ...store.settings.googleAdapter, ...req.body.googleAdapter, writeEnabled: false };
  if (req.body.permissions && typeof req.body.permissions === "object") {
    const next = { ...store.settings.permissions, ...req.body.permissions };
    if (![next.adultWriteScope, next.memberWriteScope, next.childWriteScope].every((x) => MEMBER_WRITE_SCOPES.includes(x))) {
      return res.status(400).json({ error: "Invalid permissions write scope" });
    }
    store.settings.permissions = next;
  }
  if (req.body.printTemplateConfig && typeof req.body.printTemplateConfig === "object") {
    store.settings.printTemplateConfig = { ...store.settings.printTemplateConfig, ...req.body.printTemplateConfig };
  }
  writeStore(store);
  res.json(store.settings);
});

app.get("/api/cards", requireRole(false), (req, res) => {
  const memberId = String(req.query.memberId || "").trim();
  res.json(memberId ? req.store.cards.filter((c) => c.ownerUserId === memberId) : req.store.cards);
});
app.post("/api/cards", requireRole(true), (req, res) => {
  const store = req.store;
  const next = normalizeCard({ ...req.body, lane: req.body.lane || "Inbox", reviewMode: req.body.reviewMode || store.settings.defaultReviewMode });
  if (!canWriteForOwner(req.identity, store, next.ownerUserId)) return res.status(403).json({ error: "Write not permitted for this member scope" });
  if (!next.title) return res.status(400).json({ error: "Title required" });
  if (!LANES.includes(next.lane)) return res.status(400).json({ error: "Invalid lane" });
  if (next.lane === "Today" && countToday(store.cards) >= TODAY_CAP) return res.status(409).json({ error: `Today lane cap is ${TODAY_CAP}` });
  store.cards.push(next);
  if (next.lane === "Done" && next.reviewRequired) createReviewQueueItem(store, next);
  writeStore(store);
  res.status(201).json(next);
});
app.patch("/api/cards/:id", requireRole(true), (req, res) => {
  const store = req.store;
  const idx = store.cards.findIndex((c) => c.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: "Card not found" });
  const card = store.cards[idx];
  if (!canWriteForOwner(req.identity, store, card.ownerUserId)) return res.status(403).json({ error: "Write not permitted for this member scope" });
  const nextLane = req.body.lane ?? card.lane;
  if (!LANES.includes(nextLane)) return res.status(400).json({ error: "Invalid lane" });
  if (nextLane === "Today" && card.lane !== "Today" && countToday(store.cards) >= TODAY_CAP) return res.status(409).json({ error: `Today lane cap is ${TODAY_CAP}` });
  const updated = normalizeCard({ ...card, ...req.body, id: card.id, createdAt: card.createdAt, updatedAt: new Date().toISOString() });
  if (!updated.title) return res.status(400).json({ error: "Title required" });
  store.cards[idx] = updated;
  if ((card.lane !== "Done" && updated.lane === "Done") || (card.lane === "Done" && updated.lane === "Done")) if (updated.reviewRequired) createReviewQueueItem(store, updated);
  writeStore(store);
  res.json(updated);
});
app.delete("/api/cards/:id", requireRole(true), (req, res) => {
  const store = req.store;
  const card = store.cards.find((c) => c.id === req.params.id);
  if (!card) return res.status(404).json({ error: "Card not found" });
  if (!canWriteForOwner(req.identity, store, card.ownerUserId)) return res.status(403).json({ error: "Write not permitted for this member scope" });
  const prev = store.cards.length;
  store.cards = store.cards.filter((c) => c.id !== req.params.id);
  if (store.cards.length === prev) return res.status(404).json({ error: "Card not found" });
  store.reviewQueue = store.reviewQueue.filter((x) => x.cardId !== req.params.id || x.status !== "pending");
  writeStore(store);
  res.status(204).send();
});
app.post("/api/cards/:id/comments", requireRole(true), (req, res) => {
  const store = req.store;
  const card = store.cards.find((c) => c.id === req.params.id);
  if (!card) return res.status(404).json({ error: "Card not found" });
  if (!canWriteForOwner(req.identity, store, card.ownerUserId)) return res.status(403).json({ error: "Write not permitted for this member scope" });
  const text = String(req.body.text || "").trim();
  if (!text) return res.status(400).json({ error: "Comment text required" });
  const comment = { id: id("cmt"), text, createdAt: new Date().toISOString() };
  card.comments.push(comment); card.updatedAt = new Date().toISOString(); writeStore(store); res.status(201).json(comment);
});
app.post("/api/cards/:id/checklist", requireRole(true), (req, res) => {
  const store = req.store;
  const card = store.cards.find((c) => c.id === req.params.id);
  if (!card) return res.status(404).json({ error: "Card not found" });
  if (!canWriteForOwner(req.identity, store, card.ownerUserId)) return res.status(403).json({ error: "Write not permitted for this member scope" });
  const text = String(req.body.text || "").trim();
  if (!text) return res.status(400).json({ error: "Checklist text required" });
  const item = { id: id("chk"), text, done: false, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
  card.checklist.push(item); card.updatedAt = new Date().toISOString(); writeStore(store); res.status(201).json(item);
});
app.patch("/api/cards/:id/checklist/:itemId", requireRole(true), (req, res) => {
  const store = req.store;
  const card = store.cards.find((c) => c.id === req.params.id);
  if (!card) return res.status(404).json({ error: "Card not found" });
  if (!canWriteForOwner(req.identity, store, card.ownerUserId)) return res.status(403).json({ error: "Write not permitted for this member scope" });
  const idx = card.checklist.findIndex((x) => x.id === req.params.itemId);
  if (idx === -1) return res.status(404).json({ error: "Checklist item not found" });
  const current = card.checklist[idx];
  const updated = { ...current, text: req.body.text !== undefined ? String(req.body.text).trim() : current.text, done: req.body.done !== undefined ? Boolean(req.body.done) : current.done, updatedAt: new Date().toISOString() };
  if (!updated.text) return res.status(400).json({ error: "Checklist text required" });
  card.checklist[idx] = updated; card.updatedAt = new Date().toISOString(); writeStore(store); res.json(updated);
});
app.delete("/api/cards/:id/checklist/:itemId", requireRole(true), (req, res) => {
  const store = req.store;
  const card = store.cards.find((c) => c.id === req.params.id);
  if (!card) return res.status(404).json({ error: "Card not found" });
  if (!canWriteForOwner(req.identity, store, card.ownerUserId)) return res.status(403).json({ error: "Write not permitted for this member scope" });
  const before = card.checklist.length;
  card.checklist = card.checklist.filter((x) => x.id !== req.params.itemId);
  if (card.checklist.length === before) return res.status(404).json({ error: "Checklist item not found" });
  card.updatedAt = new Date().toISOString(); writeStore(store); res.status(204).send();
});

app.get("/api/activity", requireRole(false), (req, res) => {
  const store = req.store;
  const cardId = String(req.query.cardId || "").trim();
  const limit = Number(req.query.limit || 100);
  const rows = cardId ? store.activity.filter((x) => x.cardId === cardId) : store.activity;
  res.json(rows.slice(-limit).reverse());
});

app.get("/api/blocks", requireRole(false), (req, res) => {
  const memberId = String(req.query.memberId || "").trim();
  res.json(memberId ? req.store.blocks.filter((b) => b.ownerUserId === memberId) : req.store.blocks);
});
app.post("/api/blocks", requireRole(true), (req, res) => {
  const store = req.store;
  const body = req.body || {};
  const recurrence = normalizeRecurrence(body.recurrence || (body.recurrenceFreq && body.recurrenceFreq !== "none" ? { freq: body.recurrenceFreq, count: Number(body.recurrenceCount || 1), interval: 1 } : null));
  const base = normalizeBlock({ ...body, recurrence: null });
  if (!base.title || !base.date || !base.start || !base.end) return res.status(400).json({ error: "title/date/start/end required" });
  if (!canWriteForOwner(req.identity, store, base.ownerUserId)) return res.status(403).json({ error: "Write not permitted for this member scope" });

  const created = [];
  if (!recurrence) {
    created.push(base);
  } else {
    const seriesId = body.seriesId || id("series");
    recurrenceDates(base.date, recurrence).forEach((date, occurrenceIndex) => {
      created.push(normalizeBlock({ ...base, id: id("block"), date, seriesId, occurrenceIndex, recurrence }));
    });
  }

  store.blocks.push(...created);
  store.blocks.sort((a, b) => `${a.date} ${a.start}`.localeCompare(`${b.date} ${b.start}`));
  writeStore(store);
  res.status(201).json(created.length === 1 ? created[0] : { createdCount: created.length, items: created });
});

app.patch("/api/blocks/:id", requireRole(true), (req, res) => {
  const store = req.store;
  const idx = store.blocks.findIndex((b) => b.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: "Block not found" });
  const target = store.blocks[idx];
  if (!canWriteForOwner(req.identity, store, target.ownerUserId)) return res.status(403).json({ error: "Write not permitted for this member scope" });
  const scope = String(req.query.scope || req.body.scope || "single").toLowerCase();
  const effectiveDate = target.date;

  const applyTo = store.blocks.filter((b) => {
    if (!target.seriesId || !["future", "all"].includes(scope)) return b.id === target.id;
    if (b.seriesId !== target.seriesId) return false;
    return scope === "all" ? true : b.date >= effectiveDate;
  });

  if (!applyTo.length) return res.status(404).json({ error: "No matching blocks for scope" });
  const updatedItems = applyTo.map((original) => {
    const candidate = normalizeBlock({ ...original, ...req.body, id: original.id, createdAt: original.createdAt, updatedAt: new Date().toISOString() });
    if (!candidate.title || !candidate.date || !candidate.start || !candidate.end) throw new Error("title/date/start/end required");
    return candidate;
  });

  for (const updated of updatedItems) {
    const writeIdx = store.blocks.findIndex((b) => b.id === updated.id);
    if (writeIdx >= 0) store.blocks[writeIdx] = updated;
  }
  store.blocks.sort((a, b) => `${a.date} ${a.start}`.localeCompare(`${b.date} ${b.start}`));
  writeStore(store);
  res.json(scope === "single" ? updatedItems[0] : { scope, updatedCount: updatedItems.length, items: updatedItems });
});

app.delete("/api/blocks/:id", requireRole(true), (req, res) => {
  const store = req.store;
  const target = store.blocks.find((b) => b.id === req.params.id);
  if (!target) return res.status(404).json({ error: "Block not found" });
  if (!canWriteForOwner(req.identity, store, target.ownerUserId)) return res.status(403).json({ error: "Write not permitted for this member scope" });
  const scope = String(req.query.scope || "single").toLowerCase();
  const prev = store.blocks.length;
  store.blocks = store.blocks.filter((b) => {
    if (!target.seriesId || !["future", "all"].includes(scope)) return b.id !== target.id;
    if (b.seriesId !== target.seriesId) return true;
    return scope === "all" ? false : b.date < target.date;
  });
  writeStore(store);
  res.status(200).json({ deleted: prev - store.blocks.length, scope });
});

app.get("/api/review/queue", requireRole(false), (req, res) => res.json(req.store.reviewQueue.filter((x) => x.status === "pending").sort((a, b) => a.createdAt.localeCompare(b.createdAt))));
app.post("/api/review/respond", requireRole(true), (req, res) => {
  const queueId = String(req.body.queueId || "").trim();
  const value = String(req.body.value || "").trim();
  const note = String(req.body.note || "").trim();
  if (!queueId || !value) return res.status(400).json({ error: "queueId and value required" });
  const store = req.store;
  const item = store.reviewQueue.find((x) => x.id === queueId && x.status === "pending");
  if (!item) return res.status(404).json({ error: "Review item not found" });
  const card = store.cards.find((c) => c.id === item.cardId);
  if (card && !canWriteForOwner(req.identity, store, card.ownerUserId)) return res.status(403).json({ error: "Write not permitted for this member scope" });
  item.status = "done"; item.completedAt = new Date().toISOString();
  const result = { id: id("rvr"), queueId: item.id, cardId: item.cardId, mode: item.mode, value, note, prompts: item.prompts, templateKey: item.templateKey, createdAt: item.completedAt };
  store.reviewResults.push(result); writeStore(store); res.status(201).json(result);
});

app.post("/api/review/respond-batch", requireRole(true), (req, res) => {
  const responses = Array.isArray(req.body.responses) ? req.body.responses : [];
  const store = req.store;
  const results = [];
  for (const r of responses) {
    const queueId = String(r.queueId || "").trim();
    const value = String(r.value || "").trim();
    if (!queueId || !value) continue;
    const item = store.reviewQueue.find((x) => x.id === queueId && x.status === "pending");
    if (!item) continue;
    const card = store.cards.find((c) => c.id === item.cardId);
    if (card && !canWriteForOwner(req.identity, store, card.ownerUserId)) continue;
    item.status = "done"; item.completedAt = new Date().toISOString();
    const result = { id: id("rvr"), queueId: item.id, cardId: item.cardId, mode: item.mode, value, note: String(r.note || "").trim(), prompts: item.prompts, templateKey: item.templateKey, createdAt: item.completedAt };
    store.reviewResults.push(result);
    results.push(result);
  }
  writeStore(store);
  res.status(201).json({ processed: results.length, results });
});

app.get("/api/review/results", requireRole(false), (req, res) => {
  const limit = Number(req.query.limit || 50);
  res.json(req.store.reviewResults.slice(-limit).reverse());
});

app.get("/api/insights/conflicts", requireRole(false), (req, res) => res.json({ conflicts: detectConflicts(req.store) }));
app.post("/api/insights/conflicts/apply", requireRole(true), (req, res) => {
  const { conflictId, actionType } = req.body || {};
  const store = req.store;
  const conflict = detectConflicts(store).find((c) => c.id === conflictId);
  if (!conflict) return res.status(404).json({ error: "Conflict not found" });
  const action = conflict.actions.find((a) => a.type === (actionType || "shift-task"));
  if (!action) return res.status(400).json({ error: "No safe action available" });

  const card = store.cards.find((c) => c.id === action.targetId);
  if (!card) return res.status(404).json({ error: "Target task not found" });
  card.scheduledDate = action.toDate;
  card.scheduledStart = action.toStart;
  card.scheduledEnd = action.toEnd;
  card.updatedAt = new Date().toISOString();
  writeStore(store);
  res.json({ ok: true, updatedCardId: card.id, toDate: card.scheduledDate, toStart: card.scheduledStart, toEnd: card.scheduledEnd });
});

app.post("/api/planner/night-before", requireRole(true), (req, res) => {
  const store = req.store;
  const targetDate = String(req.body.date || new Date(Date.now() + 86400000).toISOString().slice(0, 10));
  const unscheduled = store.cards.filter((c) => c.lane !== "Done" && !c.scheduledDate).slice(0, TODAY_CAP);
  const plan = unscheduled.map((card, i) => ({ cardId: card.id, title: card.title, suggestedLane: i < TODAY_CAP ? "Today" : "This Week", suggestedStart: `${String(9 + i).padStart(2, "0")}:00`, suggestedEnd: `${String(10 + i).padStart(2, "0")}:00`, targetDate }));
  res.json({ generatedAt: new Date().toISOString(), targetDate, cap: TODAY_CAP, suggestions: plan });
});
app.get("/api/planner/council-summary", requireRole(false), (req, res) => {
  const store = req.store;
  const doneToday = store.cards.filter((c) => c.lane === "Done").length;
  const dueSoon = store.cards.filter((c) => c.scheduledDate).length;
  const conflicts = detectConflicts(store).length;
  res.json({ hooksEnabled: Boolean(store.settings.councilHooksEnabled), summary: { rook: `Operational load: ${dueSoon} scheduled tasks, ${conflicts} conflicts detected.`, ledger: `Delivery status: ${doneToday} done cards, ${store.reviewQueue.filter((q) => q.status === "pending").length} reviews pending.`, forge: "Reshape recommendation: move high-impact unscheduled cards into time blocks before 10:00 local.", north: "Prioritize decisions tied to calendar context to reduce reactive work." } });
});

app.post("/api/integrations/google/import", requireRole(true), (req, res) => {
  const store = req.store;
  if (req.identity.role !== "owner") return res.status(403).json({ error: "Owner only" });
  const conf = store.settings.googleAdapter;
  if (!conf.readEnabled) return res.status(400).json({ error: "Google read pathway disabled" });
  const credentialsPresent = Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
  const imported = [normalizeBlock({ title: "[Google] Placeholder sync event", date: new Date().toISOString().slice(0, 10), start: "10:00", end: "11:00", notes: "Mock import because credentials are missing or mock mode is enabled.", source: conf.sourceLabel || "google", sourceId: "mock_google_event_1" })];
  const existingSourceIds = new Set(store.blocks.map((b) => b.sourceId).filter(Boolean));
  const newlyAdded = imported.filter((item) => !existingSourceIds.has(item.sourceId));
  store.blocks.push(...newlyAdded);
  store.blocks.sort((a, b) => `${a.date} ${a.start}`.localeCompare(`${b.date} ${b.start}`));
  store.integrations.google.lastImportAt = new Date().toISOString();
  store.integrations.google.lastImportStatus = "ok";
  store.integrations.google.importedCount += newlyAdded.length;
  store.integrations.google.credentialsPresent = credentialsPresent;
  writeStore(store);
  res.json({ imported: newlyAdded.length, mode: credentialsPresent && !conf.mockMode ? "credentialed-scaffold" : "mock", writeBackEnabled: false, items: newlyAdded });
});

app.post("/api/calendar/events/:id/recurrence-update", requireRole(true), (req, res) => {
  const store = req.store;
  const target = store.blocks.find((b) => b.id === req.params.id);
  if (!target) return res.status(404).json({ error: "Event not found" });
  if (!canWriteForOwner(req.identity, store, target.ownerUserId)) return res.status(403).json({ error: "Write not permitted for this member scope" });
  const scope = String(req.body.scope || "single").toLowerCase();
  if (!["single", "future", "all"].includes(scope)) return res.status(400).json({ error: "Invalid scope" });
  const applyTo = store.blocks.filter((b) => {
    if (!target.seriesId || scope === "single") return b.id === target.id;
    if (b.seriesId !== target.seriesId) return false;
    return scope === "all" ? true : b.date >= target.date;
  });
  const payload = { ...req.body };
  delete payload.scope;
  const now = new Date().toISOString();
  const updated = applyTo.map((b) => normalizeBlock({ ...b, ...payload, id: b.id, createdAt: b.createdAt, updatedAt: now, recurrenceScope: scope, recurrenceUpdatedFromId: target.id }));
  for (const u of updated) {
    const idx = store.blocks.findIndex((b) => b.id === u.id);
    if (idx >= 0) store.blocks[idx] = u;
  }
  writeStore(store);
  res.json({ scope, updatedCount: updated.length, items: updated });
});

app.get("/api/print/weekly", requireRole(false), async (req, res) => {
  const weekStart = String(req.query.weekStart || new Date().toISOString().slice(0, 10));
  const memberId = String(req.query.memberId || "").trim();
  const dto = printDto(req.store, { mode: "weekly", weekStart, memberId });
  const html = printHtml(dto);
  if (String(req.query.format || "pdf") === "html") return res.type("html").send(html);
  try {
    const pdf = await renderPdfFromHtml(html);
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `inline; filename="weekly-${weekStart}.pdf"`);
    return res.send(pdf);
  } catch {
    return res.status(503).json({ error: "PDF rendering unavailable. Install playwright browsers: npx playwright install chromium" });
  }
});

app.get("/api/print/monthly", requireRole(false), async (req, res) => {
  const month = String(req.query.month || new Date().toISOString().slice(0, 7));
  const memberId = String(req.query.memberId || "").trim();
  const dto = printDto(req.store, { mode: "monthly", month, memberId });
  const html = printHtml(dto);
  if (String(req.query.format || "pdf") === "html") return res.type("html").send(html);
  try {
    const pdf = await renderPdfFromHtml(html);
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `inline; filename="monthly-${month}.pdf"`);
    return res.send(pdf);
  } catch {
    return res.status(503).json({ error: "PDF rendering unavailable. Install playwright browsers: npx playwright install chromium" });
  }
});

app.get(["/family-calendar", "/calendar/family"], (req, res) => res.sendFile(path.join(root, "client", "index.html")));
app.get("*", (req, res) => res.sendFile(path.join(root, "client", "index.html")));
const port = Number(process.env.PORT || 3100);
app.listen(port, () => console.log(`decision-os listening on http://localhost:${port}`));