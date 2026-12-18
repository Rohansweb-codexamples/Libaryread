/*
  BookNest shared UI
  ------------------
  Site chrome (header/footer), book covers, avatars, dialogs, toasts,
  formatting helpers and the seasonal decoration layer.
*/

/* ------------------------------------------------------------------ icons */

const stroke = 'fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"';

export const ICON = {
  search: `<svg viewBox="0 0 24 24" ${stroke} aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></svg>`,
  plus: `<svg viewBox="0 0 24 24" ${stroke} aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>`,
  scan: `<svg viewBox="0 0 24 24" ${stroke} aria-hidden="true"><path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2"/><path d="M7 9v6M10 9v6M13 9v6M17 9v6"/></svg>`,
  book: `<svg viewBox="0 0 24 24" ${stroke} aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H19v15H6.5A2.5 2.5 0 0 0 4 20.5V5.5Z"/><path d="M4 20.5A2.5 2.5 0 0 1 6.5 18H19v3H6.5A2.5 2.5 0 0 1 4 20.5Z"/></svg>`,
  bookOpen: `<svg viewBox="0 0 24 24" ${stroke} aria-hidden="true"><path d="M12 6.5C10.4 5 8.3 4.3 5 4.3v13c3.3 0 5.4.7 7 2.2 1.6-1.5 3.7-2.2 7-2.2v-13c-3.3 0-5.4.7-7 2.2Z"/><path d="M12 6.5v13"/></svg>`,
  users: `<svg viewBox="0 0 24 24" ${stroke} aria-hidden="true"><circle cx="9" cy="8" r="3.2"/><path d="M3.5 19.5c0-2.8 2.5-5 5.5-5s5.5 2.2 5.5 5"/><path d="M16 5.6a3 3 0 0 1 0 5.6M17.5 14.9c1.8.5 3 2.3 3 4.6"/></svg>`,
  chart: `<svg viewBox="0 0 24 24" ${stroke} aria-hidden="true"><path d="M4 19.5h16"/><path d="M7 16V9M12 16V5M17 16v-4"/></svg>`,
  settings: `<svg viewBox="0 0 24 24" ${stroke} aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 14.5a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2 2 2 0 1 1-4 0 1.7 1.7 0 0 0-2.9-1.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0-1.2-2.9 2 2 0 1 1 0-4 1.7 1.7 0 0 0 1.2-2.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 2.9-1.2 2 2 0 1 1 4 0 1.7 1.7 0 0 0 2.9 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0 1.2 2.9 2 2 0 1 1 0 4 1.7 1.7 0 0 0-1.4 1Z"/></svg>`,
  close: `<svg viewBox="0 0 24 24" ${stroke} aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>`,
  check: `<svg viewBox="0 0 24 24" ${stroke} aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7"/></svg>`,
  trash: `<svg viewBox="0 0 24 24" ${stroke} aria-hidden="true"><path d="M4 7h16M9.5 7V5.2A1.2 1.2 0 0 1 10.7 4h2.6a1.2 1.2 0 0 1 1.2 1.2V7"/><path d="M6.5 7l.8 12.1A1.9 1.9 0 0 0 9.2 21h5.6a1.9 1.9 0 0 0 1.9-1.9L17.5 7"/></svg>`,
  pencil: `<svg viewBox="0 0 24 24" ${stroke} aria-hidden="true"><path d="M4 20h4L20 8l-4-4L4 16v4Z"/><path d="m14.5 5.5 4 4"/></svg>`,
  menu: `<svg viewBox="0 0 24 24" ${stroke} aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>`,
  grid: `<svg viewBox="0 0 24 24" ${stroke} aria-hidden="true"><rect x="4" y="4" width="7" height="7" rx="1.4"/><rect x="13" y="4" width="7" height="7" rx="1.4"/><rect x="4" y="13" width="7" height="7" rx="1.4"/><rect x="13" y="13" width="7" height="7" rx="1.4"/></svg>`,
  list: `<svg viewBox="0 0 24 24" ${stroke} aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>`,
  camera: `<svg viewBox="0 0 24 24" ${stroke} aria-hidden="true"><path d="M4 8.5A2.5 2.5 0 0 1 6.5 6h1.2l1.1-1.8h6.4L16.3 6h1.2A2.5 2.5 0 0 1 20 8.5v8A2.5 2.5 0 0 1 17.5 19h-11A2.5 2.5 0 0 1 4 16.5v-8Z"/><circle cx="12" cy="12.4" r="3.2"/></svg>`,
  logout: `<svg viewBox="0 0 24 24" ${stroke} aria-hidden="true"><path d="M14 5H7a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h7"/><path d="M17 8.5 20.5 12 17 15.5M11 12h9"/></svg>`,
  sparkle: `<svg viewBox="0 0 24 24" ${stroke} aria-hidden="true"><path d="M12 3.5 13.7 9l5.5 1.7-5.5 1.7L12 18l-1.7-5.6L4.8 10.7 10.3 9 12 3.5Z"/></svg>`,
  arrow: `<svg viewBox="0 0 24 24" ${stroke} aria-hidden="true"><path d="M5 12h13M13 6.5 18.5 12 13 17.5"/></svg>`,
  alert: `<svg viewBox="0 0 24 24" ${stroke} aria-hidden="true"><path d="M12 4.5 21 19H3L12 4.5Z"/><path d="M12 10v4M12 17h.01"/></svg>`,
  clock: `<svg viewBox="0 0 24 24" ${stroke} aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M12 7.5V12l3 2"/></svg>`,
  heart: `<svg viewBox="0 0 24 24" ${stroke} aria-hidden="true"><path d="M12 19.5S4.5 15 4.5 9.8A3.8 3.8 0 0 1 12 7.6a3.8 3.8 0 0 1 7.5 2.2c0 5.2-7.5 9.7-7.5 9.7Z"/></svg>`
};

/* --------------------------------------------------------------- helpers */

export const byId = (id) => document.getElementById(id);

export function escapeHtml(value = "") {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function initials(name = "") {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0] || "")
      .join("") || "?"
  );
}

export function debounce(fn, wait = 260) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), wait);
  };
}

export function formatDate(iso) {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

export function relativeDate(iso) {
  if (!iso) return "";
  const diff = Date.now() - new Date(iso).getTime();
  const day = 86400000;
  if (diff < 60000) return "just now";
  if (diff < 3600000) return `${Math.round(diff / 60000)} min ago`;
  if (diff < day) return `${Math.round(diff / 3600000)} h ago`;
  if (diff < 7 * day) return `${Math.round(diff / day)} d ago`;
  return formatDate(iso);
}

export const STATUS_LABEL = { unread: "To read", reading: "Reading", finished: "Finished" };

export function statusBadge(status) {
  const key = STATUS_LABEL[status] ? status : "unread";
  return `<span class="badge badge--${key}"><span class="dot"></span>${STATUS_LABEL[key]}</span>`;
}

export function readingLabel(reader, book) {
  if (!reader) return "Not started";
  if (reader.status === "finished") return "Finished";
  const pages = Number(book?.page_count) || 0;
  if (pages) return `Page ${reader.current_page || 0} of ${pages}`;
  return `${reader.current_page || 0} pages read`;
}

/* --------------------------------------------------------------- avatars */

export function avatarHtml(member, { size = "" } = {}) {
  const color = member?.color || "#1c3a2b";
  const cls = `avatar${size ? ` avatar--${size}` : ""}`;
  return `<span class="${cls}" style="--av:${escapeHtml(color)}" title="${escapeHtml(
    member?.name || ""
  )}">${escapeHtml(initials(member?.name))}</span>`;
}

/* ---------------------------------------------------------------- covers */

const COVER_PALETTES = [
  ["#2c5140", "#17301f", "#6e1e2d"],
  ["#6e1e2d", "#43121c", "#d8b878"],
  ["#2b3a55", "#182236", "#d8b878"],
  ["#7a4a2b", "#4a2a17", "#f0dcc0"],
  ["#3e4b3c", "#232c22", "#c9b48a"],
  ["#5a3556", "#331e31", "#e0c08a"],
  ["#8a5a2b", "#5a3818", "#f7e7c9"],
  ["#1f4e5a", "#12313a", "#d8b878"]
];

function hashString(value = "") {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) hash = (hash * 31 + value.charCodeAt(i)) % 100000;
  return hash;
}

export function coverPalette(book) {
  const seed = `${book?.title || ""}${book?.author || ""}`;
  const [c1, c2, spine] = COVER_PALETTES[hashString(seed) % COVER_PALETTES.length];
  return { c1, c2, spine };
}

export function bookCover(book, { size = "" } = {}) {
  const { c1, c2, spine } = coverPalette(book);
  const cls = `cover${size === "sm" ? " cover--sm" : ""}`;
  const title = escapeHtml(book?.title || "Untitled");
  const author = escapeHtml(book?.author || "Unknown author");
  const image = book?.cover_url
    ? `<img src="${escapeHtml(book.cover_url)}" alt="Cover of ${title}" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">`
    : "";
  return `<span class="${cls}" style="--cover-1:${c1};--cover-2:${c2};--spine:${spine}">
    <span class="cover__type">
      <span class="cover__title">${title}</span>
      <span><span class="cover__orn"></span><span class="cover__author">${author}</span></span>
    </span>
    ${image}
  </span>`;
}

/* ---------------------------------------------------------------- toasts */

let toastStack = null;

export function toast(message, type = "success", timeout = 4200) {
  if (!toastStack) {
    toastStack = document.createElement("div");
    toastStack.className = "toast-stack";
    toastStack.setAttribute("role", "status");
    toastStack.setAttribute("aria-live", "polite");
    document.body.appendChild(toastStack);
  }
  const item = document.createElement("div");
  item.className = `toast${type === "success" ? "" : ` toast--${type}`}`;
  item.innerHTML = `<span>${type === "error" ? ICON.alert : ICON.check}</span><span>${escapeHtml(
    message
  )}</span>`;
  item.style.display = "flex";
  item.querySelectorAll("svg").forEach((svg) => {
    svg.style.width = "18px";
    svg.style.height = "18px";
    svg.style.flex = "none";
  });
  toastStack.appendChild(item);
  setTimeout(() => {
    item.style.transition = "opacity .2s ease, transform .2s ease";
    item.style.opacity = "0";
    item.style.transform = "translateY(6px)";
    setTimeout(() => item.remove(), 220);
  }, timeout);
}

export function handleError(error, fallback = "Something went wrong. Please try again.") {
  const message = error?.message && error.message !== "demo" ? error.message : fallback;
  toast(message, "error", 6000);
  console.error(error);
}

/* --------------------------------------------------------------- dialogs */

export function openDialog({ title, subtitle = "", body = "", footer = "", onMount }) {
  const dialog = document.createElement("dialog");
  dialog.className = "sheet";
  dialog.innerHTML = `
    <div class="sheet__head">
      <div>
        <h2>${escapeHtml(title)}</h2>
        ${subtitle ? `<p>${escapeHtml(subtitle)}</p>` : ""}
      </div>
      <button type="button" class="sheet__close" aria-label="Close">${ICON.close}</button>
    </div>
    <div class="sheet__body">${body}</div>
    <div class="sheet__foot">${footer}</div>
  `;
  document.body.appendChild(dialog);

  const close = () => {
    if (dialog.open) dialog.close();
  };

  dialog.querySelector(".sheet__close").addEventListener("click", close);
  dialog.addEventListener("close", () => dialog.remove());
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) close();
  });

  dialog.showModal();
  if (onMount) onMount(dialog, close);
  return { dialog, close };
}

export function confirmDialog({
  title = "Are you sure?",
  message = "",
  confirmLabel = "Confirm",
  tone = "danger"
} = {}) {
  return new Promise((resolve) => {
    const { dialog, close } = openDialog({
      title,
      body: `<p class="muted">${escapeHtml(message)}</p>`,
      footer: `<button type="button" class="btn btn--quiet" data-act="cancel">Cancel</button>
               <button type="button" class="btn ${tone === "danger" ? "btn--wine" : ""}" data-act="ok">${escapeHtml(
        confirmLabel
      )}</button>`,
      onMount: (el, close) => {
        el.querySelector('[data-act="cancel"]').addEventListener("click", () => {
          resolve(false);
          close();
        });
        el.querySelector('[data-act="ok"]').addEventListener("click", () => {
          resolve(true);
          close();
        });
        el.addEventListener("close", () => resolve(false), { once: true });
      }
    });
    dialog.addEventListener("cancel", (event) => {
      event.preventDefault();
      resolve(false);
      close();
    });
  });
}

/* ----------------------------------------------------------------- brand */

export function brandMark() {
  return `<svg class="brand__mark" viewBox="0 0 40 40" aria-hidden="true" focusable="false">
    <path class="leaf" d="M4.6 11.6c4.5-2.3 9.1-2.3 13.6 0v17.9c-4.5-2.3-9.1-2.3-13.6 0V11.6Z"/>
    <path class="leaf" d="M35.4 11.6c-4.5-2.3-9.1-2.3-13.6 0v17.9c4.5-2.3 9.1-2.3 13.6 0V11.6Z" opacity=".8"/>
    <circle class="berry" cx="20" cy="7.4" r="2.1"/>
  </svg>`;
}

/* ------------------------------------------------------- seasonal detail */

export function seasonInfo(date = new Date()) {
  const month = date.getMonth();
  if (month === 11) {
    return {
      active: true,
      key: "christmas",
      label: "December in the nest",
      note: "The tree is up, the kettle is on, and the shelves are full of favourites."
    };
  }
  if (month === 0) {
    return {
      active: true,
      key: "new-year",
      label: "A new reading year",
      note: "Fresh notebooks, fresh lists, and a shelf waiting for its first book of the year."
    };
  }
  return { active: false, key: "season", label: "", note: "" };
}

export function applyFestive(enabled) {
  const existing = document.querySelector(".snowfall");
  const season = seasonInfo();
  const on = Boolean(enabled) && season.active;
  document.body.dataset.festive = on ? "on" : "off";
  if (!on) {
    existing?.remove();
    return;
  }
  if (existing) return;
  const layer = document.createElement("div");
  layer.className = "snowfall";
  layer.setAttribute("aria-hidden", "true");
  const count = window.innerWidth < 640 ? 12 : 22;
  for (let i = 0; i < count; i += 1) {
    const flake = document.createElement("span");
    const size = 2 + Math.random() * 3;
    flake.style.left = `${Math.random() * 100}%`;
    flake.style.width = `${size}px`;
    flake.style.height = `${size}px`;
    flake.style.opacity = `${0.35 + Math.random() * 0.5}`;
    flake.style.animationDuration = `${11 + Math.random() * 12}s`;
    flake.style.animationDelay = `${-Math.random() * 18}s`;
    layer.appendChild(flake);
  }
  document.body.appendChild(layer);
}

export function sprig(size = 22) {
  return `<svg class="sprig" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M12 21c0-6 3-10 8-11-1 5-4 8-8 11Z" fill="currentColor" opacity=".85"/>
    <path d="M12 21c0-6-3-10-8-11 1 5 4 8 8 11Z" fill="currentColor" opacity=".6"/>
    <circle cx="12" cy="5.5" r="1.6" fill="#6e1e2d"/>
    <circle cx="8.4" cy="7.6" r="1.3" fill="#6e1e2d" opacity=".85"/>
    <circle cx="15.6" cy="7.6" r="1.3" fill="#6e1e2d" opacity=".85"/>
  </svg>`;
}

/* ---------------------------------------------------------------- chrome */

const NAV = [
  { href: "index.html", label: "Home", key: "home" },
  { href: "kiosk.html", label: "Kiosk", key: "kiosk" },
  { href: "admin.html", label: "Family", key: "admin" }
];

function navLinks(active) {
  return NAV.map(
    (item) =>
      `<a href="${item.href}"${item.key === active ? ' aria-current="page"' : ""}>${item.label}</a>`
  ).join("");
}

function headerHtml(active) {
  return `
  <div class="shell site-header__inner">
    <a class="brand" href="index.html" aria-label="BookNest home">
      ${brandMark()}<span>BookNest<span class="brand__dot">.</span></span>
    </a>
    <button type="button" class="nav-toggle" aria-expanded="false" aria-controls="site-nav-wrap" aria-label="Menu">
      ${ICON.menu}
    </button>
    <div class="site-header__nav-wrap" id="site-nav-wrap">
      <nav class="site-nav" aria-label="Main">${navLinks(active)}</nav>
    </div>
  </div>`;
}

function footerHtml() {
  return `
  <div class="shell site-footer__inner">
    <div class="site-footer__brand">
      <a class="brand" href="index.html">${brandMark()}<span>BookNest<span class="brand__dot">.</span></span></a>
      <p>A quiet place for a family's books — every shelf, every reader, every dog-eared page in one warm corner.</p>
      <p class="small" style="margin-top:.75rem"><span class="badge badge--finished">This browser</span> Saved on this device — no account, no server.</p>
    </div>
    <div class="site-footer__links">
      <div>
        <h4>The library</h4>
        <ul>
          <li><a href="kiosk.html">The kiosk</a></li>
          <li><a href="admin.html">Family &amp; books</a></li>
        </ul>
      </div>
      <div>
        <h4>BookNest</h4>
        <ul>
          <li><a href="index.html#how-it-works">How it works</a></li>
          <li><a href="index.html#shelves">Shelves for everyone</a></li>
        </ul>
      </div>
    </div>
  </div>
  <div class="shell site-footer__legal">
    <span>© ${new Date().getFullYear()} BookNest — a family library, kept by hand.</span>
    <span>Built as plain HTML, CSS &amp; JavaScript.</span>
  </div>`;
}

export function renderChrome({ active = "", festive = true } = {}) {
  const header = document.getElementById("site-header");
  if (header) {
    header.className = "site-header";
    header.innerHTML = headerHtml(active);
    const toggle = header.querySelector(".nav-toggle");
    toggle?.addEventListener("click", () => {
      const open = header.dataset.navOpen === "true";
      header.dataset.navOpen = open ? "false" : "true";
      toggle.setAttribute("aria-expanded", String(!open));
    });
  }

  const footer = document.getElementById("site-footer");
  if (footer) {
    footer.className = "site-footer";
    footer.innerHTML = footerHtml();
  }

  applyFestive(festive);
}

/* ----------------------------------------------------------- page pieces */

export function setBusy(button, busy, busyLabel = "Working…") {
  if (!button) return;
  if (busy) {
    button.dataset.label = button.innerHTML;
    button.disabled = true;
    button.innerHTML = busyLabel;
  } else {
    button.disabled = false;
    if (button.dataset.label) button.innerHTML = button.dataset.label;
  }
}

export function emptyState({ title, message, action = "" }) {
  return `<div class="empty">
    <div class="empty__mark">${ICON.bookOpen}</div>
    <h3>${escapeHtml(title)}</h3>
    <p>${escapeHtml(message)}</p>
    ${action ? `<div style="margin-top:1.1rem">${action}</div>` : ""}
  </div>`;
}

export function renderPageError(message, { action = "" } = {}) {
  const main = document.getElementById("main");
  if (!main) return;
  main.innerHTML = `<section class="section">
    <div class="shell shell--narrow">
      <div class="panel">
        <p class="eyebrow">Something needs attention</p>
        <h1 style="font-size:var(--step-3)">The library could not be opened</h1>
        <div class="notice notice--wine" style="margin:1rem 0">
          ${ICON.alert}<span>${escapeHtml(message)}</span>
        </div>
        <div class="row">${action || '<a class="btn" href="index.html">Back to the library</a>'}</div>
      </div>
    </div>
  </section>`;
}

export function readingProgress(book, readers) {
  const pages = Number(book?.page_count) || 0;
  const relevant = (readers || []).filter((reader) => reader.book_id === book?.id);
  if (!relevant.length) return { percent: 0, active: null, readers: [] };
  const best = relevant.reduce((top, reader) => {
    const pct = reader.status === "finished" ? 100 : pages ? Math.min(100, Math.round(((reader.current_page || 0) / pages) * 100)) : 0;
    return pct > top.percent ? { ...reader, percent: pct } : top;
  }, { percent: 0, active: null });
  return { percent: best.percent, active: best, readers: relevant };
}
