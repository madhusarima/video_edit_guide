const { app, BrowserWindow, ipcMain, screen } = require("electron");
const path = require("path");
const fs = require("fs");

// The app window shows the page from the school website (kagitham.com), which is updated from this
// GitHub repository, so a change to the repository shows up the next time the app opens. A copy of
// the page is bundled as a fallback for when the computer is offline.
const REMOTE_URL = "https://kagitham.com/tasks/taskmanagerschool/renderer/";

const SIZE = { width: 400, height: 760 };
const MARGIN = 16;
const TAB = { width: 44, height: 88 }; // a half-circle button flush against the screen edge
const CORNERS = ["bottom_right", "top_right", "top_left", "bottom_left"];

let win = null;
let settings = {};

const settingsFile = () => path.join(app.getPath("userData"), "settings.json");
function loadSettings() {
  try { return JSON.parse(fs.readFileSync(settingsFile(), "utf8")); } catch { return {}; }
}
function saveSettings() {
  fs.mkdirSync(path.dirname(settingsFile()), { recursive: true });
  fs.writeFileSync(settingsFile(), JSON.stringify(settings, null, 2));
}
const appUrl = () => settings.appUrl || REMOTE_URL;
const appOrigin = () => new URL(appUrl()).origin;

function cornerPosition(corner, w, h) {
  const wa = screen.getPrimaryDisplay().workArea;
  const x = corner.endsWith("right") ? wa.x + wa.width - w - MARGIN : wa.x + MARGIN;
  const y = corner.startsWith("bottom") ? wa.y + wa.height - h - MARGIN : wa.y + MARGIN;
  return { x, y };
}

function loadApp(w) {
  const local = () => w.loadFile(path.join(__dirname, "renderer", "index.html"));
  if (settings.offlineOnly) return local();
  let fellBack = false;
  w.webContents.on("did-fail-load", (_e, code, _desc, url, isMainFrame) => {
    if (code === -3 || !isMainFrame || fellBack || !String(url).startsWith("http")) return;
    fellBack = true;
    local();
  });
  w.loadURL(appUrl());
}

function createWindow() {
  const float = !!settings.float;
  const corner = CORNERS.includes(settings.corner) ? settings.corner : "bottom_right";
  const opts = {
    width: SIZE.width,
    height: SIZE.height,
    minWidth: 300,
    minHeight: 360,
    title: "Office Task Tracker",
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  };
  if (float) {
    Object.assign(opts, { frame: false, transparent: true, alwaysOnTop: true, hasShadow: false, backgroundColor: "#00000000" }, cornerPosition(corner, SIZE.width, SIZE.height));
  }
  const w = new BrowserWindow(opts);
  if (float) w.setAlwaysOnTop(true, "floating");
  w.setMenuBarVisibility(false);
  w.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  w.webContents.on("will-navigate", (e, url) => {
    if (!url.startsWith("file://") && new URL(url).origin !== appOrigin()) e.preventDefault();
  });
  w.on("closed", () => { if (win === w) win = null; });
  loadApp(w);
  win = w;
  return w;
}

function replaceWindow() {
  const old = win;
  createWindow();
  if (old) old.destroy();
}

// Only the app's own page (bundled or from the repository's site) may use these controls.
const trusted = (e) => {
  const u = (e.senderFrame && e.senderFrame.url) || "";
  return u.startsWith("file://") || u.startsWith(appOrigin() + "/");
};
const handle = (channel, fn) => ipcMain.handle(channel, (e, ...args) => {
  if (!trusted(e)) throw new Error("Not allowed");
  return fn(...args);
});

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (win) { if (win.isMinimized()) win.restore(); win.show(); win.focus(); }
  });

  app.whenReady().then(() => {
    settings = loadSettings();
    createWindow();
    app.on("activate", () => { if (!win) createWindow(); });
  });
  app.on("window-all-closed", () => app.quit());

  handle("settings:get", () => ({ ...settings, startup: app.getLoginItemSettings().openAtLogin }));
  handle("settings:save", (patch) => {
    const { startup, appUrl: _ignore, offlineOnly: _ignore2, float: _ignore3, corner: _ignore4, ...rest } = patch || {};
    settings = { ...settings, ...rest };
    saveSettings();
    if (typeof startup === "boolean") {
      try { app.setLoginItemSettings({ openAtLogin: startup }); } catch {}
    }
    return { ...settings, startup: app.getLoginItemSettings().openAtLogin };
  });
  handle("window:state", () => ({ float: !!settings.float, corner: settings.corner || "bottom_right" }));
  handle("window:float", (on) => {
    settings.float = !!on;
    saveSettings();
    replaceWindow();
  });
  handle("window:corner", (corner) => {
    if (!CORNERS.includes(corner)) return;
    settings.corner = corner;
    saveSettings();
    if (win && settings.float) {
      const [w, h] = win.getSize();
      const { x, y } = cornerPosition(corner, w, h);
      win.setPosition(x, y);
    }
  });
  handle("window:collapse", (on) => {
    if (!win || !settings.float) return;
    const wa = screen.getPrimaryDisplay().workArea;
    const big = { width: SIZE.width, height: Math.min(wa.height - 2 * MARGIN, 860) };
    const s = on ? TAB : big;
    const corner = CORNERS.includes(settings.corner) ? settings.corner : "bottom_right";
    win.setResizable(true);
    win.setMinimumSize(1, 1);
    win.setMaximumSize(10000, 10000);
    const pos = cornerPosition(corner, s.width, s.height);
    // shrunk: the button sits flush against the screen edge (drawn as a half circle by the page)
    if (on) pos.x = corner.endsWith("right") ? wa.x + wa.width - s.width : wa.x;
    const target = { x: Math.round(pos.x), y: Math.round(pos.y), width: s.width, height: s.height };
    win.setBounds(target);
    if (!on) win.setOpacity(1);
    // some systems adjust the size on the first try; try harder and report what really happened
    return new Promise((resolve) => {
      const w = win;
      const ok = () => { const b = w.getBounds(); return Math.abs(b.width - target.width) < 3 && Math.abs(b.height - target.height) < 3; };
      const steps = [
        () => { w.setSize(target.width, target.height); w.setPosition(target.x, target.y); },
        () => { w.setContentSize(target.width, target.height); w.setPosition(target.x, target.y); },
        () => { w.hide(); w.setBounds(target); w.showInactive(); },
      ];
      let i = 0;
      const check = () => {
        if (w.isDestroyed()) return resolve(null);
        if (ok() || i >= steps.length) {
          if (!w.isDestroyed()) w.setMinimumSize(on ? 1 : 300, on ? 1 : 360);
          return resolve({ want: [target.width, target.height], got: [w.getBounds().width, w.getBounds().height], tries: i });
        }
        steps[i++]();
        setTimeout(check, 120);
      };
      setTimeout(check, 120);
    });
  });
  handle("window:dim", (on) => { if (win && settings.float) win.setOpacity(on ? 0.1 : 1); });
  handle("window:minimize", () => { if (win) win.minimize(); });
  handle("window:close", () => { if (win) win.close(); });
}
