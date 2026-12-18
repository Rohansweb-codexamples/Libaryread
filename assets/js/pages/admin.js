import { MEMBER_COLORS, store } from "../store.js";
import {
  ICON,
  applyFestive,
  avatarHtml,
  bookCover,
  confirmDialog,
  escapeHtml,
  handleError,
  openDialog,
  renderChrome,
  renderPageError,
  setBusy,
  statusBadge,
  toast
} from "../ui.js";

let library = null;

const els = {
  members: document.getElementById("members"),
  count: document.getElementById("member-count"),
  add: document.getElementById("add-member"),
  name: document.getElementById("library-name"),
  saveName: document.getElementById("save-name"),
  festive: document.getElementById("festive-toggle"),
  eyebrow: document.getElementById("admin-eyebrow"),
  books: document.getElementById("all-books"),
  bookCount: document.getElementById("book-count"),
  reset: document.getElementById("reset-library")
};

/* ---------------------------------------------------------------- members */

function renderMembers() {
  els.count.textContent = `${library.members.length} ${library.members.length === 1 ? "reader" : "readers"}`;

  if (!library.members.length) {
    els.members.innerHTML = `<div class="empty" style="padding:1.75rem 1rem">
      <h3 style="font-size:var(--step-1)">No names yet</h3>
      <p>Add the people in your house to give each of them a bookshelf.</p>
    </div>`;
    return;
  }

  els.members.innerHTML = library.members
    .map((member) => {
      const books = library.books.filter((book) => book.member_id === member.id);
      const finished = books.filter((book) => book.status === "finished").length;
      return `<div class="member-row">
        ${avatarHtml(member, { size: "lg" })}
        <div class="member-row__meta">
          <p>${escapeHtml(member.name)}</p>
          <span>${books.length} ${books.length === 1 ? "book" : "books"}${
        finished ? ` · ${finished} finished` : ""
      }</span>
        </div>
        <div class="row row--tight">
          <button type="button" class="btn btn--quiet btn--sm" data-edit="${member.id}">Edit</button>
          <button type="button" class="btn btn--quiet btn--icon" data-delete="${member.id}" aria-label="Remove ${escapeHtml(
        member.name
      )}">${ICON.trash}</button>
        </div>
      </div>`;
    })
    .join("");

  els.members.querySelectorAll("[data-edit]").forEach((button) => {
    button.addEventListener("click", () => {
      const member = library.members.find((item) => item.id === button.dataset.edit);
      if (member) memberDialog(member);
    });
  });

  els.members.querySelectorAll("[data-delete]").forEach((button) => {
    button.addEventListener("click", () => removeMember(button.dataset.delete));
  });
}

function memberDialog(member = null) {
  let color = member?.color || MEMBER_COLORS[library.members.length % MEMBER_COLORS.length];

  const swatches = () =>
    MEMBER_COLORS.map(
      (value) =>
        `<button type="button" class="swatch" data-color="${value}" style="background:${value}" aria-pressed="${
          value === color
        }" aria-label="Colour ${value}"></button>`
    ).join("");

  openDialog({
    title: member ? `Edit ${member.name}` : "Add a name",
    subtitle: "Everyone gets their own tile at the kiosk and their own shelf.",
    body: `<form id="member-form">
      <label class="field">
        <span class="field__label">Name</span>
        <input name="name" id="member-name" required autocomplete="off" value="${escapeHtml(
          member?.name || ""
        )}" placeholder="Ada">
      </label>
      <div class="field" style="margin-bottom:0">
        <span class="field__label">Shelf colour</span>
        <div class="swatches" id="swatches">${swatches()}</div>
      </div>
    </form>`,
    footer: `<button type="button" class="btn btn--quiet" data-act="cancel">Cancel</button>
             <button type="button" class="btn" data-act="save">${
               member ? "Save changes" : "Add name"
             }</button>`,
    onMount: (el, close) => {
      const nameInput = el.querySelector("#member-name");
      nameInput.focus();
      nameInput.select();

      el.querySelectorAll(".swatch").forEach((swatch) => {
        swatch.addEventListener("click", () => {
          color = swatch.dataset.color;
          el.querySelectorAll(".swatch").forEach((node) =>
            node.setAttribute("aria-pressed", String(node.dataset.color === color))
          );
        });
      });

      el.querySelector('[data-act="cancel"]').addEventListener("click", close);

      el.querySelector('[data-act="save"]').addEventListener("click", async (event) => {
        const name = el.querySelector("#member-name").value.trim();
        if (!name) {
          el.querySelector("#member-name").focus();
          toast("A name is needed.", "error");
          return;
        }
        const button = event.currentTarget;
        setBusy(button, true, "Saving…");
        try {
          if (member) {
            await store.updateMember(member.id, { name, color });
            toast("Name updated.");
          } else {
            await store.addMember({ name, color });
            toast(`${name} now has a shelf.`);
          }
          library = await store.loadLibrary();
          renderMembers();
          renderBooks();
          close();
        } catch (error) {
          handleError(error, "That change could not be saved.");
          setBusy(button, false);
        }
      });
    }
  });
}

async function removeMember(id) {
  const member = library.members.find((item) => item.id === id);
  if (!member) return;
  const books = library.books.filter((book) => book.member_id === id).length;
  const confirmed = await confirmDialog({
    title: `Remove ${member.name}?`,
    message: books
      ? `${member.name}'s shelf holds ${books} ${books === 1 ? "book" : "books"}. Removing the name takes those books off the family library too.`
      : `${member.name} has an empty shelf. This only removes them from the household.`,
    confirmLabel: "Remove name"
  });
  if (!confirmed) return;

  try {
    await store.deleteMember(id);
    library = await store.loadLibrary();
    renderMembers();
    renderBooks();
    toast("Name removed.");
  } catch (error) {
    handleError(error, "The name could not be removed.");
  }
}

/* ------------------------------------------------------------------ books */

function renderBooks() {
  els.bookCount.textContent = `${library.books.length} ${library.books.length === 1 ? "book" : "books"}`;

  if (!library.books.length) {
    els.books.innerHTML = `<p class="small muted" style="margin:0">No books yet. Tap a name at the <a href="kiosk.html">kiosk</a> to add the first one.</p>`;
    return;
  }

  const members = new Map(library.members.map((member) => [member.id, member]));

  els.books.innerHTML = library.books
    .map((book) => {
      const owner = members.get(book.member_id);
      return `<div class="member-row">
        <span style="width:36px">${bookCover(book, { size: "sm" })}</span>
        <div class="member-row__meta">
          <p>${escapeHtml(book.title)}</p>
          <span>${escapeHtml(book.author || "Unknown author")} · ${escapeHtml(
        owner?.name || "Unshelved"
      )}${book.rating ? ` · ${"★".repeat(book.rating)}` : ""}</span>
        </div>
        <div class="row row--tight">
          ${statusBadge(book.status)}
          <button type="button" class="btn btn--quiet btn--icon" data-delete-book="${
            book.id
          }" aria-label="Remove ${escapeHtml(book.title)}">${ICON.trash}</button>
        </div>
      </div>`;
    })
    .join("");

  els.books.querySelectorAll("[data-delete-book]").forEach((button) => {
    button.addEventListener("click", async () => {
      const book = library.books.find((item) => item.id === button.dataset.deleteBook);
      if (!book) return;
      const confirmed = await confirmDialog({
        title: `Remove “${book.title}”?`,
        message: "It comes off the shelf for good.",
        confirmLabel: "Remove book"
      });
      if (!confirmed) return;
      await store.deleteBook(book.id);
      library = await store.loadLibrary();
      renderMembers();
      renderBooks();
      toast("Book removed.");
    });
  });
}

/* --------------------------------------------------------------- settings */

function renderSettings() {
  els.name.value = library.settings?.library_name || "";
  els.festive.checked = library.settings?.festive !== false;
}

/* -------------------------------------------------------------------- wire */

function wire() {
  els.add.addEventListener("click", () => memberDialog(null));

  els.saveName.addEventListener("click", async (event) => {
    const name = els.name.value.trim();
    if (!name) {
      els.name.focus();
      toast("The library needs a name.", "error");
      return;
    }
    const button = event.currentTarget;
    setBusy(button, true, "Saving…");
    try {
      await store.saveSettings({ library_name: name });
      library = await store.loadLibrary();
      els.eyebrow.textContent = name;
      document.title = `Family & books — ${name}`;
      toast("Library name saved.");
    } catch (error) {
      handleError(error, "The name could not be saved.");
    } finally {
      setBusy(button, false);
    }
  });

  els.festive.addEventListener("change", async () => {
    const festive = els.festive.checked;
    applyFestive(festive);
    await store.saveSettings({ festive });
    toast(festive ? "Festive decorations on." : "Festive decorations off.");
  });

  els.reset.addEventListener("click", async () => {
    const confirmed = await confirmDialog({
      title: "Start a fresh library?",
      message: "Every name, book and rating saved in this browser is cleared. This cannot be undone.",
      confirmLabel: "Clear the library"
    });
    if (!confirmed) return;
    library = store.resetLibrary();
    renderMembers();
    renderSettings();
    renderBooks();
    toast("The library is empty again.");
  });
}

/* -------------------------------------------------------------------- boot */

async function boot() {
  renderChrome({ active: "admin" });

  try {
    library = await store.loadLibrary();
  } catch (error) {
    renderPageError(error.message || "The family page could not be opened.");
    return;
  }

  applyFestive(library.settings?.festive !== false);
  const name = library.settings?.library_name || "The household";
  els.eyebrow.textContent = name;
  document.title = `Family & books — ${name}`;

  renderMembers();
  renderBooks();
  renderSettings();
  wire();
}

boot().catch((error) => {
  console.error(error);
  renderPageError(error.message || "The family page could not be opened.");
});
