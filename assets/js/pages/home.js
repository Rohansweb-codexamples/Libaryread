import { renderChrome, bookCover, seasonInfo } from "../ui.js";

const SAMPLE_BOOKS = [
  { title: "The Midnight Library", author: "Matt Haig", isbn: "9781786892737" },
  { title: "Small Things Like These", author: "Claire Keegan", isbn: "9780571368709" },
  { title: "The Wind in the Willows", author: "Kenneth Grahame", isbn: "9780140366853" },
  { title: "Piranesi", author: "Susanna Clarke", isbn: "9781526622426" },
  { title: "A Christmas Carol", author: "Charles Dickens", isbn: "9780141324524" },
  { title: "The Secret Garden", author: "Frances Hodgson Burnett", isbn: "9780141321066" }
].map((book) => ({
  ...book,
  cover_url: `https://covers.openlibrary.org/b/isbn/${book.isbn}-M.jpg?default=false`
}));

function renderSampleShelf() {
  const shelf = document.getElementById("sample-shelf");
  if (!shelf) return;
  shelf.innerHTML = SAMPLE_BOOKS.map(
    (book) => `<figure class="shelf-strip__item" style="margin:0">
      ${bookCover(book)}
      <figcaption>${book.title}<span>${book.author}</span></figcaption>
    </figure>`
  ).join("");
}

function tuneSeason() {
  const card = document.getElementById("season-card");
  if (!card) return;
  const season = seasonInfo();
  if (!season.active) {
    card.querySelector(".eyebrow").textContent = "In the nest";
    card.querySelector("h3").textContent = "A shelf for every season";
    card.querySelector("p:not(.eyebrow)").innerHTML =
      "Spring picture books, summer paperbacks, the same battered winter novel every year. Keep the whole year of reading in one place.";
  }
}

renderSampleShelf();
tuneSeason();
await renderChrome({ active: "home" });
