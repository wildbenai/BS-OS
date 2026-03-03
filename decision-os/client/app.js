const state = {
  lanes: ["Inbox", "This Week", "Today", "Doing", "Waiting", "Delegated", "Done"],
  todayCap: 5,
  cards: [],
  blocks: [],
  feedback: []
};

const el = {
  board: document.getElementById("boardLanes"),
  todayBadge: document.getElementById("todayBadge"),
  blockList: document.getElementById("blockList"),
  blockForm: document.getElementById("blockForm"),
  resetBlock: document.getElementById("resetBlock"),
  feedbackList: document.getElementById("feedbackList"),
  feedbackNote: document.getElementById("feedbackNote"),
  cardModal: document.getElementById("cardModal"),
  cardForm: document.getElementById("cardForm"),
  cancelCard: document.getElementById("cancelCard")
};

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
  const [meta, cards, blocks, feedback] = await Promise.all([
    api("/api/meta"),
    api("/api/cards"),
    api("/api/blocks"),
    api("/api/feedback?limit=20")
  ]);
  state.lanes = meta.lanes;
  state.todayCap = meta.todayCap;
  state.cards = cards;
  state.blocks = blocks;
  state.feedback = feedback;
  render();
}

function todayCount() {
  return state.cards.filter((c) => c.lane === "Today").length;
}

function render() {
  el.todayBadge.textContent = `Today ${todayCount()}/${state.todayCap}`;
  renderBoard();
  renderBlocks();
  renderFeedback();
}

function renderBoard() {
  el.board.innerHTML = "";
  for (const lane of state.lanes) {
    const laneEl = document.createElement("section");
    laneEl.className = "lane";
    laneEl.dataset.lane = lane;
    const count = state.cards.filter((c) => c.lane === lane).length;
    laneEl.innerHTML = `<h3><span>${lane}</span><span class="muted">${count}</span></h3><div class="lane-body"></div>`;
    const body = laneEl.querySelector(".lane-body");
    state.cards.filter((c) => c.lane === lane).forEach((card) => {
      body.appendChild(renderCard(card));
    });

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
  tpl.querySelector("p").textContent = card.notes || "";
  tpl.addEventListener("dragstart", (e) => e.dataTransfer.setData("text/plain", card.id));

  tpl.querySelector('[data-action="edit"]').addEventListener("click", () => openCardModal(card));
  tpl.querySelector('[data-action="delete"]').addEventListener("click", async () => {
    if (!confirm("Delete card?")) return;
    await api(`/api/cards/${card.id}`, { method: "DELETE" });
    state.cards = state.cards.filter((c) => c.id !== card.id);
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
    render();
  } catch (e) {
    alert(e.message);
  }
}

document.getElementById("newCardBtn").addEventListener("click", () => openCardModal());

el.cardForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const id = el.cardForm.elements.id.value;
  const title = el.cardForm.elements.title.value.trim();
  const notes = el.cardForm.elements.notes.value.trim();
  const lane = el.cardForm.elements.lane.value;

  if (!title) return alert("Title required");
  if (lane === "Today") {
    const current = id ? state.cards.find(c => c.id === id)?.lane : null;
    if (current !== "Today" && todayCount() >= state.todayCap) {
      return alert(`Today is full (${state.todayCap}).`);
    }
  }

  try {
    if (id) {
      const updated = await api(`/api/cards/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ title, notes, lane })
      });
      state.cards = state.cards.map((c) => (c.id === id ? updated : c));
    } else {
      const created = await api("/api/cards", {
        method: "POST",
        body: JSON.stringify({ title, notes, lane })
      });
      state.cards.push(created);
    }
    el.cardModal.close();
    render();
  } catch (err) {
    alert(err.message);
  }
});

el.cancelCard.addEventListener("click", () => el.cardModal.close());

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
    renderBlocks();
  } catch (err) {
    alert(err.message);
  }
});

el.resetBlock.addEventListener("click", () => {
  el.blockForm.reset();
  el.blockForm.elements.id.value = "";
});

function renderBlocks() {
  el.blockList.innerHTML = state.blocks.length ? "" : `<p class="muted">No planning blocks yet.</p>`;
  state.blocks.forEach((b) => {
    const row = document.createElement("article");
    row.className = "block-item";
    row.innerHTML = `
      <strong>${b.title}</strong>
      <div class="muted">${b.date} · ${b.start}-${b.end}</div>
      <div>${b.notes || ""}</div>
      <div class="mini-actions">
        <button data-act="edit">Edit</button>
        <button data-act="delete" class="danger">Delete</button>
      </div>`;

    row.querySelector('[data-act="edit"]').addEventListener("click", () => {
      el.blockForm.elements.id.value = b.id;
      el.blockForm.elements.title.value = b.title;
      el.blockForm.elements.date.value = b.date;
      el.blockForm.elements.start.value = b.start;
      el.blockForm.elements.end.value = b.end;
      el.blockForm.elements.notes.value = b.notes || "";
    });

    row.querySelector('[data-act="delete"]').addEventListener("click", async () => {
      if (!confirm("Delete block?")) return;
      await api(`/api/blocks/${b.id}`, { method: "DELETE" });
      state.blocks = state.blocks.filter((x) => x.id !== b.id);
      renderBlocks();
    });

    el.blockList.appendChild(row);
  });
}

function feedbackControls() {
  bindFeedbackButtons("emojiControls", "emoji", ["😀", "🙂", "😐", "😓", "🔥"]);
  bindFeedbackButtons("yesNoControls", "yesno", ["Yes", "No"]);
  bindFeedbackButtons("scoreControls", "score", ["1", "2", "3", "4", "5"]);
}

function bindFeedbackButtons(targetId, mode, values) {
  const root = document.getElementById(targetId);
  values.forEach((value) => {
    const btn = document.createElement("button");
    btn.textContent = value;
    btn.addEventListener("click", () => submitFeedback(mode, value));
    root.appendChild(btn);
  });
}

async function submitFeedback(mode, value) {
  const note = el.feedbackNote.value.trim();
  try {
    const item = await api("/api/feedback", {
      method: "POST",
      body: JSON.stringify({ mode, value, note })
    });
    state.feedback.unshift(item);
    state.feedback = state.feedback.slice(0, 20);
    el.feedbackNote.value = "";
    renderFeedback();
  } catch (e) {
    alert(e.message);
  }
}

function renderFeedback() {
  el.feedbackList.innerHTML = state.feedback.length ? "" : `<p class="muted">No feedback yet.</p>`;
  state.feedback.forEach((f) => {
    const row = document.createElement("article");
    row.className = "feedback-item";
    row.innerHTML = `<strong>${f.value}</strong> <span class="muted">(${f.mode})</span>
      <div>${f.note || ""}</div>
      <div class="muted">${new Date(f.createdAt).toLocaleString()}</div>`;
    el.feedbackList.appendChild(row);
  });
}

document.querySelectorAll(".tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach((t) => t.classList.remove("active"));
    document.querySelectorAll(".panel").forEach((p) => p.classList.remove("active"));
    tab.classList.add("active");
    document.getElementById(tab.dataset.tab).classList.add("active");
  });
});

feedbackControls();
loadAll().catch((err) => alert(err.message));
