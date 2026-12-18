(() => {
'use strict';
const $=id=>document.getElementById(id), KEY='booknest-local-data-v1';
let stream=null,detector=null,scanTimer=null,selectedReader=null;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function data(){try{return JSON.parse(localStorage.getItem(KEY))||{users:[],books:[],groups:[],memberships:[],logs:[]}}catch(e){return {users:[],books:[],groups:[],memberships:[],logs:[]}}}
function toast(s){const e=$('toast');e.textContent=s;e.classList.add('show');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('show'),3000)}
function showReaders(){
 const d=data(), users=(d.readers||[]).filter(u=>u&&u.userId&&u.firstName);
 $('readerNames').innerHTML=users.length?users.map(u=>'<button class="reader-name-button" data-reader="'+esc(u.userId)+'"><span class="reader-avatar">'+esc(u.firstName.trim().charAt(0).toUpperCase())+'</span><span>'+esc(u.firstName)+'</span><span class="reader-arrow">›</span></button>').join(''):'<div class="empty compact"><h3>No reader names yet</h3><p>Create each reader's name from the BookNest dashboard on this device first. Their names will appear here.</p></div>';
 $('nameHelp').textContent=users.length?'Choose your name to continue.':'';
 $('readerNames').querySelectorAll('[data-reader]').forEach(btn=>btn.addEventListener('click',()=>selectReader(btn.dataset.reader)));
}
function selectReader(id){
 const d=data(),u=(d.readers||[]).find(x=>x.userId===id);if(!u)return;
 selectedReader=u;$('selectedName').textContent=u.firstName;
 $('nameStep').hidden=true;$('bookStep').hidden=false;
}
function saveBook(book){
 if(!selectedReader){toast('Choose your name first.');return}
 const d=data(),isbn=String(book.isbn||'').replace(/[^0-9X]/gi,'');
 const old=d.books.find(x=>isbn&&String(x.isbn||'').replace(/[^0-9X]/gi,'')===isbn&&x.ownerUserId===selectedReader.userId);
 if(old){toast('You already have this book on your bookshelf.');return}
 d.books.push({bookId:'bn-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8),ownerUserId:selectedReader.userId,groupId:'',title:book.title||'Untitled book',author:book.author||'',isbn,totalWords:0,coverUrl:book.coverUrl||'',wordsRead:0,status:'want'});
 localStorage.setItem(KEY,JSON.stringify(d));window.dispatchEvent(new Event('booknest-catalogue-updated'));
 render([{...book,isbn}],'Added to '+selectedReader.firstName+'’s bookshelf');
 toast('Book added to '+selectedReader.firstName+'’s bookshelf.');setTimeout(async()=>{await stop();selectedReader=null;$('bookStep').hidden=true;$('nameStep').hidden=false;$('results').innerHTML='<div class="empty compact">Search for a book or scan its barcode to begin.</div>';$('isbnInput').value='';$('searchInput').value='';showReaders()},2200);
}
function render(items,heading){$('results').innerHTML=(heading?'<h2 class="result-heading">'+esc(heading)+'</h2>':'')+(items.length?items.map((b,i)=>'<article class="catalogue-result"><div class="catalogue-cover">'+(b.coverUrl?'<img src="'+esc(b.coverUrl)+'" alt="">':'BOOK')+'</div><div class="catalogue-info"><strong>'+esc(b.title)+'</strong><small>'+esc(b.author||'Author not listed')+'</small><small>ISBN: '+esc(b.isbn||'Not available')+'</small></div><button class="btn primary small" data-add="'+i+'">Add book</button></article>').join(''):'<div class="empty compact">No matching books found. Try another title or ISBN.</div>');$('results').querySelectorAll('[data-add]').forEach(btn=>btn.addEventListener('click',()=>saveBook(items[Number(btn.dataset.add)])))}
async function lookup(isbn){isbn=String(isbn||'').replace(/[^0-9X]/gi,'').toUpperCase();if(isbn.length<10){toast('Enter a valid ISBN barcode.');return}$('scanStatus').textContent='Looking up ISBN…';try{let r=await fetch('https://openlibrary.org/api/books?bibkeys=ISBN:'+encodeURIComponent(isbn)+'&format=json&jscmd=data');let j=await r.json(),b=j['ISBN:'+isbn];if(!b){let g=await fetch('https://www.googleapis.com/books/v1/volumes?q=isbn:'+encodeURIComponent(isbn));let gj=await g.json();b=gj.items&&gj.items[0]&&gj.items[0].volumeInfo?{title:gj.items[0].volumeInfo.title,authors:gj.items[0].volumeInfo.authors?.map(name=>({name})),cover:gj.items[0].volumeInfo.imageLinks}:null}if(!b){render([]);$('scanStatus').textContent='No book details found for that barcode. Search by title or try another ISBN.';return}const item={title:b.title,author:(b.authors||[]).map(a=>a.name).join(', '),isbn,coverUrl:b.cover?.large||b.cover?.medium||b.cover?.thumbnail||'https://covers.openlibrary.org/b/isbn/'+isbn+'-L.jpg'};render([item],'Book found');$('scanStatus').textContent='Check the details, then tap Add book.'}catch(e){$('scanStatus').textContent='Book lookup is unavailable. Check your internet connection and try again.'}}
async function search(){const q=$('searchInput').value.trim();if(q.length<2){toast('Type a title or author to search.');return}$('scanStatus').textContent='Searching books…';try{const r=await fetch('https://openlibrary.org/search.json?q='+encodeURIComponent(q)+'&limit=10');const j=await r.json();const items=(j.docs||[]).map(x=>({title:x.title,author:(x.author_name||[]).join(', '),isbn:x.isbn?.[0]||'',coverUrl:x.cover_i?'https://covers.openlibrary.org/b/id/'+x.cover_i+'-M.jpg':''}));render(items,'Search results');$('scanStatus').textContent=items.length+' result(s) found.'}catch(e){$('scanStatus').textContent='Search is unavailable. Please try again.'}}
async function stop(){if(scanTimer)cancelAnimationFrame(scanTimer);scanTimer=null;if(stream)stream.getTracks().forEach(t=>t.stop());stream=null;$('scannerVideo').hidden=true;$('stopScan').hidden=true;$('startScan').hidden=false}
async function scanFrame(){if(!stream||!detector)return;try{const codes=await detector.detect($('scannerVideo'));if(codes.length){const raw=codes[0].rawValue;$('isbnInput').value=raw;await stop();await lookup(raw);return}}catch(e){}scanTimer=requestAnimationFrame(scanFrame)}
async function start(){if(!('BarcodeDetector'in window)){toast('Camera barcode scanning is not supported in this browser. Enter the ISBN manually instead.');return}try{detector=new BarcodeDetector({formats:['ean_13','ean_8','upc_a','upc_e','code_128']});stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});const v=$('scannerVideo');v.srcObject=stream;v.hidden=false;await v.play();$('startScan').hidden=true;$('stopScan').hidden=false;$('scanStatus').textContent='Point the camera at the book barcode.';scanFrame()}catch(e){await stop();toast('Camera unavailable. Allow camera access or enter the ISBN manually.')}}

$('lookupIsbn').addEventListener('click',()=>lookup($('isbnInput').value));$('isbnInput').addEventListener('keydown',e=>{if(e.key==='Enter')lookup(e.target.value)});$('searchBooks').addEventListener('click',search);$('searchInput').addEventListener('keydown',e=>{if(e.key==='Enter')search()});$('startScan').addEventListener('click',start);$('stopScan').addEventListener('click',stop);window.addEventListener('pagehide',stop);
showReaders();
window.addEventListener('storage',e=>{if(e.key===KEY)showReaders()});
const m=new Date().getMonth(),season=(m===11||m===0)?'winter':m<=3?'spring':m<=7?'summer':'autumn';
document.body.classList.add('season-'+season);
$('seasonLabel').textContent=({winter:'WINTER STORIES · THE CHRISTMAS STORY HOUSE',spring:'SPRING STORIES · GROW A LOVE OF READING',summer:'SUMMER ADVENTURE LIBRARY',autumn:'COSY AUTUMN READING NOOK'})[season];
$('seasonArt').innerHTML=({
winter:'<div class="xmas-scene"><div class="xmas-snow"></div><div class="xmas-lights"></div><div class="xmas-title">Christmas at BookNest<span class="xmas-subtitle">A LITTLE LIBRARY FULL OF BIG ADVENTURES</span></div><div class="xmas-house house-one"><span class="xmas-window"></span><span class="xmas-window right"></span></div><div class="xmas-house house-two"><span class="xmas-window"></span><span class="xmas-window right"></span></div><div class="xmas-tree"><i></i><i></i><i></i><b></b><em></em></div><div class="xmas-gift"></div></div>',
spring:'<div class="art-flower f1">✿</div><div class="art-flower f2">✿</div><div class="art-butterfly">✦</div><div class="art-hill"></div>',
summer:'<div class="art-sun"></div><div class="art-cloud c1"></div><div class="art-cloud c2"></div><div class="art-hill"></div>',
autumn:'<div class="art-leaf l1">✦</div><div class="art-leaf l2">✦</div><div class="art-leaf l3">✦</div><div class="art-pumpkin"></div>'
})[season];
document.addEventListener('contextmenu',e=>e.preventDefault());
document.addEventListener('keydown',e=>{if(e.key==='F5'||((e.ctrlKey||e.metaKey)&&['r','w','l'].includes(e.key.toLowerCase())))e.preventDefault()});
})();