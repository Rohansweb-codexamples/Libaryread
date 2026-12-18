const STORAGE_KEY = "booknest-books-v1";
let books = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
let editingId = null;
const $ = id => document.getElementById(id);
const escapeHTML = value => String(value || "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function saveBooks(){ localStorage.setItem(STORAGE_KEY, JSON.stringify(books)); renderBooks(); }
function notify(message){ const el=$("toast"); el.textContent=message; el.classList.add("show"); setTimeout(()=>el.classList.remove("show"),2300); }
function statusLabel(status){return status==="reading"?"Reading now":status==="finished"?"Finished":"Want to read";}
function renderBooks(){
  $("totalCount").textContent=books.length;
  $("readingCount").textContent=books.filter(b=>b.status==="reading").length;
  $("finishedCount").textContent=books.filter(b=>b.status==="finished").length;
  const query=$("search").value.toLowerCase(), sort=$("sort").value;
  const view=new URLSearchParams(location.search).get("view")||"all";\n  let list=books.filter(b=>(view==="reading"?b.status==="reading":view==="finished"?b.status==="finished":true)&&[b.title,b.author,b.isbn,b.genre].join(" ").toLowerCase().includes(query));
  if(sort==="title") list.sort((a,b)=>a.title.localeCompare(b.title));
  else if(sort==="author") list.sort((a,b)=>(a.author||"").localeCompare(b.author||""));
  else list.sort((a,b)=>b.created-a.created);
  $("shelfSubtitle").textContent=list.length+" "+(list.length===1?"book":"books")+" in your collection";
  $("bookGrid").innerHTML=list.length?list.map(b=>`<article class="book-card" data-id="${b.id}"><div class="cover">${b.cover?'<img src="'+escapeHTML(b.cover)+'" alt="Book cover" onerror="this.remove()">':escapeHTML(b.title)}</div><h3>${escapeHTML(b.title)}</h3><p class="author">${escapeHTML(b.author||"Unknown author")}</p><span class="pill ${b.status}">${statusLabel(b.status)}</span></article>`).join(""):'<div class="empty"><h3>'+(query?'No books found':'Your bookshelf is ready')+'</h3><p>'+(query?'Try a different search.':'Add your first book and start building your collection.')+'</p><button class="btn primary" id="emptyAdd">＋ Add your first book</button></div>';
  $("emptyAdd")?.addEventListener("click",openAdd);
}
function openAdd(book=null){
  $("bookForm").reset(); editingId=book?.id||null;
  $("modalTitle").textContent=book?"Edit book":"Add a book";
  if(book){$("bookId").value=book.id;$("isbn").value=book.isbn||"";$("title").value=book.title;$("author").value=book.author||"";$("genre").value=book.genre||"Fiction";$("status").value=book.status||"want";$("cover").value=book.cover||"";}
  else $("bookId").value="";
  $("bookModal").classList.add("open");
}
function closeModal(){$("bookModal").classList.remove("open");}
$("addBtn").addEventListener("click",()=>openAdd());
document.querySelectorAll("[data-close]").forEach(btn=>btn.addEventListener("click",closeModal));
$("bookModal").addEventListener("click",e=>{if(e.target===$("bookModal"))closeModal();});
$("bookForm").addEventListener("submit",e=>{
  e.preventDefault();
  const previous=books.find(b=>b.id===editingId);
  const item={id:editingId||crypto.randomUUID(),isbn:$("isbn").value.trim(),title:$("title").value.trim(),author:$("author").value.trim(),genre:$("genre").value,status:$("status").value,cover:$("cover").value.trim(),created:previous?.created||Date.now()};
  books=previous?books.map(b=>b.id===editingId?item:b):[...books,item];
  saveBooks();closeModal();notify(previous?"Book updated":"Book added to BookNest");
});
$("bookGrid").addEventListener("click",e=>{
  const card=e.target.closest("[data-id]");if(!card)return;
  const book=books.find(b=>b.id===card.dataset.id);if(!book)return;
  const action=prompt(book.title+"\nby "+(book.author||"Unknown author")+"\n\nType EDIT to edit, DELETE to remove, or CANCEL to close.","CANCEL");
  if(action?.toUpperCase()==="EDIT")openAdd(book);
  if(action?.toUpperCase()==="DELETE"&&confirm("Delete "+book.title+"?")){books=books.filter(b=>b.id!==book.id);saveBooks();notify("Book deleted");}
});
$("search").addEventListener("input",renderBooks);$("sort").addEventListener("change",renderBooks);
async function lookupISBN(value){
  const isbn=value.replace(/[^0-9X]/gi,"");if(isbn.length<10)return;
  try{
    const response=await fetch("https://openlibrary.org/api/books?bibkeys=ISBN:"+encodeURIComponent(isbn)+"&format=json&jscmd=data");
    const data=await response.json(),book=data["ISBN:"+isbn];
    if(book){$("title").value=book.title||"";$("author").value=(book.authors||[]).map(a=>a.name).join(", ");$("cover").value=book.cover?.large||"https://covers.openlibrary.org/b/isbn/"+isbn+"-L.jpg";notify("Book details found");}
    else $("cover").value="https://covers.openlibrary.org/b/isbn/"+isbn+"-L.jpg";
  }catch(error){notify("ISBN lookup unavailable — enter details manually");}
}
$("isbn").addEventListener("change",e=>lookupISBN(e.target.value));
$("scanBtn").addEventListener("click",()=>{openAdd();notify("Enter the ISBN printed below the barcode to look up a book.");});
function setPageFromPath(){
  const path=location.pathname;
  if(path.endsWith("/books.html"))$("pageTitle").textContent="My books";
  else if(path.endsWith("/reading.html")){$("pageTitle").textContent="Currently reading";$("shelfTitle").textContent="Reading now";}
  else if(path.endsWith("/finished.html")){$("pageTitle").textContent="Finished books";$("shelfTitle").textContent="Finished books";}
  else if(path.endsWith("/discover.html"))$("pageTitle").textContent="Discover books";
}
renderBooks();setPageFromPath();