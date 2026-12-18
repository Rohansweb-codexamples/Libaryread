(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const CONFIG = window.BOOKNEST_CONFIG || {};
  const TOKEN_KEY = 'booknest-session-v2';
  const USER_KEY = 'booknest-user-v2';
  let token = localStorage.getItem(TOKEN_KEY) || '';
  let user = JSON.parse(localStorage.getItem(USER_KEY) || 'null');
  let books = [], groups = [], activeGroup = '';
  let authMode = 'signin', busy = false, bridgeReady = false, requestNumber = 0;
  const pending = new Map();
  let activePeriod = 'week';

  const escapeHTML = value => String(value == null ? '' : value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const number = value => Number(value || 0).toLocaleString('en-GB');
  function notify(message) {
    const el = $('toast'); el.textContent = message; el.classList.add('show');
    clearTimeout(notify.timer); notify.timer = setTimeout(() => el.classList.remove('show'), 3000);
  }
  function message(text) { $('authMessage').textContent = text || ''; }
  function setBusy(value) {
    busy = value; $('authSubmit').disabled = value;
    $('authSubmit').textContent = value ? (authMode === 'signup' ? 'Creating account…' : 'Signing in…') : (authMode === 'signup' ? 'Create account' : 'Sign in');
  }
  function setAuthMode(mode) {
    authMode = mode;
    $('modeSignIn').classList.toggle('active', mode === 'signin');
    $('modeSignUp').classList.toggle('active', mode === 'signup');
    const signup = mode === 'signup';
    $('authHeading').textContent = signup ? 'Create your BookNest account' : 'Welcome back';
    $('authIntro').textContent = signup ? 'Create an account to start your reading journey.' : 'Sign in to open your bookshelf.';
    $('authSubmit').textContent = signup ? 'Create account' : 'Sign in';
    $('authPassword').autocomplete = signup ? 'new-password' : 'current-password';
  }
  function openAuth(mode) {
    message(''); setAuthMode(mode); $('landingScreen').hidden = true;
    $('bookApp').hidden = true; $('authScreen').hidden = false; $('authScreen').classList.add('open');
    $('authName').focus();
  }
  function showLanding() {
    $('landingScreen').hidden = false; $('authScreen').hidden = true;
    $('authScreen').classList.remove('open'); $('bookApp').hidden = true;
  }
  function showApp() {
    $('landingScreen').hidden = true; $('authScreen').hidden = true;
    $('authScreen').classList.remove('open'); $('bookApp').hidden = false;
    $('accountName').textContent = user?.firstName || '';
  }
  function storeSession(result) {
    token = result.token; user = result.user;
    localStorage.setItem(TOKEN_KEY, token); localStorage.setItem(USER_KEY, JSON.stringify(user));
  }
  function clearSession() {
    token = ''; user = null; books = []; groups = []; activeGroup = '';
    localStorage.removeItem(TOKEN_KEY); localStorage.removeItem(USER_KEY);
  }

  // Local-only mode: all accounts, books, groups and progress stay in this browser.
  const LOCAL_KEY = 'booknest-local-data-v1';
  function localData() {
    try { return JSON.parse(localStorage.getItem(LOCAL_KEY)) || {users:[],books:[],groups:[],memberships:[],logs:[]}; }
    catch (_) { return {users:[],books:[],groups:[],memberships:[],logs:[]}; }
  }
  function saveLocal(data) { localStorage.setItem(LOCAL_KEY, JSON.stringify(data)); }
  function makeId() { return 'bn-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2,10); }
  function localApi(r) {
    const d = localData(), action = String(r.action || '');
    const fail = error => { throw new Error(error); };
    const current = () => {
      const u = d.users.find(x => x.userId === (user && user.userId));
      if (!u || !token || u.token !== token) return fail('Please sign in again.');
      return u;
    };
    if (action === 'register') {
      const firstName = String(r.firstName || '').trim();
      if (firstName.length < 2) return fail('Enter a first name (at least 2 characters).');
      if (!r.password || String(r.password).length < 6) return fail('Password must be at least 6 characters.');
      if (d.users.some(x => x.firstName.toLowerCase() === firstName.toLowerCase())) return fail('That first name is already in use. Choose another.');
      const u = {userId:makeId(),firstName:firstName,password:String(r.password),token:makeId()};
      d.users.push(u); saveLocal(d);
      return {ok:true,user:{userId:u.userId,firstName:u.firstName},token:u.token};
    }
    if (action === 'login') {
      const u = d.users.find(x => x.firstName.toLowerCase() === String(r.firstName || '').trim().toLowerCase() && x.password === String(r.password || ''));
      if (!u) return fail('First name or password is incorrect.');
      u.token = makeId(); saveLocal(d);
      return {ok:true,user:{userId:u.userId,firstName:u.firstName},token:u.token};
    }
    if (action === 'logout') { const u=current(); u.token=''; saveLocal(d); return {ok:true}; }
    const u = current();
    const memberOf = groupId => d.memberships.some(m=>m.userId===u.userId && m.groupId===groupId);
    if (action === 'myBooks') {
      const list=d.books.filter(b=>b.groupId ? memberOf(b.groupId) && (!r.groupId || b.groupId===r.groupId) : (b.ownerUserId===u.userId || b.ownerUserId==='kiosk' || (d.readers||[]).some(reader=>reader.userId===b.ownerUserId)) && !r.groupId);
      return {ok:true,books:list};
    }
    if (action === 'myGroups') return {ok:true,groups:d.memberships.filter(m=>m.userId===u.userId).map(m=>{const g=d.groups.find(x=>x.groupId===m.groupId);return g?{...g,role:m.role}:null;}).filter(Boolean)};
    if (action === 'dashboard') {
      const list=d.books.filter(b=>b.groupId ? memberOf(b.groupId) && (!r.groupId || b.groupId===r.groupId) : (b.ownerUserId===u.userId || b.ownerUserId==='kiosk') && !r.groupId);
      return {ok:true,stats:{books:list.length,reading:list.filter(b=>b.status==='reading').length,finished:list.filter(b=>b.status==='finished').length,totalWordsRead:list.reduce((n,b)=>n+(Number(b.wordsRead)||0),0)}};
    }
    if (action === 'addBook') {
      if (r.groupId && !memberOf(r.groupId)) return fail('Join this group before adding a book to it.');
      const book={bookId:makeId(),ownerUserId:u.userId,groupId:r.groupId||'',title:String(r.title||'').trim(),author:r.author||'',isbn:r.isbn||'',totalWords:Number(r.totalWords)||0,coverUrl:r.coverUrl||'',wordsRead:0,status:'want'};
      if (!book.title) return fail('Enter a book title.');
      d.books.push(book); saveLocal(d); return {ok:true,book};
    }
    if (action === 'updateProgress') {
      const b=d.books.find(x=>x.bookId===r.bookId && (x.ownerUserId===u.userId || x.ownerUserId==='kiosk' || (d.readers||[]).some(reader=>reader.userId===x.ownerUserId) || (x.groupId && memberOf(x.groupId))));
      if (!b) return fail('Book not found.');
      const words=Math.floor(Number(r.wordsRead));
      if (!Number.isFinite(words)||words<0) return fail('Enter a valid words-read total.');
      if (b.totalWords>0 && words>b.totalWords) return fail('Words read cannot be greater than the book word count.');
      if (words<(Number(b.wordsRead)||0)) return fail('Your total words read cannot go backwards.');
      const wordsAdded=words-(Number(b.wordsRead)||0); b.wordsRead=words; b.status=b.totalWords>0&&words>=b.totalWords?'finished':words>0?'reading':'want';
      d.logs.push({userId:u.userId,groupId:b.groupId,wordsAdded,loggedAt:new Date().toISOString()}); saveLocal(d);
      return {ok:true,wordsAdded};
    }
    if (action === 'createGroup') {
      const name=String(r.groupName||'').trim(); if(name.length<2)return fail('Enter a group name.');
      let code; do {code=Math.random().toString(36).slice(2,8).toUpperCase();} while(d.groups.some(g=>g.groupCode===code));
      const g={groupId:makeId(),groupName:name,groupCode:code}; d.groups.push(g); d.memberships.push({groupId:g.groupId,userId:u.userId,role:'admin'}); saveLocal(d); return {ok:true,group:g};
    }
    if (action === 'joinGroup') {
      const g=d.groups.find(x=>x.groupCode===String(r.groupCode||'').trim().toUpperCase()); if(!g)return fail('Group code not found.');
      if(!memberOf(g.groupId))d.memberships.push({groupId:g.groupId,userId:u.userId,role:'member'});
      saveLocal(d); return {ok:true,group:g};
    }
    if (action === 'leaderboard') {
      if(!r.groupId)return {ok:true,leaderboard:[]};
      const rows=d.memberships.filter(m=>m.groupId===r.groupId).map(m=>{const person=d.users.find(x=>x.userId===m.userId);return {userId:m.userId,firstName:person?person.firstName:'Reader',wordsRead:d.logs.filter(l=>l.userId===m.userId&&l.groupId===r.groupId).reduce((n,l)=>n+(Number(l.wordsAdded)||0),0)};}).sort((a,b)=>b.wordsRead-a.wordsRead);
      return {ok:true,leaderboard:rows};
    }
    return fail('This feature is not available in local mode yet.');
  }
  function api(payload) { return Promise.resolve().then(() => localApi(payload)); }
  function initBridge() { /* Backend intentionally disabled in local mode. */ }
  function waitForBridge() { return Promise.resolve(); }

  function setPage(page) {
    document.querySelectorAll('.page-view').forEach(el => el.classList.toggle('active', el.id === 'page-' + page));
    document.querySelectorAll('.nav-link').forEach(el => el.classList.toggle('active', el.dataset.page === page));
    const titles = {
      overview:['Good to see you','Your reading journey, all in one place.'],
      books:['My books','Every story on your bookshelf.'],
      groups:['Reading groups','Read together and share your progress.'],
      leaderboard:['Leaderboard','See how many words your group has read.'],
      kiosk:['BookNest kiosk','A quick way to add books and update reading.']
    };
    $('pageTitle').textContent = (titles[page] || titles.overview)[0];
    $('pageSubtitle').textContent = (titles[page] || titles.overview)[1];
    if (page === 'leaderboard') loadLeaderboard().catch(err => notify(err.message));
    if (page === 'groups') renderGroups();
  }

  function bookCard(book) {
    const progress = Number(book.wordsRead) || 0, total = Number(book.totalWords) || 0;
    const pct = total > 0 ? Math.min(100, Math.round(progress / total * 100)) : 0;
    const status = book.status || 'want';
    const cover = book.coverUrl ? '<img src="' + escapeHTML(book.coverUrl) + '" alt="" onerror="this.style.display=\'none\'">' : '<span>' + escapeHTML(book.title) + '</span>';
    return '<article class="book-card"><div class="cover">' + cover + '</div><h3>' + escapeHTML(book.title) + '</h3><p class="author">' + escapeHTML(book.author || 'Author not added') + '</p><div class="book-meta"><span class="pill ' + escapeHTML(status) + '">' + (status === 'finished' ? 'Finished' : status === 'reading' ? 'Reading now' : 'Want to read') + '</span><span class="percent">' + (total ? pct + '%' : '—') + '</span></div><div class="progress-track"><span style="width:' + pct + '%"></span></div><p class="word-meta">' + number(progress) + ' of ' + (total ? number(total) : 'unknown') + ' words</p><button class="book-update" data-progress="' + escapeHTML(book.bookId) + '">Update progress</button></article>';
  }
  function renderBooks() {
    const query = ($('searchBooks')?.value || '').toLowerCase();
    const filter = $('bookFilter')?.value || 'all';
    let list = books.filter(b => [b.title,b.author,b.isbn].join(' ').toLowerCase().includes(query) && (filter === 'all' || b.status === filter));
    const html = list.length ? list.map(bookCard).join('') : '<div class="empty"><h3>' + (query ? 'No matching books' : 'Your bookshelf is ready') + '</h3><p>' + (query ? 'Try a different search.' : 'Add your first book and start tracking your reading.') + '</p><button class="btn primary" data-empty-add>＋ Add a book</button></div>';
    $('booksGrid').innerHTML = html;
    $('overviewGrid').innerHTML = books.length ? books.slice(0,4).map(bookCard).join('') : '<div class="empty"><h3>No books yet</h3><p>Add a book to start your reading journey.</p><button class="btn primary" data-empty-add>＋ Add your first book</button></div>';
    const reading = books.filter(b => b.status === 'reading').length;
    const finished = books.filter(b => b.status === 'finished').length;
    const words = books.reduce((sum,b) => sum + (Number(b.wordsRead)||0),0);
    $('totalCount').textContent = books.length; $('readingCount').textContent = reading;
    $('finishedCount').textContent = finished; $('wordsCount').textContent = number(words);
    $('overviewGrid').querySelectorAll('[data-empty-add]').forEach(btn => btn.addEventListener('click', openBookModal));
    $('booksGrid').querySelectorAll('[data-empty-add]').forEach(btn => btn.addEventListener('click', openBookModal));
    document.querySelectorAll('[data-progress]').forEach(btn => btn.addEventListener('click', () => openProgressModal(btn.dataset.progress)));
  }
  async function refreshBooks() {
    const result = await api({action:'myBooks', token:token, groupId:activeGroup});
    books = result.books || [];
    renderBooks();
    const groupsResult = await api({action:'myGroups', token:token});
    groups = groupsResult.groups || [];
    renderGroupSelector();
  }
  async function refreshDashboard() {
    await refreshBooks();
    const result = await api({action:'dashboard', token:token, groupId:activeGroup});
    const stats = result.stats || {};
    $('totalCount').textContent = stats.books ?? books.length;
    $('readingCount').textContent = stats.reading ?? books.filter(b=>b.status==='reading').length;
    $('finishedCount').textContent = stats.finished ?? books.filter(b=>b.status==='finished').length;
    $('wordsCount').textContent = number(stats.totalWordsRead ?? books.reduce((n,b)=>n+(Number(b.wordsRead)||0),0));
  }
  function renderGroupSelector() {
    const select = $('activeGroup'), previous = activeGroup;
    select.innerHTML = '<option value="">My personal bookshelf</option>' + groups.map(g => '<option value="' + escapeHTML(g.groupId) + '">' + escapeHTML(g.groupName) + '</option>').join('');
    if (groups.some(g=>g.groupId===previous)) select.value = previous;
    else { activeGroup = ''; select.value = ''; }
  }
  function renderGroups() {
    $('groupsList').innerHTML = groups.length ? groups.map(g => '<article class="group-card"><div class="group-avatar">' + escapeHTML((g.groupName||'G').slice(0,1).toUpperCase()) + '</div><div class="group-card-main"><h3>' + escapeHTML(g.groupName) + '</h3><p>' + (g.role === 'admin' ? 'Administrator' : 'Member') + (g.role === 'admin' ? ' · Join code: <strong>' + escapeHTML(g.groupCode) + '</strong>' : '') + '</p></div><button class="btn secondary small" data-open-group="' + escapeHTML(g.groupId) + '">Open group</button></article>').join('') : '<div class="empty"><h3>No groups yet</h3><p>Create a group or join one with a code.</p></div>';
    $('groupsList').querySelectorAll('[data-open-group]').forEach(btn => btn.addEventListener('click', async () => {
      activeGroup = btn.dataset.openGroup; $('activeGroup').value = activeGroup; await refreshDashboard(); setPage('books');
    }));
  }
  async function loadLeaderboard() {
    if (!activeGroup) { $('leaderboardPanel').innerHTML = '<div class="empty"><h3>Choose a reading group</h3><p>Leaderboards are available inside a group. Select one above or create a group.</p></div>'; return; }
    const result = await api({action:'leaderboard',token:token,groupId:activeGroup,period:activePeriod});
    const rows = result.leaderboard || [];
    $('leaderboardPanel').innerHTML = rows.length ? '<div class="leaderboard-head"><span>READER</span><span>WORDS READ</span></div>' + rows.map((row,index) => '<div class="leaderboard-row"><span class="rank">' + (index+1) + '</span><span class="reader-name">' + escapeHTML(row.firstName) + (row.userId===user.userId?' <small>(you)</small>':'') + '</span><strong>' + number(row.wordsRead) + '</strong></div>').join('') : '<div class="empty"><h3>No reading activity yet</h3><p>Update your reading progress to appear on the leaderboard.</p></div>';
  }

  function openBookModal() {
    $('bookForm').reset(); $('bookModal').classList.add('open'); $('bookTitle').focus();
  }
  function closeModal(id) { $(id).classList.remove('open'); }
  async function lookupISBN() {
    const isbn = $('isbn').value.replace(/[^0-9X]/gi,'');
    if (isbn.length < 10) { notify('Enter a valid ISBN first.'); return; }
    $('lookupIsbn').disabled = true; $('lookupIsbn').textContent = 'Looking…';
    try {
      const response = await fetch('https://openlibrary.org/api/books?bibkeys=ISBN:' + encodeURIComponent(isbn) + '&format=json&jscmd=data');
      const data = await response.json(), item = data['ISBN:' + isbn];
      if (item) {
        $('bookTitle').value = item.title || $('bookTitle').value;
        $('bookAuthor').value = (item.authors || []).map(a=>a.name).join(', ') || $('bookAuthor').value;
        $('coverUrl').value = item.cover?.large || 'https://covers.openlibrary.org/b/isbn/' + isbn + '-L.jpg';
        notify('Book details found — check the details before saving.');
      } else {
        $('coverUrl').value = 'https://covers.openlibrary.org/b/isbn/' + isbn + '-L.jpg';
        notify('No catalogue details found. You can type the book details yourself.');
      }
    } catch (err) { notify('ISBN lookup unavailable. You can enter the book manually.'); }
    finally { $('lookupIsbn').disabled = false; $('lookupIsbn').textContent = 'Look up'; }
  }
  async function saveBook(event) {
    event.preventDefault();
    const payload = {action:'addBook',token:token,groupId:activeGroup,title:$('bookTitle').value.trim(),author:$('bookAuthor').value.trim(),isbn:$('isbn').value.trim(),totalWords:Number($('totalWords').value)||0,coverUrl:$('coverUrl').value.trim()};
    const button = $('saveBookButton'); button.disabled = true; button.textContent = 'Saving…';
    try {
      await api(payload); closeModal('bookModal'); await refreshDashboard(); notify('Book added to your bookshelf.');
    } catch (err) { notify(err.message); }
    finally { button.disabled = false; button.textContent = 'Save book'; }
  }
  function openProgressModal(bookId) {
    const select = $('progressBook');
    select.innerHTML = books.map(b => '<option value="' + escapeHTML(b.bookId) + '">' + escapeHTML(b.title) + '</option>').join('');
    if (!books.length) { notify('Add a book first.'); return; }
    if (bookId) select.value = bookId;
    updateProgressCurrent(); $('progressModal').classList.add('open');
  }
  function updateProgressCurrent() {
    const book = books.find(b=>b.bookId===$('progressBook').value);
    $('progressWords').value = book ? (Number(book.wordsRead)||0) : 0;
    $('progressCurrent').textContent = book ? 'Current progress: ' + number(book.wordsRead) + ' words' + (book.totalWords ? ' of ' + number(book.totalWords) : '') : '';
  }
  async function saveProgress(event) {
    event.preventDefault();
    const bookId = $('progressBook').value, wordsRead = Number($('progressWords').value);
    const button = $('progressForm').querySelector('button[type="submit"],button:not([type])');
    button.disabled = true;
    try {
      const result = await api({action:'updateProgress',token:token,bookId:bookId,wordsRead:wordsRead});
      closeModal('progressModal'); await refreshDashboard(); notify('Progress saved. ' + number(result.wordsAdded || 0) + ' new words recorded.');
    } catch (err) { notify(err.message); }
    finally { button.disabled = false; }
  }

  async function signInOrRegister(event) {
    event.preventDefault(); if (busy) return;
    const firstName = $('authName').value.trim(), password = $('authPassword').value;
    if (firstName.length < 2 || password.length < 6) { message('Enter your first name and a password of at least 6 characters.'); return; }
    message(''); setBusy(true);
    try {
      const result = await api({action:authMode==='signup'?'register':'login',firstName:firstName,password:password});
      storeSession(result); showApp(); await refreshDashboard(); setPage('overview');
    } catch (err) { message(err.message); }
    finally { setBusy(false); }
  }
  async function startApp() {
    initBridge();
    $('landingSignIn').addEventListener('click',()=>openAuth('signin'));
    $('landingSignUp').addEventListener('click',()=>openAuth('signup'));
    $('modeSignIn').addEventListener('click',()=>{message('');setAuthMode('signin');});
    $('modeSignUp').addEventListener('click',()=>{message('');setAuthMode('signup');});
    $('authClose').addEventListener('click',showLanding); $('authBackdrop').addEventListener('click',showLanding);
    $('authForm').addEventListener('submit',signInOrRegister);
    $('signOutBtn').addEventListener('click',async()=>{try{await api({action:'logout',token:token});}catch(e){}clearSession();showLanding();notify('Signed out.');});
    document.querySelectorAll('[data-close]').forEach(btn=>btn.addEventListener('click',()=>{closeModal('bookModal');closeModal('progressModal');}));
    document.querySelectorAll('.modal-layer').forEach(layer=>layer.addEventListener('click',e=>{if(e.target===layer)closeModal(layer.id);}));
    $('addBookTop').addEventListener('click',openBookModal); $('addBookButton').addEventListener('click',openBookModal);
    $('bookForm').addEventListener('submit',saveBook); $('lookupIsbn').addEventListener('click',lookupISBN);
    $('progressForm').addEventListener('submit',saveProgress); $('progressBook').addEventListener('change',updateProgressCurrent);
    $('manageGroupsBtn').addEventListener('click',()=>setPage('groups'));
    $('activeGroup').addEventListener('change',async()=>{activeGroup=$('activeGroup').value;try{await refreshDashboard();if(!$('page-leaderboard').classList.contains('active'))return;await loadLeaderboard();}catch(e){notify(e.message);}});
    $('searchBooks').addEventListener('input',renderBooks); $('bookFilter').addEventListener('change',renderBooks);
    $('createGroupForm').addEventListener('submit',async e=>{e.preventDefault();try{const r=await api({action:'createGroup',token:token,groupName:$('newGroupName').value.trim()});$('newGroupName').value='';await refreshDashboard();renderGroups();notify('Group created. Join code: '+r.group.groupCode);}catch(err){notify(err.message);}});
    $('joinGroupForm').addEventListener('submit',async e=>{e.preventDefault();try{await api({action:'joinGroup',token:token,groupCode:$('joinGroupCode').value.trim()});$('joinGroupCode').value='';await refreshDashboard();renderGroups();notify('You joined the group.');}catch(err){notify(err.message);}});
    document.querySelectorAll('[data-page]').forEach(btn=>btn.addEventListener('click',()=>setPage(btn.dataset.page)));
    document.querySelectorAll('[data-period]').forEach(btn=>btn.addEventListener('click',async()=>{activePeriod=btn.dataset.period;document.querySelectorAll('[data-period]').forEach(x=>x.classList.toggle('active',x===btn));try{await loadLeaderboard();}catch(e){notify(e.message);}}));
    setAuthMode('signin');
    if (token) {
      try { await waitForBridge(); showApp(); await refreshDashboard(); setPage('overview'); }
      catch (err) { clearSession(); showLanding(); message(err.message); }
    }
  }
  startApp().catch(err=>{console.error(err);showLanding();});
})();