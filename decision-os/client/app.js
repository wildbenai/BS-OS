const state = {
  lanes: ["Inbox", "This Week", "Today", "Doing", "Waiting", "Delegated", "Done"],
  todayCap: 5,
  reviewModes: ["yesno", "score", "emoji"],
  defaultReviewMode: "score",
  cards: [], blocks: [], reviewQueue: [], reviewResults: [],
  calendarDate: new Date(), calendarView: "month",
  identity: null, users: [], memberships: [], members: [], conflicts: [],
  reviewBatchMode: false, reviewCursor: 0,
  calendarMemberFilter: localStorage.getItem("decisionos.calendarMemberFilter") || "",
  themeQuickPreview: localStorage.getItem("decisionos.themeQuickPreview") || "auto",
  actor: { userId: localStorage.getItem("decisionos.userId") || "user_owner", groupId: localStorage.getItem("decisionos.groupId") || "group_family" }
};

const el = Object.fromEntries(["boardLanes","todayBadge","identityBadge","cardModal","cardForm","cancelCard","detailModal","detailBody","closeDetail","blockForm","resetBlock","importGoogle","calendarLabel","calendarGrid","weekGrid","dayAgenda","calendarPrev","calendarNext","viewMonth","viewWeek","viewDay","calendarItemModal","calendarItemBody","closeCalendarItem","reviewQueue","reviewResults","defaultReviewMode","themeQuickPreview","conflictList","nightBeforeList","councilSummary","refreshConflicts","runNightBefore","refreshCouncil","actingUserId","actingGroupId","saveActor","usersList","membershipsList","placeholderName","placeholderRole","createPlaceholder","todayCommand","familyCalendarTab","familyCommandCenter","quickAddEvent","quickAddTask","recurrenceFreq","recurrenceCountWrap","cardOwnerUserId","blockOwnerUserId","reviewBatchToggle","reviewBatchApply","calendarMemberFilter","printWeeklyPreview","printMonthlyPreview","memberSettings"].map((id) => [camel(id), document.getElementById(id)]));
function camel(s){return s.replace(/-([a-z])/g,(_,c)=>c.toUpperCase())}

const modeLabels = { yesno: "Yes / No", score: "1-5", emoji: "Emoji" };
const statusLabels = { todo: "To do", inprogress: "In progress", blocked: "Blocked", done: "Done" };

async function api(url, options = {}) {
  const res = await fetch(url, { headers: { "Content-Type": "application/json", "x-user-id": state.actor.userId, "x-group-id": state.actor.groupId, ...(options.headers || {}) }, ...options });
  if (!res.ok) {
    let err = "Request failed";
    try { err = (await res.json()).error || err; } catch {}
    throw new Error(err);
  }
  return res.status === 204 ? null : res.json();
}

async function loadAll() {
  const memberQ = state.calendarMemberFilter ? `?memberId=${encodeURIComponent(state.calendarMemberFilter)}` : "";
  const [meta, cards, blocks, reviewQueue, reviewResults, access, members] = await Promise.all([
    api("/api/meta"), api(`/api/cards${memberQ}`), api(`/api/blocks${memberQ}`), api("/api/review/queue"), api("/api/review/results?limit=20"), api("/api/access"), api("/api/members")
  ]);
  Object.assign(state, { lanes: meta.lanes, todayCap: meta.todayCap, reviewModes: meta.reviewModes, defaultReviewMode: meta.defaultReviewMode, identity: meta.identity, cards, blocks, reviewQueue, reviewResults, users: access.users, memberships: access.memberships, members });
  render();
}

function isOwner() { return state.identity?.role === "owner"; }
function userDisplay(id) { return state.users.find((u) => u.id === id)?.displayName || id || "Unassigned"; }
function memberClass(id) { return `member-${(id || "none").toLowerCase().replace(/[^a-z0-9]/g, "-")}`; }
function memberProfile(id) { return state.members.find((m) => m.userId === id); }
const THEME_OPTIONS = [
  { value: "default", label: "Default · Dark Digital" },
  { value: "wife", label: "Wife · Warm Glow" },
  { value: "kid-unicorn", label: "Kid A · Unicorn Rainbows (Blue focus)" },
  { value: "kid-sunshine", label: "Kid B · Sunshine Fairies (Yellow focus)" }
];
const THEME_ALIASES = {
  rainbow: "kid-unicorn",
  unicorn: "kid-unicorn",
  space: "kid-sunshine",
  dino: "kid-sunshine"
};
function normalizeTheme(theme) {
  const raw = String(theme || "default").trim();
  return THEME_ALIASES[raw] || raw || "default";
}
function memberThemeClass(id) { return `theme-${normalizeTheme(memberProfile(id)?.theme)}`; }

function applyActiveFamilyTheme() {
  const cls = Array.from(document.body.classList).filter((c)=>c.startsWith('theme-page-'));
  cls.forEach((c)=>document.body.classList.remove(c));

  let activeTheme = 'default';
  const preview = normalizeTheme(state.themeQuickPreview || 'auto');

  if (preview && preview !== 'auto') {
    activeTheme = preview;
  } else if (state.calendarMemberFilter) {
    const m = state.members.find((x)=>x.userId===state.calendarMemberFilter);
    if (m) activeTheme = normalizeTheme(m.theme || 'default');
  }

  document.body.classList.add(`theme-page-${activeTheme}`);
}
function memberAnimEnabled(id) { return memberProfile(id)?.animationsEnabled !== false; }
function escapeHtml(v) { return String(v || "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#039;"); }
function todayCount() { return state.cards.filter((c) => c.lane === "Today").length; }

function triggerCompleteEffect(ownerUserId, anchorEl) {
  if (!memberAnimEnabled(ownerUserId)) return;
  const burst = document.createElement("span");
  burst.className = `complete-burst ${memberThemeClass(ownerUserId)}`;
  burst.textContent = "✨";
  anchorEl.appendChild(burst);
  setTimeout(() => burst.remove(), 700);
}

function render() {
  el.todayBadge.textContent = `Today ${todayCount()}/${state.todayCap}`;
  el.identityBadge.textContent = `as ${state.identity?.role || "member"} · ${state.actor.userId}`;
  if (el.themeQuickPreview) el.themeQuickPreview.value = state.themeQuickPreview || 'auto';
  hydrateOwnerSelects();
  hydrateMemberFilter();
  renderDefaultReviewMode(); renderBoard(); renderCalendar(); renderReview(); renderGroupAccess(); renderFamilyCommandCenter(); applyActiveFamilyTheme();
}

function hydrateMemberFilter() {
  if (!el.calendarMemberFilter) return;
  const current = state.calendarMemberFilter;
  el.calendarMemberFilter.innerHTML = '<option value="">All members</option>' + state.members.map((m) => `<option value="${escapeHtml(m.userId)}">${escapeHtml(m.displayName)}</option>`).join("");
  el.calendarMemberFilter.value = current;
}

function renderDefaultReviewMode() {
  el.defaultReviewMode.innerHTML = "";
  state.reviewModes.forEach((mode) => {
    const opt = document.createElement("option"); opt.value = mode; opt.textContent = modeLabels[mode] || mode; if (mode === state.defaultReviewMode) opt.selected = true; el.defaultReviewMode.appendChild(opt);
  });
  el.defaultReviewMode.disabled = !isOwner();
}

function hydrateOwnerSelects() {
  [el.cardOwnerUserId, el.blockOwnerUserId].forEach((select) => {
    if (!select) return;
    const current = select.value;
    select.innerHTML = `<option value="">Unassigned</option>`;
    state.users.forEach((u) => { const opt = document.createElement("option"); opt.value = u.id; opt.textContent = `${u.displayName}${u.isPlaceholder ? " (placeholder)" : ""}`; select.appendChild(opt); });
    if (current) select.value = current;
  });
}

el.defaultReviewMode.addEventListener("change", async () => {
  try { state.defaultReviewMode = (await api("/api/settings", { method: "PATCH", body: JSON.stringify({ defaultReviewMode: el.defaultReviewMode.value }) })).defaultReviewMode; } catch (err) { alert(err.message); }
});

function renderBoard() {
  el.boardLanes.innerHTML = "";
  for (const lane of state.lanes) {
    const laneEl = document.createElement("section"); laneEl.className = "lane"; laneEl.dataset.lane = lane;
    const cards = state.cards.filter((c) => c.lane === lane);
    laneEl.innerHTML = `<h3><span>${lane}</span><span class="muted">${cards.length}</span></h3><div class="lane-body"></div>`;
    const body = laneEl.querySelector(".lane-body"); cards.forEach((card) => body.appendChild(renderCard(card)));
    laneEl.addEventListener("dragover", (e) => { if (!isOwner()) return; e.preventDefault(); laneEl.classList.add("drop-target"); });
    laneEl.addEventListener("dragleave", () => laneEl.classList.remove("drop-target"));
    laneEl.addEventListener("drop", async (e) => { if (!isOwner()) return; e.preventDefault(); laneEl.classList.remove("drop-target"); await moveCard(e.dataTransfer.getData("text/plain"), lane); });
    el.boardLanes.appendChild(laneEl);
  }
}

function renderCard(card) {
  const tpl = document.getElementById("cardTemplate").content.firstElementChild.cloneNode(true); tpl.dataset.id = card.id;
  const titleEl = tpl.querySelector("h4"); titleEl.textContent = card.title; titleEl.setAttribute("aria-label", `Task ${card.title}`);
  const done = (card.checklist || []).filter((x) => x.done).length; const total = (card.checklist || []).length;
  tpl.querySelector(".card-sub").innerHTML = `${card.scheduledDate || "No date"} · Checklist ${done}/${total} · <span class="pill ${memberClass(card.ownerUserId)}">${escapeHtml(userDisplay(card.ownerUserId))}</span>`;
  tpl.querySelector(".desc").textContent = card.description || card.notes || "";
  const status = card.taskStatus || (card.lane === "Done" ? "done" : "todo"); const chip = tpl.querySelector('[data-role="status"]'); chip.className = `status-chip status-${status}`; chip.textContent = statusLabels[status] || "To do";
  tpl.draggable = isOwner(); tpl.addEventListener("dragstart", (e) => e.dataTransfer.setData("text/plain", card.id));
  tpl.querySelector('[data-action="open"]').addEventListener("click", () => openDetail(card.id));
  tpl.querySelector('[data-action="edit"]').addEventListener("click", () => openCardModal(card));
  tpl.querySelector('[data-action="quick-today"]').addEventListener("click", () => moveCard(card.id, "Today"));
  tpl.querySelector('[data-action="quick-done"]').addEventListener("click", async () => { triggerCompleteEffect(card.ownerUserId, tpl); await moveCard(card.id, "Done"); });
  tpl.querySelector('[data-action="delete"]').addEventListener("click", async () => { if (!isOwner()) return; if (!confirm("Delete card?")) return; await api(`/api/cards/${card.id}`, { method: "DELETE" }); await loadAll(); });
  if (!isOwner()) tpl.querySelectorAll("button").forEach((b) => b.disabled = true);
  return tpl;
}

function openCardModal(card = null) {
  if (!isOwner()) return;
  el.cardForm.reset();
  const f = el.cardForm.elements;
  f.id.value = card?.id || ""; f.title.value = card?.title || ""; f.notes.value = card?.notes || ""; f.description.value = card?.description || "";
  f.reviewMode.value = card?.reviewMode || ""; f.reviewPrompt.value = card?.reviewPrompt || ""; f.reviewTemplateKey.value = card?.reviewTemplateKey || "";
  f.scheduledDate.value = card?.scheduledDate || ""; f.scheduledStart.value = card?.scheduledStart || ""; f.scheduledEnd.value = card?.scheduledEnd || "";
  f.decisionContext.value = card?.decisionContext || ""; f.taskStatus.value = card?.taskStatus || (card?.lane === "Done" ? "done" : "todo"); f.ownerUserId.value = card?.ownerUserId || "";
  f.lane.innerHTML = state.lanes.map((l) => `<option ${l === (card?.lane || "Inbox") ? "selected" : ""}>${l}</option>`).join("");
  el.cardModal.showModal();
}
document.getElementById("newCardBtn").addEventListener("click", () => openCardModal());
el.cancelCard.addEventListener("click", () => el.cardModal.close());

el.cardForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = el.cardForm.elements;
  const payload = { title: f.title.value.trim(), lane: f.lane.value, notes: f.notes.value.trim(), description: f.description.value.trim(), reviewMode: f.reviewMode.value, reviewPrompt: f.reviewPrompt.value.trim(), reviewTemplateKey: f.reviewTemplateKey.value, scheduledDate: f.scheduledDate.value, scheduledStart: f.scheduledStart.value, scheduledEnd: f.scheduledEnd.value, decisionContext: f.decisionContext.value.trim(), taskStatus: f.taskStatus.value, ownerUserId: f.ownerUserId.value };
  if (!payload.title) return alert("Title required");
  try {
    if (f.id.value) await api(`/api/cards/${f.id.value}`, { method: "PATCH", body: JSON.stringify(payload) });
    else await api("/api/cards", { method: "POST", body: JSON.stringify(payload) });
    el.cardModal.close(); await loadAll();
  } catch (err) { alert(err.message); }
});

async function moveCard(cardId, lane) {
  const card = state.cards.find((c) => c.id === cardId);
  if (!card || card.lane === lane || !isOwner()) return;
  try { await api(`/api/cards/${cardId}`, { method: "PATCH", body: JSON.stringify({ lane, taskStatus: lane === "Done" ? "done" : card.taskStatus || "todo" }) }); await loadAll(); }
  catch (e) { alert(e.message); }
}

async function openDetail(cardId) {
  const card = state.cards.find((x) => x.id === cardId); if (!card) return;
  const activity = await api(`/api/activity?cardId=${cardId}&limit=30`);
  el.detailBody.innerHTML = `<h3>${escapeHtml(card.title)}</h3><p class="muted">Lane: ${card.lane} · Status: ${statusLabels[card.taskStatus || "todo"]}</p><p>${escapeHtml(card.description || card.notes || "No description")}</p><h4>Activity</h4>${activity.map((a)=>`<article class="feedback-item">${escapeHtml(a.message)}</article>`).join("") || '<p class="muted">No activity</p>'}`;
  el.detailModal.showModal();
}
el.closeDetail.addEventListener("click", () => el.detailModal.close());

function addDays(dateStr, days) { const d = new Date(`${dateStr}T00:00:00`); d.setDate(d.getDate() + days); return d.toISOString().slice(0, 10); }
function addMonths(dateStr, months) { const d = new Date(`${dateStr}T00:00:00`); d.setMonth(d.getMonth() + months); return d.toISOString().slice(0, 10); }
function toMin(v){const [h,m]=String(v||"00:00").split(":").map(Number); return h*60+m}
function toTime(n){return `${String(Math.floor(n/60)).padStart(2,"0")}:${String(n%60).padStart(2,"0")}`}

el.recurrenceFreq.addEventListener("change", () => el.recurrenceCountWrap.classList.toggle("hidden", el.recurrenceFreq.value === "none"));
el.blockForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const p = Object.fromEntries(new FormData(el.blockForm).entries()); const id = p.id; delete p.id;
  p.recurrence = p.recurrenceFreq !== "none" ? { freq: p.recurrenceFreq, count: Number(p.recurrenceCount || 1), interval: 1 } : null;
  delete p.recurrenceFreq; delete p.recurrenceCount;
  try {
    if (id) await api(`/api/blocks/${id}?scope=${p.scope || "single"}`, { method: "PATCH", body: JSON.stringify(p) });
    else await api("/api/blocks", { method: "POST", body: JSON.stringify(p) });
    el.blockForm.reset(); el.recurrenceCountWrap.classList.add("hidden"); await loadAll();
  } catch (err) { alert(err.message); }
});
el.resetBlock.addEventListener("click", () => { el.blockForm.reset(); el.blockForm.elements.id.value = ""; el.recurrenceCountWrap.classList.add("hidden"); });
el.importGoogle.addEventListener("click", async () => { try { await api("/api/integrations/google/import", { method: "POST", body: "{}" }); await loadAll(); } catch (e) { alert(e.message); } });

function getWeekStart(d){const date=new Date(d); date.setDate(date.getDate()-date.getDay()); date.setHours(0,0,0,0); return date;}

function renderCalendar() {
  if (state.calendarView === "month") return renderMonth();
  if (state.calendarView === "week") return renderWeek();
  return renderDay();
}

function renderMonth() {
  const y=state.calendarDate.getFullYear(), m=state.calendarDate.getMonth();
  el.calendarLabel.textContent = `${state.calendarDate.toLocaleString(undefined,{month:"long"})} ${y}`;
  el.calendarGrid.classList.remove("hidden"); el.weekGrid.classList.add("hidden"); el.dayAgenda.classList.add("hidden"); el.calendarGrid.innerHTML="";
  ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].forEach((d)=>{const h=document.createElement("div"); h.className="calendar-head"; h.textContent=d; el.calendarGrid.appendChild(h);});
  const first=new Date(y,m,1), offset=first.getDay(), last=new Date(y,m+1,0).getDate();
  for(let i=0;i<offset;i++){const f=document.createElement("div"); f.className="calendar-cell muted"; el.calendarGrid.appendChild(f);}
  for(let day=1;day<=last;day++){
    const date=new Date(y,m,day); const key=date.toISOString().slice(0,10);
    const items=[...state.blocks.filter((b)=>b.date===key).map((x)=>({type:"block",item:x})), ...state.cards.filter((c)=>c.scheduledDate===key).map((x)=>({type:"task",item:x}))].sort((a,b)=>(a.item.start||a.item.scheduledStart||"99:99").localeCompare(b.item.start||b.item.scheduledStart||"99:99"));
    const cell=document.createElement("div"); cell.className="calendar-cell dense"; cell.innerHTML=`<div class="day-row"><div class="day-num">${day}</div>${isOwner()?`<button class="day-add" data-date="${key}">+</button>`:""}</div>`;
    items.slice(0,4).forEach(({type,item})=>{const chip=document.createElement("button"); chip.className=`calendar-chip ${type} ${memberClass(item.ownerUserId)} ${memberThemeClass(item.ownerUserId)} ${memberAnimEnabled(item.ownerUserId)?"anim-on":""}`; chip.textContent=`${item.start||item.scheduledStart||""} ${item.title}`; chip.addEventListener("click",()=>openCalendarItem(type,item)); cell.appendChild(chip);});
    el.calendarGrid.appendChild(cell);
  }
  document.querySelectorAll(".day-add").forEach((btn)=>btn.addEventListener("click",()=>quickAddEvent(btn.dataset.date)));
}

function renderWeek() {
  const start=getWeekStart(state.calendarDate), end=new Date(start); end.setDate(start.getDate()+6);
  el.calendarLabel.textContent = `Week of ${start.toISOString().slice(0,10)} → ${end.toISOString().slice(0,10)}`;
  el.calendarGrid.classList.add("hidden"); el.weekGrid.classList.remove("hidden"); el.dayAgenda.classList.add("hidden"); el.weekGrid.innerHTML="";
  const hours=Array.from({length:16},(_,i)=>i+6), days=Array.from({length:7},(_,i)=>{const d=new Date(start); d.setDate(start.getDate()+i); return d;});
  const head=document.createElement("div"); head.className="week-head"; head.innerHTML=`<div></div>${days.map((d)=>`<div>${d.toLocaleDateString(undefined,{weekday:"short",month:"short",day:"numeric"})}</div>`).join("")}`; el.weekGrid.appendChild(head);

  let dragCreate = null;
  const startCreate = (slot) => {
    if (!isOwner()) return;
    dragCreate = { date: slot.dataset.date, startHour: Number(slot.dataset.hour), currentHour: Number(slot.dataset.hour) };
    slot.classList.add("slot-selecting");
  };
  const moveCreate = (slot) => {
    if (!dragCreate || dragCreate.date !== slot.dataset.date) return;
    dragCreate.currentHour = Number(slot.dataset.hour);
    document.querySelectorAll(".week-slot").forEach((s) => {
      const sameDate = s.dataset.date === dragCreate.date;
      const h = Number(s.dataset.hour);
      const min = Math.min(dragCreate.startHour, dragCreate.currentHour); const max = Math.max(dragCreate.startHour, dragCreate.currentHour);
      s.classList.toggle("slot-selecting", sameDate && h >= min && h <= max);
    });
  };
  const endCreate = async () => {
    if (!dragCreate) return;
    const min = Math.min(dragCreate.startHour, dragCreate.currentHour); const max = Math.max(dragCreate.startHour, dragCreate.currentHour) + 1;
    document.querySelectorAll(".week-slot.slot-selecting").forEach((s)=>s.classList.remove("slot-selecting"));
    if (isOwner()) {
      const title = prompt("New block title", "Focus block");
      if (title) await api("/api/blocks", { method: "POST", body: JSON.stringify({ title, date: dragCreate.date, start: `${String(min).padStart(2,"0")}:00`, end: `${String(max).padStart(2,"0")}:00`, eventType: "work", ownerUserId: "" }) });
      await loadAll();
    }
    dragCreate = null;
  };

  hours.forEach((hour) => {
    const row=document.createElement("div"); row.className="week-row"; row.innerHTML=`<div class="hour-label">${String(hour).padStart(2,"0")}:00</div>`;
    days.forEach((d) => {
      const key=d.toISOString().slice(0,10); const slot=document.createElement("div"); slot.className="week-slot"; slot.dataset.date = key; slot.dataset.hour = String(hour);
      slot.addEventListener("mousedown", () => startCreate(slot)); slot.addEventListener("mouseenter", () => moveCreate(slot));
      const slotItems=[...state.blocks.filter((b)=>b.date===key&&Number((b.start||"00:00").slice(0,2))===hour).map((b)=>({type:"block",item:b})), ...state.cards.filter((c)=>c.scheduledDate===key&&Number((c.scheduledStart||"00:00").slice(0,2))===hour).map((c)=>({type:"task",item:c}))];
      slotItems.forEach(({type,item})=>{
        const chip=document.createElement("button"); chip.className=`week-chip ${type} ${memberClass(item.ownerUserId)} ${memberThemeClass(item.ownerUserId)} ${memberAnimEnabled(item.ownerUserId)?"anim-on":""}`; chip.textContent=`${item.start||item.scheduledStart||""} ${item.title}`; chip.draggable = isOwner();
        chip.addEventListener("click",()=>openCalendarItem(type,item));
        chip.addEventListener("dragstart",(e)=>e.dataTransfer.setData("text/plain", JSON.stringify({type,id:item.id,from:type==="block"?item.start:item.scheduledStart,to:type==="block"?item.end:item.scheduledEnd})));
        slot.appendChild(chip);
      });
      slot.addEventListener("dragover", (e)=>{ if(isOwner()) e.preventDefault(); });
      slot.addEventListener("drop", async (e)=>{
        if(!isOwner()) return;
        const d = JSON.parse(e.dataTransfer.getData("text/plain")||"{}"); if(!d.id) return;
        const dur = Math.max(30, toMin(d.to)-toMin(d.from)); const start = `${String(hour).padStart(2,"0")}:00`; const end = toTime(toMin(start)+dur);
        if (d.type === "block") await api(`/api/blocks/${d.id}`, { method: "PATCH", body: JSON.stringify({ date:key, start, end }) });
        else await api(`/api/cards/${d.id}`, { method: "PATCH", body: JSON.stringify({ scheduledDate:key, scheduledStart:start, scheduledEnd:end }) });
        await loadAll();
      });
      row.appendChild(slot);
    });
    el.weekGrid.appendChild(row);
  });
  window.onmouseup = endCreate;
}

function renderDay() {
  const date = state.calendarDate.toISOString().slice(0,10);
  el.calendarLabel.textContent = `Day agenda · ${date}`;
  el.calendarGrid.classList.add("hidden"); el.weekGrid.classList.add("hidden"); el.dayAgenda.classList.remove("hidden");
  const byMember = new Map();
  const items = [
    ...state.blocks.filter((b)=>b.date===date).map((x)=>({type:"block",title:x.title,start:x.start,end:x.end,owner:x.ownerUserId,id:x.id})),
    ...state.cards.filter((c)=>c.scheduledDate===date).map((x)=>({type:"task",title:x.title,start:x.scheduledStart,end:x.scheduledEnd,owner:x.ownerUserId,id:x.id}))
  ].sort((a,b)=>(a.start||"99:99").localeCompare(b.start||"99:99"));
  items.forEach((it)=>{const k=it.owner||"unassigned"; if(!byMember.has(k)) byMember.set(k,[]); byMember.get(k).push(it);});
  el.dayAgenda.innerHTML = byMember.size ? "" : `<p class="muted">No scheduled items.</p>`;
  for (const [member, rows] of byMember.entries()) {
    const block = document.createElement("article"); block.className = "feedback-item";
    block.innerHTML = `<h4>${escapeHtml(userDisplay(member))}</h4><div class="timeline">${rows.map((r)=>`<button class="timeline-item ${r.type} ${memberThemeClass(r.owner)} ${memberAnimEnabled(r.owner)?"anim-on":""}" data-open="${r.type}:${r.id}" style="left:${(toMin(r.start||"00:00")/1440)*100}%;width:${Math.max(4,((toMin(r.end||r.start||"00:00")-toMin(r.start||"00:00"))/1440)*100)}%">${escapeHtml(r.start||"--:--")} ${escapeHtml(r.title)}</button>`).join("")}</div>`;
    block.querySelectorAll("[data-open]").forEach((btn)=>btn.addEventListener("click",()=>{const [type,id]=btn.dataset.open.split(":"); const item=type==="block"?state.blocks.find((b)=>b.id===id):state.cards.find((c)=>c.id===id); openCalendarItem(type,item);}));
    el.dayAgenda.appendChild(block);
  }
}

function openCalendarItem(type, item) {
  if (!item) return;
  if (type === "block") {
    el.calendarItemBody.innerHTML = `<h3>${escapeHtml(item.title)}</h3><p class="muted">${item.date} · ${item.start}-${item.end}</p><p>${escapeHtml(item.notes || "")}</p><div class="actions"><button id="editBlockFromCalendar" ${!isOwner()?"disabled":""}>Edit</button><button id="deleteBlockFromCalendar" class="danger" ${!isOwner()?"disabled":""}>Delete</button></div>`;
    el.calendarItemBody.querySelector("#editBlockFromCalendar")?.addEventListener("click",()=>{el.blockForm.elements.id.value=item.id; el.blockForm.elements.title.value=item.title; el.blockForm.elements.date.value=item.date; el.blockForm.elements.start.value=item.start; el.blockForm.elements.end.value=item.end; el.blockForm.elements.notes.value=item.notes||""; el.blockForm.elements.linkedCardId.value=item.linkedCardId||""; el.blockForm.elements.eventType.value=item.eventType||"family"; el.blockForm.elements.ownerUserId.value=item.ownerUserId||""; el.calendarItemModal.close();});
    el.calendarItemBody.querySelector("#deleteBlockFromCalendar")?.addEventListener("click", async ()=>{await api(`/api/blocks/${item.id}`,{method:"DELETE"}); el.calendarItemModal.close(); await loadAll();});
  } else {
    el.calendarItemBody.innerHTML = `<h3>${escapeHtml(item.title)}</h3><p class="muted">${item.scheduledDate||""} ${item.scheduledStart||""}-${item.scheduledEnd||""}</p><div class="actions"><button id="openTaskFromCalendar">Open task</button></div>`;
    el.calendarItemBody.querySelector("#openTaskFromCalendar").addEventListener("click",()=>{el.calendarItemModal.close(); openDetail(item.id);});
  }
  el.calendarItemModal.showModal();
}
el.closeCalendarItem.addEventListener("click",()=>el.calendarItemModal.close());

el.calendarPrev.addEventListener("click",()=>{state.calendarDate = state.calendarView === "month" ? new Date(state.calendarDate.getFullYear(), state.calendarDate.getMonth()-1, 1) : new Date(state.calendarDate.getTime()-86400000*(state.calendarView==="week"?7:1)); renderCalendar();});
el.calendarNext.addEventListener("click",()=>{state.calendarDate = state.calendarView === "month" ? new Date(state.calendarDate.getFullYear(), state.calendarDate.getMonth()+1, 1) : new Date(state.calendarDate.getTime()+86400000*(state.calendarView==="week"?7:1)); renderCalendar();});
el.viewMonth.addEventListener("click",()=>setCalView("month")); el.viewWeek.addEventListener("click",()=>setCalView("week")); el.viewDay.addEventListener("click",()=>setCalView("day"));
function setCalView(v){state.calendarView=v; [el.viewMonth,el.viewWeek,el.viewDay].forEach((b)=>b.classList.remove("active")); (v==="month"?el.viewMonth:v==="week"?el.viewWeek:el.viewDay).classList.add("active"); renderCalendar();}

el.quickAddEvent.addEventListener("click",()=>quickAddEvent()); el.quickAddTask.addEventListener("click",()=>quickAddTask());
el.calendarMemberFilter?.addEventListener("change", async ()=>{ state.calendarMemberFilter = el.calendarMemberFilter.value; localStorage.setItem("decisionos.calendarMemberFilter", state.calendarMemberFilter); await loadAll(); applyActiveFamilyTheme(); });
el.themeQuickPreview?.addEventListener("change", ()=>{ state.themeQuickPreview = el.themeQuickPreview.value || 'auto'; localStorage.setItem('decisionos.themeQuickPreview', state.themeQuickPreview); applyActiveFamilyTheme(); });
el.printWeeklyPreview?.addEventListener("click", ()=>{
  const weekStart = getWeekStart(state.calendarDate).toISOString().slice(0,10);
  const m = state.calendarMemberFilter ? `&memberId=${encodeURIComponent(state.calendarMemberFilter)}` : "";
  window.open(`/api/print/weekly?weekStart=${weekStart}${m}&format=html`, "_blank");
});
el.printMonthlyPreview?.addEventListener("click", ()=>{
  const month = `${state.calendarDate.getFullYear()}-${String(state.calendarDate.getMonth()+1).padStart(2,"0")}`;
  const m = state.calendarMemberFilter ? `&memberId=${encodeURIComponent(state.calendarMemberFilter)}` : "";
  window.open(`/api/print/monthly?month=${month}${m}&format=html`, "_blank");
});
function quickAddEvent(date=new Date().toISOString().slice(0,10)){
  if(!isOwner()) return;
  document.querySelector('[data-tab="familyCalendar"]')?.click();
  el.blockForm.elements.id.value = "";
  el.blockForm.elements.title.value = "";
  el.blockForm.elements.notes.value = "";
  el.blockForm.elements.linkedCardId.value = "";
  el.blockForm.elements.date.value = date;
  el.blockForm.elements.start.value = "09:00";
  el.blockForm.elements.end.value = "10:00";
  if (el.blockForm.elements.eventType) el.blockForm.elements.eventType.value = "family";
  if (el.blockForm.elements.ownerUserId && !el.blockForm.elements.ownerUserId.value) {
    el.blockForm.elements.ownerUserId.value = state.actingUserId || "";
  }
  el.blockForm.elements.title.focus();
}
function quickAddTask(date=new Date().toISOString().slice(0,10)){if(!isOwner())return; openCardModal({ lane:"Today", scheduledDate:date, scheduledStart:"09:00", scheduledEnd:"09:30", taskStatus:"todo" });}

function renderReview() {
  el.reviewQueue.innerHTML = state.reviewQueue.length ? "" : `<p class="muted">No pending reviews 🎉</p>`;
  state.reviewQueue.forEach((item, idx) => {
    const values = item.mode === "yesno" ? ["Yes","No"] : item.mode === "score" ? ["1","2","3","4","5"] : ["😀","🙂","😐","😓","🔥"];
    const wrap = document.createElement("article"); wrap.className = `feedback-item ${state.reviewCursor===idx?'review-focus':''}`;
    wrap.innerHTML = `<h4>${escapeHtml(item.cardTitle)}</h4><p class="muted">${modeLabels[item.mode] || item.mode}</p><div class="inline review-values">${values.map((v)=>`<button data-v="${v}" ${!isOwner()?"disabled":""}>${v}</button>`).join("")}</div><label>Note <input data-note ${!isOwner()?"disabled":""}></label>${state.reviewBatchMode?'<label><input type="checkbox" data-batch> queue in batch</label>':''}`;
    wrap.querySelectorAll("[data-v]").forEach((btn)=>btn.addEventListener("click",async ()=>{
      const note = wrap.querySelector("[data-note]").value.trim();
      if (state.reviewBatchMode && wrap.querySelector("[data-batch]")?.checked) {
        wrap.dataset.pendingValue = btn.dataset.v; wrap.dataset.pendingNote = note; wrap.classList.add("queued");
      } else {
        await api("/api/review/respond",{method:"POST",body:JSON.stringify({queueId:item.id,value:btn.dataset.v,note})}); await loadAll();
      }
    }));
    wrap.dataset.queueId = item.id;
    el.reviewQueue.appendChild(wrap);
  });

  el.reviewResults.innerHTML = state.reviewResults.length ? state.reviewResults.map((r)=>`<article class="feedback-item"><strong>${escapeHtml(state.cards.find((c)=>c.id===r.cardId)?.title||r.cardId)}</strong><div>${escapeHtml(r.value)}</div></article>`).join("") : `<p class="muted">No completed reviews yet.</p>`;
}

el.reviewBatchToggle?.addEventListener("click",()=>{state.reviewBatchMode=!state.reviewBatchMode; el.reviewBatchToggle.textContent = state.reviewBatchMode ? "Batch mode: ON" : "Batch mode"; renderReview();});
el.reviewBatchApply?.addEventListener("click", async ()=>{
  const rows = [...el.reviewQueue.querySelectorAll(".feedback-item.queued")].map((node)=>({queueId:node.dataset.queueId,value:node.dataset.pendingValue,note:node.dataset.pendingNote||""})).filter((x)=>x.queueId&&x.value);
  if(!rows.length) return alert("No queued responses");
  await api('/api/review/respond-batch',{method:'POST',body:JSON.stringify({responses:rows})});
  await loadAll();
});

document.addEventListener("keydown", async (e) => {
  if (!document.getElementById("review").classList.contains("active")) return;
  if (e.key === "j") { state.reviewCursor = Math.min(state.reviewQueue.length - 1, state.reviewCursor + 1); renderReview(); }
  if (e.key === "k") { state.reviewCursor = Math.max(0, state.reviewCursor - 1); renderReview(); }
  const item = state.reviewQueue[state.reviewCursor]; if (!item || !isOwner()) return;
  const map = { "1":"1","2":"2","3":"3","4":"4","5":"5","y":"Yes","n":"No","e":"😀" };
  if (map[e.key]) { await api("/api/review/respond", { method:"POST", body: JSON.stringify({ queueId:item.id, value: map[e.key], note:"kbd" }) }); await loadAll(); }
});

async function refreshConflicts() {
  const { conflicts } = await api("/api/insights/conflicts");
  state.conflicts = conflicts; el.conflictList.innerHTML = conflicts.length ? "" : `<p class="muted">No conflicts detected.</p>`;
  conflicts.forEach((conf)=>{
    const row=document.createElement("article"); row.className="feedback-item";
    row.innerHTML = `<div class="conflict-head"><strong>${escapeHtml(conf.date)}</strong><span class="status-chip status-blocked">Conflict</span></div><div>${escapeHtml(conf.a.title)} ↔ ${escapeHtml(conf.b.title)}</div><div class="muted">${escapeHtml(conf.suggestion)}</div><div class="actions">${(conf.actions||[]).map((a)=>`<button data-apply="${conf.id}:${a.type}">${escapeHtml(a.label)}</button>`).join("")}<button data-action="reschedule" data-id="${conf.b.id}">Manual</button></div>`;
    row.querySelector('[data-action="reschedule"]')?.addEventListener("click",()=>{const task=state.cards.find((c)=>c.id===conf.b.id); if(task) openCardModal(task);});
    row.querySelectorAll("[data-apply]").forEach((btn)=>btn.addEventListener("click", async ()=>{const [conflictId, actionType]=btn.dataset.apply.split(":"); await api('/api/insights/conflicts/apply',{method:'POST',body:JSON.stringify({conflictId,actionType})}); await loadAll(); await refreshConflicts();}));
    el.conflictList.appendChild(row);
  });
  renderFamilyCommandCenter();
}

async function runNightBefore(){const plan=await api('/api/planner/night-before',{method:'POST',body:'{}'}); el.nightBeforeList.innerHTML = plan.suggestions.length?plan.suggestions.map((s)=>`<article class="feedback-item"><strong>${escapeHtml(s.title)}</strong><div>→ ${s.suggestedLane} ${s.suggestedStart}-${s.suggestedEnd}</div></article>`).join(''):"<p class='muted'>No unscheduled work found.</p>";}
async function refreshCouncil(){const data=await api('/api/planner/council-summary'); el.councilSummary.innerHTML=Object.entries(data.summary||{}).map(([k,v])=>`<article class="feedback-item"><strong>${k}</strong><div>${escapeHtml(v)}</div></article>`).join('');}
function renderFamilyCommandCenter(){const now=Date.now(); const end=now+24*60*60*1000; const birthdays=state.members.filter((m)=>m.birthday&&m.birthday.slice(5)===new Date().toISOString().slice(5)); const upcoming=[...state.blocks.map((b)=>({kind:"event",title:b.title,start:`${b.date}T${b.start||"00:00"}:00`,owner:b.ownerUserId})),...state.cards.filter((c)=>c.scheduledDate&&c.scheduledStart).map((c)=>({kind:"task",title:c.title,start:`${c.scheduledDate}T${c.scheduledStart}:00`,owner:c.ownerUserId}))].map((x)=>({...x,time:new Date(x.start).getTime()})).filter((x)=>x.time>=now&&x.time<=end).sort((a,b)=>a.time-b.time).slice(0,8); const conflicts=state.conflicts.filter((c)=>new Date(`${c.date}T00:00:00`).getTime()<=end).slice(0,4); el.todayCommand.innerHTML = `<article class="today-card"><h3>Family command center · next 24h</h3><div class="command-grid"><section><h4>Highlights</h4>${upcoming.length?upcoming.map((e)=>`<div class="command-row"><span>${new Date(e.time).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})}</span><strong>${escapeHtml(e.title)}</strong></div>`).join(""):'<p class="muted">No events in next 24h.</p>'}</section><section><h4>Conflicts</h4>${conflicts.length?conflicts.map((c)=>`<div class="command-row"><span>⚠</span><strong>${escapeHtml(c.a.title)} / ${escapeHtml(c.b.title)}</strong></div>`).join(""):'<p class="muted">No known conflicts.</p>'}</section><section><h4>Birthdays</h4>${birthdays.length?birthdays.map((m)=>`<div class="command-row"><span>🎂</span><strong>${escapeHtml(m.displayName)}</strong></div>`).join(""):'<p class="muted">No birthdays today.</p>'}</section></div></article>`;}

el.refreshConflicts.addEventListener("click", refreshConflicts); el.runNightBefore.addEventListener("click", runNightBefore); el.refreshCouncil.addEventListener("click", refreshCouncil);

function renderGroupAccess() {
  el.actingUserId.value = state.actor.userId; el.actingGroupId.value = state.actor.groupId;
  el.usersList.innerHTML = state.users.map((u)=>`<article class="feedback-item"><strong>${escapeHtml(u.displayName)}</strong><div class="muted">${u.id}</div></article>`).join("");
  el.membershipsList.innerHTML = state.memberships.map((m)=>`<article class="feedback-item"><strong>${m.groupId}</strong><div class="muted">${m.userId} → ${m.role}</div></article>`).join("");
  el.memberSettings.innerHTML = state.members.map((m)=>`<article class="feedback-item"><strong>${escapeHtml(m.displayName)}</strong><div class="inline"><label>Theme <select data-theme="${m.id}">${THEME_OPTIONS.map((opt)=>`<option value="${opt.value}" ${normalizeTheme(m.theme)===opt.value?"selected":""}>${escapeHtml(opt.label)}</option>`).join("")}</select></label><label><input type="checkbox" data-anim="${m.id}" ${m.animationsEnabled!==false?"checked":""}/> Animations</label><label>Birthday <input type="date" data-bday="${m.id}" value="${escapeHtml(m.birthday||"")}"/></label><button data-save-member="${m.id}">Save</button></div></article>`).join("");
  el.memberSettings.querySelectorAll("[data-save-member]").forEach((btn)=>btn.addEventListener("click", async ()=>{const id=btn.dataset.saveMember; const theme=normalizeTheme(el.memberSettings.querySelector(`[data-theme="${id}"]`)?.value||"default"); const animationsEnabled=!!el.memberSettings.querySelector(`[data-anim="${id}"]`)?.checked; const birthday=el.memberSettings.querySelector(`[data-bday="${id}"]`)?.value||""; await api(`/api/members/${id}`,{method:"PATCH",body:JSON.stringify({theme,animationsEnabled,birthday})}); await loadAll();}));
}

el.saveActor.addEventListener("click", async ()=>{state.actor.userId=el.actingUserId.value.trim()||"user_owner"; state.actor.groupId=el.actingGroupId.value.trim()||"group_family"; localStorage.setItem("decisionos.userId", state.actor.userId); localStorage.setItem("decisionos.groupId", state.actor.groupId); await loadAll();});
el.createPlaceholder.addEventListener("click", async ()=>{try{await api('/api/access/placeholders',{method:'POST',body:JSON.stringify({displayName:el.placeholderName.value.trim(),role:el.placeholderRole.value,groupId:state.actor.groupId})}); el.placeholderName.value=""; await loadAll();}catch(e){alert(e.message);}});

function activateTab(tabName){document.querySelectorAll(".tab").forEach((t)=>t.classList.toggle("active", t.dataset.tab===tabName)); document.querySelectorAll(".panel").forEach((p)=>p.classList.toggle("active", p.id===tabName));}
document.querySelectorAll(".tab").forEach((tab) => tab.addEventListener("click", () => { activateTab(tab.dataset.tab); history.replaceState({},"", tab.dataset.tab==="familyCalendar"?"/family-calendar":"/"); }));
if (location.pathname.includes("family-calendar") || location.hash==="#family-calendar") activateTab("familyCalendar");

loadAll().then(async ()=>{await Promise.all([refreshConflicts(),runNightBefore(),refreshCouncil()]);}).catch((err)=>alert(err.message));