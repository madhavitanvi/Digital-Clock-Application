const $ = (id) => document.getElementById(id);
let is24Hour = false;
let stopwatchRunning = false, stopwatchStart = 0, stopwatchElapsed = 0, stopwatchFrame;
let timerRemaining = 300, timerRunning = false, timerEnd = 0, timerInterval;
let alarms = JSON.parse(localStorage.getItem('chronoAlarms') || '[]');
let firedAlarms = new Set();

function updateClock() {
  const now = new Date();
  let h = now.getHours();
  const ampm = h >= 12 ? 'PM' : 'AM';
  if (!is24Hour) h = h % 12 || 12;
  $('clock').textContent = `${String(h).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}:${String(now.getSeconds()).padStart(2,'0')}`;
  $('ampm').textContent = is24Hour ? '' : ampm;
  $('dateChip').textContent = now.toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric',year:'numeric'});
  $('fullDate').textContent = now.toLocaleDateString(undefined,{weekday:'long',day:'numeric',month:'long',year:'numeric'});
  $('greeting').textContent = `Good ${now.getHours()<12?'morning':now.getHours()<17?'afternoon':'evening'}`;
  checkAlarms(now);
}
$('formatBtn').addEventListener('click', () => {
  is24Hour = !is24Hour;
  $('formatBtn').textContent = is24Hour ? '12-hour format ↗' : '24-hour format ↗';
  updateClock();
});
setInterval(updateClock,1000); updateClock();

function showView(name) {
  document.querySelectorAll('.view').forEach(v=>v.classList.toggle('active',v.id===`view-${name}`));
  document.querySelectorAll('.nav-item').forEach(b=>b.classList.toggle('active',b.dataset.view===name));
  const labels={clock:'Dashboard',stopwatch:'Stopwatch',timer:'Countdown timer',alarms:'Alarms',world:'World clock'};
  $('pageTitle').textContent=labels[name];
}
document.querySelectorAll('[data-view]').forEach(b=>b.addEventListener('click',()=>showView(b.dataset.view)));
document.querySelectorAll('[data-go]').forEach(b=>b.addEventListener('click',()=>showView(b.dataset.go)));

$('themeToggle').addEventListener('click',()=>{
  document.body.classList.toggle('light');
  const light=document.body.classList.contains('light');
  $('themeIcon').textContent=light?'☀':'☾'; $('themeText').textContent=light?'Light mode':'Dark mode';
  localStorage.setItem('chronoTheme',light?'light':'dark');
});
if(localStorage.getItem('chronoTheme')==='light'){$('themeToggle').click();}

function formatStopwatch(ms){
  const cent=Math.floor(ms/10)%100, sec=Math.floor(ms/1000)%60, min=Math.floor(ms/60000)%60, hr=Math.floor(ms/3600000);
  return `${String(hr).padStart(2,'0')}:${String(min).padStart(2,'0')}:${String(sec).padStart(2,'0')}.${String(cent).padStart(2,'0')}`;
}
function drawStopwatch(){const now=performance.now();const elapsed=stopwatchElapsed+(stopwatchRunning?now-stopwatchStart:0);$('stopwatchDisplay').textContent=formatStopwatch(elapsed);if(stopwatchRunning)stopwatchFrame=requestAnimationFrame(drawStopwatch);}
$('swStart').addEventListener('click',()=>{
  if(stopwatchRunning){stopwatchElapsed+=performance.now()-stopwatchStart;stopwatchRunning=false;cancelAnimationFrame(stopwatchFrame);$('swStart').textContent='Resume';}
  else{stopwatchStart=performance.now();stopwatchRunning=true;$('swStart').textContent='Pause';drawStopwatch();}
  $('swLap').disabled=!stopwatchRunning;
});
$('swLap').addEventListener('click',()=>{
  const elapsed=stopwatchElapsed+performance.now()-stopwatchStart;
  const row=document.createElement('div');row.className='lap-row';
  const count=$('laps').querySelectorAll('.lap-row').length+1;
  row.innerHTML=`<span>Lap ${count}</span><strong>${formatStopwatch(elapsed)}</strong>`;
  if($('laps').querySelector('.empty-state'))$('laps').innerHTML='';
  $('laps').prepend(row);
});
$('swReset').addEventListener('click',()=>{stopwatchRunning=false;stopwatchElapsed=0;cancelAnimationFrame(stopwatchFrame);$('stopwatchDisplay').textContent='00:00:00.00';$('swStart').textContent='Start';$('swLap').disabled=true;$('laps').innerHTML='<p class="empty-state">Your lap times will appear here.</p>';});

function renderTimer(){const total=Math.max(0,Math.ceil(timerRemaining));const m=Math.floor(total/60),s=total%60;const h=Math.floor(m/60),mm=m%60;$('timerDisplay').textContent=h?`${String(h).padStart(2,'0')}:${String(mm).padStart(2,'0')}:${String(s).padStart(2,'0')}`:`${String(mm).padStart(2,'0')}:${String(s).padStart(2,'0')}`;}
function readTimerInputs(){const h=Math.max(0,Number($('timerHours').value)||0),m=Math.min(59,Math.max(0,Number($('timerMinutes').value)||0)),s=Math.min(59,Math.max(0,Number($('timerSeconds').value)||0));return h*3600+m*60+s;}
$('timerStart').addEventListener('click',()=>{
  if(timerRunning){timerRemaining=Math.max(0,(timerEnd-Date.now())/1000);timerRunning=false;clearInterval(timerInterval);$('timerStart').textContent='Resume';$('timerStatus').textContent='Timer paused.';renderTimer();return;}
  if(timerRemaining<=0)timerRemaining=readTimerInputs();
  if(timerRemaining<=0){toast('Enter a duration greater than zero.');return;}
  timerEnd=Date.now()+timerRemaining*1000;timerRunning=true;$('timerStart').textContent='Pause';$('timerStatus').textContent='Countdown in progress…';
  clearInterval(timerInterval);timerInterval=setInterval(()=>{
    timerRemaining=Math.max(0,(timerEnd-Date.now())/1000);renderTimer();
    if(timerRemaining<=0){clearInterval(timerInterval);timerRunning=false;$('timerStart').textContent='Start timer';$('timerStatus').textContent='Time is up!';beep();toast('Countdown complete!');}
  },200);
});
$('timerReset').addEventListener('click',()=>{clearInterval(timerInterval);timerRunning=false;timerRemaining=readTimerInputs();renderTimer();$('timerStart').textContent='Start timer';$('timerStatus').textContent='Timer reset.';});
[$('timerHours'),$('timerMinutes'),$('timerSeconds')].forEach(el=>el.addEventListener('change',()=>{if(!timerRunning){timerRemaining=readTimerInputs();renderTimer();}}));
renderTimer();

function saveAlarms(){localStorage.setItem('chronoAlarms',JSON.stringify(alarms));renderAlarms();}
function renderAlarms(){
  const box=$('alarmList');box.innerHTML='';
  if(!alarms.length){box.innerHTML='<p class="empty-state">No alarms yet. Add one above.</p>';return;}
  alarms.forEach(a=>{
    const row=document.createElement('div');row.className='alarm-row';
    const info=document.createElement('div');info.innerHTML=`<strong>${escapeHtml(a.label||'Alarm')}</strong><div class="muted">${a.time}</div>`;
    const right=document.createElement('div');right.style.display='flex';right.style.alignItems='center';right.style.gap='14px';
    const toggle=document.createElement('input');toggle.type='checkbox';toggle.checked=a.enabled;toggle.setAttribute('aria-label',`Enable ${a.label||'alarm'}`);toggle.addEventListener('change',()=>{a.enabled=toggle.checked;saveAlarms();});
    const del=document.createElement('button');del.className='delete-alarm';del.textContent='×';del.setAttribute('aria-label','Delete alarm');del.addEventListener('click',()=>{alarms=alarms.filter(x=>x.id!==a.id);saveAlarms();});
    right.append(toggle,del);row.append(info,right);box.append(row);
  });
}
$('alarmForm').addEventListener('submit',e=>{
  e.preventDefault();const time=$('alarmTime').value;if(!time)return;
  alarms.push({id:Date.now(),time,label:$('alarmLabel').value.trim()||'Alarm',enabled:true});saveAlarms();$('alarmLabel').value='';toast('Alarm added.');
});
function checkAlarms(now){
  const key=`${now.toDateString()}-${now.getHours()}:${now.getMinutes()}`;
  alarms.forEach(a=>{if(a.enabled&&a.time===`${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`&&!firedAlarms.has(`${a.id}-${key}`)){
    firedAlarms.add(`${a.id}-${key}`);beep();toast(`Alarm: ${a.label}`);
    if('Notification'in window&&Notification.permission==='granted')new Notification('Chrono alarm',{body:a.label});
  }});
}
renderAlarms();
if('Notification'in window&&Notification.permission==='default'){
  // Permission is requested only after the user interacts with the alarm form.
  $('alarmForm').addEventListener('change',()=>Notification.requestPermission(),{once:true});
}
const cities=[['New York','America/New_York'],['London','Europe/London'],['Paris','Europe/Paris'],['Dubai','Asia/Dubai'],['Mumbai','Asia/Kolkata'],['Tokyo','Asia/Tokyo'],['Singapore','Asia/Singapore'],['Sydney','Australia/Sydney'],['Los Angeles','America/Los_Angeles']];
function renderWorld(){
  $('worldGrid').innerHTML='';
  cities.forEach(([city,zone])=>{
    const now=new Date();const time=new Intl.DateTimeFormat(undefined,{timeZone:zone,hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false}).format(now);
    const date=new Intl.DateTimeFormat(undefined,{timeZone:zone,weekday:'short',day:'numeric',month:'short'}).format(now);
    const card=document.createElement('article');card.className='world-card';card.innerHTML=`<p>${city.toUpperCase()}</p><strong>${time}</strong><small>${date} · ${zone.replace('_',' ')}</small>`;$('worldGrid').append(card);
  });
}
renderWorld();setInterval(renderWorld,1000);
function beep(){
  try{const Ctx=window.AudioContext||window.webkitAudioContext;const ctx=new Ctx();const osc=ctx.createOscillator(),gain=ctx.createGain();osc.connect(gain);gain.connect(ctx.destination);osc.frequency.value=880;gain.gain.setValueAtTime(.18,ctx.currentTime);gain.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+1.1);osc.start();osc.stop(ctx.currentTime+1.1);osc.onended=()=>ctx.close();}catch(e){}
}
let toastTimeout;function toast(message){const el=$('toast');el.textContent=message;el.classList.add('show');clearTimeout(toastTimeout);toastTimeout=setTimeout(()=>el.classList.remove('show'),2600);}
function escapeHtml(value){return value.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
