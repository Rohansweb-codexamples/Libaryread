const STORAGE_KEY = "booknest-books-v1";
let books = [];
let editingId = null;
let supabaseClient = null;
let currentUser = null;
let authMode = "signin";
let busy = false;
const $ = id => document.getElementById(id);
const escapeHTML = value => String(value || "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function notify(message){const el=$("toast");el.textContent=message;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),2300);}
function setAuthMessage(message){$("authMessage").textContent=message||"";}
function setBusy(value){busy=value;$("authSubmit").disabled=value;$("authSubmit").textContent=value?(authMode==="signin"?"Signing in…":"Creating account…"):(authMode==="signin"?"Sign in":"Create account");}
function showAuth(){ $("landingScreen").hidden=true;$("authScreen").hidden=false;$("authScreen").classList.add("open");$("bookApp").hidden=true; }
window.bookNestShowAuth = function(mode){
  const selected = mode === "signup" ? "signup" : "signin";
  setAuthMessage("");
  setAuthMode(selected);
  showAuth();
  $("authEmail")?.focus();
};

// Use real JavaScript listeners rather than inline HTML handlers. This keeps
// the public buttons working even if inline handlers are blocked by the host.
document.addEventListener("click", event => {
  const target = event.target;
  if (target.closest("#landingSignIn")) {
    event.preventDefault();
    window.bookNestShowAuth("signin");
  } else if (target.closest("#landingSignUp")) {
    event.preventDefault();
    window.bookNestShowAuth("signup");
  } else if (target.closest("#modeSignIn")) {
    setAuthMessage("");
    setAuthMode("signin");
  } else if (target.closest("#modeSignUp")) {
    setAuthMessage("");
    setAuthMode("signup");
  } else if (target.closest("#authClose") || target.closest("#authBackdrop")) {
    setAuthMessage("");
    showLanding();
  }
});


function showLanding(){ $("landingScreen").hidden=false;$("authScreen").hidden=true;$("authScreen").classList.remove("open");$("bookApp").hidden=true; }
function showApp(){ $("authScreen").hidden=true;$("bookApp").hidden=false;$("accountEmail").textContent=currentUser?.email||""; }
function setAuthMode(mode){authMode=mode;document.getElementById("modeSignIn")?.classList.toggle("active",mode==="signin");document.getElementById("modeSignUp")?.classList.toggle("active",mode==="signup");const signup=mode==="signup";$("authHeading").textContent=signup?"Create your BookNest account":"Welcome back";$("authIntro").textContent=signup?"Create an account to keep your books synced across devices.":"Sign in to open your bookshelf and sync your books.";$("authSubmit").textContent=signup?"Create account":"Sign in";$("authPassword").autocomplete=signup?"new-password":"current-password";}
async function afterSignIn(){
  showApp();
  setPageFromPath();
  await loadBooks();
}
function statusLabel(status){return status==="reading"?"Reading now":status==="finished"?"Finished":"Want to read";}
function renderBooks(){
  if(!$("bookGrid"))return;
  $("totalCount").textContent=books.length;
  $("readingCount").textContent=books.filter(b=>b.status==="reading").length;
  $("finishedCount").textContent=books.filter(b=>b.status==="finished").length;
  const query=$("search").value.toLowerCase(),sort=$("sort").value;
  const view=new URLSearchParams(location.search).get("view")||"all";
  let list=books.filter(b=>(view==="reading"?b.status==="reading":view==="finished"?b.status==="finished":true)&&[b.title,b.author,b.isbn,b.genre].join(" ").toLowerCase().includes(query));
  if(sort==="title")list.sort((a,b)=>a.title.localeCompare(b.title));
  else if(sort==="author")list.sort((a,b)=>(a.author||"").localeCompare(b.author||""));
  else list.sort((a,b)=>new Date(b.created_at||b.created||0)-new Date(a.created_at||a.created||0));
  $("shelfSubtitle").textContent=list.length+" "+(list.length===1?"book":"books")+" in your collection";
  $("bookGrid").innerHTML=list.length?list.map(b=>'<article class="book-card" data-id="'+escapeHTML(b.id)+'"><div class="cover">'+(b.cover?'<img src="'+escapeHTML(b.cover)+'" alt="Book cover" onerror="this.remove()">':escapeHTML(b.title))+'</div><h3>'+escapeHTML(b.title)+'</h3><p class="author">'+escapeHTML(b.author||"Unknown author")+'</p><span class="pill '+escapeHTML(b.status)+'">'+statusLabel(b.status)+'</span></article>').join(""):'<div class="empty"><h3>'+(query?"No books found":"Your bookshelf is ready")+'</h3><p>'+(query?"Try a different search.":"Add your first book and start building your collection.")+'</p><button class="btn primary" id="emptyAdd">＋ Add your first book</button></div>';
  $("emptyAdd")?.addEventListener("click",()=>openAdd());
}
function cacheBooks(){if(currentUser)localStorage.setItem(STORAGE_KEY+":"+currentUser.id,JSON.stringify(books));}
async function loadBooks(){
  const {data,error}=await supabaseClient.from("books").select("*").order("created_at",{ascending:false});
  if(error)throw error;
  books=data||[];
  const legacy=JSON.parse(localStorage.getItem(STORAGE_KEY)||"[]");
  if(books.length===0&&legacy.length){
    const rows=legacy.map(b=>({user_id:currentUser.id,title:b.title,author:b.author||null,isbn:b.isbn||null,genre:b.genre||null,status:["want","reading","finished"].includes(b.status)?b.status:"want",cover:b.cover||null,created_at:new Date(b.created||Date.now()).toISOString(),updated_at:new Date().toISOString()}));
    const {data:imported,error:importError}=await supabaseClient.from("books").insert(rows).select();
    if(importError)throw importError;
    books=imported||[];
    localStorage.removeItem(STORAGE_KEY);
  }
  cacheBooks();renderBooks();
}
function openAdd(book=null){
  $("bookForm").reset();editingId=book?.id||null;$("modalTitle").textContent=book?"Edit book":"Add a book";
  if(book){$("bookId").value=book.id;$("isbn").value=book.isbn||"";$("title").value=book.title;$("author").value=book.author||"";$("genre").value=book.genre||"Fiction";$("status").value=book.status||"want";$("cover").value=book.cover||"";}else $("bookId").value="";
  $("bookModal").classList.add("open");
}
function closeModal(){$("bookModal").classList.remove("open");}
async function saveBook(event){
  event.preventDefault();
  const previous=books.find(b=>b.id===editingId);
  const now=new Date().toISOString();
  const row={user_id:currentUser.id,isbn:$("isbn").value.trim()||null,title:$("title").value.trim(),author:$("author").value.trim()||null,genre:$("genre").value,status:$("status").value,cover:$("cover").value.trim()||null,updated_at:now};
  if(previous)row.id=previous.id;else row.created_at=now;
  const button=$("bookForm").querySelector('button[type="submit"],button:not([type])');if(button)button.disabled=true;
  try{
    const {data,error}=await supabaseClient.from("books").upsert(row).select().single();
    if(error)throw error;
    books=previous?books.map(b=>b.id===previous.id?data:b):[data,...books];
    cacheBooks();renderBooks();closeModal();notify(previous?"Book updated and synced":"Book saved to your cloud library");
  }catch(error){notify("Could not save: "+error.message);}
  finally{if(button)button.disabled=false;}
}
async function deleteBook(book){
  if(!confirm("Delete "+book.title+" from your library?"))return;
  const {error}=await supabaseClient.from("books").delete().eq("id",book.id);
  if(error){notify("Could not delete: "+error.message);return;}
  books=books.filter(b=>b.id!==book.id);cacheBooks();renderBooks();notify("Book deleted from your library");
}
$("addBtn").addEventListener("click",()=>openAdd());
$("signOutBtn").addEventListener("click",async()=>{const {error}=await supabaseClient.auth.signOut();if(error)notify(error.message);});
document.querySelectorAll("[data-close]").forEach(btn=>btn.addEventListener("click",closeModal));
$("bookModal").addEventListener("click",e=>{if(e.target===$("bookModal"))closeModal();});
$("bookForm").addEventListener("submit",saveBook);
$("bookGrid").addEventListener("click",e=>{const card=e.target.closest("[data-id]");if(!card)return;const book=books.find(b=>b.id===card.dataset.id);if(!book)return;const action=prompt(book.title+"\nby "+(book.author||"Unknown author")+"\n\nType EDIT to edit, DELETE to remove, or CANCEL to close.","CANCEL");if(action?.toUpperCase()==="EDIT")openAdd(book);if(action?.toUpperCase()==="DELETE")deleteBook(book);});
$("search").addEventListener("input",renderBooks);$("sort").addEventListener("change",renderBooks);
async function lookupISBN(value){const isbn=value.replace(/[^0-9X]/gi,"");if(isbn.length<10)return;try{const response=await fetch("https://openlibrary.org/api/books?bibkeys=ISBN:"+encodeURIComponent(isbn)+"&format=json&jscmd=data");const data=await response.json(),book=data["ISBN:"+isbn];if(book){$("title").value=book.title||"";$("author").value=(book.authors||[]).map(a=>a.name).join(", ");$("cover").value=book.cover?.large||"https://covers.openlibrary.org/b/isbn/"+isbn+"-L.jpg";notify("Book details found");}else $("cover").value="https://covers.openlibrary.org/b/isbn/"+isbn+"-L.jpg";}catch(error){notify("ISBN lookup unavailable — enter details manually");}}
$("isbn").addEventListener("change",e=>lookupISBN(e.target.value));
$("scanBtn").addEventListener("click",()=>{openAdd();notify("Enter the ISBN printed below the barcode to look up a book.");});
function setPageFromPath(){const path=location.pathname;if(path.endsWith("/books.html"))$("pageTitle").textContent="My books";else if(path.endsWith("/reading.html")){$("pageTitle").textContent="Currently reading";$("shelfTitle").textContent="Reading now";}else if(path.endsWith("/finished.html")){$("pageTitle").textContent="Finished books";$("shelfTitle").textContent="Finished books";}else if(path.endsWith("/discover.html"))$("pageTitle").textContent="Discover books";}
async function start(){
  // Wire the public landing page before checking the network configuration,
  // so its buttons always respond even when Supabase is unavailable.
  setAuthMode("signin");
  showLanding();

  const cfg=window.BOOKNEST_CONFIG||{};
  if(!cfg.supabaseUrl||!cfg.supabaseAnonKey||!window.supabase?.createClient){
    setAuthMessage("BookNest could not connect to its sign-in service. The account window is working, but authentication needs the Supabase connection.");
    return;
  }
  supabaseClient=window.supabase.createClient(cfg.supabaseUrl,cfg.supabaseAnonKey);

  $("authForm").addEventListener("submit",async e=>{
    e.preventDefault();
    if(busy)return;
    setAuthMessage("");
    setBusy(true);
    const email=$("authEmail").value.trim().toLowerCase();
    const password=$("authPassword").value;
    try{
      if(authMode==="signup"){
        const {data,error}=await supabaseClient.auth.signUp({
          email,
          password,
          options:{emailRedirectTo:window.location.origin}
        });
        if(error)throw error;
        if(data.user && Array.isArray(data.user.identities) && data.user.identities.length===0){
          setAuthMessage("An account with this email already exists. Choose Sign in instead.");
          return;
        }
        if(data.session && data.user){
          currentUser=data.user;
          await afterSignIn();
        }else{
          setAuthMessage("Your account request was accepted. Check your inbox and spam folder for the confirmation email, then sign in.");
        }
      }else{
        const {data,error}=await supabaseClient.auth.signInWithPassword({email,password});
        if(error){
          const msg=(error.message||"").toLowerCase();
          if(msg.includes("invalid login credentials")||msg.includes("invalid email or password")){
            throw new Error("That email and password don't match an account. Check them, or choose Create an account.");
          }
          if(msg.includes("email not confirmed"))throw new Error("Please confirm your email using the link we sent before signing in.");
          throw error;
        }
        currentUser=data.user;
        await afterSignIn();
      }
    }catch(error){
      console.error("BookNest authentication error:",error);
      let message=error?.message||"We couldn't complete that request. Please try again.";
      if(error?.name==="AuthRetryableFetchError"||/fetch failed|network|load failed/i.test(message)){
        message="BookNest couldn't reach Supabase. Check your connection and try again.";
      }else if(/password should be at least|weak password/i.test(message)){
        message="Choose a stronger password with at least 6 characters.";
      }else if(/user already registered/i.test(message)){
        message="An account with this email already exists. Choose Sign in instead.";
      }
      setAuthMessage(message);
    }finally{
      setBusy(false);
    }
  });

  // Ignore INITIAL_SESSION with no user. It is a normal startup event,
  // not a sign-out, and must not replace the public homepage.
  supabaseClient.auth.onAuthStateChange((event,session)=>{
    if(event==="INITIAL_SESSION")return;
    if(event==="SIGNED_OUT"){
      currentUser=null;
      books=[];
      renderBooks();
      showLanding();
      return;
    }
    if(session?.user && (event==="SIGNED_IN"||event==="TOKEN_REFRESHED")){
      setTimeout(async()=>{
        if($("bookApp").hidden){
          currentUser=session.user;
          try{await afterSignIn();}
          catch(error){showAuth();setAuthMessage("Could not load your books: "+error.message);}
        }
      },0);
    }
  });

  const {data:{session},error}=await supabaseClient.auth.getSession();
  if(error){setAuthMessage(error.message);return;}
  if(session?.user){
    currentUser=session.user;
    try{await afterSignIn();}
    catch(err){showAuth();setAuthMessage("Could not load your books: "+err.message);}
  }
}
start().catch(error => {
  console.error("BookNest startup error:", error);
  const message = $("authMessage");
  if (message) message.textContent = "BookNest could not finish loading: " + (error?.message || "Please refresh and try again.");
});
