/**
 * BOOKNEST — Apps Script reading tracker backend
 * Deploy as a Web App: Execute as Me; access: Anyone.
 *
 * Run setupBookNest() once from the Apps Script editor.
 * It creates the Google Sheets database and saves its ID in Script Properties.
 *
 * API:
 * POST JSON to the /exec URL:
 * { "action":"register", "firstName":"Rohan", "password":"...", "groupCode":"optional" }
 * { "action":"login", "firstName":"Rohan", "password":"..." }
 * Authenticated calls include { "token":"..." }.
 *
 * GET is deliberately limited to health and public group leaderboard reads.
 * Do not put passwords or session tokens in GET query strings.
 */

const BN = {
  VERSION: '1.0.0',
  DB_PROPERTY: 'BOOKNEST_DATABASE_ID',
  TOKEN_HOURS: 24 * 30,
  ALLOWED_ORIGINS: ['https://rohansweb-codexamples.github.io','https://rohansweb.co.uk','https://www.rohansweb.co.uk','https://home.rohansweb.co.uk'],
  SHEETS: {
    Users: ['userId','firstName','passwordSalt','passwordHash','createdAt','active'],
    Groups: ['groupId','groupName','groupCode','adminUserId','createdAt','active'],
    Memberships: ['membershipId','groupId','userId','role','joinedAt','active'],
    Books: ['bookId','ownerUserId','groupId','title','author','isbn','totalWords','coverUrl','wordsRead','status','createdAt','updatedAt'],
    ReadingLogs: ['logId','groupId','userId','bookId','wordsAdded','totalWordsAfter','loggedAt'],
    ReadingProgress: ['progressId','userId','bookId','wordsRead','status','updatedAt'],
    Sessions: ['token','userId','expiresAt','createdAt']
  }
};

function setupBookNest() {
  const props = PropertiesService.getScriptProperties();
  let id = props.getProperty(BN.DB_PROPERTY);
  let ss;
  if (id) {
    try { ss = SpreadsheetApp.openById(id); } catch (e) { ss = null; }
  }
  if (!ss) {
    ss = SpreadsheetApp.create('BookNest Database');
    props.setProperty(BN.DB_PROPERTY, ss.getId());
  }
  Object.keys(BN.SHEETS).forEach(name => {
    let sh = ss.getSheetByName(name);
    if (!sh) sh = ss.insertSheet(name);
    migrateSheet_(sh, name, BN.SHEETS[name]);
  });
  seedProgressFromLegacyLogs_();
  const first = ss.getSheets()[0];
  if (first.getName() === 'Sheet1' && ss.getSheets().length > 1) ss.deleteSheet(first);
  return { ok:true, message:'BookNest database is ready.', spreadsheetUrl:ss.getUrl(), spreadsheetId:ss.getId() };
}

// Safely migrate the first BookNest spreadsheet format to the current schema.
function migrateSheet_(sh, name, newHeaders) {
  const values = sh.getDataRange().getValues();
  if (!values.length || (values.length === 1 && values[0].every(v => v === ''))) {
    sh.clearContents();
    sh.getRange(1,1,1,newHeaders.length).setValues([newHeaders]);
    sh.setFrozenRows(1);
    return;
  }
  const oldHeaders = values[0].map(String);
  if (JSON.stringify(oldHeaders) === JSON.stringify(newHeaders)) return;
  const migrated = values.slice(1).filter(row => row.some(v => v !== '')).map(row => {
    const old = {};
    oldHeaders.forEach((h,i) => old[h] = row[i]);
    const get = (a,b) => old[a] !== undefined && old[a] !== '' ? old[a] : (b ? old[b] : '');
    const out = {};
    newHeaders.forEach(h => {
      if (h === 'passwordSalt') out[h] = get('passwordSalt','salt');
      else if (h === 'groupName') out[h] = get('groupName','name');
      else if (h === 'groupCode') out[h] = get('groupCode','joinCode');
      else if (h === 'adminUserId') out[h] = get('adminUserId','createdBy');
      else if (h === 'ownerUserId') out[h] = get('ownerUserId','createdBy');
      else if (h === 'wordsAdded') out[h] = get('wordsAdded','wordsRead');
      else if (h === 'loggedAt') out[h] = get('loggedAt','date') || get('createdAt');
      else if (h === 'active') out[h] = old[h] === undefined || old[h] === '' ? true : old[h];
      else if (h === 'status') out[h] = get('status') || 'want';
      else if (h === 'updatedAt') out[h] = get('updatedAt') || get('createdAt');
      else out[h] = get(h);
    });
    return newHeaders.map(h => out[h] === undefined ? '' : out[h]);
  });
  sh.clearContents();
  sh.getRange(1,1,1,newHeaders.length).setValues([newHeaders]);
  if (migrated.length) sh.getRange(2,1,migrated.length,newHeaders.length).setValues(migrated);
  sh.setFrozenRows(1);
}
function seedProgressFromLegacyLogs_() {
  const progressSheet = sheet_('ReadingProgress');
  if (progressSheet.getLastRow() > 1) return;
  const totals = {};
  rows_('ReadingLogs').forEach(log => {
    const key = String(log.userId) + '|' + String(log.bookId);
    totals[key] = (totals[key] || 0) + Number(log.wordsAdded || 0);
  });
  const books = rows_('Books');
  Object.keys(totals).forEach(key => {
    const parts = key.split('|'), userId = parts[0], bookId = parts[1];
    const words = totals[key], book = books.find(b => b.bookId === bookId);
    const status = book && Number(book.totalWords) > 0 && words >= Number(book.totalWords) ? 'finished' : words > 0 ? 'reading' : 'want';
    append_('ReadingProgress',{progressId:id_(),userId:userId,bookId:bookId,wordsRead:words,status:status,updatedAt:now_()});
  });
}

function doGet(e) {
  const p = (e && e.parameter) || {};
  if (p.view === 'bridge') {
    return HtmlService.createHtmlOutputFromFile('Bridge')
      .setTitle('BookNest connection')
      .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
  }
  const action = String(p.action || 'health');
  let result;
  try {
    if (action === 'health') {
      result = { ok:true, app:'BookNest', version:BN.VERSION, message:'BookNest API is online.' };
    } else if (action === 'leaderboard') {
      result = publicLeaderboard_(String(p.groupCode || ''), String(p.period || 'all'));
    } else {
      result = { ok:false, error:'Unsupported GET action. Use POST for account and personal data.' };
    }
  } catch (err) {
    result = { ok:false, error:err.message || 'Server error' };
  }
  const body = JSON.stringify(result);
  if (p.callback && /^[a-zA-Z_$][\w.$]*$/.test(p.callback)) {
    return ContentService.createTextOutput(p.callback + '(' + body + ');')
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService.createTextOutput(body).setMimeType(ContentService.MimeType.JSON);
}

function apiFromBridge(request, parentOrigin) {
  const origin = String(parentOrigin || '');
  if (BN.ALLOWED_ORIGINS.indexOf(origin) === -1) {
    return {ok:false,error:'This BookNest website is not authorised to use the backend.'};
  }
  try { return route_(request || {}); }
  catch (err) { return {ok:false,error:err.message || 'Server error'}; }
}

function doPost(e) {
  let result;
  try {
    const raw = e && e.postData && e.postData.contents ? e.postData.contents : '{}';
    const request = JSON.parse(raw);
    result = route_(request);
  } catch (err) {
    result = { ok:false, error:err.message || 'Invalid request' };
  }
  return ContentService.createTextOutput(JSON.stringify(result))
    .setMimeType(ContentService.MimeType.JSON);
}

function route_(r) {
  const action = String(r.action || '');
  switch (action) {
    case 'register': return register_(r);
    case 'login': return login_(r);
    case 'logout': return logout_(r);
    case 'createGroup': return createGroup_(r);
    case 'joinGroup': return joinGroup_(r);
    case 'myGroups': return myGroups_(r);
    case 'dashboard': return dashboard_(r);
    case 'addBook': return addBook_(r);
    case 'updateProgress': return updateProgress_(r);
    case 'myBooks': return myBooks_(r);
    case 'leaderboard': return privateLeaderboard_(r);
    case 'members': return members_(r);
    case 'setMemberRole': return setMemberRole_(r);
    case 'removeMember': return removeMember_(r);
    case 'adminBooks': return adminBooks_(r);
    case 'deleteBook': return deleteBook_(r);
    default: return { ok:false, error:'Unknown action: ' + action };
  }
}

function db_() {
  const id = PropertiesService.getScriptProperties().getProperty(BN.DB_PROPERTY);
  if (!id) throw new Error('Database not set up. Run setupBookNest() first.');
  return SpreadsheetApp.openById(id);
}

function sheet_(name) { return db_().getSheetByName(name); }

function rows_(name) {
  const sh = sheet_(name), values = sh.getDataRange().getValues();
  if (values.length < 2) return [];
  const headers = values[0];
  return values.slice(1).filter(row => row.some(v => v !== '')).map(row => {
    const o = {};
    headers.forEach((h,i) => o[h] = row[i] instanceof Date ? row[i].toISOString() : row[i]);
    return o;
  });
}

function append_(name, obj) {
  const sh = sheet_(name), headers = BN.SHEETS[name];
  sh.appendRow(headers.map(h => obj[h] === undefined ? '' : obj[h]));
}

function updateRow_(name, key, value, patch) {
  const sh = sheet_(name), values = sh.getDataRange().getValues(), headers = values[0];
  const keyCol = headers.indexOf(key);
  if (keyCol < 0) throw new Error('Unknown key');
  for (let i=1;i<values.length;i++) {
    if (String(values[i][keyCol]) === String(value)) {
      Object.keys(patch).forEach(k => {
        const col = headers.indexOf(k);
        if (col >= 0) sh.getRange(i+1,col+1).setValue(patch[k]);
      });
      return true;
    }
  }
  return false;
}

function deleteRows_(name, predicate) {
  const sh = sheet_(name), values = sh.getDataRange().getValues(), headers = values[0];
  const remove = [];
  for (let i=1;i<values.length;i++) {
    const o = {};
    headers.forEach((h,j)=>o[h]=values[i][j]);
    if (predicate(o)) remove.push(i+1);
  }
  remove.reverse().forEach(row=>sh.deleteRow(row));
  return remove.length;
}

function id_() { return Utilities.getUuid(); }
function now_() { return new Date().toISOString(); }
function clean_(v, max) { return String(v == null ? '' : v).trim().slice(0,max || 200); }
function hash_(password, salt) {
  const bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, salt + ':' + password, Utilities.Charset.UTF_8);
  return bytes.map(b => ('0' + ((b + 256) % 256).toString(16)).slice(-2)).join('');
}
function passwordValid_(p) { return typeof p === 'string' && p.length >= 6 && p.length <= 200; }
function session_(userId) {
  const token = id_() + id_().replace(/-/g,'');
  const created = new Date(), expires = new Date(created.getTime() + BN.TOKEN_HOURS*3600000);
  append_('Sessions',{token:token,userId:userId,expiresAt:expires.toISOString(),createdAt:created.toISOString()});
  return token;
}
function auth_(token) {
  if (!token) throw new Error('Please sign in again.');
  const s = rows_('Sessions').find(x => x.token === token);
  if (!s || new Date(s.expiresAt).getTime() < Date.now()) throw new Error('Your session has expired. Please sign in again.');
  const user = rows_('Users').find(x => x.userId === s.userId && String(x.active) !== 'false');
  if (!user) throw new Error('Account not found.');
  return user;
}
function member_(userId, groupId) {
  return rows_('Memberships').find(m => m.userId===userId && m.groupId===groupId && String(m.active)!=='false');
}
function groupByCode_(code) {
  return rows_('Groups').find(g => String(g.groupCode).toUpperCase()===String(code).trim().toUpperCase() && String(g.active)!=='false');
}
function requireAdmin_(userId, groupId) {
  const m = member_(userId,groupId);
  if (!m || m.role !== 'admin') throw new Error('Only a group admin can do that.');
  return m;
}
function publicUser_(u) { return {userId:u.userId,firstName:u.firstName}; }

function register_(r) {
  const firstName = clean_(r.firstName,40), password = String(r.password || '');
  if (firstName.length < 2) throw new Error('Enter a first name (at least 2 characters).');
  if (!passwordValid_(password)) throw new Error('Password must be between 6 and 200 characters.');
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    if (rows_('Users').some(u=>String(u.firstName).toLowerCase()===firstName.toLowerCase() && String(u.active)!=='false')) {
      throw new Error('That first name is already in use. Add a distinguishing initial or choose another name.');
    }
    const salt = id_();
    const user = {userId:id_(),firstName:firstName,passwordSalt:salt,passwordHash:hash_(password,salt),createdAt:now_(),active:true};
    let group = null;
    if (r.groupCode) {
      group = groupByCode_(r.groupCode);
      if (!group) throw new Error('That group code was not found.');
    }
    append_('Users',user);
    if (group) append_('Memberships',{membershipId:id_(),groupId:group.groupId,userId:user.userId,role:'member',joinedAt:now_(),active:true});
    return {ok:true,user:publicUser_(user),token:session_(user.userId),group:group?{groupId:group.groupId,groupName:group.groupName,groupCode:group.groupCode}:null};
  } finally { lock.releaseLock(); }
}

function login_(r) {
  const firstName = clean_(r.firstName,40), password = String(r.password || '');
  const user = rows_('Users').find(u=>String(u.firstName).toLowerCase()===firstName.toLowerCase() && String(u.active)!=='false');
  if (!user || hash_(password,user.passwordSalt)!==user.passwordHash) throw new Error('First name or password is incorrect.');
  return {ok:true,user:publicUser_(user),token:session_(user.userId)};
}
function logout_(r) {
  auth_(r.token);
  deleteRows_('Sessions',s=>s.token===r.token);
  return {ok:true};
}

function createGroup_(r) {
  const user=auth_(r.token), name=clean_(r.groupName,60);
  if (name.length<2) throw new Error('Enter a group name.');
  const lock=LockService.getScriptLock(); lock.waitLock(10000);
  try {
    let code;
    do { code=Math.random().toString(36).slice(2,8).toUpperCase(); } while (groupByCode_(code));
    const group={groupId:id_(),groupName:name,groupCode:code,adminUserId:user.userId,createdAt:now_(),active:true};
    append_('Groups',group);
    append_('Memberships',{membershipId:id_(),groupId:group.groupId,userId:user.userId,role:'admin',joinedAt:now_(),active:true});
    return {ok:true,group:group};
  } finally { lock.releaseLock(); }
}
function joinGroup_(r) {
  const user=auth_(r.token), group=groupByCode_(r.groupCode);
  if (!group) throw new Error('Group code not found.');
  if (member_(user.userId,group.groupId)) return {ok:true,group:group,message:'You are already in this group.'};
  append_('Memberships',{membershipId:id_(),groupId:group.groupId,userId:user.userId,role:'member',joinedAt:now_(),active:true});
  return {ok:true,group:group};
}
function myGroups_(r) {
  const user=auth_(r.token), memberships=rows_('Memberships').filter(m=>m.userId===user.userId && String(m.active)!=='false');
  const groups=rows_('Groups');
  return {ok:true,groups:memberships.map(m=>{const g=groups.find(x=>x.groupId===m.groupId);return g?{groupId:g.groupId,groupName:g.groupName,groupCode:g.groupCode,role:m.role}:null;}).filter(Boolean)};
}
function progressFor_(userId, bookId) {
  return rows_('ReadingProgress').find(p=>p.userId===userId && p.bookId===bookId) ||
    {userId:userId,bookId:bookId,wordsRead:0,status:'want',updatedAt:''};
}
function myBooks_(r) {
  const user=auth_(r.token), groupId=clean_(r.groupId,80);
  const memberships=rows_('Memberships').filter(m=>m.userId===user.userId && String(m.active)!=='false');
  const groupIds=memberships.map(m=>m.groupId);
  if (groupId && groupIds.indexOf(groupId)===-1) throw new Error('You are not a member of this group.');
  const books=rows_('Books').filter(b=>b.ownerUserId===user.userId || (b.groupId && groupIds.indexOf(b.groupId)!==-1));
  const filtered=books.filter(b=>groupId ? b.groupId===groupId : (!b.groupId && b.ownerUserId===user.userId));
  return {ok:true,books:filtered.map(b=>{
    const p=progressFor_(user.userId,b.bookId);
    return Object.assign({},b,{wordsRead:Number(p.wordsRead)||0,status:p.status||'want',percentage:Number(b.totalWords)>0?Math.min(100,Math.round((Number(p.wordsRead)||0)/Number(b.totalWords)*100)):0});
  })};
}
function addBook_(r) {
  const user=auth_(r.token), groupId=clean_(r.groupId,80);
  if (groupId && !member_(user.userId,groupId)) throw new Error('Join this group before adding a book to it.');
  const title=clean_(r.title,180), total=Math.max(0,Math.floor(Number(r.totalWords)||0));
  if (title.length<1) throw new Error('Enter a book title.');
  const book={bookId:id_(),ownerUserId:user.userId,groupId:groupId,title:title,author:clean_(r.author,120),isbn:clean_(r.isbn,30),totalWords:total,coverUrl:clean_(r.coverUrl,500),wordsRead:0,status:'want',createdAt:now_(),updatedAt:now_()};
  append_('Books',book);
  append_('ReadingProgress',{progressId:id_(),userId:user.userId,bookId:book.bookId,wordsRead:0,status:'want',updatedAt:now_()});
  return {ok:true,book:Object.assign({},book,{percentage:0})};
}
function updateProgress_(r) {
  const user=auth_(r.token), bookId=clean_(r.bookId,80), words=Math.floor(Number(r.wordsRead));
  if (!Number.isFinite(words) || words<0) throw new Error('Enter a valid words-read total.');
  const book=rows_('Books').find(b=>b.bookId===bookId);
  if (!book) throw new Error('Book not found.');
  if (book.groupId && !member_(user.userId,book.groupId)) throw new Error('You are not a member of this book group.');
  if (!book.groupId && book.ownerUserId!==user.userId) throw new Error('You cannot update this book.');
  if (Number(book.totalWords)>0 && words>Number(book.totalWords)) throw new Error('Words read cannot be greater than the book word count.');
  const lock=LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const previous=progressFor_(user.userId,bookId), old=Number(previous.wordsRead)||0, delta=words-old;
    if (delta<0) throw new Error('Your total words read cannot go backwards.');
    const finished=Number(book.totalWords)>0 && words>=Number(book.totalWords);
    const status=finished?'finished':words>0?'reading':'want';
    if (previous.progressId) updateRow_('ReadingProgress','progressId',previous.progressId,{wordsRead:words,status:status,updatedAt:now_()});
    else append_('ReadingProgress',{progressId:id_(),userId:user.userId,bookId:bookId,wordsRead:words,status:status,updatedAt:now_()});
    if (delta>0) append_('ReadingLogs',{logId:id_(),groupId:book.groupId,userId:user.userId,bookId:bookId,wordsAdded:delta,totalWordsAfter:words,loggedAt:now_()});
    return {ok:true,book:Object.assign({},book,{wordsRead:words,status:status}),wordsAdded:delta,percentage:Number(book.totalWords)>0?Math.min(100,Math.round(words/Number(book.totalWords)*100)):0};
  } finally { lock.releaseLock(); }
}
function dashboard_(r) {
  const user=auth_(r.token), groupId=clean_(r.groupId,80);
  const memberships=rows_('Memberships').filter(m=>m.userId===user.userId && String(m.active)!=='false');
  const groupIds=memberships.map(m=>m.groupId);
  if (groupId && groupIds.indexOf(groupId)===-1) throw new Error('You are not a member of this group.');
  const books=rows_('Books').filter(b=>b.ownerUserId===user.userId || (b.groupId && groupIds.indexOf(b.groupId)!==-1));
  const visible=books.filter(b=>groupId ? b.groupId===groupId : (!b.groupId && b.ownerUserId===user.userId));
  const progress=rows_('ReadingProgress').filter(p=>p.userId===user.userId);
  const logs=rows_('ReadingLogs').filter(l=>l.userId===user.userId && (groupId ? l.groupId===groupId : !l.groupId));
  const stats={books:visible.length,reading:0,finished:0,totalWordsRead:logs.reduce((n,l)=>n+Number(l.wordsAdded||0),0)};
  visible.forEach(b=>{const p=progress.find(x=>x.bookId===b.bookId);if(p&&p.status==='finished')stats.finished++;else if(p&&p.status==='reading')stats.reading++;});
  return {ok:true,stats:stats,books:visible.map(b=>{const p=progress.find(x=>x.bookId===b.bookId)||{};return Object.assign({},b,{wordsRead:Number(p.wordsRead)||0,status:p.status||'want'});})};
}
function leaderboardData_(groupId,period) {
  const members=rows_('Memberships').filter(m=>m.groupId===groupId && String(m.active)!=='false');
  const users=rows_('Users'), logs=rows_('ReadingLogs');
  const now=Date.now(), cutoff=period==='week'?now-7*86400000:period==='month'?now-30*86400000:0;
  return members.map(m=>{
    const u=users.find(x=>x.userId===m.userId);
    const total=logs.filter(l=>l.groupId===groupId && l.userId===m.userId && new Date(l.loggedAt).getTime()>=cutoff).reduce((n,l)=>n+Number(l.wordsAdded||0),0);
    return {userId:m.userId,firstName:u?u.firstName:'Member',role:m.role,wordsRead:total};
  }).sort((a,b)=>b.wordsRead-a.wordsRead);
}
function publicLeaderboard_(code,period) {
  const group=groupByCode_(code); if(!group) throw new Error('Group not found.');
  return {ok:true,group:{groupName:group.groupName},period:period,leaderboard:leaderboardData_(group.groupId,period)};
}
function privateLeaderboard_(r) {
  const user=auth_(r.token), groupId=clean_(r.groupId,80), period=['week','month','all'].includes(r.period)?r.period:'all';
  if (!member_(user.userId,groupId)) throw new Error('You are not a member of this group.');
  const g=rows_('Groups').find(x=>x.groupId===groupId);
  return {ok:true,groupName:g?g.groupName:'Group',period:period,leaderboard:leaderboardData_(groupId,period)};
}
function members_(r) {
  const user=auth_(r.token), groupId=clean_(r.groupId,80);
  if (!member_(user.userId,groupId)) throw new Error('You are not a member of this group.');
  const ms=rows_('Memberships').filter(m=>m.groupId===groupId && String(m.active)!=='false'), users=rows_('Users');
  return {ok:true,members:ms.map(m=>{const u=users.find(x=>x.userId===m.userId);return {userId:m.userId,firstName:u?u.firstName:'Member',role:m.role,joinedAt:m.joinedAt};})};
}
function setMemberRole_(r) {
  const user=auth_(r.token), groupId=clean_(r.groupId,80), target=clean_(r.userId,80), role=r.role==='admin'?'admin':'member';
  requireAdmin_(user.userId,groupId);
  const m=member_(target,groupId); if(!m) throw new Error('Member not found.');
  updateRow_('Memberships','membershipId',m.membershipId,{role:role});
  return {ok:true};
}
function removeMember_(r) {
  const user=auth_(r.token), groupId=clean_(r.groupId,80), target=clean_(r.userId,80);
  requireAdmin_(user.userId,groupId);
  const m=member_(target,groupId); if(!m) throw new Error('Member not found.');
  if (target===user.userId) throw new Error('You cannot remove yourself as the group admin.');
  updateRow_('Memberships','membershipId',m.membershipId,{active:false});
  return {ok:true};
}
function adminBooks_(r) {
  const user=auth_(r.token), groupId=clean_(r.groupId,80);
  requireAdmin_(user.userId,groupId);
  const users=rows_('Users');
  return {ok:true,books:rows_('Books').filter(b=>b.groupId===groupId).map(b=>{const u=users.find(x=>x.userId===b.ownerUserId);return Object.assign({},b,{ownerName:u?u.firstName:'Member'});})};
}
function deleteBook_(r) {
  const user=auth_(r.token), bookId=clean_(r.bookId,80);
  const book=rows_('Books').find(b=>b.bookId===bookId);
  if(!book) throw new Error('Book not found.');
  if(book.ownerUserId!==user.userId) {
    if(!book.groupId) throw new Error('You cannot delete this book.');
    requireAdmin_(user.userId,book.groupId);
  }
  deleteRows_('Books',b=>b.bookId===bookId);
  return {ok:true};
}

/** Run this to confirm the spreadsheet connection after setup. */
function testBookNest() {
  const ss=db_();
  return {ok:true,spreadsheet:ss.getName(),sheets:ss.getSheets().map(s=>s.getName())};
}
