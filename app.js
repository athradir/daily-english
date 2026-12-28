'use strict';
const lessons=Array.isArray(window.LESSONS)?window.LESSONS:[], byId=new Map(lessons.map(l=>[l.id,l]));
const names=['Monologue','Translation','Vocabulary','Flashcards','Exercises'];
const storageKey='dailyEnglish';
const oldTerms=['pop into','pick up a few bits','bother to do','lug around','trolley','cling film','aisle','for the life of me','track down','flimsy','give way','pavement','make a point of doing'];
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const format=s=>escape(s).replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>');
const plain=s=>String(s??'').replace(/\*\*/g,'');
const norm=s=>String(s??'').toLowerCase().trim();
const cardKey=(id,term)=>id+'::'+norm(term);
let state={version:2,lessons:{},cards:{},activeId:lessons[0]?.id||'001',voice:'',speed:1};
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
if(!byId.has(state.activeId))state.activeId=lessons[0]?.id||'001';
const view=document.getElementById('view');
document.getElementById('date').textContent=new Intl.DateTimeFormat('en-GB',{weekday:'short',day:'numeric',month:'short'}).format(new Date()).replace(',','');
function save(){try{localStorage.setItem(storageKey,JSON.stringify(state))}catch{storageFailed=true}document.getElementById('storageWarning').hidden=!storageFailed}
function rec(id=state.activeId){return state.lessons[id]??=( {step:0,done:[],complete:false,flashIndex:0} )}
let page='Home', reviewPool=[], reviewIndex=0, flipped=false, translations=false;
let utterance=null,audio=null, speakToken=0;
const btn=(label,action,attrs='',klass='secondary')=>'<button class="'+klass+'" data-action="'+action+'" '+attrs+'>'+label+'</button>';
const audioBtns=(text,id,cls='')=>btn('▶ '+escape(text),'speak','data-speech="'+escape(id)+'"',cls||'secondary');
function stopSpeech(){speakToken++;if('speechSynthesis'in window)speechSynthesis.cancel();utterance=null;if(audio){audio.pause();audio=null;}feedback('')}
function feedback(msg){const f=document.getElementById('audioStatus');if(f)f.textContent=msg}
function go(p){stopSpeech();page=p;flipped=false;if(p==='Review'){reviewIndex=0;reviewPool=allCards('hard')}render();scrollTo(0,0)}
function openLesson(id,step){if(!byId.has(id))return;state.activeId=id;const r=rec();if(Number.isInteger(step))r.step=Math.min(4,Math.max(0,step));save();go('Study')}
function restart(id){if(!byId.has(id))return;state.lessons[id]={step:0,done:[],complete:false,flashIndex:0};openLesson(id,0)}
function setStep(n){const r=rec();r.step=Math.min(4,Math.max(0,n));flipped=false;translations=false;save();stopSpeech();render();scrollTo(0,0)}
function finish(){const r=rec();if(!r.done.includes(r.step))r.done.push(r.step);r.complete=r.done.length===5;save();if(r.step===4){go('LessonDone')}else setStep(r.step+1)}
function allCards(status){return lessons.flatMap(l=>l.vocabulary.map(w=>({l,w,key:cardKey(l.id,w.term)}))).filter(x=>!status||state.cards[x.key]===status)}
function stats(){const done=lessons.filter(l=>rec(l.id).complete).length;const sections=lessons.reduce((t,l)=>t+rec(l.id).done.length,0);return {done,sections}}
function nav(){document.getElementById('nav').innerHTML=['Home','Lessons','Review','Settings'].map(n=>btn(n,'go','data-page="'+n+'" aria-current="'+(page===n?'page':'false')+'"',page===n?'active':'')).join('')}
function render(){
 nav();if(!lessons.length){view.innerHTML='<h1>Daily English</h1><p>Lesson data could not be loaded. Please update the app files.</p>';return}
 if(page==='Home'||page==='Lessons')return renderHome();
 if(page==='Settings')return settings();
 if(page==='Review')return renderReview();
 if(page==='LessonDone')return renderDone();
 return renderStudy();
}
function renderHome(){
 const {done,sections}=stats(), l=byId.get(state.activeId),r=rec(), hard=allCards('hard').length, mastered=allCards('known').length;
 const next=lessons.find(x=>!rec(x.id).complete)||l;
 const panel='<div class="panel"><small>YOUR PROGRESS</small><h1>'+String(done).padStart(2,'0')+' / '+lessons.length+' lessons</h1><progress value="'+sections+'" max="'+(lessons.length*5)+'"></progress><p>'+sections+' of '+(lessons.length*5)+' sections completed</p><div class="stats"><small>'+mastered+' words learnt</small><small>'+hard+' words to review</small></div></div>';
 const lessonHeading='<small>CONTINUE LEARNING</small><h1>'+escape(l.id)+' — '+escape(l.title)+'</h1><p>British English · B2–C1</p>';
 const continueBtn=r.complete?btn('Study again →','restart','data-id="'+l.id+'"','primary'):btn('Continue lesson →','open','data-id="'+l.id+'"','primary');
 if(page==='Home'){view.innerHTML=panel+lessonHeading+continueBtn+'<div class="section-list">'+names.map((n,i)=>btn('<span class="num">0'+(i+1)+'</span> '+n+'<span class="status">'+(r.done.includes(i)?'✓':'→')+'</span>','open','data-id="'+l.id+'" data-step="'+i+'"','')).join('')+'</div><div class="actions">'+btn('All lessons','go','data-page="Lessons"')+btn('Review words ('+hard+')','go','data-page="Review"')+'</div>'+(r.complete&&next.id!==l.id?'<p>'+btn('Next lesson '+next.id+' →','open','data-id="'+next.id+'"','primary')+'</p>':'');return}
 view.innerHTML=panel+'<h1>All lessons</h1><p class="muted">Every lesson is available. Choose any lesson in any order.</p><ul class="lesson-list">'+lessons.map(l=>{const r=rec(l.id);return '<li>'+btn('<span class="number">'+escape(l.id)+'</span><span class="lesson-text">'+escape(l.title)+'</span><span class="status '+(r.complete?'done':'')+'">'+(r.complete?'✓ Complete':r.done.length?r.done.length+'/5':'Start →')+'</span>','open','data-id="'+escape(l.id)+'"','')+'</li>'}).join('')+'</ul>';
}
function renderStudy(){
 const l=byId.get(state.activeId),r=rec(),s=r.step;
 view.innerHTML='<small>LESSON '+escape(l.id)+' / 0'+(s+1)+'</small><h1>'+names[s]+'</h1><div class="panel"><div class="track" aria-label="Lesson sections">'+names.map((n,i)=>btn('<span class="sr-only">'+n+'</span>','step','data-step="'+i+'" aria-label="'+n+'"','dot '+(r.done.includes(i)?'done ':'')+(i===s?'current':''))).join('')+'</div><small>'+escape(l.title)+'</small></div><div id="content"></div><p id="audioStatus" class="feedback" aria-live="polite"></p>';
 const c=document.getElementById('content');
 if(s===0)c.innerHTML='<div class="item"><small>BRITISH ENGLISH AUDIO</small><p class="muted">Voice and speed can be changed in Settings.</p><div class="actions">'+audioBtns('Play','monologue')+btn('■ Stop','stop')+btn('Settings','go','data-page="Settings"')+'</div></div><p>'+l.sentences.map(x=>format(x.en)).join(' ')+'</p>';
 if(s===1)c.innerHTML='<div class="translation-tools">'+btn(translations?'Hide all translations':'Show all translations','translate')+btn('■ Stop','stop')+'</div>'+l.sentences.map((x,i)=>'<div class="item sentence"><p>'+format(x.en)+'</p>'+audioBtns('Listen','sentence:'+i)+'<details '+(translations?'open':'')+'><summary>日本語訳</summary><p class="jp">'+escape(x.ja)+'</p></details></div>').join('');
 if(s===2)c.innerHTML='<small>British pronunciation · OED-style text respelling (approximate)</small>'+l.vocabulary.map((w,i)=>'<div class="item">'+(w.eiken?'<span class="tag">EIKEN GRADE 1</span>':'')+'<div class="vocab-term"><h2>'+escape(w.term)+'</h2><span class="pos">'+escape(w.pos)+'</span></div><div class="pron">('+escape(w.pron)+')</div><div class="jp">'+escape(w.meaning)+'</div><div class="actions">'+audioBtns('Word','word:'+i)+audioBtns('Example','example:'+i)+btn('■ Stop','stop')+'</div><p>'+format(w.example)+'</p><p class="jp">'+escape(w.exampleJa)+'</p>'+(w.note?'<p class="note jp">'+escape(w.note)+'</p>':'')+'</div>').join('');
 if(s===3){renderFlash(c,false);return;}
 if(s===4)c.innerHTML=l.exercises.map((e,i)=>'<div class="item exercise"><small>'+String(i+1).padStart(2,'0')+'</small><p class="jp">'+escape(e.ja)+'</p><details><summary>Reveal answer</summary><p>'+format(e.en)+'</p>'+audioBtns('Listen','exercise:'+i)+'</details></div>').join('')+btn('■ Stop','stop');
 c.innerHTML+='<div class="study-foot">'+(s?btn('← Previous','step','data-step="'+(s-1)+'"'):'')+btn('Complete section →','finish','','primary')+'</div>';
}
function renderDone(){const l=byId.get(state.activeId),r=rec(),next=lessons[lessons.indexOf(l)+1];view.innerHTML='<div class="panel"><small>LESSON '+escape(l.id)+'</small><h1>'+(r.complete?'Lesson complete':'Section complete')+'</h1><p>'+escape(l.title)+'</p><p>'+r.done.length+' of 5 sections completed</p></div>'+(next?btn('Next lesson '+escape(next.id)+' →','open','data-id="'+next.id+'"','primary'):'')+'<p>'+btn('All lessons','go','data-page="Lessons"')+' '+btn('Study again','restart','data-id="'+l.id+'"')+'</p>';}
function renderReview(){const hard=allCards('hard').length,known=allCards('known').length;view.innerHTML='<h1>Review</h1><div class="panel"><div class="stats"><div><small>NEED PRACTICE</small><h2>'+hard+'</h2></div><div><small>LEARNT</small><h2>'+known+'</h2></div></div></div><div id="reviewContent"></div><p id="audioStatus" class="feedback" aria-live="polite"></p>';renderFlash(document.getElementById('reviewContent'),true);}
function renderFlash(target,review){
 const l=byId.get(state.activeId),r=rec();
 const pool=review?reviewPool:l.vocabulary.map(w=>({l,w,key:cardKey(l.id,w.term)})),i=review?reviewIndex:r.flashIndex;
 const item=pool[i];
 if(!item){target.innerHTML='<div class="empty"><h2>'+(pool.length?'Session complete':'No difficult words yet')+'</h2><p>'+ (review?'Practise vocabulary in a lesson, then return here.':'Your card ratings have been saved.')+'</p>'+ (review?btn('Back to lessons','go','data-page="Lessons"','primary'):btn('Complete section →','finish','','primary')+ '<p>'+btn('Practise again','flashReset')+'</p>')+'</div>';return}
 const {w}=item;
 target.innerHTML='<small>'+ (i+1)+' / '+pool.length+' · JAPANESE → ENGLISH'+(review?' · '+escape(item.l.id):'')+'</small><progress value="'+(i+1)+'" max="'+pool.length+'"></progress>'+btn(flipped?'<div><h2>'+escape(w.term)+'</h2><div class="pron">('+escape(w.pron)+')</div><p class="muted">Tap to hide</p></div>':'<div><h2 class="jp">'+escape(w.meaning)+'</h2><p class="muted">Tap to reveal</p></div>','flip','aria-label="'+(flipped?'Hide answer':'Reveal answer')+'"','card')+(flipped?'<div class="actions">'+audioBtns('Word','card')+btn('■ Stop','stop')+'</div><div class="actions"><button class="secondary" data-action="rate" data-ok="false">Try again later</button><button data-action="rate" data-ok="true">Got it</button></div>':btn('Reveal answer →','flip','','primary'))+(review?'':'<div class="study-foot">'+btn('← Previous','step','data-step="2"')+'</div>');
}
function currentCard(){const l=byId.get(state.activeId);if(page==='Review')return reviewPool[reviewIndex];const w=l.vocabulary[rec().flashIndex];return w?{l,w,key:cardKey(l.id,w.term)}:null}
function rate(ok){const item=currentCard();if(!item||!flipped)return;state.cards[item.key]=ok?'known':'hard';if(page==='Review')reviewIndex++;else rec().flashIndex++;flipped=false;stopSpeech();save();render()}
function settings(){view.innerHTML='<small>PERSONALISE</small><h1>Settings</h1><div class="setting"><label for="voice">British English voice</label><select id="voice"></select><p class="muted">English voices provided by your browser/device. British voices appear first. If no British voice is installed, the browser may choose a fallback.</p></div><div class="setting"><label for="speed">Reading speed <output id="speedValue">'+Number(state.speed).toFixed(2)+'×</output></label><input id="speed" type="range" min=".65" max="1.35" step=".05" value="'+state.speed+'"></div><div class="actions">'+audioBtns('Test voice','test')+btn('■ Stop','stop')+'</div><p id="audioStatus" class="feedback" aria-live="polite"></p><p class="muted">Your voice and speed are saved on this device. Offline speech requires a voice installed locally. Recorded audio can be added in a later version.</p><p class="muted jp">発音表記は英国英語を基準としたOED Simple Text Respell方式の近似表記です。OED辞書の公式項目そのものではありません。EIKEN GRADE 1 は英検1級相当の語彙を示し、個別の出題実績を保証するものではありません。</p><div class="item"><small>LEARNING RECORD</small><p>Progress and flashcard ratings are saved locally. Updating the app files does not delete them.</p></div><p>'+btn('Return to current lesson','open','data-id="'+escape(state.activeId)+'"','primary')+'</p>';populateVoices();}
function populateVoices(){const el=document.getElementById('voice');if(!el)return;const voices='speechSynthesis'in window?speechSynthesis.getVoices().filter(v=>v.lang.toLowerCase().startsWith('en')).sort((a,b)=>Number(b.lang.toLowerCase()==='en-gb')-Number(a.lang.toLowerCase()==='en-gb')||Number(b.localService)-Number(a.localService)):[];el.replaceChildren(new Option('Automatic (British preferred)',''),...voices.map(v=>new Option(v.name+' ('+v.lang+(v.localService?', offline-capable':'')+')',v.voiceURI)));if(state.voice&&!voices.find(v=>v.voiceURI===state.voice))el.add(new Option('Saved voice (currently unavailable)',state.voice));el.value=state.voice;}
function speak(text,mp3){stopSpeech();text=plain(text);if(!text)return;const token=speakToken;if(mp3){audio=new Audio(mp3);audio.play().catch(()=>{if(token===speakToken){audio=null;synth(text,token)}});return} synth(text,token)}
function synth(text,token){if(!('speechSynthesis'in window)){feedback('Speech is unavailable in this browser.');return}let voices=speechSynthesis.getVoices();let voice=voices.find(x=>x.voiceURI===state.voice)||voices.find(x=>x.lang.toLowerCase()==='en-gb'&&x.localService)||voices.find(x=>x.lang.toLowerCase()==='en-gb');let u=new SpeechSynthesisUtterance(text);u.lang='en-GB';if(voice){u.voice=voice;u.lang=voice.lang}u.rate=Number(state.speed)||1;utterance=u;u.onstart=()=>{if(token===speakToken)feedback('Playing…')};u.onend=()=>{if(token===speakToken){feedback('');utterance=null}};u.onerror=e=>{if(token===speakToken&&!['canceled','interrupted'].includes(e.error))feedback('Audio unavailable. Try a different voice in Settings.')};speechSynthesis.speak(u)}
function speakById(id){const l=byId.get(state.activeId),[kind,idx]=id.split(':'),i=Number(idx);if(kind==='test')return speak('Hello! This is a sample of your reading voice.');if(kind==='monologue')return speak(l.sentences.map(s=>s.en).join(' '),l.audio);if(kind==='sentence')return speak(l.sentences[i].en,l.sentences[i].audio);if(kind==='word')return speak(l.vocabulary[i].term,l.vocabulary[i].audio);if(kind==='example')return speak(l.vocabulary[i].example,l.vocabulary[i].exampleAudio);if(kind==='exercise')return speak(l.exercises[i].en,l.exercises[i].audio);if(kind==='card'){const item=currentCard();if(item)return speak(item.w.term,item.w.audio)}}
document.addEventListener('click',e=>{let b=e.target.closest('[data-action]');if(!b)return;const {action,id,page:p,step:n,speech,ok}=b.dataset;if(action==='go')go(p);else if(action==='open')openLesson(id,n===undefined?undefined:Number(n));else if(action==='restart')restart(id);else if(action==='step')setStep(Number(n));else if(action==='finish')finish();else if(action==='translate'){translations=!translations;renderStudy()}else if(action==='speak')speakById(speech);else if(action==='stop')stopSpeech();else if(action==='flip'){flipped=!flipped;render()}else if(action==='rate')rate(ok==='true');else if(action==='flashReset'){rec().flashIndex=0;flipped=false;save();render()}});
document.addEventListener('change',e=>{if(e.target.id==='voice'){state.voice=e.target.value;save()}});
document.addEventListener('input',e=>{if(e.target.id==='speed'){state.speed=Number(e.target.value);document.getElementById('speedValue').value=state.speed.toFixed(2)+'×';save()}});
if('speechSynthesis'in window)speechSynthesis.addEventListener('voiceschanged',populateVoices);
save();render();
if('serviceWorker'in navigator && location.protocol.startsWith('http')){let refreshing=false;let hadController=!!navigator.serviceWorker.controller;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(hadController&&!refreshing){refreshing=true;location.reload()}hadController=true});navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(r=>{if(r.active&&navigator.serviceWorker.controller)r.update().catch(()=>{})}).catch(()=>{});}
