(() => {
  "use strict";

  const APPS = [
    {id:"welcome", name:"Welcome", file:"Welcome.html", icon:"✿", kind:"welcome", detail:"The Lumitisity collection"},
    {id:"belief", name:"Secular-ly", file:"Belief.html", icon:"✧", kind:"story", detail:"A little reading"},
    {id:"cinnamon", name:"Cinnamon Love", file:"Cinnamon_Love.html", icon:"♡", kind:"story", detail:"A story"},
    {id:"deltarune", name:"DELTARUNE", file:"DELTARUNE.html", icon:"★", kind:"game", detail:"Game"},
    {id:"dextensify", name:"Dextensify", file:"Dextensify.html", icon:"⌘", kind:"tool", detail:"Tool"},
    {id:"lysidice", name:"Lysidice and the Minotaur", file:"Lysidice_and_the_Minotaur_Offline.html", icon:"♜", kind:"story", detail:"An interactive story"},
    {id:"mommy", name:"Mommy Knows Best", file:"Mommy_knows_best.html", icon:"♡", kind:"story", detail:"A story"},
    {id:"never-kissed", name:"Never Been Kissed", file:"Never_Been_Kissed.html", icon:"♥", kind:"story", detail:"A story"},
    {id:"pom", name:"POM Simulator 9000", file:"POM%20SIMULATOR%209000.html", icon:"◈", kind:"game", detail:"Simulator"},
    {id:"parallel", name:"Parallel Lives", file:"Parallel_Lives.html", icon:"∞", kind:"story", detail:"A story"},
    {id:"pong", name:"Pong", file:"Pong.html", icon:"◉", kind:"game", detail:"Classic game"},
    {id:"promise", name:"Promise You Won't Leave", file:"Promise_You_Wont_Leave.html", icon:"♡", kind:"story", detail:"A story"},
    {id:"shrimple", name:"Shrimple GIFs", file:"Shrimple%20GIFs.html", icon:"▧", kind:"gallery", detail:"GIF collection"},
    {id:"security", name:"Security", file:"Untitled.html", icon:"♢", kind:"tool", detail:"Security"},
    {id:"warhound", name:"WARHOUND · Volume One", file:"WARHOUND_Volume%20One.html", icon:"⚔", kind:"story", detail:"Volume One"},
    {id:"femme", name:"femme", file:"femme.html", icon:"✿", kind:"story", detail:"A little experiment"},
    {id:"girl-things", name:"girl things", file:"girl_things.html", icon:"✧", kind:"gallery", detail:"A collection"},
    {id:"sandstone", name:"Sandstone", file:"sandstone.html", icon:"❀", kind:"story", detail:"An interactive story"}
  ];

  const iconGrid = document.getElementById("desktopIcons");
  const windowLayer = document.getElementById("windowLayer");
  const runningApps = document.getElementById("runningApps");
  const startMenu = document.getElementById("startMenu");
  const startButton = document.getElementById("startButton");
  const clock = document.getElementById("desktopClock");
  const themeToggle = document.getElementById("themeToggle");
  const THEME_STORAGE_KEY = "lumitisity-theme";
  const status = document.getElementById("desktopStatus");
  const windows = new Map();
  let zIndex = 20;
  let currentTheme = "light";

  function syncFrameTheme(frame) {
    try {
      const doc = frame.contentDocument;
      if (!doc || !doc.documentElement) return;
      doc.documentElement.dataset.theme = currentTheme;
      let themeLink = doc.querySelector("link[data-lumitisity-dark-mode]");
      if (!themeLink) {
        themeLink = doc.createElement("link");
        themeLink.rel = "stylesheet";
        themeLink.href = "dark-mode.css?v=1";
        themeLink.dataset.lumitisityDarkMode = "true";
        (doc.head || doc.documentElement).append(themeLink);
      }
    } catch (error) {
      // A page that cannot be styled from its parent still opens normally.
    }
  }

  function setTheme(theme, save = true) {
    currentTheme = theme === "dark" ? "dark" : "light";
    const isDark = currentTheme === "dark";
    document.documentElement.dataset.theme = currentTheme;
    if (themeToggle) {
      const icon = themeToggle.querySelector(".theme-toggle-icon");
      const label = themeToggle.querySelector(".theme-toggle-label");
      if (icon) icon.textContent = isDark ? "☀" : "☾";
      if (label) label.textContent = isDark ? "Light mode" : "Dark mode";
      themeToggle.setAttribute("aria-label", isDark ? "Switch to light mode" : "Switch to dark mode");
      themeToggle.setAttribute("aria-pressed", String(isDark));
      themeToggle.title = isDark ? "Switch to light mode" : "Switch to dark mode";
    }
    const themeMeta = document.getElementById("themeColorMeta");
    if (themeMeta) themeMeta.setAttribute("content", isDark ? "#211a2c" : "#e8def6");
    windows.forEach(state => {
      const frame = state.node.querySelector(".window-frame");
      if (frame) syncFrameTheme(frame);
    });
    if (save) {
      try { localStorage.setItem(THEME_STORAGE_KEY, currentTheme); } catch (error) {}
    }
  }

  function makeButton(className, label, symbol) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = className;
    button.setAttribute("aria-label", label);
    button.title = label;
    button.textContent = symbol;
    return button;
  }

  function focusWindow(state) {
    zIndex += 1;
    state.node.style.zIndex = String(zIndex);
    state.node.classList.add("is-focused");
    windows.forEach(other => { if (other !== state) other.node.classList.remove("is-focused"); });
    document.querySelectorAll(".dock-app").forEach(item => item.classList.toggle("active", item.dataset.appId === state.app.id));
  }

  function refreshDock() {
    runningApps.replaceChildren();
    const opened = Array.from(windows.values());
    if (!opened.length) {
      const empty = document.createElement("span");
      empty.className = "dock-empty";
      empty.textContent = "Open a story or app to see it here";
      runningApps.append(empty);
      return;
    }
    opened.forEach(state => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "dock-app" + (state.minimized ? "" : " active");
      button.dataset.appId = state.app.id;
      const symbol = document.createElement("span");
      symbol.className = "dock-app-symbol";
      symbol.textContent = state.app.icon;
      const name = document.createElement("span");
      name.className = "dock-app-name";
      name.textContent = state.app.name;
      button.append(symbol, name);
      button.title = state.app.name;
      button.addEventListener("click", () => {
        if (state.minimized) restoreWindow(state);
        else if (state.node.classList.contains("is-focused")) minimizeWindow(state);
        else focusWindow(state);
      });
      runningApps.append(button);
    });
  }

  function minimizeWindow(state) {
    state.minimized = true;
    state.node.hidden = true;
    state.node.classList.remove("is-focused");
    refreshDock();
    status.textContent = state.app.name + " minimised";
  }

  function restoreWindow(state) {
    state.minimized = false;
    state.node.hidden = false;
    focusWindow(state);
    refreshDock();
    status.textContent = state.app.name + " restored";
  }

  function closeWindow(state) {
    state.node.remove();
    windows.delete(state.app.id);
    const icon = document.querySelector('.desktop-icon[data-app-id="' + state.app.id + '"]');
    if (icon) icon.classList.remove("is-open");
    refreshDock();
    status.textContent = state.app.name + " closed";
  }

  function attachDragging(state, titlebar) {
    let drag = null;
    titlebar.addEventListener("pointerdown", event => {
      if (event.target.closest(".window-controls") || state.maximized || event.button !== 0) return;
      focusWindow(state);
      const frame = state.node.getBoundingClientRect();
      const layer = windowLayer.getBoundingClientRect();
      drag = {x:event.clientX, y:event.clientY, left:frame.left-layer.left, top:frame.top-layer.top};
      titlebar.setPointerCapture(event.pointerId);
    });
    titlebar.addEventListener("pointermove", event => {
      if (!drag) return;
      const maxLeft = Math.max(0, windowLayer.clientWidth - state.node.offsetWidth);
      const maxTop = Math.max(0, windowLayer.clientHeight - 90);
      state.node.style.left = Math.max(0, Math.min(maxLeft, drag.left + event.clientX-drag.x)) + "px";
      state.node.style.top = Math.max(0, Math.min(maxTop, drag.top + event.clientY-drag.y)) + "px";
    });
    const endDrag = () => { drag = null; };
    titlebar.addEventListener("pointerup", endDrag);
    titlebar.addEventListener("pointercancel", endDrag);
    titlebar.addEventListener("lostpointercapture", endDrag);
  }

  function toggleMaximize(state) {
    if (!state.maximized) {
      state.previous = {
        left:state.node.style.left, top:state.node.style.top,
        width:state.node.style.width, height:state.node.style.height
      };
      state.node.classList.add("is-maximized");
      state.maximized = true;
    } else {
      state.node.classList.remove("is-maximized");
      state.maximized = false;
      if (state.previous) {
        state.node.style.left = state.previous.left;
        state.node.style.top = state.previous.top;
        state.node.style.width = state.previous.width;
        state.node.style.height = state.previous.height;
      }
    }
    focusWindow(state);
  }

  function openApp(app) {
    let state = windows.get(app.id);
    if (state) {
      if (state.minimized) restoreWindow(state);
      else focusWindow(state);
      startMenu.hidden = true;
      startButton.setAttribute("aria-expanded", "false");
      return;
    }

    const node = document.createElement("section");
    node.className = "app-window";
    node.setAttribute("role", "dialog");
    node.setAttribute("aria-label", app.name + " window");
    node.dataset.appId = app.id;

    const layerWidth = windowLayer.clientWidth;
    const left = window.innerWidth <= 650 ? 12 : Math.min(320, Math.max(220, layerWidth * .29));
    const width = window.innerWidth <= 650 ? windowLayer.clientWidth * .93 : Math.max(300, Math.min(900, layerWidth - left - 28));
    const height = window.innerWidth <= 650 ? windowLayer.clientHeight * .84 : Math.max(360, Math.min(650, windowLayer.clientHeight - 30));
    const offset = Math.min(windows.size * 22, 110);
    node.style.left = (window.innerWidth <= 650 ? windowLayer.clientWidth * .035 : left + offset) + "px";
    node.style.top = (window.innerWidth <= 650 ? windowLayer.clientHeight * .07 : 34 + offset) + "px";
    node.style.width = width + "px";
    node.style.height = height + "px";

    const titlebar = document.createElement("div");
    titlebar.className = "window-titlebar";

    const controls = document.createElement("div");
    controls.className = "window-controls";
    const close = makeButton("window-control close", "Close window", "");
    const minimize = makeButton("window-control minimize", "Minimise window", "");
    const maximize = makeButton("window-control maximize", "Maximise window", "");
    close.addEventListener("click", () => closeWindow(state));
    minimize.addEventListener("click", () => minimizeWindow(state));
    maximize.addEventListener("click", () => toggleMaximize(state));
    controls.append(close, minimize, maximize);

    const mark = document.createElement("span");
    mark.className = "window-app-mark";
    mark.textContent = app.icon;
    const title = document.createElement("span");
    title.className = "window-title";
    title.textContent = app.name;
    const caption = document.createElement("span");
    caption.className = "window-caption";
    caption.textContent = "LUMITISITY · " + app.detail.toUpperCase();
    titlebar.append(controls, mark, title, caption);

    const frame = document.createElement("iframe");
    frame.className = "window-frame";
    frame.src = app.file;
    frame.title = app.name;
    frame.loading = "eager";
    frame.setAttribute("allow", "fullscreen; autoplay");
    frame.addEventListener("load", () => { syncFrameTheme(frame); status.textContent = app.name + " is open"; });

    const footer = document.createElement("div");
    footer.className = "window-statusbar";
    const location = document.createElement("span");
    location.textContent = app.file.replace(/%20/g, " ");
    const external = document.createElement("a");
    external.href = app.file;
    external.target = "_blank";
    external.rel = "noopener noreferrer";
    external.textContent = "Open in a full tab ↗";
    footer.append(location, external);

    node.append(titlebar, frame, footer);
    windowLayer.append(node);
    state = {app, node, titlebar, minimized:false, maximized:false, previous:null};
    windows.set(app.id, state);
    attachDragging(state, titlebar);
    node.addEventListener("pointerdown", () => focusWindow(state));
    focusWindow(state);
    refreshDock();

    const icon = document.querySelector('.desktop-icon[data-app-id="' + app.id + '"]');
    if (icon) icon.classList.add("is-open");
    startMenu.hidden = true;
    startButton.setAttribute("aria-expanded", "false");
    status.textContent = "Opening " + app.name + "…";
  }

  function buildAppButton(app, className) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = className;
    button.dataset.appId = app.id;
    button.dataset.kind = app.kind;
    button.setAttribute("aria-label", "Open " + app.name);
    const art = document.createElement("span");
    art.className = "desktop-app-art";
    art.setAttribute("aria-hidden", "true");
    art.textContent = app.icon;
    const label = document.createElement("span");
    label.className = "desktop-icon-label";
    label.textContent = app.name;
    button.append(art, label);
    button.addEventListener("click", () => openApp(app));
    return button;
  }

  APPS.forEach(app => {
    const icon = buildAppButton(app, "desktop-icon");
    icon.dataset.appId = app.id;
    icon.title = app.name + " · " + app.detail;
    icon.dataset.kind = app.kind;
    icon.append();
    iconGrid.append(icon);
  });

  const startMenuList = document.getElementById("startMenuList");
  APPS.forEach(app => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "start-menu-item";
    const symbol = document.createElement("span");
    symbol.textContent = app.icon;
    const name = document.createElement("span");
    name.textContent = app.name;
    button.append(symbol, name);
    button.addEventListener("click", () => openApp(app));
    startMenuList.append(button);
  });

  startButton.addEventListener("click", () => {
    startMenu.hidden = !startMenu.hidden;
    startButton.setAttribute("aria-expanded", String(!startMenu.hidden));
  });
  document.addEventListener("pointerdown", event => {
    if (!startMenu.hidden && !startMenu.contains(event.target) && !startButton.contains(event.target)) {
      startMenu.hidden = true;
      startButton.setAttribute("aria-expanded", "false");
    }
  });

  function updateClock() {
    clock.textContent = new Intl.DateTimeFormat(undefined, {
      weekday:"short", month:"short", day:"numeric", hour:"numeric", minute:"2-digit"
    }).format(new Date());
  }
  updateClock();
  window.setInterval(updateClock, 30000);

  window.addEventListener("resize", () => {
    windows.forEach(state => {
      if (window.innerWidth <= 650 && !state.maximized) {
        state.node.style.left = (windowLayer.clientWidth * .035) + "px";
        state.node.style.top = (windowLayer.clientHeight * .07) + "px";
        state.node.style.width = (windowLayer.clientWidth * .93) + "px";
        state.node.style.height = (windowLayer.clientHeight * .84) + "px";
      }
    });
  });

  let savedTheme = "light";
  try { savedTheme = localStorage.getItem(THEME_STORAGE_KEY) || "light"; } catch (error) {}
  setTheme(savedTheme, false);
  themeToggle.addEventListener("click", () => {
    setTheme(currentTheme === "dark" ? "light" : "dark", true);
  });
  window.addEventListener("storage", event => {
    if (event.key === THEME_STORAGE_KEY && event.newValue) setTheme(event.newValue, false);
  });

  window.setTimeout(() => openApp(APPS[0]), 220);
})();