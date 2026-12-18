import { store } from "../store.js";
import {
  avatarHtml,
  bookCover,
  debounce,
  escapeHtml,
  handleError,
  renderChrome,
  renderPageError,
  setBusy,
  statusBadge,
  toast
} from "../ui.js";
import { lookupIsbn, normalizeIsbn, searchBooks } from "../books.js";
import { scanImageFile, scannerSupported, startScanner } from "../scanner.js";

const RATING_WORDS = ["", "Not for me", "It was okay", "Liked it", "Really good", "Loved it"];

const els = {
  people: document.getElementById("screen-people"),
  shelf: document.getElementById("screen-shelf"),
  add: document.getElementById("screen-add"),
  peopleGrid: document.getElementById("people-grid"),
  peopleEmpty: document.getElementById("people-empty"),
  shelfWho: document.getElementById("shelf-who"),
  shelfBooks: document.getElementById("shelf-books"),
  shelfEmpty: document.getElementById("shelf-empty"),
  switchPerson: document.getElementById("switch-person"),
  shelfAdd: document.getElementById("shelf-add"),
  backToShelf: document.getElementById("back-to-shelf"),
  addTitle: document.getElementById("add-title"),
  addSub: document.getElementById("add-sub"),
  eyebrow: document.getElementById("kiosk-eyebrow"),
  title: document.getElementById("kiosk-title"),
  sub: document.getElementById("kiosk-sub"),
  video: document.getElementById("scanner-video"),
  frame: document.getElementById("scanner-frame"),
  placeholder: document.getElementById("scanner-placeholder"),
  hint: document.getElementById("scanner-hint"),
  start: document.getElementById("start-scan"),
  stop: document.getElementById("stop-scan"),
  photo: document.getElementById("photo-button"),
  photoInput: document.getElementById("scan-photo"),
  isbn: document.getElementById("isbn-input"),
  lookup: document.getElementById("lookup-isbn"),
  search: document.getElementById("title-search"),
  searchButton: document.getElementById("search-catalogue"),
  results: document.getElementById("search-results"),
  form: document.getElementById("book-form"),
  preview: document.getElementById("preview-cover"),
  save: document.getElementById("save-book"),
  finishChoice: document.getElementById("finish-choice"),
  ratingBlock: document.getElementById("rating-block"),
  ratingStars: document.getElementById("rating-stars"),
  ratingNote: document.getElementById("rating-note")
};

let library = null;
let member = null;
let scanner = null;
let coverUrl = "";
let finished = false;
let rating = 0;
let searchAbort = null;
let searchResults = [];

/* ------------------------------------------------------------------ screens */

function showScreen(name) {
  els.people.hidden = name !== "people";
  els.shelf.hidden = name !== "shelf";
  els.add.hidden = name !== "add";

  if (name === "people") {
    els.title.textContent = "Who's reading today?";
    els.sub.textContent = "Tap your name to open your shelf.";
  } else if (name === "shelf") {
    els.title.textContent = `${member.name}'s shelf`;
    els.sub.textContent = "Tap the stars to rate a book, or add the next one.";
  } else {
    els.title.textContent = "Add a book";
    els.sub.textContent = `It goes straight onto ${member.name}'s shelf.`;
  }
  window.scrollTo({ top: 0 });
}

function renderPeople() {
  const members = library.members;
  els.peopleEmpty.hidden = members.length > 0;
  els.peopleGrid.hidden = members.length === 0;

  els.peopleGrid.innerHTML = members
    .map((item) => {
      const count = library.books.filter((book) => book.member_id === item.id).length;
      return `<button type="button" class="person-tile" data-member="${item.id}" style="--av:${escapeHtml(
        item.color || "#1c3a2b"
      )}">
        ${avatarHtml(item, { size: "lg" })}
        <span class="person-tile__name">${escapeHtml(item.name)}</span>
        <span class="person-tile__meta">${count} ${count === 1 ? "book" : "books"}</span>
      </button>`;
    })
    .join("");

  els.peopleGrid.querySelectorAll("[data-member]").forEach((button) => {
    button.addEventListener("click", () => openShelf(button.dataset.member));
  });
}

function openShelf(memberId) {
  const found = library.members.find((item) => item.id === memberId);
  if (!found) {
    showScreen("people");
    return;
  }
  member = found;
  stopScan();
  renderShelf();
  showScreen("shelf");
}

/* -------------------------------------------------------------------- shelf */

function starsHtml(book) {
  return [1, 2, 3, 4, 5]
    .map((value) => {
      const on = value <= (book.rating || 0);
      return `<button type="button" class="star${on ? " is-on" : ""}" data-rate="${
        book.id
      }" data-value="${value}" aria-pressed="${on}" aria-label="Rate ${value} star${
        value === 1 ? "" : "s"
      }">★</button>`;
    })
    .join("");
}

function bookCardHtml(book) {
  return `<article class="book-card">
    <div class="book-card__cover">
      ${bookCover(book)}
      <span class="book-card__badge">${statusBadge(book.status)}</span>
    </div>
    <p class="book-card__title">${escapeHtml(book.title)}</p>
    <p class="book-card__author">${escapeHtml(book.author || "Unknown author")}</p>
    <div class="book-card__foot">
      <span class="stars">${starsHtml(book)}</span>
      <span class="small faint">${book.rating ? `${book.rating} of 5` : "Not rated"}</span>
    </div>
  </article>`;
}

function renderShelf() {
  const books = library.books
    .filter((book) => book.member_id === member.id)
    .sort((a, b) => new Date(b.added_at || 0) - new Date(a.added_at || 0));
  const done = books.filter((book) => book.status === "finished").length;

  els.shelfWho.innerHTML = `${avatarHtml(member, { size: "lg" })}
    <div>
      <h2>${escapeHtml(member.name)}</h2>
      <p>${books.length} ${books.length === 1 ? "book" : "books"} · ${done} finished</p>
    </div>`;

  els.shelfEmpty.hidden = books.length > 0;
  els.shelfBooks.innerHTML = books.map(bookCardHtml).join("");

  els.shelfBooks.querySelectorAll("[data-rate]").forEach((button) => {
    button.addEventListener("click", async () => {
      await store.setRating(button.dataset.rate, Number(button.dataset.value));
      library = await store.loadLibrary();
      renderShelf();
      toast(`Rated ${button.dataset.value} out of 5.`);
    });
  });
}

/* ------------------------------------------------------------------ cover */

const updatePreview = () => {
  const book = {
    title: els.form.elements.title.value.trim() || "The next book",
    author: els.form.elements.author.value.trim(),
    cover_url: coverUrl
  };
  els.preview.innerHTML = bookCover(book);
};

/* --------------------------------------------------------------- finish + rating */

function paintRating() {
  els.ratingStars.querySelectorAll("[data-rating]").forEach((star) => {
    const value = Number(star.dataset.rating);
    star.classList.toggle("is-on", value <= rating);
    star.setAttribute("aria-pressed", String(value <= rating));
  });
  els.ratingNote.textContent = rating
    ? `${rating} out of 5 — ${RATING_WORDS[rating]}`
    : "Tap a star to rate it.";
}

function setFinished(value) {
  finished = value;
  els.finishChoice.querySelectorAll("[data-finish]").forEach((button) => {
    button.setAttribute("aria-pressed", String((button.dataset.finish === "yes") === finished));
  });
  els.ratingBlock.hidden = !finished;
  if (!finished) rating = 0;
  paintRating();
}

function setRating(value) {
  rating = value;
  paintRating();
}

/* ------------------------------------------------------------------- form */

function fillForm(book = {}) {
  const form = els.form.elements;
  if (book.title !== undefined) form.title.value = book.title || "";
  if (book.author !== undefined) form.author.value = book.author || "";
  if (book.isbn !== undefined) form.isbn.value = book.isbn || "";
  if (book.page_count !== undefined) form.page_count.value = book.page_count || "";
  if (book.published_year !== undefined) form.published_year.value = book.published_year || "";
  if (book.genre !== undefined) form.genre.value = book.genre || "";
  if (book.cover_url !== undefined) coverUrl = book.cover_url || "";
  updatePreview();
}

function resetForm() {
  const form = els.form.elements;
  ["title", "author", "isbn", "page_count", "published_year", "genre"].forEach((name) => {
    form[name].value = "";
  });
  coverUrl = "";
  els.results.innerHTML = "";
  els.isbn.value = "";
  els.search.value = "";
  updatePreview();
  setFinished(false);
}

/* --------------------------------------------------------------- catalogue */

function renderSearchResults(results) {
  searchResults = results;
  if (!results.length) {
    els.results.innerHTML = '<p class="small muted" style="margin:0">No matches in the catalogue. You can still type the details by hand.</p>';
    return;
  }
  els.results.innerHTML = results
    .map(
      (result, index) => `<div class="world-result">
        <span style="width:44px">${bookCover(result, { size: "sm" })}</span>
        <div class="world-result__meta">
          <p>${escapeHtml(result.title)}</p>
          <span>${escapeHtml(result.author || "Unknown author")}${
        result.published_year ? ` · ${result.published_year}` : ""
      }</span>
        </div>
        <button type="button" class="btn btn--ghost btn--sm" data-use="${index}">Use</button>
      </div>`
    )
    .join("");

  els.results.querySelectorAll("[data-use]").forEach((button) => {
    button.addEventListener("click", () => {
      fillForm(searchResults[Number(button.dataset.use)]);
      els.results.innerHTML = "";
      toast("Details filled in — say whether you finished it.");
    });
  });
}

async function runSearch() {
  const query = els.search.value.trim();
  if (query.length < 2) {
    els.results.innerHTML = '<p class="small muted" style="margin:0">Type at least two letters to search the catalogue.</p>';
    return;
  }
  setBusy(els.searchButton, true, "Searching…");
  searchAbort?.abort();
  searchAbort = new AbortController();
  try {
    const results = await searchBooks(query, { limit: 6, signal: searchAbort.signal });
    renderSearchResults(results);
  } catch (error) {
    if (error.name !== "AbortError") {
      els.results.innerHTML = `<p class="small muted" style="margin:0">${escapeHtml(
        error.message || "The catalogue could not be reached."
      )}</p>`;
    }
  } finally {
    setBusy(els.searchButton, false);
  }
}

async function runLookup(rawIsbn) {
  const isbn = normalizeIsbn(rawIsbn);
  if (!isbn) {
    toast("That does not look like an ISBN — check the digits and try again.", "error");
    return;
  }
  els.isbn.value = isbn;
  setBusy(els.lookup, true, "Looking…");
  try {
    const result = await lookupIsbn(isbn);
    if (!result) {
      fillForm({ isbn, title: els.form.elements.title.value });
      toast("No catalogue match for that ISBN — type the title and author instead.", "info", 5200);
    } else {
      fillForm(result);
      toast("Found it — say whether you finished it.");
    }
  } catch (error) {
    handleError(error, "The catalogue could not be reached. You can still type the details.");
  } finally {
    setBusy(els.lookup, false);
  }
}

/* ----------------------------------------------------------------- scanner */

async function startScan() {
  if (scanner) return;
  els.placeholder.hidden = true;
  els.hint.hidden = false;
  els.hint.textContent = "Point the camera at the barcode";
  els.frame.hidden = false;
  els.start.hidden = true;
  els.stop.hidden = false;

  try {
    scanner = await startScanner(els.video, {
      onDetect: (isbn) => {
        stopScan();
        els.isbn.value = isbn;
        runLookup(isbn);
      },
      onStatus: (status) => {
        if (status === "manual") {
          els.hint.textContent = "This browser cannot read barcodes live — take a photo, or type the ISBN below.";
        }
      }
    });
  } catch (error) {
    stopScan();
    toast(error.message, "error", 6500);
  }
}

function stopScan() {
  scanner?.stop();
  scanner = null;
  els.video.srcObject = null;
  els.frame.hidden = true;
  els.hint.hidden = true;
  els.placeholder.hidden = false;
  els.start.hidden = false;
  els.stop.hidden = true;
}

/* -------------------------------------------------------------------- wire */

function wire() {
  els.switchPerson.addEventListener("click", () => {
    stopScan();
    renderPeople();
    showScreen("people");
  });

  els.shelfAdd.addEventListener("click", () => {
    resetForm();
    els.addTitle.textContent = `Add a book for ${member.name}`;
    els.addSub.textContent = "Scan the barcode, or type it in.";
    showScreen("add");
  });

  els.backToShelf.addEventListener("click", () => {
    stopScan();
    renderShelf();
    showScreen("shelf");
  });

  els.finishChoice.querySelectorAll("[data-finish]").forEach((button) => {
    button.addEventListener("click", () => setFinished(button.dataset.finish === "yes"));
  });

  els.ratingStars.querySelectorAll("[data-rating]").forEach((star) => {
    star.addEventListener("click", () => setRating(Number(star.dataset.rating)));
  });

  els.start.addEventListener("click", startScan);
  els.stop.addEventListener("click", stopScan);
  window.addEventListener("pagehide", stopScan);

  els.lookup.addEventListener("click", () => runLookup(els.isbn.value));
  els.isbn.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      runLookup(els.isbn.value);
    }
  });

  els.searchButton.addEventListener("click", runSearch);
  els.search.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      runSearch();
    }
  });

  els.photo.addEventListener("click", () => els.photoInput.click());
  els.photoInput.addEventListener("change", async () => {
    const file = els.photoInput.files?.[0];
    els.photoInput.value = "";
    if (!file) return;
    if (!scannerSupported()) {
      toast("This browser cannot read barcodes from a photo — type the ISBN instead.", "info", 5200);
      return;
    }
    setBusy(els.photo, true, "Reading…");
    try {
      const isbn = await scanImageFile(file);
      if (isbn) {
        els.isbn.value = isbn;
        runLookup(isbn);
      } else {
        toast("No barcode found in that photo — try again, or type the ISBN.", "info");
      }
    } catch (error) {
      handleError(error, "That photo could not be read.");
    } finally {
      setBusy(els.photo, false);
    }
  });

  els.form.elements.title.addEventListener("input", debounce(updatePreview, 180));
  els.form.elements.author.addEventListener("input", debounce(updatePreview, 180));

  els.form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = els.form.elements;

    if (!form.title.value.trim()) {
      form.title.focus();
      toast("A book needs a title.", "error");
      return;
    }

    setBusy(els.save, true, "Adding…");
    try {
      const created = await store.addBook({
        member_id: member.id,
        title: form.title.value,
        author: form.author.value,
        isbn: form.isbn.value,
        cover_url: coverUrl,
        published_year: form.published_year.value,
        page_count: form.page_count.value,
        genre: form.genre.value,
        status: finished ? "finished" : "reading",
        rating: finished ? rating : 0
      });
      library = await store.loadLibrary();
      renderPeople();
      renderShelf();
      resetForm();
      showScreen("shelf");
      toast(
        finished && rating
          ? `“${created.title}” — ${rating} out of 5. On the shelf.`
          : `“${created.title}” is on the shelf.`
      );
    } catch (error) {
      handleError(error, "The book could not be added.");
    } finally {
      setBusy(els.save, false);
    }
  });
}

/* -------------------------------------------------------------------- boot */

async function boot() {
  renderChrome({ active: "kiosk" });

  try {
    library = await store.loadLibrary();
  } catch (error) {
    renderPageError(error.message || "The library could not be opened.");
    return;
  }

  els.eyebrow.textContent = library.settings?.library_name || "The kiosk";
  document.title = `The kiosk — ${library.settings?.library_name || "BookNest"}`;

  renderPeople();
  updatePreview();
  setFinished(false);
  wire();
  showScreen("people");
}

boot().catch((error) => {
  console.error(error);
  renderPageError(error.message || "The kiosk could not be opened.");
});
