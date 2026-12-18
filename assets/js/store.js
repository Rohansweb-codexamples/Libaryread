/*
  BookNest data layer
  -------------------
  No account, no server: the whole library lives in this browser's
  localStorage. One small API used by every page.
*/

const LIBRARY_KEY = "booknest.library.v1";

export const MEMBER_COLORS = ["#1c3a2b", "#6e1e2d", "#a97f3c", "#2b3a55", "#5a3556", "#7a4a2b"];

const uid = () =>
  (globalThis.crypto && crypto.randomUUID && crypto.randomUUID()) ||
  `id-${Date.now()}-${Math.random().toString(16).slice(2)}`;

const now = () => new Date().toISOString();

const blank = () => ({
  settings: { library_name: "Our Family Library", festive: true },
  members: [],
  books: []
});

function read() {
  try {
    const raw = localStorage.getItem(LIBRARY_KEY);
    if (!raw) return blank();
    const parsed = JSON.parse(raw);
    return {
      settings: { ...blank().settings, ...(parsed.settings || {}) },
      members: Array.isArray(parsed.members) ? parsed.members : [],
      books: Array.isArray(parsed.books) ? parsed.books : []
    };
  } catch (error) {
    console.warn("BookNest could not read the saved library.", error);
    return blank();
  }
}

function write(library) {
  localStorage.setItem(LIBRARY_KEY, JSON.stringify(library));
  return library;
}

const cleanRating = (value) => {
  const rating = Math.round(Number(value) || 0);
  return rating < 0 ? 0 : rating > 5 ? 5 : rating;
};

class BookNestStore {
  async loadLibrary() {
    return read();
  }

  /* ------------------------------------------------------------- members */

  async addMember({ name, color = MEMBER_COLORS[0], role = "Reader" }) {
    const library = read();
    const member = {
      id: uid(),
      name: name.trim(),
      color,
      role: (role || "Reader").trim(),
      created_at: now()
    };
    library.members.push(member);
    write(library);
    return member;
  }

  async updateMember(id, patch) {
    const library = read();
    library.members = library.members.map((member) =>
      member.id === id ? { ...member, ...patch } : member
    );
    write(library);
  }

  async deleteMember(id) {
    const library = read();
    library.members = library.members.filter((member) => member.id !== id);
    library.books = library.books.filter((book) => book.member_id !== id);
    write(library);
  }

  /* --------------------------------------------------------------- books */

  async addBook(book) {
    const library = read();
    const created = {
      id: uid(),
      member_id: book.member_id,
      title: book.title.trim(),
      author: (book.author || "").trim(),
      isbn: (book.isbn || "").trim(),
      cover_url: book.cover_url || "",
      published_year: book.published_year ? Number(book.published_year) : null,
      page_count: book.page_count ? Number(book.page_count) : null,
      genre: (book.genre || "").trim(),
      format: book.format || "Hardback",
      status: book.status || "reading",
      rating: cleanRating(book.rating),
      notes: (book.notes || "").trim(),
      added_at: now(),
      updated_at: now()
    };
    library.books.unshift(created);
    write(library);
    return created;
  }

  async updateBook(id, patch) {
    const library = read();
    const clean = { ...patch, updated_at: now() };
    if ("rating" in clean) clean.rating = cleanRating(clean.rating);
    if (clean.published_year === "") clean.published_year = null;
    if (clean.page_count === "") clean.page_count = null;
    library.books = library.books.map((book) => (book.id === id ? { ...book, ...clean } : book));
    write(library);
  }

  async setRating(id, rating) {
    await this.updateBook(id, { rating });
  }

  async deleteBook(id) {
    const library = read();
    library.books = library.books.filter((book) => book.id !== id);
    write(library);
  }

  /* ------------------------------------------------------------ settings */

  async saveSettings(patch) {
    const library = read();
    library.settings = { ...library.settings, ...patch };
    write(library);
    return library.settings;
  }

  resetLibrary() {
    localStorage.removeItem(LIBRARY_KEY);
    return read();
  }
}

export const store = new BookNestStore();
