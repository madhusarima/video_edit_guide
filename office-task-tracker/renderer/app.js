(() => {
"use strict";

/* ---------- constants ---------- */
const PASS_HASH = "b6db6f8b80360e7d0ee316206b6ecf656bb5154ee74d2eee2a6ad78582b8dc12"; // SHA-256 of the install password
const POLL_MS = 8000;
const FADE_MS = 8000;
const NORMAL_LABELS = [["bottom_right", "Bottom right"], ["top_right", "Top right"], ["top_left", "Top left"], ["bottom_left", "Bottom left"]];

const $ = (id) => document.getElementById(id);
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

/* ---------- database (Supabase REST) ---------- */
const configured = () => !!(cfg.supabaseUrl && cfg.supabaseKey);
async function rest(method, table, { query = "", body, prefer } = {}) {
  const url = cfg.supabaseUrl.replace(/\/+$/, "") + "/rest/v1/" + table + (query ? "?" + query : "");
  const headers = { apikey: cfg.supabaseKey, Authorization: "Bearer " + cfg.supabaseKey, "Content-Type": "application/json" };
  if (prefer) headers.Prefer = prefer;
  const res = await fetch(url, { method, headers, body: body ? JSON.stringify(body) : undefined });
  if (!res.ok) throw new Error(res.status + " " + (await res.text().catch(() => "")));
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}
const mapTask = (r) => ({ id: r.id, title: r.title, date: r.due_date, urgent: !!r.urgent, done: !!r.done, doneOn: r.done_on, by: r.added_by, createdAt: Date.parse(r.created_at) || 0, repeatLabel: r.repeat_label });
const mapRepeat = (r) => ({ id: r.id, title: r.title, urgent: !!r.urgent, freq: r.freq, startDate: r.start_date, lastMade: r.last_made, by: r.added_by, createdAt: Date.parse(r.created_at) || 0 });

async function refresh() {
  if (!configured()) return;
  const cutoff = addDays(today, -8);
  try {
    const [p, d, r] = await Promise.all([
      rest("GET", "tasks", { query: "done=eq.false&select=*" }),
      rest("GET", "tasks", { query: `done=eq.true&done_on=gte.${cutoff}&select=*` }),
      rest("GET", "repeats", { query: "select=*" }),
    ]);
    if (writing) return; // a change of ours is still on its way; the next refresh will include it
    pending = p.map(mapTask); doneRecent = d.map(mapTask); repeats = r.map(mapRepeat);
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
      await rest("POST", "tasks", {
        query: "on_conflict=repeat_id,due_date",
        body: { title: r.title, due_date: occ, urgent: !!r.urgent, done: false, done_on: null, added_by: r.by, repeat_id: r.id, repeat_label: freqLabel(r.freq, r.startDate) },
        prefer: "resolution=ignore-duplicates,return=minimal",
      });
      await rest("PATCH", "repeats", { query: `id=eq.${r.id}`, body: { last_made: occ }, prefer: "return=minimal" });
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
    () => rest("PATCH", "tasks", { query: `id=eq.${t.id}`, body: { done: nowDone, done_on: nowDone ? today : null }, prefer: "return=minimal" }),
    () => {
      const upd = { ...t, done: nowDone, doneOn: nowDone ? today : null };
      pending = pending.filter((x) => x.id !== t.id);
      doneRecent = doneRecent.filter((x) => x.id !== t.id);
      (nowDone ? doneRecent : pending).push(upd);
    });
}
function toggleUrgent(t) {
  write(
    () => rest("PATCH", "tasks", { query: `id=eq.${t.id}`, body: { urgent: !t.urgent }, prefer: "return=minimal" }),
    () => { pending = pending.map((x) => (x.id === t.id ? { ...x, urgent: !t.urgent } : x)); });
}
function removeTask(t) {
  armed = null;
  write(
    () => rest("DELETE", "tasks", { query: `id=eq.${t.id}`, prefer: "return=minimal" }),
    () => { pending = pending.filter((x) => x.id !== t.id); doneRecent = doneRecent.filter((x) => x.id !== t.id); });
}
function removeRepeat(r) {
  armed = null;
  write(
    () => rest("DELETE", "repeats", { query: `id=eq.${r.id}`, prefer: "return=minimal" }),
    () => { repeats = repeats.filter((x) => x.id !== r.id); });
  say("Stopped repeating. Tasks already on the list stay.");
}
function arm(id) {
  armed = id; render();
  clearTimeout(armTimer);
  armTimer = setTimeout(() => { armed = null; render(); }, 3500);
}

/* ---------- rendering ---------- */
function sortOpen(a, b) {
  return (b.urgent ? 1 : 0) - (a.urgent ? 1 : 0) || (a.date < b.date ? -1 : a.date > b.date ? 1 : 0) || (a.createdAt || 0) - (b.createdAt || 0);
}

function taskEl(t) {
  const li = document.createElement("li");
  li.className = "task" + (t.by === "assistant" ? " self" : "") + (t.urgent && !t.done ? " urgent" : "") + (t.done ? " done" : "");

  const chk = document.createElement("button");
  chk.type = "button"; chk.className = "check"; chk.innerHTML = ICON_CHECK;
  chk.setAttribute("role", "checkbox"); chk.setAttribute("aria-checked", String(!!t.done));
  chk.setAttribute("aria-label", (t.done ? "Mark not done: " : "Mark done: ") + t.title);
  chk.addEventListener("click", () => toggleDone(t));

  const body = document.createElement("div");
  const title = document.createElement("div");
  title.className = "title"; title.textContent = t.title;
  const meta = document.createElement("div");
  meta.className = "meta";
  const addTag = (text, cls) => { const s = document.createElement("span"); s.className = "tag " + (cls || ""); s.textContent = text; meta.appendChild(s); };
  if (t.urgent && !t.done) addTag("Urgent", "urg");
  if (!t.done && t.date < today) { const n = dayDiff(t.date, today); addTag(`Carried from ${shortDate(t.date)} · ${n} day${n === 1 ? "" : "s"} late`, "late"); }
  if (!t.done && t.date > today) addTag(parse(t.date).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" }), "");
  if (t.done && t.doneOn && t.doneOn < today) addTag(`Done ${shortDate(t.doneOn)}`, "");
  if (t.by === "principal") addTag("From principal", "");
  if (t.by === "assistant") addTag("Self-assigned", "");
  if (t.repeatLabel) addTag("↻ " + t.repeatLabel, "");
  body.append(title);
  if (meta.childNodes.length) body.append(meta);

  const acts = document.createElement("div");
  acts.className = "acts";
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
  li.append(chk, body, acts);
  if (!t.done && dayDiff(t.date, today) >= 8) {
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
    const tag = document.createElement("span"); tag.className = "tag"; tag.textContent = "↻ " + freqLabel(r.freq, r.startDate) + " · from " + shortDate(r.startDate);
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

  $("todayList").replaceChildren(...[...todayPending, ...doneToday].map(taskEl));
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
  const freq = $("newRepeat").value;
  $("addBtn").disabled = true;
  try {
    if (freq !== "none") {
      await rest("POST", "repeats", { body: { title, urgent, freq, start_date: date, added_by: role }, prefer: "return=minimal" });
      say(`Repeats: ${freqLabel(freq, date)}, from ${shortDate(date)}.`);
    } else {
      await rest("POST", "tasks", { body: { title, due_date: date, urgent, added_by: role }, prefer: "return=minimal" });
      say(date > today ? `Added for ${shortDate(date)}.` : "Added.");
    }
    $("newTitle").value = ""; $("newUrgent").checked = false; $("newDate").value = today; $("newRepeat").value = "none";
    updateRepeatLabels();
    $("newTitle").focus();
    await refresh();
  } catch (e) { say("Could not add the task. Check the internet connection."); }
  finally { $("addBtn").disabled = false; }
});

/* ---------- settings ---------- */
function openSettings() {
  $("setUrl").value = cfg.supabaseUrl || "";
  $("setKey").value = cfg.supabaseKey || "";
  $("setRole").value = role;
  $("setStartup").checked = !!cfg.startup;
  $("startupRow").hidden = !api.isDesktop;
  $("settingsMsg").textContent = "";
  $("settingsDlg").showModal();
}
$("settingsBtn").addEventListener("click", openSettings);
$("cancelSettings").addEventListener("click", () => $("settingsDlg").close());
$("settingsForm").addEventListener("submit", async (ev) => {
  ev.preventDefault();
  const url = $("setUrl").value.trim(), key = $("setKey").value.trim();
  if (!/^https:\/\/[^\s/]+\.supabase\.co\/?$/.test(url)) { $("settingsMsg").textContent = "The address should look like https://xxxx.supabase.co"; return; }
  if (!key) { $("settingsMsg").textContent = "Paste the database key."; return; }
  cfg = await api.saveSettings({ supabaseUrl: url, supabaseKey: key, role: $("setRole").value, startup: $("setStartup").checked });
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
  const i = NORMAL_LABELS.findIndex((c) => c[0] === winState.corner);
  winState.corner = NORMAL_LABELS[(i + 1) % NORMAL_LABELS.length][0];
  await api.setCorner(winState.corner);
  showWindowControls();
});
$("minBtn").addEventListener("click", () => api.minimize());
$("closeBtn").addEventListener("click", () => api.close());

/* fade to 30% (70% see-through) after 8 s with the mouse away; solid again as soon as the mouse is over it */
let over = false, fadeTimer = null;
function armFade() {
  clearTimeout(fadeTimer);
  fadeTimer = setTimeout(() => {
    const a = document.activeElement;
    if (!over && !(a && a.matches && a.matches("input,select")) && !$("settingsDlg").open) root.classList.add("dim");
  }, FADE_MS);
}
root.addEventListener("mouseenter", () => { over = true; root.classList.remove("dim"); clearTimeout(fadeTimer); });
root.addEventListener("mouseleave", () => { over = false; armFade(); });
document.addEventListener("focusin", () => { root.classList.remove("dim"); clearTimeout(fadeTimer); });
document.addEventListener("focusout", armFade);

/* ---------- first-time lock screen ---------- */
async function sha256(s) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
}
const fromB64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
async function unseal(code) {
  try {
    const r = await fetch("config.enc.json", { cache: "no-store" });
    if (!r.ok) return null;
    const j = await r.json();
    const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(code), "PBKDF2", false, ["deriveKey"]);
    const key = await crypto.subtle.deriveKey({ name: "PBKDF2", salt: fromB64(j.salt), iterations: 200000, hash: "SHA-256" }, base, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
    const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromB64(j.iv) }, key, fromB64(j.data));
    return JSON.parse(new TextDecoder().decode(pt));
  } catch { return null; }
}

function showLock() {
  $("lock").hidden = false;
  $("app").hidden = true;
  $("pw").focus();
  $("lockForm").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const code = $("pw").value.trim();
    if ((await sha256(code)) !== PASS_HASH) { $("lockMsg").textContent = "That password is not right."; $("pw").select(); return; }
    const sealed = await unseal(code);
    const patch = { unlocked: true, role: $("roleFirst").value };
    if (sealed && sealed.url && sealed.key) { patch.supabaseUrl = sealed.url; patch.supabaseKey = sealed.key; }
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
  armFade();
  render();
  if (!configured()) openSettings(); else refresh();
  setInterval(refresh, POLL_MS);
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
  if (!cfg.unlocked) showLock(); else startApp();
})();
})();
