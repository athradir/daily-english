'use strict';
/* Listening course. Uses the existing lessons and recorded monologues, not duplicate content. */
let listenEpoch=0,listenRunning=false,listenAudio=null,listenUtterance=null,listenPending=null,listenCurrent='',listenRound=0;
const listenTypes=[['monologue','Monologue'],['vocabulary','Vocabulary']];
const listenItems=()=>lessons.flatMap(l=>listenTypes.map(([kind,label])=>({id:l.id+':'+kind,l,kind,label})));
function ensureListeningState(){
 const valid=new Set(listenItems().map(x=>x.id));
 state.listeningSelection=Array.isArray(state.listeningSelection)?[...new Set(state.listeningSelection.filter(x=>valid.has(x)))]:[];
 const speed=Number(state.listeningSpeed);
 state.listeningSpeed=Number.isFinite(speed)&&speed>=.5&&speed<=1.5?speed:1;
 state.listeningRepeat=typeof state.listeningRepeat==='boolean'?state.listeningRepeat:true;
}
function listenSelected(){ensureListeningState();const keys=new Set(state.listeningSelection);return listenItems().filter(x=>keys.has(x.id))}
function listenInfo(msg=''){const el=document.getElementById('listenStatus');if(el)el.textContent=msg}
function listenUpdate(){
 const count=document.getElementById('listenCount');if(count)count.textContent=listenSelected().length+' / '+listenItems().length+' selected';
 const start=document.getElementById('listenStart'),stop=document.getElementById('listenStop');
 if(start)start.disabled=listenRunning||listenSelected().length===0;
 if(stop)stop.disabled=!listenRunning;
 for(const cb of document.querySelectorAll('[data-listen-check]')){cb.disabled=listenRunning;cb.closest('label')?.classList.toggle('playing',cb.value===listenCurrent&&listenRunning)}
 for(const btn of document.querySelectorAll('[data-listen-select]'))btn.disabled=listenRunning;
}
function renderListening(){
 ensureListeningState();
 const keys=new Set(state.listeningSelection);
 view.innerHTML='<div class="section-label">Audio study</div><h1>Listening</h1><div class="listen-player"><div class="listen-player-label">PLAYLIST</div><div id="listenStatus" class="listen-status" role="status" aria-live="polite">'+(listenRunning?'Playing…':'Ready to listen')+'</div><label class="listen-rate" for="listenSpeed">Playback speed <output id="listenSpeedValue">'+state.listeningSpeed.toFixed(2)+'×</output></label><input type="range" id="listenSpeed" min=".5" max="1.5" step=".05" value="'+state.listeningSpeed+'"><label class="listen-repeat"><input type="checkbox" id="listenRepeat" '+(state.listeningRepeat?'checked':'')+'> Repeat playlist</label><div class="actions listen-primary"><button class="primary" id="listenStart">▶ Play</button><button class="secondary" id="listenStop">■ Stop</button></div></div><div class="listen-select-title"><h2>Select tracks</h2><small id="listenCount"></small></div><div class="actions listen-tools"><button data-listen-select="all">All tracks</button><button data-listen-select="monologue">Text only</button><button data-listen-select="vocabulary">Words only</button><button data-listen-select="none">Clear</button></div><div class="listen-table">'+listenItems().map(x=>'<label class="listen-row"><input type="checkbox" data-listen-check value="'+escape(x.id)+'" '+(keys.has(x.id)?'checked':'')+'><span class="listen-no">'+escape(x.l.id)+'</span><span class="listen-item">'+x.label+'<small>'+(x.kind==='vocabulary'?x.l.vocabulary.length+' words · EN → JP → EN':escape(x.l.title))+'</small></span></label>').join('')+'</div><p class="muted">Vocabulary is read by your device in English, Japanese, then English. An installed Japanese voice is needed. Screen-lock playback depends on your device.</p>';
 listenUpdate();
}
function listenSetSelection(kind){ensureListeningState();if(listenRunning)return;state.listeningSelection=kind==='none'?[]:listenItems().filter(x=>kind==='all'||x.kind===kind).map(x=>x.id);save();renderListening()}
function listenCancel(silent=false){
 listenEpoch++;listenRunning=false;listenCurrent='';listenRound=0;
 if(listenAudio){listenAudio.pause();listenAudio.removeAttribute('src');listenAudio.load();listenAudio=null}
 if(listenUtterance&&'speechSynthesis'in window)speechSynthesis.cancel();
 listenUtterance=null;if(listenPending){const f=listenPending;listenPending=null;f(false)}
 if(!silent)listenInfo('Stopped');listenUpdate();
}
function listenDelay(ms){return new Promise(resolve=>setTimeout(resolve,ms))}
function listenSpeak(text,lang,token){
 return new Promise(resolve=>{
  if(!listenRunning||token!==listenEpoch||!('speechSynthesis'in window))return resolve(false);
  const u=new SpeechSynthesisUtterance(plain(text));u.lang=lang;u.rate=state.listeningSpeed;
  const voices=speechSynthesis.getVoices();
  const voice=lang==='ja-JP'?voices.find(v=>v.lang.toLowerCase()==='ja-jp'&&v.localService)||voices.find(v=>v.lang.toLowerCase().startsWith('ja')):voices.find(v=>v.voiceURI===state.voice&&v.lang.toLowerCase().startsWith('en'))||voices.find(v=>v.lang.toLowerCase()==='en-gb'&&v.localService)||voices.find(v=>v.lang.toLowerCase()==='en-gb');
  if(voice)u.voice=voice;
  listenUtterance=u;listenPending=resolve;
  const done=ok=>{if(token!==listenEpoch)return;listenUtterance=null;listenPending=null;resolve(ok)};
  u.onend=()=>done(true);u.onerror=()=>done(false);
  try{speechSynthesis.speak(u)}catch{done(false)}
 });
}
function listenPlayRecording(path,token){
 return new Promise(resolve=>{
  if(!listenRunning||token!==listenEpoch)return resolve(false);
  const a=listenAudio||new Audio();listenAudio=a;a.src=path;a.playbackRate=state.listeningSpeed;
  listenPending=resolve;
  const done=ok=>{if(token!==listenEpoch)return;listenPending=null;a.onended=null;a.onerror=null;resolve(ok)};
  a.onended=()=>done(true);a.onerror=()=>done(false);
  try{a.play().catch(()=>done(false))}catch{done(false)}
 });
}
async function listenPlayItem(item,token){
 const prefix=item.l.id+' · '+item.label;
 if(item.kind==='monologue'){
  listenInfo(prefix+' · Loop '+listenRound);
  if(recorded[item.l.id]||item.l.audio){
   // The supplied recording already has the corrected spoken number and title.
   return await listenPlayRecording(recorded[item.l.id]||item.l.audio,token);
  }
  return await listenSpeak(Number(item.l.id)+'. '+item.l.title+'. '+item.l.sentences.map(s=>plain(s.en)).join(' '),'en-GB',token);
 }
 for(let i=0;i<item.l.vocabulary.length;i++){
  const w=item.l.vocabulary[i];
  for(const [text,lang] of [[w.term,'en-GB'],[w.meaning,'ja-JP'],[w.term,'en-GB']]){
   if(!listenRunning||token!==listenEpoch)return false;
   listenInfo(prefix+' · '+(i+1)+' / '+item.l.vocabulary.length+' · '+(lang==='ja-JP'?'JP':'EN'));
   if(!await listenSpeak(text,lang,token))return false;
   if(!listenRunning||token!==listenEpoch)return false;
   await listenDelay(300);
  }
  await listenDelay(550);
 }
 return true;
}
async function listenStartPlaylist(){
 if(listenRunning)return;const queue=listenSelected();if(!queue.length)return;
 stopSpeech();listenRunning=true;listenRound=1;const token=++listenEpoch;listenUpdate();
 do{
  for(const item of queue){
   if(!listenRunning||token!==listenEpoch)return;
   listenCurrent=item.id;listenUpdate();
   const ok=await listenPlayItem(item,token);
   if(!listenRunning||token!==listenEpoch)return;
   if(!ok){listenCancel(true);listenInfo('Audio unavailable. Check the device voices and try again.');return}
   await listenDelay(650);
  }
  if(!listenRunning||token!==listenEpoch)return;
  if(!state.listeningRepeat)break;
  listenRound++;
 }while(true);
 listenCancel(true);listenInfo('Playlist complete');
}
document.addEventListener('click',e=>{
 if(e.target.closest('#listenStart')){listenStartPlaylist();return}
 if(e.target.closest('#listenStop')){listenCancel();return}
 const button=e.target.closest('[data-listen-select]');if(button)listenSetSelection(button.dataset.listenSelect);
});
document.addEventListener('change',e=>{
 if(e.target.matches('[data-listen-check]')){
  if(listenRunning)return;
  ensureListeningState();const keys=new Set(state.listeningSelection);e.target.checked?keys.add(e.target.value):keys.delete(e.target.value);state.listeningSelection=[...keys];save();listenUpdate();
 }else if(e.target.id==='listenRepeat'){state.listeningRepeat=e.target.checked;save()}
});
document.addEventListener('input',e=>{
 if(e.target.id==='listenSpeed'){
  state.listeningSpeed=Number(e.target.value);document.getElementById('listenSpeedValue').value=state.listeningSpeed.toFixed(2)+'×';if(listenAudio)listenAudio.playbackRate=state.listeningSpeed;save();
 }
});
