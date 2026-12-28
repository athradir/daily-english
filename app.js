'use strict';
const lessons=Array.isArray(window.LESSONS)?window.LESSONS:[], byId=new Map(lessons.map(l=>[l.id,l]));
const recorded=window.RECORDED_MONOLOGUES||{};
const names=['Monologue','Translation','Vocabulary','Flashcards','Exercises'];
const storageKey='dailyEnglish';
const oldTerms=['pop into','pick up a few bits','bother to do','lug around','trolley','cling film','aisle','for the life of me','track down','flimsy','give way','pavement','make a point of doing'];
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const format=s=>escape(s).replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>');
const plain=s=>String(s??'').replace(/\*\*/g,'');
const norm=s=>String(s??'').toLowerCase().trim();
const cardKey=(id,term)=>id+'::'+norm(term);
const displayTerm=w=>w.displayTerm||w.term;
const displayPron=w=>w.displayPron||w.pron;
const displayMeaning=w=>w.displayMeaning||w.meaning;
const spokenTerm=w=>w.spokenEnglish||w.term;
let state={version:2,lessons:{},cards:{},activeId:lessons[0]?.id||'001',voice:'',speed:1,textSize:'standard'};
let storageFailed=false;
try{
 const old=JSON.parse(localStorage.getItem(storageKey)||'{}');
 if(old.version===2){state={...state,...old,lessons:old.lessons||{},cards:old.cards||{}}}
 else {
  state.voice=typeof old.voice==='string'?old.voice:'';
  state.speed=Number(old.speed)||1;
  const first=byId.get('001');
  if(first&&Array.isArray(old.done))state.lessons['001']={step:Math.min(4,Math.max(0,Number(old.step)||0)),done:[...new Set(old.done.filter(n=>Number.isInteger(n)&&n>=0&&n<5))],complete:!!old.complete,flashIndex:0};
  if(first&&Array.isArray(old.miss))old.miss.forEach(i=>{const w=first.vocabulary.find(x=>norm(x.term)===oldTerms[i]);if(w)state.cards[cardKey('001',w.term)]='hard'});
 }
}catch{storageFailed=true}
const sizeOptions=[['standard','Standard',20],['large','Large',24],['extra','Extra Large',28],['xxl','XX Large',32],['max','Maximum',36]];
if(!sizeOptions.some(x=>x[0]===state.textSize))state.textSize='standard';
function applyTextSize(){document.documentElement.dataset.textSize=state.textSize}
applyTextSize();
if(!byId.has(state.activeId))state.activeId=lessons[0]?.id||'001';
const view=document.getElementById('view');
document.getElementById('date').textContent=new Intl.DateTimeFormat('en-GB',{weekday:'short',day:'numeric',month:'short'}).format(new Date()).replace(',','');
function save(){try{localStorage.setItem(storageKey,JSON.stringify(state))}catch{storageFailed=true}document.getElementById('storageWarning').hidden=!storageFailed}
function rec(id=state.activeId){return state.lessons[id]??=( {step:0,done:[],complete:false,flashIndex:0} )}
let wordQuery='', wordFilter='all', wordLesson='all', wordReturn=null, previewLessonId=null;
let page='Home', reviewPool=[], reviewIndex=0, flipped=false, translations=false;
let utterance=null,audio=null, speakToken=0;
const btn=(label,action,attrs='',klass='secondary')=>'<button class="'+klass+'" data-action="'+action+'" '+attrs+'>'+label+'</button>';
const audioBtns=(text,id,cls='')=>btn('▶ '+escape(text),'speak','data-speech="'+escape(id)+'"',cls||'secondary');
function stopSpeech(){speakToken++;if('speechSynthesis'in window)speechSynthesis.cancel();utterance=null;if(audio){audio.pause();audio=null;}feedback('')}
function feedback(msg){const f=document.getElementById('audioStatus');if(f)f.textContent=msg}
function go(p){closeTargetPopup(false);stopSpeech();page=p;flipped=false;if(p==='Review'){reviewIndex=0;reviewPool=allCards('hard')}render();scrollTo(0,0)}
function openWordLesson(id){
 if(!byId.has(id))return;
 wordReturn={scroll:window.scrollY,open:[...document.querySelectorAll('.word-row[open]')].map(el=>el.dataset.key)};
 previewLessonId=id;go('WordLesson');
}
function backToWords(){
 const previous=wordReturn;wordReturn=null;previewLessonId=null;go('Words');
 if(previous){
  const opened=new Set(previous.open);
  document.querySelectorAll('.word-row').forEach(el=>{el.open=opened.has(el.dataset.key)});
  requestAnimationFrame(()=>scrollTo(0,previous.scroll));
 }
}
function openLesson(id,step){if(!byId.has(id))return;state.activeId=id;const r=rec();if(Number.isInteger(step))r.step=Math.min(4,Math.max(0,step));save();go('Study')}
function restart(id){if(!byId.has(id))return;state.lessons[id]={step:0,done:[],complete:false,flashIndex:0};openLesson(id,0)}
function setStep(n){const r=rec();r.step=Math.min(4,Math.max(0,n));flipped=false;translations=false;save();stopSpeech();render();scrollTo(0,0)}
function finish(){const r=rec();if(!r.done.includes(r.step))r.done.push(r.step);r.complete=r.done.length===5;save();if(r.step===4){go('LessonDone')}else setStep(r.step+1)}
function allCards(status){return lessons.flatMap(l=>l.vocabulary.map(w=>({l,w,key:cardKey(l.id,w.term)}))).filter(x=>!status||state.cards[x.key]===status)}
function stats(){const done=lessons.filter(l=>rec(l.id).complete).length;const sections=lessons.reduce((t,l)=>t+rec(l.id).done.length,0);return {done,sections}}
const navIcons={"Home": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z\"/></svg>", "Lessons": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><rect x=\"5\" y=\"3\" width=\"14\" height=\"18\" rx=\"1.5\"/><path d=\"M8 8h8M8 12h8M8 16h5\"/></svg>", "Review": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M20 10a8 8 0 1 0-1.9 6.8M20 4v6h-6\"/></svg>", "Settings": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M4 6h16M4 12h16M4 18h16\"/><circle cx=\"9\" cy=\"6\" r=\"2\" fill=\"currentColor\"/><circle cx=\"15\" cy=\"12\" r=\"2\" fill=\"currentColor\"/><circle cx=\"9\" cy=\"18\" r=\"2\" fill=\"currentColor\"/></svg>", "Words": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M4 4h6a3 3 0 0 1 3 3v14a4 4 0 0 0-3-1H4zM13 7a3 3 0 0 1 3-3h4v16h-4a4 4 0 0 0-3 1\"/></svg>"};
function nav(){document.getElementById('nav').innerHTML=['Home','Lessons','Words','Review','Settings'].map(n=>{const active=page===n||(n==='Words'&&page==='WordLesson')||(n==='Lessons'&&['Study','LessonDone'].includes(page))||(n==='Home'&&page==='Listening');return btn(navIcons[n]+'<span>'+n+'</span>','go','data-page="'+n+'" aria-current="'+(active?'page':'false')+'"',active?'active':'')}).join('')}
function render(){
 nav();view.dataset.page=page;document.querySelector('header .home').hidden=page==='Home';if(!lessons.length){view.innerHTML='<h1>Daily English</h1><p>Lesson data could not be loaded. Please update the app files.</p>';return}
 if(page==='Home'||page==='Lessons')return renderHome();
 if(page==='Settings')return settings();
 if(page==='Review')return renderReview();
 if(page==='Words')return renderWords();
 if(page==='WordLesson')return renderWordLesson();
 if(page==='Listening')return renderListening();
 if(page==='LessonDone')return renderDone();
 return renderStudy();
}
function renderHome(){
 const {done,sections}=stats(), l=byId.get(state.activeId),r=rec(), hard=allCards('hard').length, mastered=allCards('known').length;
 const next=lessons.find(x=>!rec(x.id).complete)||l;
 const digits=String(done).padStart(2,'0').split('').map(d=>'<span class="number-cell">'+d+'</span>').join('');
 const panel='<div class="section-label">Learning progress</div><div class="panel board"><div class="board-head"><span>Completed lessons</span><span>Total</span></div><div class="numbers" aria-label="'+done+' of '+lessons.length+' completed lessons">'+digits+'<span class="slash">/</span><span class="total">'+lessons.length+'</span></div><progress value="'+sections+'" max="'+(lessons.length*5)+'" aria-label="Sections completed"></progress><div class="board-progress">'+sections+' / '+(lessons.length*5)+' sections completed</div><div class="stats"><div><small>Words learnt</small><b class="green">'+mastered+'</b></div><div><small>To review</small><b class="red">'+hard+'</b></div></div></div>';
 const lessonHeading='<div class="section-label"><span>Continue learning</span><span>B2–C1</span></div><div class="lesson-sign"><span class="badge">'+escape(l.id)+'</span><h1>'+escape(l.title)+'</h1></div>';
 const continueBtn=r.complete?btn('Study again →','restart','data-id="'+l.id+'"','primary'):btn('Continue lesson →','open','data-id="'+l.id+'"','primary');
 if(page==='Home'){view.innerHTML=panel+'<div class="listen-entry"><div><small>AUDIO STUDY</small><h2>Listening</h2><p>Build a playlist and learn by ear.</p></div>'+btn('Open →','go','data-page="Listening"','primary')+'</div>'+lessonHeading+continueBtn+'<div class="section-list"><div class="section-table-head"><span>NO.</span><span>SECTION</span><span>STATUS</span></div>'+names.map((n,i)=>btn('<span class="num">0'+(i+1)+'</span><span>'+n+'</span><span class="status">'+(r.done.includes(i)?'DONE':i===r.step?'NEXT':'READY')+'</span>','open','data-id="'+l.id+'" data-step="'+i+'"',r.done.includes(i)?'done':i===r.step?'current':'')).join('')+'</div><div class="actions home-actions">'+btn('All lessons','go','data-page="Lessons"')+btn('All words ('+allCards().length+')','go','data-page="Words"')+btn('Review words ('+hard+')','go','data-page="Review"')+'</div>'+(r.complete&&next.id!==l.id?'<p>'+btn('Next lesson '+next.id+' →','open','data-id="'+next.id+'"','primary')+'</p>':'');return}
 view.innerHTML=panel+'<h1>All lessons</h1><p class="muted">Every lesson is available. Choose any lesson in any order.</p><ul class="lesson-list">'+lessons.map(l=>{const r=rec(l.id);return '<li>'+btn('<span class="number">'+escape(l.id)+'</span><span class="lesson-text">'+escape(l.title)+'</span><span class="status '+(r.complete?'done':'')+'">'+(r.complete?'✓ Complete':r.done.length?r.done.length+'/5':'Start →')+'</span>','open','data-id="'+escape(l.id)+'"','')+'</li>'}).join('')+'</ul>';
}
function formatMonologue(l){
 let j=0;
 return l.sentences.map(x=>escape(x.en).replace(/\*\*([^*]+)\*\*/g,(_,phrase)=>{
  const index=l.targetIndices?.[j]??j;j++;
  if(!l.vocabulary[index])return '<strong>'+phrase+'</strong>';
  return '<strong class="monologue-target" tabindex="0" role="button" aria-haspopup="dialog" data-action="target" data-id="'+escape(l.id)+'" data-index="'+index+'">'+phrase+'</strong>';
 })).join(' ');
}
function monologueArticle(l){
 return '<article class="article"><div class="article-meta"><span>'+(recorded[l.id]?'RECORDED BRITISH ENGLISH':'BRITISH ENGLISH')+'</span><span>B2–C1</span></div><h2>'+escape(l.title)+'</h2><div class="actions audio-controls">'+audioBtns('Play','monologue')+btn('■ Stop','stop')+btn(Number(state.speed).toFixed(2)+'×','go','data-page="Settings" aria-label="Change reading speed"','text-button')+'</div><p class="monologue">'+formatMonologue(l)+'</p></article>';
}
function renderWordLesson(){
 const l=byId.get(previewLessonId);
 if(!l)return backToWords();
 view.innerHTML='<div class="back-row">'+btn('‹ Back to Words','backWords','','text-button')+'<span>'+escape(l.id)+' / '+String(lessons.length).padStart(3,'0')+'</span></div><div class="section-sign"><span class="sign-index">01</span><div><small>LESSON '+escape(l.id)+'</small><h1>Monologue</h1></div></div><div id="content">'+monologueArticle(l)+'</div><p id="audioStatus" class="feedback" aria-live="polite"></p><p>'+btn('← Back to Words','backWords','','primary')+'</p>';
}
let targetDialog=null,targetOpener=null;
function closeTargetPopup(restore=true){
 if(!targetDialog)return;
 const dialog=targetDialog,opener=targetOpener;
 targetDialog=targetOpener=null;
 if(dialog.open)dialog.close();dialog.remove();
 if(restore&&opener?.isConnected)opener.focus({preventScroll:true});
}
function showTargetPopup(id,index,opener){
 const w=byId.get(id)?.vocabulary[index];if(!w)return;
 closeTargetPopup(false);
 const dialog=document.createElement('dialog');
 dialog.className='target-popup';dialog.setAttribute('aria-labelledby','targetWord');
 dialog.innerHTML='<div class="target-top"><h2 id="targetWord">'+escape(displayTerm(w))+'</h2><button class="target-close secondary" aria-label="Close" autofocus>×</button></div><div class="pron">('+escape(displayPron(w))+')</div><p class="jp">'+escape(displayMeaning(w))+'</p>';
 document.body.append(dialog);targetDialog=dialog;targetOpener=opener;
 dialog.querySelector('.target-close').addEventListener('click',()=>closeTargetPopup());
 dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeTargetPopup()}});
 dialog.addEventListener('cancel',e=>{e.preventDefault();closeTargetPopup()});
 dialog.showModal();
}
function renderStudy(){
 const l=byId.get(state.activeId),r=rec(),s=r.step;
 view.innerHTML='<div class="back-row">'+btn('‹  Lessons','go','data-page="Lessons"','text-button')+'<span>'+escape(l.id)+' / '+String(lessons.length).padStart(3,'0')+'</span></div><div class="section-sign"><span class="sign-index">0'+(s+1)+'</span><div><small>LESSON '+escape(l.id)+'</small><h1>'+names[s]+'</h1></div></div><div class="track" aria-label="Lesson sections">'+names.map((n,i)=>btn('0'+(i+1),'step','data-step="'+i+'" aria-label="'+n+'" aria-current="'+(i===s?'step':'false')+'"','dot '+(r.done.includes(i)?'done ':'')+(i===s?'current':''))).join('')+'</div>'+(s===0?'':'<div class="lesson-context">'+escape(l.title)+'</div>')+'<div id="content"></div><p id="audioStatus" class="feedback" aria-live="polite"></p>';
 const c=document.getElementById('content');
 if(s===0)c.innerHTML=monologueArticle(l);
 if(s===1)c.innerHTML='<div class="translation-tools">'+btn(translations?'Hide all translations':'Show all translations','translate')+btn('■ Stop','stop')+'</div>'+l.sentences.map((x,i)=>'<div class="item sentence"><p>'+format(x.en)+'</p>'+audioBtns('Listen','sentence:'+i)+'<details '+(translations?'open':'')+'><summary>日本語訳</summary><p class="jp">'+escape(x.ja)+'</p></details></div>').join('');
 if(s===2)c.innerHTML='<small>British pronunciation · OED-style text respelling (approximate)</small>'+l.vocabulary.map((w,i)=>'<div class="item">'+(w.eiken?'<span class="tag">EIKEN GRADE 1</span>':'')+'<div class="vocab-term"><h2>'+escape(displayTerm(w))+'</h2><span class="pos">'+escape(w.pos)+'</span></div><div class="pron">('+escape(displayPron(w))+')</div><div class="jp">'+escape(displayMeaning(w))+'</div><p>'+format(w.example)+'</p><p class="jp">'+escape(w.exampleJa)+'</p>'+(w.note?'<p class="note jp">'+escape(w.note)+'</p>':'')+'</div>').join('');
 if(s===3){renderFlash(c,false);return;}
 if(s===4)c.innerHTML=l.exercises.map((e,i)=>'<div class="item exercise"><small>'+String(i+1).padStart(2,'0')+'</small><p class="jp">'+escape(e.ja)+'</p><details><summary>Reveal answer</summary><p>'+format(e.en)+'</p>'+audioBtns('Listen','exercise:'+i)+'</details></div>').join('')+btn('■ Stop','stop');
 c.innerHTML+='<div class="study-foot">'+(s?btn('← Previous','step','data-step="'+(s-1)+'"'):'')+btn('Complete section →','finish','','primary')+'</div>';
}
function renderDone(){const l=byId.get(state.activeId),r=rec(),next=lessons[lessons.indexOf(l)+1];view.innerHTML='<div class="panel"><small>LESSON '+escape(l.id)+'</small><h1>'+(r.complete?'Lesson complete':'Section complete')+'</h1><p>'+escape(l.title)+'</p><p>'+r.done.length+' of 5 sections completed</p></div>'+(next?btn('Next lesson '+escape(next.id)+' →','open','data-id="'+next.id+'"','primary'):'')+'<p>'+btn('All lessons','go','data-page="Lessons"')+' '+btn('Study again','restart','data-id="'+l.id+'"')+'</p>';}
function renderWords(){
 view.innerHTML='<div class="section-label">Vocabulary directory</div><h1>All words <span class="word-total">'+allCards().length+'</span></h1><div class="word-controls"><label class="sr-only" for="wordSearch">Search words</label><input type="search" id="wordSearch" placeholder="Search English or Japanese" value="'+escape(wordQuery)+'"><div class="word-filters"><label>Status<select id="wordFilter"><option value="all">All words</option><option value="known">Learnt</option><option value="hard">To review</option><option value="new">Not studied</option><option value="eiken">EIKEN Grade 1</option></select></label><label>Lesson<select id="wordLesson"><option value="all">All lessons</option>'+lessons.map(l=>'<option value="'+l.id+'">'+l.id+' — '+escape(l.title)+'</option>').join('')+'</select></label></div></div><div class="word-count" id="wordCount" aria-live="polite"></div><div id="wordResults"></div><p id="audioStatus" class="feedback" aria-live="polite"></p>';
 document.getElementById('wordFilter').value=wordFilter;document.getElementById('wordLesson').value=wordLesson;renderWordResults();
}
function renderWordResults(){
 const q=norm(wordQuery), rows=allCards().filter(({l,w,key})=>{
 const status=state.cards[key]||'new';return (wordLesson==='all'||l.id===wordLesson)&&(wordFilter==='all'||(wordFilter==='eiken'?w.eiken:wordFilter===status))&&(!q||norm([w.term,displayTerm(w),spokenTerm(w),w.meaning,displayMeaning(w),w.example,displayPron(w)].join(' ')).includes(q))
 });
 document.getElementById('wordCount').textContent=rows.length+' / '+allCards().length+' words and expressions';
 document.getElementById('wordResults').innerHTML=rows.map(({l,w,key})=>{
 const n=l.vocabulary.indexOf(w),status=state.cards[key]||'new';
 return '<details class="word-row" data-key="'+escape(key)+'"><summary><div class="word-top"><span class="word-id">'+escape(l.id)+'</span><span class="word-status '+status+'">'+(status==='known'?'LEARNT':status==='hard'?'TO REVIEW':'NEW')+'</span><span class="word-expand">+</span></div><h2>'+escape(displayTerm(w))+'</h2><div class="pron">('+escape(displayPron(w))+')</div><div class="jp">'+escape(displayMeaning(w))+'</div></summary><div class="word-detail">'+(w.eiken?'<span class="tag">EIKEN GRADE 1</span>':'')+'<div class="actions">'+audioBtns('Word','directoryWord:'+l.id+':'+n)+audioBtns('Example','directoryExample:'+l.id+':'+n)+btn('■ Stop','stop')+'</div><p class="example">'+format(w.example)+'</p><p class="jp">'+escape(w.exampleJa)+'</p>'+(w.note?'<p class="note jp">'+escape(w.note)+'</p>':'')+btn('Open Monologue '+l.id,'wordLesson','data-id="'+l.id+'"')+'</div></details>';
 }).join('')||'<div class="panel">No matching words.</div>';
}
function renderReview(){const hard=allCards('hard').length,known=allCards('known').length;view.innerHTML='<h1>Review</h1><div class="panel"><div class="stats"><div><small>NEED PRACTICE</small><h2>'+hard+'</h2></div><div><small>LEARNT</small><h2>'+known+'</h2></div></div></div><div id="reviewContent"></div><p id="audioStatus" class="feedback" aria-live="polite"></p>';renderFlash(document.getElementById('reviewContent'),true);}
function lessonFlashPool(l,r=rec(l.id)){
 const all=l.vocabulary.map(w=>({l,w,key:cardKey(l.id,w.term)}));
 if(Array.isArray(r.flashRetryPool))return r.flashRetryPool.map(k=>all.find(x=>x.key===k)).filter(Boolean);
 return all;
}
function ensureFlashSession(l,r){
 const pool=lessonFlashPool(l,r);
 if(!Number.isInteger(r.flashIndex)||r.flashIndex<0)r.flashIndex=0;
 r.flashIndex=Math.min(pool.length,r.flashIndex);
 // Upgrade an older, partially finished round from its recorded ratings.
 if(!Array.isArray(r.flashMissed))r.flashMissed=pool.slice(0,r.flashIndex).filter(x=>state.cards[x.key]==='hard').map(x=>x.key);
 r.flashMissed=[...new Set(r.flashMissed)].filter(k=>pool.some(x=>x.key===k));
 return pool;
}
function resetFlash(retry=false){
 const l=byId.get(state.activeId),r=rec();ensureFlashSession(l,r);
 if(retry){if(!r.flashMissed.length)return;r.flashRetryPool=[...r.flashMissed]}
 else delete r.flashRetryPool;
 r.flashIndex=0;r.flashMissed=[];flipped=false;stopSpeech();save();render();scrollTo(0,0);
}
function renderFlash(target,review){
 const l=byId.get(state.activeId),r=rec();
 const pool=review?reviewPool:ensureFlashSession(l,r),i=review?reviewIndex:r.flashIndex;
 const item=pool[i];
 if(!item){
  if(review){target.innerHTML='<div class="empty"><h2>'+(pool.length?'Session complete':'No difficult words yet')+'</h2><p>Practise vocabulary in a lesson, then return here.</p>'+btn('Back to lessons','go','data-page="Lessons"','primary')+'</div>';return}
  const missed=r.flashMissed.length;
  target.innerHTML='<div class="empty"><h2>Session complete</h2><p>'+(missed?missed+' '+(missed===1?'word needs':'words need')+' another try.':'No missed words in this round.')+'</p>'+(missed?btn('Retry missed words ('+missed+') →','flashRetry','','primary'):'')+'<p>'+btn('Complete section →','finish','',missed?'secondary':'primary')+'</p><p>'+btn('Practise all words again','flashReset')+'</p></div>';
  return
 }
 const {w}=item;
 target.innerHTML='<small>'+ (i+1)+' / '+pool.length+' · JAPANESE → ENGLISH'+(review?' · '+escape(item.l.id):'')+'</small><progress value="'+(i+1)+'" max="'+pool.length+'"></progress>'+btn(flipped?'<div><h2>'+escape(displayTerm(w))+'</h2><div class="pron">('+escape(displayPron(w))+')</div><p class="muted">Tap to hide</p></div>':'<div><h2 class="jp">'+escape(displayMeaning(w))+'</h2><p class="muted">Tap to reveal</p></div>','flip','aria-label="'+(flipped?'Hide answer':'Reveal answer')+'"','card')+(flipped?'<div class="actions">'+audioBtns('Word','card')+btn('■ Stop','stop')+'</div><div class="actions"><button class="secondary" data-action="rate" data-ok="false">Try again later</button><button data-action="rate" data-ok="true">Got it</button></div>':btn('Reveal answer →','flip','','primary'))+(review?'':'<div class="study-foot">'+btn('← Previous','step','data-step="2"')+'</div>');
}
function currentCard(){
 const l=byId.get(state.activeId);if(page==='Review')return reviewPool[reviewIndex];const r=rec();return ensureFlashSession(l,r)[r.flashIndex];
}
function rate(ok){
 const item=currentCard();if(!item||!flipped)return;
 state.cards[item.key]=ok?'known':'hard';
 if(page==='Review')reviewIndex++;else{
  const r=rec();if(!ok&&!r.flashMissed.includes(item.key))r.flashMissed.push(item.key);
  r.flashIndex++;
 }
 flipped=false;stopSpeech();save();render()
}
function textSizeSetting(){return '<div class="setting size-setting"><label for="textSize">Text size</label><select id="textSize">'+sizeOptions.map(([id,name,px])=>'<option value="'+id+'" '+(state.textSize===id?'selected':'')+'>'+name+' — '+px+' px</option>').join('')+'</select><div class="size-preview"><small>PREVIEW</small><p class="monologue">I <strong>popped into</strong> the supermarket yesterday.</p><p class="pron">(pop IN-too)</p><p class="jp">昨日スーパーに立ち寄った。</p></div><p class="muted">Changes apply to lesson text, vocabulary, translations and exercises. Your selection is saved on this device.</p></div>'}
function settings(){view.innerHTML='<small>PERSONALISE</small><h1>Settings</h1>'+textSizeSetting()+'<div class="setting"><label for="voice">British English voice</label><select id="voice"></select><p class="muted">English voices provided by your browser/device. British voices appear first. If no British voice is installed, the browser may choose a fallback.</p></div><div class="setting"><label for="speed">Reading speed <output id="speedValue">'+Number(state.speed).toFixed(2)+'×</output></label><input id="speed" type="range" min=".65" max="1.35" step=".05" value="'+state.speed+'"></div><div class="actions">'+audioBtns('Test voice','test')+btn('■ Stop','stop')+'</div><p id="audioStatus" class="feedback" aria-live="polite"></p><p class="muted">Your voice and speed are saved on this device. Offline speech requires a voice installed locally. All 30 monologues and 30 bilingual Listening vocabulary tracks use included recordings. Individual word and sentence playback in other sections uses your device’s text-to-speech voice. Listening does not need an installed Japanese voice.</p><p class="muted jp">発音表記は英国英語を基準としたOED Simple Text Respell方式の近似表記です。OED辞書の公式項目そのものではありません。EIKEN GRADE 1 は英検1級相当の語彙を示し、個別の出題実績を保証するものではありません。</p><div class="item"><small>LEARNING RECORD</small><p>Progress and flashcard ratings are saved locally. Updating the app files does not delete them.</p></div><p>'+btn('Return to current lesson','open','data-id="'+escape(state.activeId)+'"','primary')+'</p>';populateVoices();}
function populateVoices(){const el=document.getElementById('voice');if(!el)return;const voices='speechSynthesis'in window?speechSynthesis.getVoices().filter(v=>v.lang.toLowerCase().startsWith('en')).sort((a,b)=>Number(b.lang.toLowerCase()==='en-gb')-Number(a.lang.toLowerCase()==='en-gb')||Number(b.localService)-Number(a.localService)):[];el.replaceChildren(new Option('Automatic (British preferred)',''),...voices.map(v=>new Option(v.name+' ('+v.lang+(v.localService?', offline-capable':'')+')',v.voiceURI)));if(state.voice&&!voices.find(v=>v.voiceURI===state.voice))el.add(new Option('Saved voice (currently unavailable)',state.voice));el.value=state.voice;}
function speak(text,mp3){if(typeof listenCancel==='function'&&listenRunning)listenCancel(true);stopSpeech();text=plain(text);if(!text)return;const token=speakToken;if(mp3){const clip=new Audio(mp3);audio=clip;clip.playbackRate=Number(state.speed)||1;clip.onplay=()=>{if(token===speakToken)feedback('Playing recorded audio…')};clip.onended=()=>{if(token===speakToken){feedback('');audio=null}};clip.play().catch(()=>{if(token===speakToken){audio=null;synth(text,token)}});return} synth(text,token)}
function synth(text,token){if(!('speechSynthesis'in window)){feedback('Speech is unavailable in this browser.');return}let voices=speechSynthesis.getVoices();let voice=voices.find(x=>x.voiceURI===state.voice)||voices.find(x=>x.lang.toLowerCase()==='en-gb'&&x.localService)||voices.find(x=>x.lang.toLowerCase()==='en-gb');let u=new SpeechSynthesisUtterance(text);u.lang='en-GB';if(voice){u.voice=voice;u.lang=voice.lang}u.rate=Number(state.speed)||1;utterance=u;u.onstart=()=>{if(token===speakToken)feedback('Playing…')};u.onend=()=>{if(token===speakToken){feedback('');utterance=null}};u.onerror=e=>{if(token===speakToken&&!['canceled','interrupted'].includes(e.error))feedback('Audio unavailable. Try a different voice in Settings.')};speechSynthesis.speak(u)}
function speakById(id){const l=byId.get(page==='WordLesson'?previewLessonId:state.activeId),[kind,idx]=id.split(':'),i=Number(idx);if(kind==='directoryWord'||kind==='directoryExample'){const [,lid,n]=id.split(':');const w=byId.get(lid)?.vocabulary[Number(n)];if(w)return kind==='directoryWord'?speak(spokenTerm(w),w.audio):speak(w.example,w.exampleAudio);return}if(kind==='test')return speak('Hello! This is a sample of your reading voice.');if(kind==='monologue')return speak(l.sentences.map(s=>s.en).join(' '),recorded[l.id]||l.audio);if(kind==='sentence')return speak(l.sentences[i].en,l.sentences[i].audio);if(kind==='word')return speak(spokenTerm(l.vocabulary[i]),l.vocabulary[i].audio);if(kind==='example')return speak(l.vocabulary[i].example,l.vocabulary[i].exampleAudio);if(kind==='exercise')return speak(l.exercises[i].en,l.exercises[i].audio);if(kind==='card'){const item=currentCard();if(item)return speak(spokenTerm(item.w),item.w.audio)}}
document.addEventListener('click',e=>{let b=e.target.closest('[data-action]');if(!b)return;const {action,id,page:p,step:n,speech,ok}=b.dataset;if(action==='go')go(p);else if(action==='open')openLesson(id,n===undefined?undefined:Number(n));else if(action==='restart')restart(id);else if(action==='step')setStep(Number(n));else if(action==='finish')finish();else if(action==='translate'){translations=!translations;renderStudy()}else if(action==='speak')speakById(speech);else if(action==='stop')stopSpeech();else if(action==='flip'){flipped=!flipped;render()}else if(action==='rate')rate(ok==='true');else if(action==='flashReset')resetFlash();else if(action==='flashRetry')resetFlash(true);else if(action==='wordLesson')openWordLesson(id);else if(action==='backWords')backToWords();else if(action==='target')showTargetPopup(id,Number(b.dataset.index),b)});
document.addEventListener('keydown',e=>{
 const target=e.target.closest('.monologue-target');
 if(target&&(e.key==='Enter'||e.key===' ')){e.preventDefault();target.click()}
});
document.addEventListener('change',e=>{if(e.target.id==='voice'){state.voice=e.target.value;save()}else if(e.target.id==='textSize'&&sizeOptions.some(x=>x[0]===e.target.value)){state.textSize=e.target.value;applyTextSize();save()}else if(e.target.id==='wordFilter'){wordFilter=e.target.value;renderWordResults()}else if(e.target.id==='wordLesson'){wordLesson=e.target.value;renderWordResults()}});
document.addEventListener('input',e=>{if(e.target.id==='wordSearch'){wordQuery=e.target.value;renderWordResults();return}if(e.target.id==='speed'){state.speed=Number(e.target.value);document.getElementById('speedValue').value=state.speed.toFixed(2)+'×';save()}});
if('speechSynthesis'in window)speechSynthesis.addEventListener('voiceschanged',populateVoices);
save();render();
if('serviceWorker'in navigator && location.protocol.startsWith('http')){let refreshing=false;let hadController=!!navigator.serviceWorker.controller;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(hadController&&!refreshing){refreshing=true;location.reload()}hadController=true});navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(r=>{if(r.active&&navigator.serviceWorker.controller)r.update().catch(()=>{})}).catch(()=>{});}
