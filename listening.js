'use strict';
/* Listening uses downloadable MP3s, not live speech synthesis. A single persistent
 * media element supports native playback, seeking, and system media controls. */
let listenEpoch=0,listenRunning=false,listenAudio=null,listenCurrent='',listenRound=0,listenQueue=[],listenIndex=0,
 listenStatus='Ready to listen',listenSeeking=false;
const listenTypes=[['monologue','Monologue'],['vocabulary','Vocabulary']];
const listenItems=()=>lessons.flatMap(l=>listenTypes.map(([kind,label])=>({id:l.id+':'+kind,l,kind,label,
 path:kind==='monologue'?(recorded[l.id]||l.audio):'./audio/vocabulary-'+l.id+'.mp3'})));
function ensureListeningState(){
 const valid=new Set(listenItems().map(x=>x.id));
 state.listeningSelection=Array.isArray(state.listeningSelection)?[...new Set(state.listeningSelection.filter(x=>valid.has(x)))]:[];
 const speed=Number(state.listeningSpeed);
 state.listeningSpeed=Number.isFinite(speed)&&speed>=.5&&speed<=1.5?speed:1;
 state.listeningRepeat=typeof state.listeningRepeat==='boolean'?state.listeningRepeat:true;
}
function listenSelected(){ensureListeningState();const keys=new Set(state.listeningSelection);return listenItems().filter(x=>keys.has(x.id))}
function listenInfo(msg=''){listenStatus=msg;const el=document.getElementById('listenStatus');if(el)el.textContent=msg}
function listenTime(sec){
 sec=Number.isFinite(sec)?Math.max(0,Math.floor(sec)):0;
 return Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0');
}
function listenHasDuration(){return listenRunning&&listenAudio&&Number.isFinite(listenAudio.duration)&&listenAudio.duration>0}
function listenUpdatePosition(){
 const range=document.getElementById('listenSeek'),elapsed=document.getElementById('listenElapsed'),total=document.getElementById('listenDuration');
 const ready=listenHasDuration();
 const current=ready?listenAudio.currentTime:0,duration=ready?listenAudio.duration:0;
 if(range){range.disabled=!ready;range.max=String(duration||1);if(!listenSeeking)range.value=String(current)}
 if(elapsed&&!listenSeeking)elapsed.textContent=listenTime(current);
 if(total)total.textContent=listenTime(duration);
 for(const button of document.querySelectorAll('[data-listen-skip]'))button.disabled=!ready;
 if(ready&&'mediaSession'in navigator&&typeof navigator.mediaSession.setPositionState==='function'){
  try{navigator.mediaSession.setPositionState({duration,position:Math.min(duration,Math.max(current,0)),playbackRate:listenAudio.playbackRate||1})}catch{}
 }
}
function listenUpdate(){
 const count=document.getElementById('listenCount');if(count)count.textContent=listenSelected().length+' / '+listenItems().length+' selected';
 const start=document.getElementById('listenStart'),stop=document.getElementById('listenStop');
 if(start){
  start.disabled=!listenRunning&&listenSelected().length===0;
  start.textContent=listenRunning&&listenAudio&&!listenAudio.paused?'Ⅱ Pause':listenRunning?'▶ Resume':'▶ Play';
 }
 if(stop)stop.disabled=!listenRunning;
 for(const cb of document.querySelectorAll('[data-listen-check]')){cb.disabled=listenRunning;cb.closest('label')?.classList.toggle('playing',cb.value===listenCurrent&&listenRunning)}
 for(const button of document.querySelectorAll('[data-listen-select]'))button.disabled=listenRunning;
 listenUpdatePosition();
}
function renderListening(){
 ensureListeningState();
 const keys=new Set(state.listeningSelection);
 view.innerHTML='<div class="section-label">Audio study</div><h1>Listening</h1><div class="listen-player"><div class="listen-player-label">PLAYLIST</div><div id="listenStatus" class="listen-status" role="status" aria-live="polite">'+escape(listenStatus)+'</div><div class="listen-scrubber"><label class="sr-only" for="listenSeek">Seek within current track</label><input type="range" id="listenSeek" min="0" max="1" step="0.05" value="0" disabled><div class="listen-times"><span id="listenElapsed">0:00</span><span id="listenDuration">0:00</span></div></div><div class="listen-skips"><button class="secondary" data-listen-skip="-10" aria-label="Rewind ten seconds">−10s</button><button class="secondary" data-listen-skip="-3" aria-label="Rewind three seconds">−3s</button><button class="secondary" data-listen-skip="3" aria-label="Skip forward three seconds">+3s</button><button class="secondary" data-listen-skip="10" aria-label="Skip forward ten seconds">+10s</button></div><label class="listen-rate" for="listenSpeed">Playback speed <output id="listenSpeedValue">'+state.listeningSpeed.toFixed(2)+'×</output></label><input type="range" id="listenSpeed" min=".5" max="1.5" step=".05" value="'+state.listeningSpeed+'"><label class="listen-repeat"><input type="checkbox" id="listenRepeat" '+(state.listeningRepeat?'checked':'')+'> Repeat playlist</label><div class="actions listen-primary"><button class="primary" id="listenStart">▶ Play</button><button class="secondary" id="listenStop">■ Stop</button></div></div><div class="listen-select-title"><h2>Select tracks</h2><small id="listenCount"></small></div><div class="actions listen-tools"><button data-listen-select="all">All tracks</button><button data-listen-select="monologue">Text only</button><button data-listen-select="vocabulary">Words only</button><button data-listen-select="none">Clear</button></div><div class="listen-table">'+listenItems().map(x=>'<label class="listen-row"><input type="checkbox" data-listen-check value="'+escape(x.id)+'" '+(keys.has(x.id)?'checked':'')+'><span class="listen-no">'+escape(x.l.id)+'</span><span class="listen-item">'+x.label+'<small>'+(x.kind==='vocabulary'?x.l.vocabulary.length+' words · EN → JP → EN':escape(x.l.title))+'</small></span></label>').join('')+'</div><p class="muted">All 60 tracks use recordings. After downloading the app files, listen offline without any installed voices. You can leave this screen while playing. Screen-lock playback and media controls depend on your browser and device.</p>';
 listenSeeking=false;listenUpdate();
}
function listenSetSelection(kind){ensureListeningState();if(listenRunning)return;state.listeningSelection=kind==='none'?[]:listenItems().filter(x=>kind==='all'||x.kind===kind).map(x=>x.id);save();renderListening()}
function listenPosition(value){
 if(!listenHasDuration())return;
 const t=Math.min(listenAudio.duration,Math.max(0,Number(value)));
 if(!Number.isFinite(t))return;
 try{listenAudio.currentTime=t}catch{}
 listenUpdatePosition();
}
function listenSkip(delta){if(listenHasDuration())listenPosition(listenAudio.currentTime+delta)}
function listenSetMediaState(status){
 if('mediaSession'in navigator)try{navigator.mediaSession.playbackState=status}catch{}
}
function listenSetMediaHandlers(){
 if(!('mediaSession'in navigator))return;
 const handlers={
  play:()=>listenResume(),
  pause:()=>listenPause(),
  stop:()=>listenCancel(),
  seekbackward:d=>listenSkip(-(d.seekOffset||10)),
  seekforward:d=>listenSkip(d.seekOffset||10),
  seekto:d=>listenPosition(d.seekTime),
  previoustrack:()=>listenPrevious(),
  nexttrack:()=>listenNext()
 };
 for(const [action,handler] of Object.entries(handlers))try{navigator.mediaSession.setActionHandler(action,handler)}catch{}
}
function listenClearMedia(){
 if(!('mediaSession'in navigator))return;
 for(const action of ['play','pause','stop','seekbackward','seekforward','seekto','previoustrack','nexttrack'])try{navigator.mediaSession.setActionHandler(action,null)}catch{}
 try{navigator.mediaSession.metadata=null;navigator.mediaSession.playbackState='none';navigator.mediaSession.setPositionState()}catch{}
}
function listenSetMetadata(item){
 if(!('mediaSession'in navigator)||typeof MediaMetadata==='undefined')return;
 try{navigator.mediaSession.metadata=new MediaMetadata({
  title:item.l.id+' · '+item.label,artist:'Daily English',album:item.l.title,
  artwork:[{src:new URL('./icon-a-192.png',location.href).href,sizes:'192x192',type:'image/png'},{src:new URL('./icon-a-512.png',location.href).href,sizes:'512x512',type:'image/png'}]
 })}catch{}
}
function listenTrackStatus(suffix=''){
 const item=listenQueue[listenIndex];if(!item)return;
 listenInfo(item.l.id+' · '+item.label+' · '+(listenIndex+1)+' / '+listenQueue.length+(state.listeningRepeat?' · Loop '+listenRound:'')+(suffix?' · '+suffix:''));
}
function listenGetAudio(){
 if(listenAudio)return listenAudio;
 const a=document.createElement('audio');a.id='listeningAudio';a.preload='metadata';a.hidden=true;
 document.body.append(a);listenAudio=a;
 for(const event of ['loadedmetadata','durationchange','timeupdate','seeked','ratechange'])a.addEventListener(event,listenUpdatePosition);
 a.addEventListener('playing',()=>{if(!listenRunning)return;listenTrackStatus();listenSetMediaState('playing');listenUpdate()});
 a.addEventListener('pause',()=>{if(!listenRunning||a.ended||!a.paused)return;listenTrackStatus('Paused');listenSetMediaState('paused');listenUpdate()});
 a.addEventListener('ended',()=>{if(listenRunning&&a.ended)listenNext()});
 a.addEventListener('error',()=>{if(listenRunning&&a.error){listenCancel(true);listenInfo('Audio unavailable. Reload the app online to download the recordings.')}});
 return a;
}
function listenCancel(silent=false){
 listenEpoch++;listenRunning=false;listenCurrent='';listenQueue=[];listenIndex=0;listenRound=0;listenSeeking=false;
 if(listenAudio){listenAudio.pause();listenAudio.removeAttribute('src');listenAudio.load()}
 listenClearMedia();listenInfo(silent?'Ready to listen':'Stopped');listenUpdate();
}
function listenResume(){
 if(!listenRunning){if(page==='Listening')listenStartPlaylist();return}
 const a=listenAudio;if(!a)return;
 const epoch=listenEpoch;a.playbackRate=state.listeningSpeed;
 a.play().catch(e=>{if(epoch!==listenEpoch||!listenRunning||e?.name==='AbortError')return;listenTrackStatus('Tap Play to resume');listenSetMediaState('paused');listenUpdate()});
 listenUpdate()
}
function listenPause(){if(!listenRunning||!listenAudio)return;listenAudio.pause();listenTrackStatus('Paused');listenSetMediaState('paused');listenUpdate()}
function listenLoad(index){
 if(!listenRunning||!listenQueue[index])return;
 const item=listenQueue[index],a=listenGetAudio();
 if(!item.path){listenCancel(true);listenInfo('This track has no recording.');return}
 listenEpoch++;listenIndex=index;listenCurrent=item.id;listenTrackStatus();
 a.src=item.path;a.playbackRate=state.listeningSpeed;listenSetMetadata(item);listenResume();listenUpdate();
}
function listenNext(){
 if(!listenRunning)return;
 const next=listenIndex+1;
 if(next<listenQueue.length){listenLoad(next);return}
 if(state.listeningRepeat){listenRound++;listenLoad(0);return}
 listenCancel(true);listenInfo('Playlist complete')
}
function listenPrevious(){
 if(!listenRunning)return;
 if(listenIndex===0||listenAudio.currentTime>3){listenPosition(0);return}
 listenLoad(listenIndex-1);
}
function listenStartPlaylist(){
 if(listenRunning){
  if(listenAudio&&!listenAudio.paused)listenPause();else listenResume();
  return;
 }
 const queue=listenSelected();if(!queue.length)return;
 stopSpeech();listenRunning=true;listenQueue=queue;listenRound=1;listenSetMediaHandlers();listenLoad(0);
}
document.addEventListener('click',e=>{
 if(e.target.closest('#listenStart')){listenStartPlaylist();return}
 if(e.target.closest('#listenStop')){listenCancel();return}
 const skip=e.target.closest('[data-listen-skip]');if(skip){listenSkip(Number(skip.dataset.listenSkip));return}
 const button=e.target.closest('[data-listen-select]');if(button)listenSetSelection(button.dataset.listenSelect);
});
document.addEventListener('change',e=>{
 if(e.target.matches('[data-listen-check]')){
  if(listenRunning)return;
  ensureListeningState();const keys=new Set(state.listeningSelection);e.target.checked?keys.add(e.target.value):keys.delete(e.target.value);state.listeningSelection=[...keys];save();listenUpdate();
 }else if(e.target.id==='listenRepeat'){state.listeningRepeat=e.target.checked;save();if(listenRunning)listenTrackStatus(listenAudio?.paused?'Paused':'')}
 else if(e.target.id==='listenSeek'){listenSeeking=false;listenPosition(e.target.value)}
});
document.addEventListener('input',e=>{
 if(e.target.id==='listenSpeed'){
  state.listeningSpeed=Number(e.target.value);document.getElementById('listenSpeedValue').value=state.listeningSpeed.toFixed(2)+'×';if(listenAudio)listenAudio.playbackRate=state.listeningSpeed;save();listenUpdatePosition();
 }else if(e.target.id==='listenSeek'&&listenHasDuration()){
  const t=Number(e.target.value);listenSeeking=true;
  document.getElementById('listenElapsed').textContent=listenTime(t);
  // Interaction previews the selected position; seeking also works with keyboard.
  try{listenAudio.currentTime=t}catch{}
 }
});
document.addEventListener('pointerup',()=>{if(listenSeeking){listenSeeking=false;listenUpdatePosition()}});
document.addEventListener('pointercancel',()=>{if(listenSeeking){listenSeeking=false;listenUpdatePosition()}});
