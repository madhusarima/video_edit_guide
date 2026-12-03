(() => {
"use strict";

/* ---------- constants ---------- */
const POLL_MS = 8000;
const FADE_MS = 8000;
const NORMAL_LABELS = [["bottom_right", "Bottom right"], ["top_right", "Top right"], ["top_left", "Top left"], ["bottom_left", "Bottom left"]];

let pipWin = null; // the floating mini window opened from a browser, if any
const $ = (id) => document.getElementById(id) || (pipWin && pipWin.document.getElementById(id));
const root = document.documentElement;

/* In a browser (no desktop app) settings live in localStorage and the window controls do nothing. */
function makeWebApi() {
  const read = () => { try { return JSON.parse(localStorage.getItem("ott-settings") || "{}"); } catch { return {}; } };
  return {
    isDesktop: false,
    getSettings: async () => read(),
    saveSettings: async (patch) => {
      const m = { ...read(), ...patch };
      try { localStorage.setItem("ott-settings", JSON.stringify(m)); } catch {}
      return m;
    },
    getWindowState: async () => ({ float: false, corner: "bottom_right" }),
    setFloat: async () => {}, setCorner: async () => {}, minimize: async () => {}, close: async () => {},
  };
}
const api = window.api || makeWebApi();

/* ---------- dates ---------- */
const pad = (n) => String(n).padStart(2, "0");
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parse = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const shortDate = (s) => parse(s).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
const longDate = (s) => parse(s).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" });
const dayDiff = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);
const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return ymd(d); };
const DOW = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
function ordinal(n) { const s = ["th", "st", "nd", "rd"], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); }
function freqLabel(freq, startDate) {
  const d = parse(startDate);
  if (freq === "daily") return "Every day";
  if (freq === "weekdays") return "Every day except Sunday";
  if (freq === "weekly") return "Every " + DOW[d.getDay()];
  if (freq === "monthly") return "Every month on the " + ordinal(d.getDate());
  return "";
}
/* the most recent date on or before t on which a repeating task falls */
function latestOccurrence(r, t) {
  if (r.freq === "daily") return t;
  if (r.freq === "weekdays") return parse(t).getDay() === 0 ? addDays(t, -1) : t;
  if (r.freq === "weekly") { const back = (parse(t).getDay() - parse(r.startDate).getDay() + 7) % 7; return addDays(t, -back); }
  if (r.freq === "monthly") {
    const dom = parse(r.startDate).getDate(), d = parse(t);
    const mk = (y, m) => ymd(new Date(y, m, Math.min(dom, new Date(y, m + 1, 0).getDate())));
    let c = mk(d.getFullYear(), d.getMonth());
    if (c > t) c = mk(d.getFullYear(), d.getMonth() - 1);
    return c;
  }
  return null;
}

const ICON_CHECK = '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M3 8.5l3.2 3.2L13 5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const ICON_FLAG = '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M4 14V2.5M4 3h8l-2 3 2 3H4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const ICON_X = '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';

/* ---------- state ---------- */
let cfg = {};
let winState = { float: false, corner: "bottom_right" };
let role = "assistant";
let today = ymd(new Date());
let pending = [], doneRecent = [], repeats = [];
let loaded = false, writing = 0, generating = false;
let armed = null, armTimer = null, statusTimer = null;

function say(msg) {
  $("status").textContent = msg;
  clearTimeout(statusTimer);
  statusTimer = setTimeout(() => { $("status").textContent = ""; }, 5000);
}

/* ---------- shared list (api.php on the web host) ---------- */
const configured = () => !!(cfg.apiUrl && cfg.apiToken);
async function call(op, payload = {}) {
  const res = await fetch(cfg.apiUrl, { method: "POST", headers: { "Content-Type": "application/json", "X-Token": cfg.apiToken }, body: JSON.stringify({ op, ...payload }) });
  if (!res.ok) throw new Error(res.status + " " + (await res.text().catch(() => "")));
  return res.json();
}
const mapTask = (r) => ({ id: r.id, title: r.title, date: r.due_date, urgent: !!r.urgent, done: !!r.done, doneOn: r.done_on, by: r.added_by, createdAt: Number(r.created_at) || 0, repeatLabel: r.repeat_label, time: r.due_time || "", remindDays: Number(r.remind_days) || 0, seenOn: r.seen_on || "" });
const mapRepeat = (r) => ({ id: r.id, title: r.title, urgent: !!r.urgent, freq: r.freq, startDate: r.start_date, lastMade: r.last_made, time: r.due_time || "", by: r.added_by, createdAt: Number(r.created_at) || 0 });

async function refresh() {
  if (!configured()) return;
  const cutoff = addDays(today, -8);
  try {
    const data = await call("list", { cutoff });
    if (writing) return; // a change of ours is still on its way; the next refresh will include it
    pending = data.pending.map(mapTask); doneRecent = data.done.map(mapTask); repeats = data.repeats.map(mapRepeat);
    loaded = true;
    $("offline").hidden = true;
    render();
    generate();
  } catch (e) {
    $("offline").hidden = false;
  }
}

async function write(fn, optimistic) {
  writing++;
  try {
    if (optimistic) { optimistic(); render(); }
    await fn();
  } catch (e) {
    say("Could not save that change. Please try again.");
  } finally {
    writing--;
  }
  await refresh();
}

/* Create today's copy of each repeating task. Any open copy of the app may do this; each copy is made only once. */
async function generate() {
  if (generating || !configured() || !repeats.length) return;
  generating = true;
  let made = false;
  try {
    for (const r of repeats) {
      const occ = latestOccurrence(r, today);
      if (!occ || occ < r.startDate || (r.lastMade && occ <= r.lastMade)) continue;
      await call("generate", { repeat_id: r.id, due_date: occ, repeat_label: freqLabel(r.freq, r.startDate) });
      r.lastMade = occ; made = true;
    }
  } catch (e) { /* tried again at the next refresh */ }
  finally { generating = false; }
  if (made) refresh();
}

/* ---------- actions ---------- */
function toggleDone(t) {
  const nowDone = !t.done;
  write(
    () => call("patchTask", { id: t.id, done: nowDone, done_on: nowDone ? today : null }),
    () => {
      const upd = { ...t, done: nowDone, doneOn: nowDone ? today : null };
      pending = pending.filter((x) => x.id !== t.id);
      doneRecent = doneRecent.filter((x) => x.id !== t.id);
      (nowDone ? doneRecent : pending).push(upd);
    });
}
function markSeen(t) {
  write(
    () => call("patchTask", { id: t.id, seen_on: today }),
    () => { pending = pending.map((x) => (x.id === t.id ? { ...x, seenOn: today } : x)); });
}
function toggleUrgent(t) {
  write(
    () => call("patchTask", { id: t.id, urgent: !t.urgent }),
    () => { pending = pending.map((x) => (x.id === t.id ? { ...x, urgent: !t.urgent } : x)); });
}
function removeTask(t) {
  armed = null;
  write(
    () => call("deleteTask", { id: t.id }),
    () => { pending = pending.filter((x) => x.id !== t.id); doneRecent = doneRecent.filter((x) => x.id !== t.id); });
}
function removeRepeat(r) {
  armed = null;
  write(
    () => call("deleteRepeat", { id: r.id }),
    () => { repeats = repeats.filter((x) => x.id !== r.id); });
  say("Stopped repeating. Tasks already on the list stay.");
}
function arm(id) {
  armed = id; render();
  clearTimeout(armTimer);
  armTimer = setTimeout(() => { armed = null; render(); }, 3500);
}

/* ---------- rendering ---------- */
/* order: earlier dates first, then by time of day (tasks without a time go last), then urgent first */
function sortOpen(a, b) {
  return (a.date < b.date ? -1 : a.date > b.date ? 1 : 0)
    || (a.time || "99:99").localeCompare(b.time || "99:99")
    || (b.urgent ? 1 : 0) - (a.urgent ? 1 : 0)
    || (a.createdAt || 0) - (b.createdAt || 0);
}
function fmtTime(t) {
  if (!t) return "";
  const [h, m] = t.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}
const nowHM = () => { const d = new Date(); return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0"); };
function dayPart(t) { return !t.time ? "Anytime today" : t.time < "12:00" ? "Morning" : t.time < "16:00" ? "Afternoon" : "Evening"; }
function dividerEl(text) {
  const li = document.createElement("li"); li.className = "divider"; li.textContent = text; return li;
}

function taskEl(t, head) {
  const li = document.createElement("li");
  li.className = (head ? "head " : "") + "task" + (t.by === "assistant" ? " self" : "") + (t.urgent && !t.done ? " urgent" : "") + (t.done ? " done" : "");

  const chk = document.createElement("button");
  chk.type = "button"; chk.className = "check"; chk.innerHTML = ICON_CHECK;
  chk.setAttribute("role", "checkbox"); chk.setAttribute("aria-checked", String(!!t.done));
  chk.setAttribute("aria-label", (t.done ? "Mark not done: " : "Mark done: ") + t.title);
  chk.addEventListener("click", () => toggleDone(t));
  const lead = head ? Object.assign(document.createElement("span"), { className: "bell", textContent: "🔔" }) : chk;

  const body = document.createElement("div");
  const title = document.createElement("div");
  title.className = "title"; title.textContent = t.title;
  const meta = document.createElement("div");
  meta.className = "meta";
  const addTag = (text, cls) => { const s = document.createElement("span"); s.className = "tag " + (cls || ""); s.textContent = text; meta.appendChild(s); };
  if (head) { const n = dayDiff(today, t.date); addTag(`In ${n} day${n === 1 ? "" : "s"} · ${parse(t.date).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })}`, "late"); }
  if (t.time) addTag("🕒 " + fmtTime(t.time), !t.done && t.date <= today && t.time < nowHM() && t.date === today ? "late" : "time");
  if (t.urgent && !t.done) addTag("Urgent", "urg");
  if (!t.done && t.date < today) { const n = dayDiff(t.date, today); addTag(`Carried from ${shortDate(t.date)} · ${n} day${n === 1 ? "" : "s"} late`, "late"); }
  if (!t.done && t.date > today && !head) addTag(parse(t.date).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" }), "");
  if (t.done && t.doneOn && t.doneOn < today) addTag(`Done ${shortDate(t.doneOn)}`, "");
  if (t.by === "principal") addTag("From principal", "");
  if (t.by === "assistant") addTag("Self-assigned", "");
  if (t.repeatLabel) addTag("↻ " + t.repeatLabel, "");
  body.append(title);
  if (meta.childNodes.length) body.append(meta);

  const acts = document.createElement("div");
  acts.className = "acts";
  if (head && t.seenOn !== today) {
    const ok = document.createElement("button");
    ok.type = "button"; ok.className = "pill"; ok.textContent = "Got it";
    ok.title = "I have seen this. It will remind again tomorrow.";
    ok.addEventListener("click", () => markSeen(t));
    acts.appendChild(ok);
  }
  if (!t.done) {
    const flag = document.createElement("button");
    flag.type = "button"; flag.className = "icon-btn"; flag.innerHTML = ICON_FLAG;
    flag.setAttribute("aria-pressed", String(!!t.urgent));
    flag.setAttribute("aria-label", t.urgent ? "Remove urgent mark" : "Mark urgent");
    flag.title = t.urgent ? "Remove urgent mark" : "Mark urgent";
    flag.addEventListener("click", () => toggleUrgent(t));
    acts.appendChild(flag);
  }
  if (role === "principal" || t.by === "assistant") {
    const del = document.createElement("button");
    del.type = "button";
    if (armed === t.id) {
      del.className = "icon-btn confirm"; del.textContent = "Delete?";
      del.addEventListener("click", () => removeTask(t));
    } else {
      del.className = "icon-btn"; del.innerHTML = ICON_X;
      del.setAttribute("aria-label", "Delete task: " + t.title); del.title = "Delete task";
      del.addEventListener("click", () => arm(t.id));
    }
    acts.appendChild(del);
  }
  li.append(lead, body, acts);
  if (!t.done && !head && dayDiff(t.date, today) >= 8) {
    const foot = document.createElement("div"); foot.className = "foot";
    const b = document.createElement("span"); b.className = "aged";
    b.textContent = `Pending ${dayDiff(t.date, today)} days`;
    foot.appendChild(b); li.appendChild(foot);
  }
  return li;
}

function renderRepeats() {
  const list = [...repeats].sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
  $("repDetails").hidden = list.length === 0;
  $("repHead").textContent = `Repeating tasks (${list.length})`;
  $("repList").replaceChildren(...list.map((r) => {
    const li = document.createElement("li");
    li.className = "task rep" + (r.by === "assistant" ? " self" : "");
    const body = document.createElement("div");
    const title = document.createElement("div"); title.className = "title"; title.textContent = r.title;
    const meta = document.createElement("div"); meta.className = "meta";
    const tag = document.createElement("span"); tag.className = "tag"; tag.textContent = "↻ " + freqLabel(r.freq, r.startDate) + (r.time ? " · " + fmtTime(r.time) : "") + " · from " + shortDate(r.startDate);
    meta.appendChild(tag); body.append(title, meta);
    const acts = document.createElement("div"); acts.className = "acts";
    if (role === "principal" || r.by === "assistant") {
      const del = document.createElement("button"); del.type = "button";
      if (armed === r.id) {
        del.className = "icon-btn confirm"; del.textContent = "Stop repeating?";
        del.addEventListener("click", () => removeRepeat(r));
      } else {
        del.className = "icon-btn"; del.innerHTML = ICON_X;
        del.setAttribute("aria-label", "Stop repeating: " + r.title); del.title = "Stop repeating";
        del.addEventListener("click", () => arm(r.id));
      }
      acts.appendChild(del);
    }
    li.append(body, acts);
    return li;
  }));
}

function render() {
  $("dateTitle").textContent = longDate(today);
  const todayPending = pending.filter((t) => t.date <= today).sort(sortOpen);
  const doneToday = doneRecent.filter((t) => t.doneOn === today).sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
  const upcoming = pending.filter((t) => t.date > today).sort(sortOpen);
  const earlier = doneRecent.filter((t) => t.doneOn && t.doneOn < today).sort((a, b) => (a.doneOn < b.doneOn ? 1 : -1));
  const total = todayPending.length + doneToday.length;

  const rows = [];
  const groups = [];
  const carried = todayPending.filter((t) => t.date < today);
  if (carried.length) groups.push(["Carried forward", carried]);
  const heads = pending.filter((t) => t.date > today && t.remindDays > 0 && dayDiff(today, t.date) <= t.remindDays)
    .sort((x, y) => (x.date < y.date ? -1 : 1));
  const todays = todayPending.filter((t) => t.date === today);
  for (const g of ["Morning", "Afternoon", "Evening", "Anytime today"]) {
    const items = todays.filter((t) => dayPart(t) === g);
    if (items.length) groups.push([g, items]);
  }
  const useHeads = heads.length > 0 || groups.length > 1 || (groups.length === 1 && groups[0][0] !== "Anytime today");
  if (heads.length) { rows.push(dividerEl("Coming up – plan ahead")); rows.push(...heads.map((t) => taskEl(t, true))); }
  for (const [name, items] of groups) { if (useHeads) rows.push(dividerEl(name)); rows.push(...items.map(taskEl)); }
  if (doneToday.length) { if (useHeads) rows.push(dividerEl("Done today")); rows.push(...doneToday.map(taskEl)); }
  $("todayList").replaceChildren(...rows);
  $("upList").replaceChildren(...upcoming.map(taskEl));
  $("doneList").replaceChildren(...earlier.map(taskEl));
  renderRepeats();

  $("upDetails").hidden = upcoming.length === 0;
  $("upHead").textContent = `Upcoming (${upcoming.length})`;
  $("doneDetails").hidden = earlier.length === 0;
  $("doneHead").textContent = `Done earlier (${earlier.length})`;

  const empty = $("todayEmpty");
  if (loaded && total === 0) { empty.hidden = false; empty.textContent = "Nothing on the list for today. Add the first task above."; }
  else if (loaded && todayPending.length === 0) { empty.hidden = false; empty.textContent = "All done for today. Well done!"; }
  else empty.hidden = true;

  $("counts").textContent = loaded ? `${todayPending.length} to do · ${doneToday.length} done` : (configured() ? "Loading tasks…" : "Not connected yet");
  updateTabs(todayPending.length + heads.filter((t) => t.seenOn !== today).length, todayPending.some((t) => t.urgent));
  $("barFill").style.width = total ? Math.round((doneToday.length / total) * 100) + "%" : "0%";
}

/* ---------- add form ---------- */
function updateRepeatLabels() {
  const d = $("newDate").value || today;
  for (const o of $("newRepeat").options) if (o.value !== "none") o.textContent = freqLabel(o.value, d);
}
$("newDate").addEventListener("input", updateRepeatLabels);

$("addForm").addEventListener("submit", async (ev) => {
  ev.preventDefault();
  if (!configured()) { openSettings(); return; }
  const title = $("newTitle").value.trim();
  if (!title) { say("Type the task first."); return; }
  const date = $("newDate").value || today;
  const urgent = $("newUrgent").checked;
  const time = $("newTime").value || "";
  const remind = Number($("newRemind").value) || 0;
  const freq = $("newRepeat").value;
  $("addBtn").disabled = true;
  try {
    if (freq !== "none") {
      await call("addRepeat", { title, urgent, freq, due_time: time, start_date: date, added_by: role });
      say(`Repeats: ${freqLabel(freq, date)}, from ${shortDate(date)}.`);
    } else {
      await call("addTask", { title, due_date: date, due_time: time, remind_days: date > today ? remind : 0, urgent, added_by: role });
      say(date > today ? `Added for ${shortDate(date)}.` + (remind ? ` It will remind you from ${remind} day${remind === 1 ? "" : "s"} before.` : "") : "Added.");
    }
    $("newTitle").value = ""; $("newUrgent").checked = false; $("newTime").value = ""; $("newRemind").value = "0"; $("newDate").value = today; $("newRepeat").value = "none";
    updateRepeatLabels();
    $("newTitle").focus();
    await refresh();
  } catch (e) { say("Could not add the task. Check the internet connection."); }
  finally { $("addBtn").disabled = false; }
});

/* ---------- settings ---------- */
let adminOk = false;
function askAdmin() {
  if (adminOk) { openSettings(); return; }
  $("adminPw").value = ""; $("adminMsg").textContent = "";
  $("adminDlg").showModal(); $("adminPw").focus();
}
$("adminCancel").addEventListener("click", () => $("adminDlg").close());
$("adminForm").addEventListener("submit", async (ev) => {
  ev.preventDefault();
  const api0 = defaultApi() || cfg.apiUrl;
  try {
    const res = await fetch(api0, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ op: "unlock", password: $("adminPw").value }) });
    if (res.status === 429) { $("adminMsg").textContent = "Too many wrong tries. Wait 15 minutes."; return; }
    if (!res.ok) { $("adminMsg").textContent = "That password is not right."; $("adminPw").select(); return; }
    adminOk = true;
    $("adminDlg").close();
    openSettings();
  } catch { $("adminMsg").textContent = "Cannot reach the server."; }
});
function openSettings() {
  $("winInfo").textContent = window.__shrink ? "Window check: " + JSON.stringify(window.__shrink) : "";
  $("setPop").value = getPrefs().popMin;
  $("setHide").value = getPrefs().hideSec;
  $("setDim").value = getPrefs().dimSec;
  $("setUrl").value = cfg.apiUrl || "";
  $("setKey").value = cfg.apiToken || "";
  $("setRole").value = role;
  $("setStartup").checked = !!cfg.startup;
  $("startupRow").hidden = !api.isDesktop;
  $("settingsMsg").textContent = "";
  $("settingsDlg").showModal();
}
$("settingsBtn").addEventListener("click", askAdmin);
$("cancelSettings").addEventListener("click", () => $("settingsDlg").close());
$("settingsForm").addEventListener("submit", async (ev) => {
  ev.preventDefault();
  const url = $("setUrl").value.trim(), key = $("setKey").value.trim();
  if (!/^https:\/\/\S+$/.test(url)) { $("settingsMsg").textContent = "The address should start with https://"; return; }
  if (!key) { $("settingsMsg").textContent = "Paste the access code."; return; }
  savePrefs({ popMin: Math.max(0, Math.min(480, Number($("setPop").value) || 0)), hideSec: Math.max(1, Math.min(60, Number($("setHide").value) || 2)), dimSec: Math.max(1, Math.min(120, Number($("setDim").value) || 6)) });
  cfg = await api.saveSettings({ apiUrl: url, apiToken: key, role: $("setRole").value, startup: $("setStartup").checked });
  role = cfg.role || role;
  $("settingsDlg").close();
  loaded = false; render();
  await refresh();
});

/* ---------- window controls (desktop app only) ---------- */
const cornerName = () => (NORMAL_LABELS.find((c) => c[0] === winState.corner) || NORMAL_LABELS[0])[1];
function showWindowControls() {
  if (!api.isDesktop) return;
  root.classList.toggle("float", !!winState.float);
  root.dataset.side = String(winState.corner || "bottom_right").endsWith("left") ? "left" : "right";
  $("pinBtn").hidden = false;
  $("pinBtn").setAttribute("aria-pressed", String(!!winState.float));
  $("pinBtn").textContent = winState.float ? "Pinned ✓" : "Pin to corner";
  $("cornerBtn").hidden = !winState.float;
  $("cornerBtn").textContent = "Corner: " + cornerName();
  $("minBtn").hidden = !winState.float;
  $("closeBtn").hidden = !winState.float;
}
$("pinBtn").addEventListener("click", () => api.setFloat(!winState.float)); // the window is rebuilt and the page reloads
$("cornerBtn").addEventListener("click", async () => {
  if (pipWin) {
    const j = NORMAL_LABELS.findIndex((c) => c[0] === getPipCorner());
    const next = NORMAL_LABELS[(j + 1) % NORMAL_LABELS.length];
    try { localStorage.setItem("ott-corner", next[0]); } catch {}
    pipWin.document.documentElement.dataset.side = next[0].endsWith("left") ? "left" : "right";
    $("cornerBtn").textContent = "Corner: " + next[1];
    placePip();
    return;
  }
  const i = NORMAL_LABELS.findIndex((c) => c[0] === winState.corner);
  winState.corner = NORMAL_LABELS[(i + 1) % NORMAL_LABELS.length][0];
  await api.setCorner(winState.corner);
  root.dataset.side = winState.corner.endsWith("left") ? "left" : "right";
  showWindowControls();
});
$("minBtn").addEventListener("click", () => api.minimize());
$("closeBtn").addEventListener("click", () => api.close());

/* fade to 30% (70% see-through) after 8 s with the mouse away; solid again as soon as the mouse is over it */
function makeFade(rootEl, doc) {
  let over = false, timer = null;
  const arm = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      const a = doc.activeElement;
      if (!over && !(a && a.matches && a.matches("input,select")) && !$("settingsDlg").open) rootEl.classList.add("dim");
    }, FADE_MS);
  };
  rootEl.addEventListener("mouseenter", () => { over = true; rootEl.classList.remove("dim"); clearTimeout(timer); });
  rootEl.addEventListener("mouseleave", () => { over = false; arm(); });
  doc.addEventListener("focusin", () => { rootEl.classList.remove("dim"); clearTimeout(timer); });
  doc.addEventListener("focusout", arm);
  return { arm, stop: () => { clearTimeout(timer); rootEl.classList.remove("dim"); } };
}
const canDock = () => !!(api.isDesktop && winState.float && api.setCollapsed && api.setDim); // an older installed app has no shrink support
const armFade = () => { if (!canDock()) makeFade(root, document).arm(); };

/* ---------- edge button (like Grammarly's "G"): the window shrinks to a small round button; it opens when the mouse reaches it ---------- */
const getPrefs = () => { try { return { popMin: 60, hideSec: 2, dimSec: 6, ...JSON.parse(localStorage.getItem("ott-prefs") || "{}") }; } catch { return { popMin: 60, hideSec: 2, dimSec: 6 }; } };
const savePrefs = (p) => { try { localStorage.setItem("ott-prefs", JSON.stringify(p)); } catch {} };
const leaveMs = () => Math.max(500, (Number(getPrefs().hideSec) || 2) * 1000);
const dimMs = () => Math.max(1, Number(getPrefs().dimSec) || 6) * 1000;
const POP_STAY_MS = 30000; // how long the hourly pop-out stays open
const dockTabs = [];
function makeDock(rootEl, doc, hooks) {
  const tab = doc.createElement("button");
  tab.type = "button"; tab.className = "dock-tab"; tab.setAttribute("aria-label", "Open the task list");
  tab.innerHTML = '<span class="dt-n">✓</span><span class="dt-l">Tasks</span>';
  doc.body.append(tab); dockTabs.push(tab);
  let open = true, over = false, timer = null, dimTimer = null, dimmed = false;
  const busy = () => {
    const a = doc.activeElement, t = $("newTitle");
    return !!(a && a.matches && a.matches("input,select")) || $("settingsDlg").open || !!(t && t.value.trim());
  };
  const setDim = (d) => {
    if (d === dimmed) return; dimmed = d;
    rootEl.classList.toggle("dim", d);
    if (hooks.dim) hooks.dim(d);
  };
  /* open or shrink; if the browser refuses to resize the window, go back to how it was */
  const set = async (o) => {
    if (o === open) return;
    open = o; rootEl.classList.toggle("collapsed", !o);
    if (o) setDim(false);
    const ok = await hooks.resize(o);
    if (ok === false) {
      open = !o; rootEl.classList.toggle("collapsed", o);
      tab.querySelector(".dt-l").textContent = o ? "Click" : "Tasks";
    } else tab.querySelector(".dt-l").textContent = "Tasks";
  };
  const arm = (ms) => {
    clearTimeout(timer);
    timer = setTimeout(() => { if (over) return; if (busy()) arm(leaveMs()); else set(false); }, ms);
  };
  const armDim = () => {
    clearTimeout(dimTimer);
    dimTimer = setTimeout(() => { if (!over && !open) setDim(true); else if (!over) armDim(); }, dimMs());
  };
  rootEl.addEventListener("mouseenter", () => { over = true; clearTimeout(timer); clearTimeout(dimTimer); setDim(false); set(true); });
  rootEl.addEventListener("mouseleave", () => { over = false; arm(leaveMs()); armDim(); });
  tab.addEventListener("click", () => set(true));
  doc.addEventListener("focusout", () => { if (!over) { arm(leaveMs()); armDim(); } });
  return {
    arm: () => { arm(FADE_MS); armDim(); },
    collapse: () => set(false),
    pop: () => { set(true); if (!over) { arm(POP_STAY_MS); armDim(); } },
    stop: () => { clearTimeout(timer); clearTimeout(dimTimer); tab.remove(); dockTabs.splice(dockTabs.indexOf(tab), 1); rootEl.classList.remove("collapsed", "dim"); },
  };
}
function updateTabs(n, urgent) {
  for (const t of dockTabs) {
    t.querySelector(".dt-n").textContent = n ? String(n) : "✓";
    t.classList.toggle("has-urgent", !!urgent);
  }
}
let desktopDock = null;

/* ---------- floating mini window in the browser (Chrome / Edge 116 or newer) ---------- */
let pipFade = null;
const getPipCorner = () => { try { return localStorage.getItem("ott-corner") || "bottom_right"; } catch { return "bottom_right"; } };
function placePip(tuck) {
  if (!pipWin) return;
  const c = getPipCorner(), m = 16;
  const w = pipWin.outerWidth, h = pipWin.outerHeight;
  const edge = tuck ? -Math.round(w / 2) : m; // when shrunk, half of the button hides past the screen edge (if the browser allows it)
  const x = (screen.availLeft || 0) + (c.endsWith("right") ? screen.availWidth - w - edge : edge);
  const y = (screen.availTop || 0) + (c.startsWith("bottom") ? screen.availHeight - h - m : m);
  try { pipWin.moveTo(x, y); } catch { /* the browser may refuse; the window can be dragged */ }
}
function setupPip() {
  if (api.isDesktop || !("documentPictureInPicture" in window)) return;
  $("floatBtn").hidden = false;
  $("floatBtn").addEventListener("click", async () => {
    if (pipWin) { pipWin.close(); return; }
    try {
      const w = await window.documentPictureInPicture.requestWindow({ width: 360, height: 640 });
      const app = $("app"), note = $("floatNote"), cornerBtn = $("cornerBtn");
      pipWin = w;
      const link = document.querySelector('link[rel="stylesheet"]');
      const l = w.document.createElement("link"); l.rel = "stylesheet"; l.href = link.href;
      w.document.head.appendChild(l);
      w.document.title = "Office Task Tracker";
      w.document.documentElement.classList.add("pip");
      w.document.documentElement.dataset.side = getPipCorner().endsWith("left") ? "left" : "right";
      w.document.body.append(app);
      note.hidden = false;
      $("floatBtn").textContent = "Dock";
      cornerBtn.hidden = false; cornerBtn.textContent = "Corner: " + (NORMAL_LABELS.find((c) => c[0] === getPipCorner()) || NORMAL_LABELS[0])[1];
      pipFade = makeDock(w.document.documentElement, w.document, {
        resize: async (o) => {
          const bw = w.outerWidth, bh = w.outerHeight;
          const s = o ? { w: 400, h: Math.min(screen.availHeight - 60, 860) } : { w: 120, h: 120 };
          try { w.resizeTo(s.w, s.h); } catch { return false; } // some browsers only allow this after a click
          await new Promise((r) => setTimeout(r, 250));
          if (w.outerWidth === bw && w.outerHeight === bh && (bw !== s.w || bh !== s.h)) return false;
          placePip(!o);
          return true;
        },
      });
      pipFade.arm();
      placePip();
      w.addEventListener("pagehide", () => {
        note.after(app); // bring the list back into this page
        pipWin = null; note.hidden = true;
        if (pipFade) pipFade.stop();
        $("floatBtn").textContent = "Float"; $("cornerBtn").hidden = true;
      });
    } catch (e) { say("This browser could not open the floating window."); }
  });
}

/* ---------- first-time lock screen ---------- */
/* The page is served next to api.php, so the address is known; the password is checked on the server, which then hands back the access token. */
const defaultApi = () => (/^https?:$/.test(location.protocol) ? new URL("api.php", location.href).href : "");

function showLock() {
  $("lock").hidden = false;
  $("app").hidden = true;
  $("pw").focus();
  $("lockForm").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const code = $("pw").value.trim();
    const apiUrl = cfg.apiUrl || defaultApi();
    if (!apiUrl) { $("lockMsg").textContent = "Open the app with an internet connection the first time."; return; }
    let res;
    try { res = await fetch(apiUrl, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ op: "unlock", password: code }) }); }
    catch { $("lockMsg").textContent = "Cannot reach the server. Check the internet connection."; return; }
    if (res.status === 429) { $("lockMsg").textContent = "Too many wrong tries. Please wait 15 minutes."; return; }
    if (!res.ok) { $("lockMsg").textContent = "That password is not right."; $("pw").select(); return; }
    const { token } = await res.json();
    const patch = { unlocked: true, role: $("roleFirst").value, apiUrl, apiToken: token };
    cfg = await api.saveSettings(patch);
    role = cfg.role || role;
    $("lock").hidden = true;
    startApp();
  }, { once: false });
}

/* ---------- start ---------- */
function startApp() {
  $("app").hidden = false;
  $("newDate").value = today;
  updateRepeatLabels();
  showWindowControls();
  setupPip();
  armFade();
  if (canDock()) {
    desktopDock = makeDock(root, document, { resize: (o) => { Promise.resolve(api.setCollapsed(!o)).then((r) => { window.__shrink = r; }).catch((e) => { window.__shrink = { error: String(e) }; }); return true; }, dim: (d) => api.setDim(d) });
    desktopDock.arm();
  }
  render();
  /* every hour (set in Settings) the window pops out completely so the list is not forgotten */
  let lastPop = Date.now();
  setInterval(() => {
    const mins = Number(getPrefs().popMin) || 0;
    if (mins > 0 && Date.now() - lastPop >= mins * 60000) {
      lastPop = Date.now();
      const d = desktopDock || pipFade;
      if (d && d.pop) d.pop();
    }
  }, 20000);
  if (!configured()) openSettings(); else refresh();
  setInterval(refresh, POLL_MS);
  setInterval(render, 60000);
  window.addEventListener("focus", refresh);
  /* a new day: unfinished tasks carry forward by re-rendering against the new date */
  setInterval(() => {
    const now = ymd(new Date());
    if (now !== today) {
      const wasDefault = $("newDate").value === today;
      today = now;
      if (wasDefault) $("newDate").value = today;
      updateRepeatLabels(); render(); generate();
    }
  }, 30000);
}

(async () => {
  cfg = await api.getSettings();
  winState = await api.getWindowState();
  role = cfg.role || "assistant";
  /* the app moved folders once: a computer unlocked earlier may still remember the old address */
  if (cfg.unlocked && cfg.apiUrl && defaultApi() && cfg.apiUrl !== defaultApi() && /kagitham\.com/.test(cfg.apiUrl)) cfg = await api.saveSettings({ apiUrl: defaultApi() });
  if (!cfg.unlocked) showLock(); else startApp();
})();
})();
