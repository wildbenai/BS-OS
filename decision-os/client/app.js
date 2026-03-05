const state = {
  lanes: ["Inbox", "This Week", "Today", "Doing", "Waiting", "Delegated", "Done"],
  todayCap: 5,
  reviewModes: ["yesno", "score", "emoji"],
  defaultReviewMode: "score",
  cards: [],
  blocks: [],
  reviewQueue: [],
  reviewResults: [],
  calendarDate: new Date(),
  activeCardId: null
};

const el = {
  board: document.getElementById("boardLanes"),
  todayBadge: document.getElementById("todayBadge"),
  cardModal: document.getElementById("cardModal"),
  cardForm: document.getElementById("cardForm"),
  cancelCard: document.getElementById("cancelCard"),
  detailModal: document.getElementById("detailModal"),
  detailBody: document.getElementById("detailBody"),
  closeDetail: document.getElementById("closeDetail"),
  blockForm: document.getElementById("blockForm"),
  resetBlock: document.getElementById("resetBlock"),
  calendarLabel: document.getElementById("calendarLabel"),
  calendarGrid: document.getElementById("calendarGrid"),
  calendarPrev: document.getElementById("calendarPrev"),
  calendarNext: document.getElementById("calendarNext"),
  calendarItemModal: document.getElementById("calendarItemModal"),
  calendarItemBody: document.getElementById("calendarItemBody"),
  closeCalendarItem: document.getElementById("closeCalendarItem"),
  reviewQueue: document.getElementById("reviewQueue"),
  reviewResults: document.getElementById("reviewResults"),
  defaultReviewMode: document.getElementById("defaultReviewMode")
};

const modeLabels = { yesno: "Yes / No", score: "1-5", emoji: "Emoji" };

async function api(url, options = {}) {
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json" },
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
  const [meta, cards, blocks, reviewQueue, reviewResults] = await Promise.all([
    api("/api/meta"),
    api("/api/cards"),
    api("/api/blocks"),
    api("/api/review/queue"),
    api("/api/review/results?limit=15")
  ]);

  Object.assign(state, {
    lanes: meta.lanes,
    todayCap: meta.todayCap,
    reviewModes: meta.reviewModes,
    defaultReviewMode: meta.defaultReviewMode,
    cards,
    blocks,
    reviewQueue,
    reviewResults
  });

  render();
}

function todayCount() {
  return state.cards.filter((c) => c.lane === "Today").length;
}

function render() {
  el.todayBadge.textContent = `Today ${todayCount()}/${state.todayCap}`;
  renderDefaultReviewMode();
  renderBoard();
  renderCalendar();
  renderReview();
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
      e.preventDefault();
      laneEl.classList.add("drop-target");
    });
    laneEl.addEventListener("dragleave", () => laneEl.classList.remove("drop-target"));
    laneEl.addEventListener("drop", async (e) => {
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

  tpl.addEventListener("dragstart", (e) => e.dataTransfer.setData("text/plain", card.id));

  tpl.querySelector('[data-action="open"]').addEventListener("click", () => openDetail(card.id));
  tpl.querySelector('[data-action="edit"]').addEventListener("click", () => openCardModal(card));
  tpl.querySelector('[data-action="delete"]').addEventListener("click", async () => {
    if (!confirm("Delete card?")) return;
    await api(`/api/cards/${card.id}`, { method: "DELETE" });
    state.cards = state.cards.filter((c) => c.id !== card.id);
    state.reviewQueue = state.reviewQueue.filter((q) => q.cardId !== card.id);
    render();
  });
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
  el.cardForm.reset();
  el.cardForm.elements.id.value = card?.id || "";
  el.cardForm.elements.title.value = card?.title || "";
  el.cardForm.elements.notes.value = card?.notes || "";
  el.cardForm.elements.description.value = card?.description || "";
  el.cardForm.elements.reviewMode.value = card?.reviewMode || "";
  el.cardForm.elements.reviewPrompt.value = card?.reviewPrompt || "";
  el.cardForm.elements.scheduledDate.value = card?.scheduledDate || "";
  el.cardForm.elements.scheduledStart.value = card?.scheduledStart || "";
  el.cardForm.elements.scheduledEnd.value = card?.scheduledEnd || "";
  populateLaneSelect(card?.lane || "Inbox");
  el.cardModal.showModal();
}

async function moveCard(cardId, lane) {
  const card = state.cards.find((c) => c.id === cardId);
  if (!card || card.lane === lane) return;
  if (lane === "Today" && todayCount() >= state.todayCap) {
    alert(`Today is full (${state.todayCap}). Move one out first.`);
    return;
  }
  try {
    const updated = await api(`/api/cards/${cardId}`, {
      method: "PATCH",
      body: JSON.stringify({ lane })
    });
    state.cards = state.cards.map((c) => (c.id === cardId ? updated : c));
    await refreshReviewQueue();
    render();
  } catch (e) {
    alert(e.message);
  }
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
    scheduledDate: el.cardForm.elements.scheduledDate.value,
    scheduledStart: el.cardForm.elements.scheduledStart.value,
    scheduledEnd: el.cardForm.elements.scheduledEnd.value
  };

  if (!payload.title) return alert("Title required");

  try {
    if (id) {
      const updated = await api(`/api/cards/${id}`, {
        method: "PATCH",
        body: JSON.stringify(payload)
      });
      state.cards = state.cards.map((c) => (c.id === id ? updated : c));
    } else {
      const created = await api("/api/cards", {
        method: "POST",
        body: JSON.stringify(payload)
      });
      state.cards.push(created);
    }
    await refreshReviewQueue();
    el.cardModal.close();
    render();
  } catch (err) {
    alert(err.message);
  }
});

el.cancelCard.addEventListener("click", () => el.cardModal.close());

async function openDetail(cardId) {
  state.activeCardId = cardId;
  const card = state.cards.find((x) => x.id === cardId);
  if (!card) return;

  const activity = await api(`/api/activity?cardId=${cardId}&limit=100`);
  const checklistItems = (card.checklist || []).map((item) => `
    <label class="check-row">
      <input type="checkbox" data-check-id="${item.id}" ${item.done ? "checked" : ""}>
      <span>${item.text}</span>
      <button data-del-check="${item.id}" class="danger" type="button">x</button>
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
    <hr />
    <h4>Checklist</h4>
    <div class="stack">${checklistItems || '<p class="muted">No checklist items.</p>'}</div>
    <form id="addChecklistForm" class="inline-form"><input name="text" placeholder="Add checklist item" /><button>Add</button></form>
    <hr />
    <h4>Comments</h4>
    <div class="stack">${comments || '<p class="muted">No comments.</p>'}</div>
    <form id="addCommentForm" class="inline-form"><input name="text" placeholder="Add comment" /><button>Add</button></form>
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
      await refreshCards();
      openDetail(cardId);
      renderBoard();
    });
  });

  el.detailBody.querySelectorAll("[data-del-check]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      await api(`/api/cards/${cardId}/checklist/${btn.dataset.delCheck}`, { method: "DELETE" });
      await refreshCards();
      openDetail(cardId);
      renderBoard();
    });
  });

  el.detailBody.querySelector("#addChecklistForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const text = e.target.elements.text.value.trim();
    if (!text) return;
    await api(`/api/cards/${cardId}/checklist`, { method: "POST", body: JSON.stringify({ text }) });
    await refreshCards();
    openDetail(cardId);
    renderBoard();
  });

  el.detailBody.querySelector("#addCommentForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const text = e.target.elements.text.value.trim();
    if (!text) return;
    await api(`/api/cards/${cardId}/comments`, { method: "POST", body: JSON.stringify({ text }) });
    await refreshCards();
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
      const updated = await api(`/api/blocks/${id}`, { method: "PATCH", body: JSON.stringify(payload) });
      state.blocks = state.blocks.map((b) => (b.id === id ? updated : b));
    } else {
      const created = await api("/api/blocks", { method: "POST", body: JSON.stringify(payload) });
      state.blocks.push(created);
    }
    state.blocks.sort((a, b) => `${a.date} ${a.start}`.localeCompare(`${b.date} ${b.start}`));
    el.blockForm.reset();
    el.blockForm.elements.id.value = "";
    renderCalendar();
  } catch (err) {
    alert(err.message);
  }
});

el.resetBlock.addEventListener("click", () => {
  el.blockForm.reset();
  el.blockForm.elements.id.value = "";
});

function renderCalendar() {
  const y = state.calendarDate.getFullYear();
  const m = state.calendarDate.getMonth();
  el.calendarLabel.textContent = `${state.calendarDate.toLocaleString(undefined, { month: "long" })} ${y}`;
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

    const cell = document.createElement("div");
    cell.className = "calendar-cell";
    cell.innerHTML = `<div class="day-num">${day}</div>`;

    [...blocks.map((b) => ({ type: "block", item: b })), ...tasks.map((t) => ({ type: "task", item: t }))]
      .sort((a, b) => {
        const t1 = a.item.start || a.item.scheduledStart || "99:99";
        const t2 = b.item.start || b.item.scheduledStart || "99:99";
        return t1.localeCompare(t2);
      })
      .forEach(({ type, item }) => {
        const chip = document.createElement("button");
        chip.className = `calendar-chip ${type}`;
        const time = type === "block" ? `${item.start}-${item.end}` : `${item.scheduledStart || ""}${item.scheduledEnd ? `-${item.scheduledEnd}` : ""}`;
        chip.textContent = `${time ? `${time} ` : ""}${item.title}`;
        chip.addEventListener("click", () => openCalendarItem(type, item));
        cell.appendChild(chip);
      });

    el.calendarGrid.appendChild(cell);
  }
}

function openCalendarItem(type, item) {
  if (type === "block") {
    el.calendarItemBody.innerHTML = `
      <h3>${escapeHtml(item.title)}</h3>
      <p class="muted">${item.date} · ${item.start}-${item.end}</p>
      <p>${escapeHtml(item.notes || "")}</p>
      <div class="actions"><button id="editBlockFromCalendar">Edit Block</button><button class="danger" id="deleteBlockFromCalendar">Delete</button></div>
    `;
    el.calendarItemBody.querySelector("#editBlockFromCalendar").addEventListener("click", () => {
      el.blockForm.elements.id.value = item.id;
      el.blockForm.elements.title.value = item.title;
      el.blockForm.elements.date.value = item.date;
      el.blockForm.elements.start.value = item.start;
      el.blockForm.elements.end.value = item.end;
      el.blockForm.elements.notes.value = item.notes || "";
      el.calendarItemModal.close();
    });
    el.calendarItemBody.querySelector("#deleteBlockFromCalendar").addEventListener("click", async () => {
      await api(`/api/blocks/${item.id}`, { method: "DELETE" });
      state.blocks = state.blocks.filter((x) => x.id !== item.id);
      renderCalendar();
      el.calendarItemModal.close();
    });
  } else {
    el.calendarItemBody.innerHTML = `
      <h3>${escapeHtml(item.title)}</h3>
      <p class="muted">Lane: ${item.lane}</p>
      <p>${escapeHtml(item.description || item.notes || "")}</p>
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
  state.calendarDate = new Date(state.calendarDate.getFullYear(), state.calendarDate.getMonth() - 1, 1);
  renderCalendar();
});

el.calendarNext.addEventListener("click", () => {
  state.calendarDate = new Date(state.calendarDate.getFullYear(), state.calendarDate.getMonth() + 1, 1);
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
      <p class="muted">Mode: ${modeLabels[item.mode] || item.mode}</p>
      <ul>${item.prompts.map((p) => `<li>${escapeHtml(p)}</li>`).join("")}</ul>
      <div class="inline review-values">${values.map((v) => `<button data-v="${v}">${v}</button>`).join("")}</div>
      <label>Optional note <input data-note placeholder="Context about this rating" /></label>
    `;

    wrap.querySelectorAll("[data-v]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const note = wrap.querySelector("[data-note]").value.trim();
        await api("/api/review/respond", {
          method: "POST",
          body: JSON.stringify({ queueId: item.id, value: btn.dataset.v, note })
        });
        await Promise.all([refreshReviewQueue(), refreshReviewResults()]);
        renderReview();
      });
    });

    el.reviewQueue.appendChild(wrap);
  });

  el.reviewResults.innerHTML = state.reviewResults.length ? "" : `<p class="muted">No completed reviews yet.</p>`;
  state.reviewResults.forEach((r) => {
    const row = document.createElement("article");
    row.className = "feedback-item";
    const card = state.cards.find((c) => c.id === r.cardId);
    row.innerHTML = `
      <strong>${escapeHtml(card?.title || r.cardId)}</strong>
      <div>${escapeHtml(r.value)} <span class="muted">(${modeLabels[r.mode] || r.mode})</span></div>
      <div>${escapeHtml(r.note || "")}</div>
      <div class="muted">${new Date(r.createdAt).toLocaleString()}</div>
    `;
    el.reviewResults.appendChild(row);
  });
}

async function refreshCards() {
  state.cards = await api("/api/cards");
}

async function refreshReviewQueue() {
  state.reviewQueue = await api("/api/review/queue");
}

async function refreshReviewResults() {
  state.reviewResults = await api("/api/review/results?limit=15");
}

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

loadAll().catch((err) => alert(err.message));
