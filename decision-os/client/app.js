const state = {
  lanes: ["Inbox", "This Week", "Today", "Doing", "Waiting", "Delegated", "Done"],
  todayCap: 5,
  reviewModes: ["yesno", "score", "emoji"],
  defaultReviewMode: "score",
  reviewPromptTemplates: {},
  defaultReviewPromptTemplate: "quick",
  cards: [],
  blocks: [],
  reviewQueue: [],
  reviewResults: [],
  calendarDate: new Date(),
  calendarView: "month",
  activeCardId: null,
  identity: null,
  users: [],
  memberships: [],
  actor: {
    userId: localStorage.getItem("decisionos.userId") || "user_owner",
    groupId: localStorage.getItem("decisionos.groupId") || "group_family"
  }
};

const el = {
  board: document.getElementById("boardLanes"),
  todayBadge: document.getElementById("todayBadge"),
  identityBadge: document.getElementById("identityBadge"),
  cardModal: document.getElementById("cardModal"),
  cardForm: document.getElementById("cardForm"),
  cancelCard: document.getElementById("cancelCard"),
  detailModal: document.getElementById("detailModal"),
  detailBody: document.getElementById("detailBody"),
  closeDetail: document.getElementById("closeDetail"),
  blockForm: document.getElementById("blockForm"),
  resetBlock: document.getElementById("resetBlock"),
  importGoogle: document.getElementById("importGoogle"),
  calendarLabel: document.getElementById("calendarLabel"),
  calendarGrid: document.getElementById("calendarGrid"),
  weekGrid: document.getElementById("weekGrid"),
  calendarPrev: document.getElementById("calendarPrev"),
  calendarNext: document.getElementById("calendarNext"),
  viewMonth: document.getElementById("viewMonth"),
  viewWeek: document.getElementById("viewWeek"),
  calendarItemModal: document.getElementById("calendarItemModal"),
  calendarItemBody: document.getElementById("calendarItemBody"),
  closeCalendarItem: document.getElementById("closeCalendarItem"),
  reviewQueue: document.getElementById("reviewQueue"),
  reviewResults: document.getElementById("reviewResults"),
  defaultReviewMode: document.getElementById("defaultReviewMode"),
  conflictList: document.getElementById("conflictList"),
  nightBeforeList: document.getElementById("nightBeforeList"),
  councilSummary: document.getElementById("councilSummary"),
  refreshConflicts: document.getElementById("refreshConflicts"),
  runNightBefore: document.getElementById("runNightBefore"),
  refreshCouncil: document.getElementById("refreshCouncil"),
  actingUserId: document.getElementById("actingUserId"),
  actingGroupId: document.getElementById("actingGroupId"),
  saveActor: document.getElementById("saveActor"),
  usersList: document.getElementById("usersList"),
  membershipsList: document.getElementById("membershipsList"),
  placeholderName: document.getElementById("placeholderName"),
  placeholderRole: document.getElementById("placeholderRole"),
  createPlaceholder: document.getElementById("createPlaceholder")
};

const modeLabels = { yesno: "Yes / No", score: "1-5", emoji: "Emoji" };

async function api(url, options = {}) {
  const res = await fetch(url, {
    headers: {
      "Content-Type": "application/json",
      "x-user-id": state.actor.userId,
      "x-group-id": state.actor.groupId,
      ...(options.headers || {})
    },
    ...options
  });

  if (!res.ok) {
    let err = "Request failed";
    try {
      const json = await res.json();
      err = json.error || err;
    } catch {}
    throw new Error(err);
  }

  if (res.status === 204) return null;
  return res.json();
}

async function loadAll() {
  const [meta, cards, blocks, reviewQueue, reviewResults, access] = await Promise.all([
    api("/api/meta"),
    api("/api/cards"),
    api("/api/blocks"),
    api("/api/review/queue"),
    api("/api/review/results?limit=20"),
    api("/api/access")
  ]);

  Object.assign(state, {
    lanes: meta.lanes,
    todayCap: meta.todayCap,
    reviewModes: meta.reviewModes,
    defaultReviewMode: meta.defaultReviewMode,
    reviewPromptTemplates: meta.reviewPromptTemplates || {},
    defaultReviewPromptTemplate: meta.defaultReviewPromptTemplate,
    identity: meta.identity,
    cards,
    blocks,
    reviewQueue,
    reviewResults,
    users: access.users,
    memberships: access.memberships
  });

  render();
}

function render() {
  el.todayBadge.textContent = `Today ${todayCount()}/${state.todayCap}`;
  el.identityBadge.textContent = `as ${state.identity?.role || "member"} · ${state.actor.userId}`;
  renderDefaultReviewMode();
  renderBoard();
  renderCalendar();
  renderReview();
  renderGroupAccess();
}

function todayCount() {
  return state.cards.filter((c) => c.lane === "Today").length;
}

function isOwner() {
  return state.identity?.role === "owner";
}

function renderDefaultReviewMode() {
  el.defaultReviewMode.innerHTML = "";
  state.reviewModes.forEach((mode) => {
    const opt = document.createElement("option");
    opt.value = mode;
    opt.textContent = modeLabels[mode] || mode;
    if (mode === state.defaultReviewMode) opt.selected = true;
    el.defaultReviewMode.appendChild(opt);
  });
  el.defaultReviewMode.disabled = !isOwner();
}

el.defaultReviewMode.addEventListener("change", async () => {
  try {
    const settings = await api("/api/settings", {
      method: "PATCH",
      body: JSON.stringify({ defaultReviewMode: el.defaultReviewMode.value })
    });
    state.defaultReviewMode = settings.defaultReviewMode;
  } catch (err) {
    alert(err.message);
  }
});

function renderBoard() {
  el.board.innerHTML = "";
  for (const lane of state.lanes) {
    const laneEl = document.createElement("section");
    laneEl.className = "lane";
    laneEl.dataset.lane = lane;
    const cards = state.cards.filter((c) => c.lane === lane);
    laneEl.innerHTML = `<h3><span>${lane}</span><span class="muted">${cards.length}</span></h3><div class="lane-body"></div>`;
    const body = laneEl.querySelector(".lane-body");
    cards.forEach((card) => body.appendChild(renderCard(card)));

    laneEl.addEventListener("dragover", (e) => {
      if (!isOwner()) return;
      e.preventDefault();
      laneEl.classList.add("drop-target");
    });
    laneEl.addEventListener("dragleave", () => laneEl.classList.remove("drop-target"));
    laneEl.addEventListener("drop", async (e) => {
      if (!isOwner()) return;
      e.preventDefault();
      laneEl.classList.remove("drop-target");
      const cardId = e.dataTransfer.getData("text/plain");
      await moveCard(cardId, lane);
    });

    el.board.appendChild(laneEl);
  }
}

function renderCard(card) {
  const tpl = document.getElementById("cardTemplate").content.firstElementChild.cloneNode(true);
  tpl.dataset.id = card.id;
  tpl.querySelector("h4").textContent = card.title;

  const done = (card.checklist || []).filter((x) => x.done).length;
  const total = (card.checklist || []).length;
  const sched = card.scheduledDate ? `${card.scheduledDate}${card.scheduledStart ? ` ${card.scheduledStart}` : ""}` : "No date";
  tpl.querySelector(".card-sub").textContent = `${sched} · Checklist ${done}/${total}`;
  tpl.querySelector(".desc").textContent = card.description || card.notes || "";

  tpl.draggable = isOwner();
  tpl.addEventListener("dragstart", (e) => e.dataTransfer.setData("text/plain", card.id));

  tpl.querySelector('[data-action="open"]').addEventListener("click", () => openDetail(card.id));
  tpl.querySelector('[data-action="edit"]').addEventListener("click", () => openCardModal(card));
  tpl.querySelector('[data-action="delete"]').addEventListener("click", async () => {
    if (!isOwner()) return alert("Read-only role cannot delete.");
    if (!confirm("Delete card?")) return;
    await api(`/api/cards/${card.id}`, { method: "DELETE" });
    await loadAll();
  });

  if (!isOwner()) {
    tpl.querySelector('[data-action="edit"]').disabled = true;
    tpl.querySelector('[data-action="delete"]').disabled = true;
  }

  return tpl;
}

function populateLaneSelect(selected = "Inbox") {
  const sel = el.cardForm.elements.lane;
  sel.innerHTML = "";
  state.lanes.forEach((lane) => {
    const opt = document.createElement("option");
    opt.value = lane;
    opt.textContent = lane;
    if (lane === selected) opt.selected = true;
    sel.appendChild(opt);
  });
}

function openCardModal(card = null) {
  if (!isOwner()) return alert("Read-only role cannot edit cards.");

  el.cardForm.reset();
  el.cardForm.elements.id.value = card?.id || "";
  el.cardForm.elements.title.value = card?.title || "";
  el.cardForm.elements.notes.value = card?.notes || "";
  el.cardForm.elements.description.value = card?.description || "";
  el.cardForm.elements.reviewMode.value = card?.reviewMode || "";
  el.cardForm.elements.reviewPrompt.value = card?.reviewPrompt || "";
  el.cardForm.elements.reviewTemplateKey.value = card?.reviewTemplateKey || "";
  el.cardForm.elements.scheduledDate.value = card?.scheduledDate || "";
  el.cardForm.elements.scheduledStart.value = card?.scheduledStart || "";
  el.cardForm.elements.scheduledEnd.value = card?.scheduledEnd || "";
  el.cardForm.elements.decisionContext.value = card?.decisionContext || "";
  populateLaneSelect(card?.lane || "Inbox");
  el.cardModal.showModal();
}

document.getElementById("newCardBtn").addEventListener("click", () => openCardModal());

el.cardForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const id = el.cardForm.elements.id.value;
  const payload = {
    title: el.cardForm.elements.title.value.trim(),
    lane: el.cardForm.elements.lane.value,
    notes: el.cardForm.elements.notes.value.trim(),
    description: el.cardForm.elements.description.value.trim(),
    reviewMode: el.cardForm.elements.reviewMode.value,
    reviewPrompt: el.cardForm.elements.reviewPrompt.value.trim(),
    reviewTemplateKey: el.cardForm.elements.reviewTemplateKey.value,
    scheduledDate: el.cardForm.elements.scheduledDate.value,
    scheduledStart: el.cardForm.elements.scheduledStart.value,
    scheduledEnd: el.cardForm.elements.scheduledEnd.value,
    decisionContext: el.cardForm.elements.decisionContext.value.trim()
  };

  if (!payload.title) return alert("Title required");

  try {
    if (id) {
      await api(`/api/cards/${id}`, { method: "PATCH", body: JSON.stringify(payload) });
    } else {
      await api("/api/cards", { method: "POST", body: JSON.stringify(payload) });
    }
    await loadAll();
    el.cardModal.close();
  } catch (err) {
    alert(err.message);
  }
});

el.cancelCard.addEventListener("click", () => el.cardModal.close());

async function moveCard(cardId, lane) {
  const card = state.cards.find((c) => c.id === cardId);
  if (!card || card.lane === lane) return;
  if (lane === "Today" && todayCount() >= state.todayCap) {
    alert(`Today is full (${state.todayCap}). Move one out first.`);
    return;
  }

  try {
    await api(`/api/cards/${cardId}`, { method: "PATCH", body: JSON.stringify({ lane }) });
    await loadAll();
  } catch (e) {
    alert(e.message);
  }
}

async function openDetail(cardId) {
  state.activeCardId = cardId;
  const card = state.cards.find((x) => x.id === cardId);
  if (!card) return;
  const activity = await api(`/api/activity?cardId=${cardId}&limit=100`);

  const checklistItems = (card.checklist || []).map((item) => `
    <label class="check-row">
      <input type="checkbox" data-check-id="${item.id}" ${item.done ? "checked" : ""} ${!isOwner() ? "disabled" : ""}>
      <span>${escapeHtml(item.text)}</span>
      <button data-del-check="${item.id}" class="danger" type="button" ${!isOwner() ? "disabled" : ""}>x</button>
    </label>
  `).join("");

  const comments = (card.comments || []).map((c) => `
    <article class="feedback-item">
      <div>${escapeHtml(c.text)}</div>
      <div class="muted">${new Date(c.createdAt).toLocaleString()}</div>
    </article>
  `).join("");

  const activityRows = activity.map((a) => `<article class="feedback-item"><strong>${escapeHtml(a.message)}</strong><div class="muted">${new Date(a.createdAt).toLocaleString()}</div></article>`).join("");

  el.detailBody.innerHTML = `
    <h3>${escapeHtml(card.title)}</h3>
    <p class="muted">Lane: ${card.lane}</p>
    <p>${escapeHtml(card.description || card.notes || "No description")}</p>
    <p class="muted">Decision context: ${escapeHtml(card.decisionContext || "none")}</p>
    <hr />
    <h4>Checklist</h4>
    <div class="stack">${checklistItems || '<p class="muted">No checklist items.</p>'}</div>
    <form id="addChecklistForm" class="inline-form"><input name="text" placeholder="Add checklist item" ${!isOwner() ? "disabled" : ""}/><button ${!isOwner() ? "disabled" : ""}>Add</button></form>
    <hr />
    <h4>Comments</h4>
    <div class="stack">${comments || '<p class="muted">No comments.</p>'}</div>
    <form id="addCommentForm" class="inline-form"><input name="text" placeholder="Add comment" ${!isOwner() ? "disabled" : ""}/><button ${!isOwner() ? "disabled" : ""}>Add</button></form>
    <hr />
    <h4>Activity Log</h4>
    <div class="stack">${activityRows || '<p class="muted">No activity yet.</p>'}</div>
  `;

  el.detailBody.querySelectorAll("[data-check-id]").forEach((box) => {
    box.addEventListener("change", async () => {
      await api(`/api/cards/${cardId}/checklist/${box.dataset.checkId}`, {
        method: "PATCH",
        body: JSON.stringify({ done: box.checked })
      });
      await loadAll();
      openDetail(cardId);
    });
  });

  el.detailBody.querySelectorAll("[data-del-check]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      await api(`/api/cards/${cardId}/checklist/${btn.dataset.delCheck}`, { method: "DELETE" });
      await loadAll();
      openDetail(cardId);
    });
  });

  el.detailBody.querySelector("#addChecklistForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const text = e.target.elements.text.value.trim();
    if (!text) return;
    await api(`/api/cards/${cardId}/checklist`, { method: "POST", body: JSON.stringify({ text }) });
    await loadAll();
    openDetail(cardId);
  });

  el.detailBody.querySelector("#addCommentForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const text = e.target.elements.text.value.trim();
    if (!text) return;
    await api(`/api/cards/${cardId}/comments`, { method: "POST", body: JSON.stringify({ text }) });
    await loadAll();
    openDetail(cardId);
  });

  el.detailModal.showModal();
}

el.closeDetail.addEventListener("click", () => el.detailModal.close());

el.blockForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const fd = new FormData(el.blockForm);
  const payload = Object.fromEntries(fd.entries());
  const id = payload.id;
  delete payload.id;

  try {
    if (id) {
      await api(`/api/blocks/${id}`, { method: "PATCH", body: JSON.stringify(payload) });
    } else {
      await api("/api/blocks", { method: "POST", body: JSON.stringify(payload) });
    }
    el.blockForm.reset();
    el.blockForm.elements.id.value = "";
    await loadAll();
  } catch (err) {
    alert(err.message);
  }
});

el.resetBlock.addEventListener("click", () => {
  el.blockForm.reset();
  el.blockForm.elements.id.value = "";
});

el.importGoogle.addEventListener("click", async () => {
  try {
    const result = await api("/api/integrations/google/import", { method: "POST", body: "{}" });
    alert(`Imported ${result.imported} items (${result.mode}).`);
    await loadAll();
  } catch (e) {
    alert(e.message);
  }
});

function getWeekStart(d) {
  const date = new Date(d);
  const day = date.getDay();
  date.setDate(date.getDate() - day);
  date.setHours(0, 0, 0, 0);
  return date;
}

function renderCalendar() {
  const y = state.calendarDate.getFullYear();
  const m = state.calendarDate.getMonth();
  if (state.calendarView === "month") {
    el.calendarLabel.textContent = `${state.calendarDate.toLocaleString(undefined, { month: "long" })} ${y}`;
    el.calendarGrid.classList.remove("hidden");
    el.weekGrid.classList.add("hidden");
    el.calendarGrid.innerHTML = "";

    ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].forEach((d) => {
      const h = document.createElement("div");
      h.className = "calendar-head";
      h.textContent = d;
      el.calendarGrid.appendChild(h);
    });

    const first = new Date(y, m, 1);
    const startOffset = first.getDay();
    const lastDate = new Date(y, m + 1, 0).getDate();

    for (let i = 0; i < startOffset; i++) {
      const filler = document.createElement("div");
      filler.className = "calendar-cell muted";
      el.calendarGrid.appendChild(filler);
    }

    for (let day = 1; day <= lastDate; day++) {
      const date = new Date(y, m, day);
      const key = date.toISOString().slice(0, 10);
      const blocks = state.blocks.filter((b) => b.date === key);
      const tasks = state.cards.filter((c) => c.scheduledDate === key);
      const items = [...blocks.map((b) => ({ type: "block", item: b })), ...tasks.map((t) => ({ type: "task", item: t }))]
        .sort((a, b) => (a.item.start || a.item.scheduledStart || "99:99").localeCompare(b.item.start || b.item.scheduledStart || "99:99"));

      const cell = document.createElement("div");
      cell.className = "calendar-cell dense";
      cell.innerHTML = `<div class="day-num">${day}</div>`;

      const visible = items.slice(0, 3);
      visible.forEach(({ type, item }) => {
        const chip = document.createElement("button");
        chip.className = `calendar-chip ${type}`;
        const time = type === "block" ? `${item.start}-${item.end}` : `${item.scheduledStart || ""}${item.scheduledEnd ? `-${item.scheduledEnd}` : ""}`;
        chip.textContent = `${time ? `${time} ` : ""}${item.title}`;
        chip.addEventListener("click", () => openCalendarItem(type, item));
        cell.appendChild(chip);
      });

      if (items.length > 3) {
        const overflow = document.createElement("button");
        overflow.className = "calendar-overflow";
        overflow.textContent = `+${items.length - 3} more`;
        overflow.addEventListener("click", () => {
          const listing = items.map(({ type, item }) => `<li><button data-pick="${type}:${item.id}">${escapeHtml(item.title)}</button></li>`).join("");
          el.calendarItemBody.innerHTML = `<h3>${key}</h3><ul>${listing}</ul>`;
          el.calendarItemBody.querySelectorAll("[data-pick]").forEach((btn) => {
            btn.addEventListener("click", () => {
              const [type, id] = btn.dataset.pick.split(":");
              const item = type === "block" ? state.blocks.find((b) => b.id === id) : state.cards.find((c) => c.id === id);
              openCalendarItem(type, item);
            });
          });
          el.calendarItemModal.showModal();
        });
        cell.appendChild(overflow);
      }

      el.calendarGrid.appendChild(cell);
    }
  } else {
    const start = getWeekStart(state.calendarDate);
    const end = new Date(start);
    end.setDate(start.getDate() + 6);
    el.calendarLabel.textContent = `Week of ${start.toISOString().slice(0, 10)} → ${end.toISOString().slice(0, 10)}`;

    el.calendarGrid.classList.add("hidden");
    el.weekGrid.classList.remove("hidden");
    el.weekGrid.innerHTML = "";

    const hours = Array.from({ length: 14 }, (_, i) => i + 7);
    const days = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return d;
    });

    const head = document.createElement("div");
    head.className = "week-head";
    head.innerHTML = `<div></div>${days.map((d) => `<div>${d.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })}</div>`).join("")}`;
    el.weekGrid.appendChild(head);

    hours.forEach((hour) => {
      const row = document.createElement("div");
      row.className = "week-row";
      row.innerHTML = `<div class="hour-label">${String(hour).padStart(2, "0")}:00</div>`;

      days.forEach((d) => {
        const key = d.toISOString().slice(0, 10);
        const slot = document.createElement("div");
        slot.className = "week-slot";

        const slotItems = [
          ...state.blocks.filter((b) => b.date === key && Number((b.start || "00:00").slice(0, 2)) === hour).map((b) => ({ type: "block", item: b })),
          ...state.cards.filter((c) => c.scheduledDate === key && Number((c.scheduledStart || "00:00").slice(0, 2)) === hour).map((c) => ({ type: "task", item: c }))
        ];

        slotItems.forEach(({ type, item }) => {
          const chip = document.createElement("button");
          chip.className = `week-chip ${type}`;
          chip.textContent = `${(item.start || item.scheduledStart || "")} ${item.title}`;
          chip.addEventListener("click", () => openCalendarItem(type, item));
          slot.appendChild(chip);
        });

        row.appendChild(slot);
      });

      el.weekGrid.appendChild(row);
    });
  }
}

function openCalendarItem(type, item) {
  if (!item) return;
  if (type === "block") {
    const linked = state.cards.find((c) => c.id === item.linkedCardId);
    el.calendarItemBody.innerHTML = `
      <h3>${escapeHtml(item.title)}</h3>
      <p class="muted">${item.date} · ${item.start}-${item.end} · source: ${item.source || "local"}</p>
      <p>${escapeHtml(item.notes || "")}</p>
      ${linked ? `<p><strong>Linked task:</strong> ${escapeHtml(linked.title)}</p>` : ""}
      <div class="actions"><button id="editBlockFromCalendar" ${!isOwner() ? "disabled" : ""}>Edit Block</button><button class="danger" id="deleteBlockFromCalendar" ${!isOwner() ? "disabled" : ""}>Delete</button></div>
    `;

    el.calendarItemBody.querySelector("#editBlockFromCalendar")?.addEventListener("click", () => {
      el.blockForm.elements.id.value = item.id;
      el.blockForm.elements.title.value = item.title;
      el.blockForm.elements.date.value = item.date;
      el.blockForm.elements.start.value = item.start;
      el.blockForm.elements.end.value = item.end;
      el.blockForm.elements.notes.value = item.notes || "";
      el.blockForm.elements.linkedCardId.value = item.linkedCardId || "";
      el.calendarItemModal.close();
    });

    el.calendarItemBody.querySelector("#deleteBlockFromCalendar")?.addEventListener("click", async () => {
      await api(`/api/blocks/${item.id}`, { method: "DELETE" });
      await loadAll();
      el.calendarItemModal.close();
    });
  } else {
    el.calendarItemBody.innerHTML = `
      <h3>${escapeHtml(item.title)}</h3>
      <p class="muted">Lane: ${item.lane}</p>
      <p>${escapeHtml(item.description || item.notes || "")}</p>
      <p class="muted">Decision context: ${escapeHtml(item.decisionContext || "none")}</p>
      <div class="actions"><button id="openTaskFromCalendar">Open Task</button></div>
    `;
    el.calendarItemBody.querySelector("#openTaskFromCalendar").addEventListener("click", () => {
      el.calendarItemModal.close();
      openDetail(item.id);
    });
  }
  el.calendarItemModal.showModal();
}

el.closeCalendarItem.addEventListener("click", () => el.calendarItemModal.close());

el.calendarPrev.addEventListener("click", () => {
  if (state.calendarView === "month") {
    state.calendarDate = new Date(state.calendarDate.getFullYear(), state.calendarDate.getMonth() - 1, 1);
  } else {
    state.calendarDate = new Date(state.calendarDate.getFullYear(), state.calendarDate.getMonth(), state.calendarDate.getDate() - 7);
  }
  renderCalendar();
});

el.calendarNext.addEventListener("click", () => {
  if (state.calendarView === "month") {
    state.calendarDate = new Date(state.calendarDate.getFullYear(), state.calendarDate.getMonth() + 1, 1);
  } else {
    state.calendarDate = new Date(state.calendarDate.getFullYear(), state.calendarDate.getMonth(), state.calendarDate.getDate() + 7);
  }
  renderCalendar();
});

el.viewMonth.addEventListener("click", () => {
  state.calendarView = "month";
  el.viewMonth.classList.add("active");
  el.viewWeek.classList.remove("active");
  renderCalendar();
});

el.viewWeek.addEventListener("click", () => {
  state.calendarView = "week";
  el.viewWeek.classList.add("active");
  el.viewMonth.classList.remove("active");
  renderCalendar();
});

function renderReview() {
  el.reviewQueue.innerHTML = state.reviewQueue.length ? "" : `<p class="muted">No pending reviews 🎉</p>`;

  state.reviewQueue.forEach((item) => {
    const wrap = document.createElement("article");
    wrap.className = "feedback-item";
    const values = item.mode === "yesno" ? ["Yes", "No"] : item.mode === "score" ? ["1", "2", "3", "4", "5"] : ["😀", "🙂", "😐", "😓", "🔥"];
    wrap.innerHTML = `
      <h4>${escapeHtml(item.cardTitle)}</h4>
      <p class="muted">Mode: ${modeLabels[item.mode] || item.mode} · template: ${item.templateKey || "default"}</p>
      <ul>${item.prompts.map((p) => `<li>${escapeHtml(p)}</li>`).join("")}</ul>
      <div class="inline review-values">${values.map((v) => `<button data-v="${v}" ${!isOwner() ? "disabled" : ""}>${v}</button>`).join("")}</div>
      <label>Optional note <input data-note placeholder="Context about this rating" ${!isOwner() ? "disabled" : ""}/></label>
    `;

    wrap.querySelectorAll("[data-v]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const note = wrap.querySelector("[data-note]").value.trim();
        await api("/api/review/respond", {
          method: "POST",
          body: JSON.stringify({ queueId: item.id, value: btn.dataset.v, note })
        });
        await loadAll();
      });
    });

    el.reviewQueue.appendChild(wrap);
  });

  el.reviewResults.innerHTML = state.reviewResults.length ? "" : `<p class="muted">No completed reviews yet.</p>`;
  state.reviewResults.forEach((r) => {
    const card = state.cards.find((c) => c.id === r.cardId);
    const row = document.createElement("article");
    row.className = "feedback-item";
    row.innerHTML = `
      <strong>${escapeHtml(card?.title || r.cardId)}</strong>
      <div>${escapeHtml(r.value)} <span class="muted">(${modeLabels[r.mode] || r.mode})</span></div>
      <div>${escapeHtml(r.note || "")}</div>
      <div class="muted">${new Date(r.createdAt).toLocaleString()}</div>
    `;
    el.reviewResults.appendChild(row);
  });
}

async function refreshConflicts() {
  try {
    const { conflicts } = await api("/api/insights/conflicts");
    el.conflictList.innerHTML = conflicts.length ? "" : `<p class="muted">No conflicts detected.</p>`;
    conflicts.forEach((conf) => {
      const row = document.createElement("article");
      row.className = "feedback-item";
      row.innerHTML = `<strong>${escapeHtml(conf.date)}</strong><div>${escapeHtml(conf.a.title)} ↔ ${escapeHtml(conf.b.title)}</div><div class="muted">${escapeHtml(conf.suggestion)}</div>`;
      el.conflictList.appendChild(row);
    });
  } catch (e) {
    alert(e.message);
  }
}

async function runNightBefore() {
  try {
    const plan = await api("/api/planner/night-before", { method: "POST", body: "{}" });
    el.nightBeforeList.innerHTML = plan.suggestions.length ? "" : `<p class="muted">No unscheduled work found.</p>`;
    plan.suggestions.forEach((s) => {
      const row = document.createElement("article");
      row.className = "feedback-item";
      row.innerHTML = `<strong>${escapeHtml(s.title)}</strong><div>→ ${s.suggestedLane} on ${s.targetDate} (${s.suggestedStart}-${s.suggestedEnd})</div>`;
      el.nightBeforeList.appendChild(row);
    });
  } catch (e) {
    alert(e.message);
  }
}

async function refreshCouncil() {
  try {
    const data = await api("/api/planner/council-summary");
    el.councilSummary.innerHTML = "";
    Object.entries(data.summary || {}).forEach(([k, v]) => {
      const row = document.createElement("article");
      row.className = "feedback-item";
      row.innerHTML = `<strong>${k}</strong><div>${escapeHtml(v)}</div>`;
      el.councilSummary.appendChild(row);
    });
  } catch (e) {
    alert(e.message);
  }
}

el.refreshConflicts.addEventListener("click", refreshConflicts);
el.runNightBefore.addEventListener("click", runNightBefore);
el.refreshCouncil.addEventListener("click", refreshCouncil);

function renderGroupAccess() {
  el.actingUserId.value = state.actor.userId;
  el.actingGroupId.value = state.actor.groupId;

  el.usersList.innerHTML = "";
  state.users.forEach((u) => {
    const m = state.memberships.find((x) => x.userId === u.id);
    const row = document.createElement("article");
    row.className = "feedback-item";
    row.innerHTML = `<strong>${escapeHtml(u.displayName)}</strong><div class="muted">${u.id} · ${m?.role || "no-role"} ${u.isPlaceholder ? "· placeholder" : ""}</div>`;
    el.usersList.appendChild(row);
  });

  el.membershipsList.innerHTML = "";
  state.memberships.forEach((m) => {
    const row = document.createElement("article");
    row.className = "feedback-item";
    row.innerHTML = `<strong>${m.groupId}</strong><div class="muted">${m.userId} → ${m.role}</div>`;
    el.membershipsList.appendChild(row);
  });
}

el.saveActor.addEventListener("click", async () => {
  state.actor.userId = el.actingUserId.value.trim() || "user_owner";
  state.actor.groupId = el.actingGroupId.value.trim() || "group_family";
  localStorage.setItem("decisionos.userId", state.actor.userId);
  localStorage.setItem("decisionos.groupId", state.actor.groupId);
  await loadAll();
});

el.createPlaceholder.addEventListener("click", async () => {
  try {
    await api("/api/access/placeholders", {
      method: "POST",
      body: JSON.stringify({ displayName: el.placeholderName.value.trim(), role: el.placeholderRole.value, groupId: state.actor.groupId })
    });
    el.placeholderName.value = "";
    await loadAll();
  } catch (e) {
    alert(e.message);
  }
});

document.querySelectorAll(".tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach((t) => t.classList.remove("active"));
    document.querySelectorAll(".panel").forEach((p) => p.classList.remove("active"));
    tab.classList.add("active");
    document.getElementById(tab.dataset.tab).classList.add("active");
  });
});

function escapeHtml(v) {
  return String(v || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

loadAll().then(async () => {
  await Promise.all([refreshConflicts(), runNightBefore(), refreshCouncil()]);
}).catch((err) => alert(err.message));
