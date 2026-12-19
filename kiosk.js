(()=>{'use strict';
const KEY='booknest.familyLibrary.v1';
const READING_API='https://script.google.com/macros/s/AKfycbyZwbcr3QcOnvmWw661EVwPUgaXfe_GqrQ8_s6IuWX_PXs592q6fcBcRjAglgzI2fb7/exec';
const $=s=>document.querySelector(s);
// Move the wizard out of the page shell so viewport centring is measured from the screen, not the shell's content column.
const flowModal=document.querySelector('#kiosk-flow-modal');
if(flowModal)document.body.appendChild(flowModal);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const makeId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
function normalise(raw){
 const d=raw&&typeof raw==='object'?raw:{};
 const source=Array.isArray(d.people)?d.people:(Array.isArray(d.members)?d.members:[]);
 const people=source.map((p,i)=>{
  const name=String(typeof p==='string'?p:(p?.name||p?.displayName||p?.label||'')).trim();
  const fallback='person-'+i+'-'+name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
  return {id:String(typeof p==='object'?(p?.id||p?.personId||fallback):fallback),name};
 }).filter(p=>p.name);
 const books=Array.isArray(d.books)?d.books:[];
 return {people,books:books.map(b=>({...b,personId:String(b?.personId||b?.person_id||'')}))};
}
function load(){
 const keys=[KEY,'booknest.familyLibrary','booknestData','familyLibrary','booknest'];
 for(const key of keys){
  try{
   const raw=localStorage.getItem(key);if(!raw)continue;
   const parsed=JSON.parse(raw);
   if(parsed&&(Array.isArray(parsed.people)||Array.isArray(parsed.members)||Array.isArray(parsed.books))){
    const fixed=normalise(parsed);
    if(key!==KEY||JSON.stringify(fixed)!==JSON.stringify(parsed))localStorage.setItem(KEY,JSON.stringify(fixed));
    return fixed;
   }
  }catch(e){continue}
 }
 return normalise({people:[],books:[]});
}
let data=load(),person='',pending=null,rating=0,readingStatus='Reading',stream=null,frame=null;
if(!data.people.length){data.people=['Rohan','Peter','Callum','Sabrina'].map(name=>({id:'family-'+name.toLowerCase(),name}));save();}
const save=()=>localStorage.setItem(KEY,JSON.stringify(data));
const msg=t=>{const el=$('#search-message');if(el)el.textContent=t};
function renderSetupPeople(){
 const root=$('#setup-people-list');if(!root)return;
 root.innerHTML=data.people.length?data.people.map(p=>'<div class="setup-person"><span class="person-avatar">'+esc(p.name.charAt(0).toUpperCase())+'</span><strong>'+esc(p.name)+'</strong><span class="setup-saved">Saved</span></div>').join(''):'<p class="setup-empty">No names added yet. Add your first reader above.</p>';
 $('#finish-people-setup').disabled=data.people.length===0;
}
function initPeopleSetup(){
 const modal=$('#people-setup-modal');
 renderSetupPeople();
 $('#kiosk-add-person-form').addEventListener('submit',e=>{
  e.preventDefault();
  const input=$('#kiosk-new-person'),name=input.value.trim();
  if(!name)return;
  if(data.people.some(p=>p.name.toLowerCase()===name.toLowerCase())){
   $('#setup-message').textContent=name+' is already on the list.';return;
  }
  data.people.push({id:makeId(),name});save();input.value='';$('#setup-message').textContent=name+' has been added.';renderSetupPeople();input.focus();
 });
 $('#finish-people-setup').addEventListener('click',()=>{
  if(!data.people.length)return;
  modal.classList.add('hidden');renderPeople();
 });
}
function renderPeople(){
 const root=$('#kiosk-people');if(!root)return;
 root.innerHTML=data.people.length?data.people.map(p=>'<button type="button" class="person-choice winter-choice" data-person="'+esc(p.id)+'"><span class="person-avatar">'+esc(p.name.charAt(0).toUpperCase())+'</span><span>'+esc(p.name)+'</span><span class="choice-arrow">→</span></button>').join(''):'<p class="muted">No family names yet. Add people in <a class="text-link" href="admin.html">Family settings</a> on this same website and browser.</p>';
}
renderPeople();
const setupModal=$('#people-setup-modal');if(setupModal)setupModal.classList.add('hidden');
$('#kiosk-people').addEventListener('click',e=>{const b=e.target.closest('[data-person]');if(!b)return;person=b.dataset.person;const p=data.people.find(x=>x.id===person);if(!p)return;$('#chosen-name').textContent=p.name;$('#chosen-avatar').textContent=p.name.charAt(0).toUpperCase();$('#method-name').textContent=p.name;$('#method-avatar').textContent=p.name.charAt(0).toUpperCase();$('#name-step').classList.add('hidden');$('#kiosk-flow-modal').classList.remove('hidden');$('#kiosk-flow-modal').classList.add('inline-flow');$('#book-method-step').classList.remove('hidden');document.body.classList.add('book-flow-active');document.body.classList.remove('method-popup-open')});
$('#change-person').onclick=()=>{$('#book-step').classList.add('hidden');$('#book-method-step').classList.add('hidden');$('#rating-step').classList.add('hidden');$('#kiosk-success').classList.add('hidden');$('#kiosk-flow-modal').classList.add('hidden');$('#kiosk-flow-modal').classList.remove('inline-flow');document.body.classList.remove('book-flow-active');$('#name-step').classList.remove('hidden');person=''};
$('#method-change-person').onclick=$('#change-person').onclick;
$('#choose-enter-book').onclick=()=>{$('#book-method-step').classList.add('hidden');document.body.classList.remove('method-popup-open');$('#book-step').classList.remove('hidden');$('#book-query').focus()};
$('#choose-scan-book').onclick=()=>{$('#book-method-step').classList.add('hidden');document.body.classList.remove('method-popup-open');$('#book-step').classList.remove('hidden');scan()};
$('#back-to-method').onclick=()=>{stop();$('#book-step').classList.add('hidden');$('#book-method-step').classList.remove('hidden');document.body.classList.remove('method-popup-open')};
async function search(q){
 msg('Searching the book catalogue…');$('#search-results').innerHTML='';
 try{const isbn=q.replace(/[- ]/g,'');const url=/^\d{8,14}$/.test(isbn)?'https://openlibrary.org/search.json?isbn='+encodeURIComponent(isbn):'https://openlibrary.org/search.json?q='+encodeURIComponent(q);const r=await fetch(url);if(!r.ok)throw Error();const docs=(await r.json()).docs||[];if(!docs.length){msg('No matches found. Try another search or enter the details manually.');return}msg(docs.length+' books found. Choose yours.');$('#search-results')._docs=docs;$('#search-results').innerHTML=docs.slice(0,8).map((d,i)=>'<div class="search-result"><div><strong>'+esc(d.title||'Untitled')+'</strong><small>'+esc((d.author_name||['Author unknown']).slice(0,2).join(', '))+'</small></div><button type="button" class="button primary" data-book="'+i+'">Choose book</button></div>').join('')}
 catch(e){msg('Catalogue search is unavailable right now. Try again or add the book manually.')}
}
$('#search-books').onclick=()=>{const q=$('#book-query').value.trim();if(q)search(q);else msg('Enter a title, author or ISBN first.')};
$('#book-query').addEventListener('keydown',e=>{if(e.key==='Enter')$('#search-books').click()});
$('#search-results').addEventListener('click',e=>{const b=e.target.closest('[data-book]');if(!b)return;const d=$('#search-results')._docs[Number(b.dataset.book)];rate({title:d.title,author:(d.author_name||[]).join(', '),isbn:(d.isbn||[])[0]||''})});
$('#manual-toggle').onclick=()=>$('#manual-form').classList.toggle('hidden');
$('#manual-form').onsubmit=e=>{e.preventDefault();const f=new FormData(e.currentTarget);rate({title:f.get('title'),author:f.get('author'),isbn:f.get('isbn')});e.currentTarget.reset()};
function rate(book){pending=book;rating=0;$('#rating-book-title').textContent=book.title;$('#book-step').classList.add('hidden');$('#rating-step').classList.remove('hidden');stars()}
function stars(){document.querySelectorAll('[data-star]').forEach(b=>b.classList.toggle('chosen',Number(b.dataset.star)<=rating));$('#rating-label').textContent=rating?['',"Didn't enjoy it",'It was okay','Good read','Really good','Loved it!'][rating]:'Choose your stars'}
$('#star-rating').onclick=e=>{const b=e.target.closest('[data-star]');if(!b)return;rating=Number(b.dataset.star);stars()};
$('#back-to-search').onclick=()=>{$('#rating-step').classList.add('hidden');$('#book-step').classList.remove('hidden')};
$('#reading-status-choices').onclick=e=>{const b=e.target.closest('[data-reading-status]');if(!b)return;readingStatus=b.dataset.readingStatus;document.querySelectorAll('[data-reading-status]').forEach(x=>x.classList.toggle('selected',x===b))};
$('#save-rated-book').onclick=()=>{if(!pending||!person)return;if(data.books.some(b=>b.personId===person&&pending.isbn&&b.isbn===pending.isbn)){msg('This book is already on this bookshelf.');return}const savedBook={id:makeId(),title:pending.title,author:pending.author||'',isbn:pending.isbn||'',personId:person,status:readingStatus,category:$('#new-book-category')?.value||'Free Reader',rating,progress:0,createdAt:Date.now()};data.books.unshift(savedBook);save();const reader=data.people.find(p=>p.id===person);if(reader)fetch(READING_API,{method:'POST',mode:'no-cors',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify({action:'add',person:reader.name,title:savedBook.title,author:savedBook.author,isbn:savedBook.isbn,rating:savedBook.rating,status:savedBook.status,category:savedBook.category}),keepalive:true}).catch(()=>{});$('#rating-step').classList.add('hidden');$('#kiosk-success').classList.remove('hidden');$('#success-message').textContent=pending.title+' was added to '+$('#chosen-name').textContent+'’s bookshelf.';pending=null};
$('#add-another').onclick=()=>{$('#kiosk-success').classList.add('hidden');$('#book-method-step').classList.remove('hidden');$('#kiosk-flow-modal').classList.remove('hidden');$('#kiosk-flow-modal').classList.add('inline-flow');document.body.classList.add('book-flow-active');document.body.classList.remove('method-popup-open');$('#book-query').value='';$('#search-results').innerHTML='';msg('');readingStatus='Reading'};
async function scan(){$('#scanner-wrap').classList.remove('hidden');if(!('BarcodeDetector'in window)){$('#scanner-message').textContent='Barcode scanning is not supported by this browser. Enter the ISBN above instead.';return}try{const detector=new BarcodeDetector({formats:['ean_13','ean_8','upc_a','upc_e','code_128']});stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});const v=$('#scanner-video');v.srcObject=stream;await v.play();const tick=async()=>{if(!stream)return;try{const codes=await detector.detect(v);if(codes.length){$('#book-query').value=codes[0].rawValue;stop();search(codes[0].rawValue);return}}catch(e){}frame=requestAnimationFrame(tick)};tick()}catch(e){$('#scanner-message').textContent='Camera permission was blocked. You can type the ISBN instead.'}}
function stop(){if(frame)cancelAnimationFrame(frame);frame=null;if(stream)stream.getTracks().forEach(t=>t.stop());stream=null;$('#scanner-video').srcObject=null;$('#scanner-wrap').classList.add('hidden')}
$('#start-scan').onclick=scan;$('#stop-scan').onclick=stop;window.addEventListener('pagehide',stop);
// Keep the browser Back button inside the kiosk page during a kiosk session.
history.pushState({booknestKiosk:true},'',location.href);
window.addEventListener('popstate',()=>{history.pushState({booknestKiosk:true},'',location.href)});
window.addEventListener('storage',e=>{if(e.key===KEY){data=load();if(!person)renderPeople()}});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!person){data=load();renderPeople()}});
})();