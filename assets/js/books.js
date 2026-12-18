/*
  Book metadata from Open Library — free, no API key, CORS enabled.
  Used for title/author/ISBN search and for filling in a scanned barcode.
*/

const SEARCH_ENDPOINT = "https://openlibrary.org/search.json";
const FIELDS = [
  "key",
  "title",
  "author_name",
  "first_publish_year",
  "cover_i",
  "isbn",
  "number_of_pages_median",
  "subject",
  "publisher"
].join(",");

export function normalizeIsbn(value = "") {
  const cleaned = String(value).replace(/[^0-9Xx]/g, "").toUpperCase();
  return cleaned.length >= 10 ? cleaned : "";
}

export function isIsbn(value = "") {
  const cleaned = normalizeIsbn(value);
  return cleaned.length === 10 || cleaned.length === 13;
}

export function coverUrl(coverId, size = "M") {
  return coverId ? `https://covers.openlibrary.org/b/id/${coverId}-${size}.jpg` : "";
}

function normalizeDoc(doc) {
  const isbn = (doc.isbn || []).find((value) => value && value.length === 13) || (doc.isbn || [])[0] || "";
  return {
    source: "openlibrary",
    source_key: doc.key || "",
    title: doc.title || "Untitled",
    author: (doc.author_name || []).slice(0, 2).join(", "),
    isbn,
    cover_url: coverUrl(doc.cover_i),
    published_year: doc.first_publish_year || null,
    page_count: doc.number_of_pages_median || null,
    genre: (doc.subject || [])[0] || ""
  };
}

async function request(url, signal) {
  const response = await fetch(url, { signal, headers: { Accept: "application/json" } });
  if (!response.ok) throw new Error("The book catalogue could not be reached. Try again in a moment.");
  return response.json();
}

export async function searchBooks(query, { limit = 10, signal } = {}) {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];
  const url = `${SEARCH_ENDPOINT}?q=${encodeURIComponent(trimmed)}&limit=${limit}&fields=${FIELDS}`;
  const data = await request(url, signal);
  return (data.docs || []).map(normalizeDoc);
}

export async function lookupIsbn(isbn, { signal } = {}) {
  const clean = normalizeIsbn(isbn);
  if (!clean) return null;
  const url = `${SEARCH_ENDPOINT}?isbn=${encodeURIComponent(clean)}&limit=1&fields=${FIELDS}`;
  const data = await request(url, signal);
  const doc = (data.docs || [])[0];
  if (!doc) return null;
  const result = normalizeDoc(doc);
  return { ...result, isbn: clean };
}
