const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const avatars=['captain','navigator','shipwright','old-captain','explorer'];
const games=[
 {title:'Verb Snake',icon:'🐍',tag:'Irregular Verbs',image:'assets/verb-snake-v2.png',desc:'Collect the correct past forms and grow your sea serpent.'},
 {title:'Pirate Runner',icon:'🏃',tag:'Past Simple Forms',image:'assets/pirate-runner-v2.png',desc:'Jump, collect coins, and answer grammar challenges.'},
 {title:'Treasure Tic-Tac-Toe',icon:'⚓',tag:'Final Challenge',image:'assets/tic-tac-toe-v2.png',desc:'Beat the computer and unlock the last map fragment.'}
];
const verbs=[['go','went'],['see','saw'],['take','took'],['come','came'],['find','found'],['get','got'],['give','gave'],['make','made'],['write','wrote'],['buy','bought'],['think','thought'],['bring','brought'],['speak','spoke'],['run','ran'],['eat','ate']];
const irregularVerbs=[
 {v1:'go',v2:'went'},
 {v1:'take',v2:'took'},
 {v1:'see',v2:'saw'},
 {v1:'find',v2:'found'},
 {v1:'give',v2:'gave'},
 {v1:'come',v2:'came'},
 {v1:'get',v2:'got'},
 {v1:'make',v2:'made'},
 {v1:'write',v2:'wrote'},
 {v1:'eat',v2:'ate'}
];
function createVerbSnakeAnswers(currentVerb){
 const distractors=irregularVerbs.filter(v=>v.v1!==currentVerb.v1).map(v=>v.v2);
 for(let i=distractors.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[distractors[i],distractors[j]]=[distractors[j],distractors[i]]}
 const answers=[{word:currentVerb.v2,correct:true},...distractors.slice(0,3).map(word=>({word,correct:false}))];
 for(let i=answers.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[answers[i],answers[j]]=[answers[j],answers[i]]}
 if(answers.length!==4||answers.some(a=>!a.word)||answers.filter(a=>a.correct).length!==1||!answers.some(a=>a.word===currentVerb.v2&&a.correct))console.error('Invalid Verb Snake answers',answers);
 return answers;
}
const defaults={name:'',avatar:avatars[0],fragments:[false,false,false],highScores:[0,0,0],sound:true,finalSeen:false,dataVersion:2};
const storedState=JSON.parse(localStorage.getItem('secretTreasureMap')||'{}');let state={...defaults,...storedState};
const playerProfiles=JSON.parse(localStorage.getItem('secretTreasureProfiles')||'{}');
if(!Array.isArray(state.fragments))state.fragments=[false,false,false];
if(!avatars.includes(state.avatar))state.avatar=avatars[0];
if(storedState.dataVersion!==2){state={...state,fragments:[false,false,false],highScores:[0,0,0],finalSeen:false,dataVersion:2};localStorage.setItem('secretTreasureMap',JSON.stringify(state))}
let selectedAvatar=state.avatar,currentCleanup=null,audioCtx=null,musicTrack=null;
function playerKey(name){return name.trim().toLocaleLowerCase()}
function save(){localStorage.setItem('secretTreasureMap',JSON.stringify(state));if(state.name){playerProfiles[playerKey(state.name)]={...state,fragments:[...state.fragments],highScores:[...state.highScores]};localStorage.setItem('secretTreasureProfiles',JSON.stringify(playerProfiles))}}
function freshPlayer(name,avatar=selectedAvatar){return{...defaults,name,avatar,fragments:[false,false,false],highScores:[0,0,0],sound:state.sound,finalSeen:false}}
function renderHome(){
 $('#playerAvatar').textContent='';$('#playerAvatar').className=`portrait portrait-${avatars.indexOf(state.avatar)}`;$('#playerLabel').textContent=state.name||'Profile';
 $('#gameCards').innerHTML=games.map((g,i)=>`<article class="game-card game-card-${i+1}"><div class="card-art" style="background-image:url('${g.image}')"><span class="skill-tag">${g.tag}</span>${state.fragments[i]?'<span class="done-ribbon">✓ FRAGMENT FOUND</span>':''}</div><div class="card-info"><h2>${g.title}</h2><p>${g.desc}</p><button class="play-btn" data-game="${i}">Play</button></div></article>`).join('');
 $$('.play-btn').forEach(b=>b.onclick=()=>openGame(+b.dataset.game));
 $$('.map-piece').forEach((p,i)=>p.classList.toggle('found',state.fragments[i]));
 $('#coinTotal').textContent=state.highScores.reduce((a,b)=>a+(b||0),0);
 const n=state.fragments.filter(Boolean).length;$('#progressCopy').textContent=`${n} of 3 map fragments found`;
 $('.map-trail').classList.toggle('treasure-ready',n===3);
 updateSoundButtons();
}
function showProfile(force=false){selectedAvatar=state.avatar;$('#nameInput').value=force?'':state.name;$('#avatars').innerHTML=avatars.map((a,i)=>`<button type="button" aria-label="Choose ${a}" style="--avatar-pos:${i*25}%" class="avatar ${a===selectedAvatar?'selected':''}" data-avatar="${a}"></button>`).join('');$$('.avatar').forEach(b=>b.onclick=()=>{selectedAvatar=b.dataset.avatar;$$('.avatar').forEach(x=>x.classList.toggle('selected',x===b))});$('#profileDialog').showModal();$('#nameInput').focus()}
$('#profileForm').onsubmit=e=>{e.preventDefault();const name=$('#nameInput').value.trim();if(!name)return;const existing=playerProfiles[playerKey(name)];state=existing?{...defaults,...existing,name,fragments:[...existing.fragments],highScores:[...existing.highScores],avatar:selectedAvatar}:{...freshPlayer(name,selectedAvatar)};save();$('#profileDialog').close();renderHome();startMusic();sfx('correct');toast(existing?`Welcome back, Captain ${state.name}!`:`Welcome aboard, Captain ${state.name}!`)};
$('#profileBtn').onclick=()=>showProfile();
function spotlight(target){target.classList.remove('nav-spotlight');void target.offsetWidth;target.classList.add('nav-spotlight');target.scrollIntoView({behavior:'smooth',block:'center'});setTimeout(()=>target.classList.remove('nav-spotlight'),1100)}
$('#gamesNav').onclick=()=>spotlight($('#gameCards'));$('#progressNav').onclick=()=>spotlight($('#progress'));$('#howNav').onclick=()=>$('#howDialog').showModal();$('#howClose').onclick=()=>$('#howDialog').close();$('#howStart').onclick=()=>{$('#howDialog').close();spotlight($('#gameCards'))};
function updateSoundButtons(){[$('#soundBtn'),$('#gameSoundBtn')].forEach(b=>b.textContent=state.sound?'🔊':'🔇')}
function toggleSound(){state.sound=!state.sound;save();updateSoundButtons();state.sound?startMusic():stopMusic()}
$('#soundBtn').onclick=toggleSound;$('#gameSoundBtn').onclick=toggleSound;
function audio(){if(!audioCtx)audioCtx=new (window.AudioContext||window.webkitAudioContext)();if(audioCtx.state==='suspended')audioCtx.resume();return audioCtx}
function tone(freq,dur=.1,type='square',vol=.035,delay=0){if(!state.sound)return;const c=audio(),o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.value=freq;g.gain.setValueAtTime(vol,c.currentTime+delay);g.gain.exponentialRampToValueAtTime(.001,c.currentTime+delay+dur);o.connect(g).connect(c.destination);o.start(c.currentTime+delay);o.stop(c.currentTime+delay+dur)}
function sfx(name){const sounds={coin:[[880,.08],[1320,.12]],jump:[[240,.08],[420,.13]],fall:[[240,.12],[180,.16],[110,.24]],checkpoint:[[392,.1],[587,.14],[784,.22]],correct:[[523,.1],[659,.1],[784,.18]],wrong:[[180,.16],[120,.22]],map:[[392,.15],[523,.15],[659,.15],[1046,.35]],chest:[[130,.2],[196,.2],[262,.3]],victory:[[523,.12],[659,.12],[784,.12],[1046,.4]]};(sounds[name]||[]).forEach((x,i)=>tone(x[0],x[1],'square',.045,i*.09))}
function startMusic(){if(!state.sound)return;if(!musicTrack){musicTrack=new Audio('assets/Sunken Map.mp3');musicTrack.loop=true;musicTrack.volume=.28}musicTrack.play().catch(()=>{})}
function stopMusic(){if(musicTrack)musicTrack.pause()}
document.addEventListener('pointerdown',()=>{if(state.sound&&state.name)startMusic()},{once:true});
function toast(msg){const t=$('#toast');t.textContent=msg;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),2200)}
function setStats(html){$('#gameStats').innerHTML=html}
function openGame(i){if(currentCleanup)currentCleanup();$('#homeScreen').hidden=true;$('#gameScreen').hidden=false;$('#gameScreen').classList.toggle('runner-active',i===1);$('#gameTitle').textContent=games[i].title;$('#gameIcon').textContent=games[i].icon;requestAnimationFrame(()=>$('#gameScreen').classList.add('entered'));({0:startSnakeV2,1:startRunner,2:startTtt})[i]()}
function closeGame(){if(currentCleanup)currentCleanup();currentCleanup=null;$('#gameScreen').classList.remove('entered','runner-active');setTimeout(()=>{$('#gameScreen').hidden=true;$('#homeScreen').hidden=false;$('#gameStage').innerHTML='';renderHome()},220)}
$('#backBtn').onclick=closeGame;
function overlay(title,text,button,onStart,extra=''){$('#gameStage').insertAdjacentHTML('beforeend',`<div class="game-overlay"><div class="mission-card"><p class="kicker">Captain's mission</p><h2>${title}</h2><p>${text}</p>${extra}<button class="gold-btn begin-btn">${button}</button></div></div>`);$('.begin-btn').onclick=()=>{$('.game-overlay').remove();onStart()}}
function scheduleFinalReveal(){if(state.fragments.every(Boolean))setTimeout(showFinal,2500)}
function unlock(game,score){const first=!state.fragments[game];state.fragments[game]=true;state.highScores[game]=Math.max(state.highScores[game]||0,score);save();sfx(first?'map':'victory');$('#resultContent').innerHTML=first?`<div class="result-card"><div class="reward-fragment fragment-${['one','two','three'][game]}"></div><p class="kicker">Map Fragment ${game+1} unlocked!</p><h2>${games[game].title} Won</h2><p>A real piece of the lost treasure map is yours.</p><button class="gold-btn" id="resultBtn">Return to the Map →</button></div>`:`<div class="result-card replay-result"><div class="replay-rays"></div><div class="replay-trophy"><img src="assets/replay-trophy-chroma.png" alt="Pirate champion trophy"></div><p class="kicker">Mission complete!</p><h2>${games[game].title} Won</h2><div class="replay-stars">★ ★ ★</div><p><strong>Outstanding voyage, Captain!</strong><br><span>You conquered this challenge once again.</span></p><button class="gold-btn" id="resultBtn">Return to the Map →</button></div>`;$('#resultDialog').showModal();$('#resultBtn').onclick=()=>{$('#resultDialog').close();closeGame();scheduleFinalReveal()}}
function runnerReward(score){const first=!state.fragments[1];state.fragments[1]=true;state.highScores[1]=Math.max(state.highScores[1]||0,score);save();sfx(first?'map':'victory');$('#resultContent').innerHTML=first?`<div class="runner-reward"><div class="reward-rays"></div><p class="reward-overline">Island Quest Complete</p><h2>Map Fragment Found!</h2><div class="reward-fragment fragment-two"></div><h3>Map Fragment 2 Unlocked</h3><p>You crossed Blackrock Cove and proved your Past Simple skills.</p><div class="reward-actions"><button class="gold-btn" id="resultBtn">Return to the Map</button></div></div>`:`<div class="result-card replay-result"><div class="replay-rays"></div><div class="replay-trophy"><img src="assets/replay-trophy-chroma.png" alt="Pirate champion trophy"></div><p class="kicker">Mission complete!</p><h2>Pirate Runner Won</h2><div class="replay-stars">★ ★ ★</div><p><strong>Outstanding voyage, Captain!</strong><br><span>You conquered this challenge once again.</span></p><button class="gold-btn" id="resultBtn">Return to the Map →</button></div>`;$('#resultDialog').showModal();$('#resultBtn').onclick=()=>{$('#resultDialog').close();closeGame();scheduleFinalReveal()}}
function showFinal(){if(!state.fragments.every(Boolean)||$('.treasure-final'))return;sfx('chest');setTimeout(()=>sfx('victory'),500);const el=document.createElement('div');el.className='treasure-final';el.innerHTML=`<div class="final-discovery"><p class="kicker">All three fragments joined</p><div class="assembled-map"><img src="assets/treasure-map-v2.png" alt="Complete treasure map assembled from three fragments"><i></i><i></i></div><img class="chest" src="assets/ttt-treasure-chest-v2.png" alt="Open pirate treasure chest"><h2>Treasure Found!</h2><button class="gold-btn final-restart">Start Again</button></div>`;document.body.append(el);el.querySelector('button').onclick=()=>{el.remove();const name=state.name,avatar=state.avatar;state=freshPlayer(name,avatar);save();renderHome();toast('A new treasure hunt begins!')}}
function askQuestion(question,answers,ok,done){const panel=document.createElement('div');panel.className='question-panel';panel.innerHTML=`<div class="quiz-card"><p class="kicker">Grammar checkpoint</p><div class="prompt">${question}</div><div class="answers">${answers.map((a,i)=>`<button class="answer-btn" data-a="${i}"><b>${String.fromCharCode(65+i)})</b> ${a}</button>`).join('')}</div><div class="answer-feedback" aria-live="polite"></div></div>`;$('#gameStage').append(panel);panel.querySelectorAll('.answer-btn').forEach(b=>b.onclick=()=>{const good=+b.dataset.a===ok,buttons=panel.querySelectorAll('.answer-btn'),feedback=panel.querySelector('.answer-feedback');b.classList.add(good?'correct':'wrong');if(!good)buttons[ok].classList.add('correct','correct-hint');buttons.forEach(x=>x.disabled=true);feedback.textContent=good?'Correct!':'Try again!';feedback.className=`answer-feedback ${good?'success':'retry'}`;sfx(good?'correct':'wrong');setTimeout(()=>{panel.remove();done(good)},good?1050:1350)})}
function mixedAnswers(correct,wrong){const a=[correct,...wrong].map((text,i)=>({text,correct:i===0})).sort(()=>Math.random()-.5);return{a:a.map(x=>x.text),ok:a.findIndex(x=>x.correct)}}
function randomQuestion(){const modes=['v2','negative','question','affirmative'],mode=modes[Math.floor(Math.random()*modes.length)],v=verbs[Math.floor(Math.random()*verbs.length)],decoys=verbs.filter(x=>x[1]!==v[1]).sort(()=>Math.random()-.5).slice(0,2).map(x=>x[1]);let mix;if(mode==='v2'){mix=mixedAnswers(v[1],[`${v[0]}ed`,decoys[0]]);return{q:`${v[0].toUpperCase()} → ?`,...mix}}if(mode==='negative'){mix=mixedAnswers(`The pirate didn't ${v[0]}.`,[`The pirate didn't ${v[1]}.`,`The pirate not ${v[1]}.`]);return{q:'Choose the correct negative sentence.',...mix}}if(mode==='question'){mix=mixedAnswers(`Did the pirate ${v[0]}?`,[`Did the pirate ${v[1]}?`,`Does the pirate ${v[1]}?`]);return{q:'Choose the correct Past Simple question.',...mix}}mix=mixedAnswers(`The pirate ${v[1]} yesterday.`,[`The pirate ${v[0]} yesterday.`,`The pirate did ${v[1]} yesterday.`]);return{q:'Choose the correct affirmative sentence.',...mix}}

function startSnakeV2(){
 $('#gameStage').innerHTML=`<div class="snake-game"><div class="snake-banner"><small>CATCH THE V2 OF</small><strong id="snakeVerb">GO</strong></div><div class="snake-board"><canvas id="snakeCanvas" width="1200" height="600"></canvas><div class="snake-touch"><button data-d="left">←</button><span><button data-d="up">↑</button><button data-d="down">↓</button></span><button data-d="right">→</button></div></div><div class="snake-footer"><b id="snakeScore">Score: 0/10</b><div id="snakePips"></div><span id="snakeLives">♥ ♥ ♥</span></div></div>`;
 const c=$('#snakeCanvas'),x=c.getContext('2d'),bg=new Image();bg.src='assets/snake-lagoon-v2.png';let raf,timer,run=false,dir={x:1,y:0},next={x:1,y:0},snake=[],items=[],target=0,score=0,lives=3,flash=0,plaquesArmed=true;const cols=20,rows=10,cell=60;
 function freeSpot(){for(let tries=0;tries<200;tries++){const p={x:1+Math.floor(Math.random()*(cols-4)),y:1+Math.floor(Math.random()*(rows-2))};if(!snake.some(s=>s.x>=p.x&&s.x<p.x+2&&s.y===p.y)&&!items.some(o=>Math.abs(o.x-p.x)<3&&Math.abs(o.y-p.y)<2))return p}return{x:2,y:2}}
 function spawn(){
  const currentVerb=irregularVerbs[target];
  const answers=createVerbSnakeAnswers(currentVerb);
  const visibleSlots=[{x:7,y:2},{x:14,y:2},{x:7,y:7},{x:14,y:7}];
  items=answers.map((answer,i)=>({x:visibleSlots[i].x,y:visibleSlots[i].y,word:answer.word,correct:answer.correct}));
  if(items.length!==4||items.some(item=>!item.word)||items.filter(item=>item.correct).length!==1)console.error('BROKEN SNAKE ROUND:',items);
  if(!items.some(item=>item.correct&&item.word===currentVerb.v2))console.error('Correct answer missing:',currentVerb);
  console.log('Snake question:',currentVerb.v1,'correct:',currentVerb.v2,'answers:',items);
 }
 function reset(keep=false){snake=[{x:4,y:4},{x:3,y:4},{x:2,y:4},{x:1,y:4}];dir=next={x:1,y:0};plaquesArmed=true;if(!keep)spawn()}
 function stats(){$('#snakeVerb').textContent=irregularVerbs[target].v1.toUpperCase();$('#snakeScore').textContent=`Score: ${score}/10`;$('#snakeLives').textContent='♥ '.repeat(lives).trim();$('#snakePips').innerHTML=irregularVerbs.map((_,i)=>`<i class="${i<score?'done':i===score?'now':''}"></i>`).join('');setStats(`<span class="stat">Find: ${irregularVerbs[target].v1.toUpperCase()} → V2</span><span class="stat">${score}/10</span>`)}
 function plaque(o){if(!o.word)return;const px=o.x*cell+4,py=o.y*cell+9,w=cell*2-8,h=42;x.save();x.shadowColor='#061721aa';x.shadowBlur=8;x.shadowOffsetY=5;x.fillStyle='#5b250b';x.beginPath();x.roundRect(px,py,w,h,8);x.fill();x.fillStyle='#ad5116';x.beginPath();x.roundRect(px+4,py+4,w-8,h-8,5);x.fill();x.strokeStyle='#f1a63c';x.lineWidth=2;x.stroke();const label=String(o.word||'').trim().toUpperCase();x.fillStyle='#fff5dc';x.font='900 21px Nunito';x.textAlign='center';x.textBaseline='middle';x.shadowColor='#381506';x.shadowBlur=2;x.fillText(label,px+w/2,py+h/2+1);x.restore()}
 function segment(p,i){const cx=p.x*cell+30,cy=p.y*cell+30;x.save();x.shadowColor='#003b3b';x.shadowBlur=9;x.fillStyle=i===0?'#78dc5d':'#159868';x.beginPath();x.arc(cx,cy,i===0?27:23,0,7);x.fill();x.strokeStyle='#075f50';x.lineWidth=4;x.stroke();if(i===0){x.fillStyle='#d8f49b';x.beginPath();x.ellipse(cx,cy+7,19,12,0,0,7);x.fill();const ex=dir.x*13,ey=dir.y*13;[-7,7].forEach(off=>{const ox=dir.x?ex:off,oy=dir.y?ey:off;x.fillStyle='white';x.beginPath();x.arc(cx+ox,cy+oy,6,0,7);x.fill();x.fillStyle='#152518';x.beginPath();x.arc(cx+ox+dir.x*2,cy+oy+dir.y*2,2.7,0,7);x.fill()})}else{x.fillStyle='#52c980';x.beginPath();x.arc(cx-7,cy-7,5,0,7);x.fill()}x.restore()}
 function draw(){if(bg.complete)x.drawImage(bg,0,0,c.width,c.height);else{x.fillStyle='#087f91';x.fillRect(0,0,c.width,c.height)}x.fillStyle='#007f9170';x.fillRect(0,0,c.width,c.height);x.strokeStyle='#79fff0aa';x.lineWidth=1.5;for(let i=0;i<=cols;i++){x.beginPath();x.moveTo(i*cell,0);x.lineTo(i*cell,600);x.stroke()}for(let i=0;i<=rows;i++){x.beginPath();x.moveTo(0,i*cell);x.lineTo(1200,i*cell);x.stroke()}items.forEach(plaque);[...snake].reverse().forEach((p,j)=>segment(p,snake.length-1-j));if(flash>0){x.fillStyle=`rgba(255,70,45,${flash})`;x.fillRect(0,0,1200,600);flash=Math.max(0,flash-.025)}raf=requestAnimationFrame(draw)}
 function touchesPlaque(head,o){const hx=head.x*cell+3,hy=head.y*cell+3,hs=cell-6,px=o.x*cell+4,py=o.y*cell+9,pw=cell*2-8,ph=42;return hx<px+pw&&hx+hs>px&&hy<py+ph&&hy+hs>py}
 function tick(){if(!run)return;dir=next;const h={x:(snake[0].x+dir.x+cols)%cols,y:(snake[0].y+dir.y+rows)%rows},touched=items.filter(o=>touchesPlaque(h,o));if(!plaquesArmed&&touched.length===0)plaquesArmed=true;const item=plaquesArmed?(touched.find(o=>o.correct)||touched[0]):null;if(item){snake.unshift(h);if(item.correct){plaquesArmed=false;score++;sfx('correct');if(score===10){run=false;clearInterval(timer);stats();setTimeout(()=>unlock(0,score),350);return}target++;spawn()}else{hit();return}}else{const bodyWithoutMovingTail=snake.slice(0,-1);if(bodyWithoutMovingTail.some(p=>p.x===h.x&&p.y===h.y)){hit();return}snake.unshift(h);snake.pop()}stats()}
 function hit(){lives--;flash=.42;sfx('wrong');if(lives<=0){run=false;clearInterval(timer);overlay('Shipwrecked!',`You found ${score} of 10 forms. Try the voyage again!`,'Try Again',()=>{score=target=0;lives=3;reset();stats();run=true;timer=setInterval(tick,190)})}else reset(true);stats()}
 function steer(name){const m={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]},v=m[name];if(v[0]!==-dir.x||v[1]!==-dir.y)next={x:v[0],y:v[1]}}
 function key(e){const m={ArrowUp:'up',w:'up',W:'up',ArrowDown:'down',s:'down',S:'down',ArrowLeft:'left',a:'left',A:'left',ArrowRight:'right',d:'right',D:'right'};if(m[e.key]){e.preventDefault();steer(m[e.key])}}
 $$('.snake-touch button').forEach(b=>b.onpointerdown=()=>steer(b.dataset.d));document.addEventListener('keydown',key);reset();stats();draw();overlay('Verb Snake','The verb above changes after every correct catch. Guide the sea serpent to its Past Simple (V2) form. There are exactly 10 verbs — wrong boards cost a heart.','Set Sail',()=>{run=true;timer=setInterval(tick,190)},'<div class="controls">Arrow keys / WASD · touch controls</div>');currentCleanup=()=>{run=false;clearInterval(timer);cancelAnimationFrame(raf);document.removeEventListener('keydown',key)}
}

function startRunner(){
 $('#gameStage').innerHTML=`<div class="runner-shell"><canvas id="runnerCanvas" width="1280" height="640"></canvas><div class="runner-hud"><button class="hud-back">‹ <span>Back to Map</span></button><div class="runner-logo"><small>Island Quest</small><b>Pirate Runner</b></div><div class="hud-progress"><span>LEVEL PROGRESS</span><i><b id="runnerProgress"></b></i><em id="checkpointText">0 / 10 challenges</em></div><div class="hud-chip coin-hud"><strong>◆</strong><span>Coins<b id="runnerCoins">0</b></span></div><div class="hud-chip heart-hud"><strong>♥</strong><span>Hearts<b id="runnerHearts">♥♥♥</b></span></div><button class="hud-icon pause-runner" aria-label="Pause">Ⅱ</button><button class="hud-icon sound-runner" aria-label="Toggle sound">${state.sound?'♪':'×'}</button></div><div class="control-hint"><b>Move</b> A / D or ← → <i></i><b>Jump</b> Space / W / ↑</div><div class="runner-touch"><button data-key="ArrowLeft">‹</button><button data-key="ArrowRight">›</button><button data-key="ArrowUp">↑</button></div><div class="runner-loading"><div class="ship-wheel">✦</div><b>Charting the course...</b></div></div>`;
 const canvas=$('#runnerCanvas'),ctx=canvas.getContext('2d'),world=3600;let raf,run=false,paused=false,finished=false,restarting=false,debug=false,keys={},camera=0,coins=0,lives=3,correct=0,last=0,accumulator=0,landTimer=0,invulnerable=0;
 const PHYS={speed:285,gravity:2050,jump:760,maxFall:1050};
 let hero={x:82,y:438,w:34,h:72,vx:0,vy:0,isGrounded:true,state:'IDLE',respawnX:82,respawnY:438},particles=[];
 // The v4 background has one straight visible walkway at this exact height.
 const terrain=[
  {x:0,y:485,w:3600,type:'straight-walkway'}
 ];
 const enemies=[{x:1180,min:1080,max:1450,v:72,frame:0,w:62,h:54},{x:1740,min:1610,max:1930,v:86,frame:0,w:74,h:84,swamp:true},{x:2180,min:2050,max:2410,v:-58,frame:1,w:66,h:72},{x:3040,min:2920,max:3300,v:80,frame:2,w:62,h:70}];
 const pickups=[180,330,580,810,920,1150,1460,1740,2120,2490,2710,2990,3290,3410].map((px,i)=>({x:px,y:[430,385,405,355][i%4],taken:false,spin:Math.random()*6}));
 const runnerQuestions=[
  {q:'<small>Complete the dialogue.</small><span>Captain: Did you find the map?<br>Pirate: ___</span>',a:['Yes, I did.','Yes, I do.','Yes, I was.'],ok:0},
  {q:'<small>Choose the best question for this answer:</small><span>“No, we didn’t. We stayed on the ship.”</span>',a:['Did you go to the island?','Did you saw the island?','Were you go to the island?'],ok:0},
  {q:'<small>Complete the story.</small><span>The pirates saw a light in the cave, so they ___ inside.</span>',a:['went','go','going'],ok:0},
  {q:'<small>What happened next?</small><span>The captain opened the chest and ___ a golden key inside.</span>',a:['found','find','finds'],ok:0},
  {q:'<small>Complete the dialogue.</small><span>Pirate: Where did you put the compass?<br>Captain: ___</span>',a:['I put it in my bag.','I did put in my bag.','I putting it in my bag.'],ok:0},
  {q:'<small>Choose the answer to the question.</small><span>Did Blackbeard take the treasure?</span>',a:['No, he didn’t.','No, he doesn’t.','No, he wasn’t.'],ok:0},
  {q:'<small>Put the question together.</small><span>the pirates / find / Where / did / the key ?</span>',a:['Where did the pirates find the key?','Where the pirates did find the key?','Did where the pirates find the key?'],ok:0},
  {q:'<small>Complete the captain’s report.</small><span>“We didn’t ___ the island because of the storm.”</span>',a:['leave','left','leaving'],ok:0},
  {q:'<small>Choose the best reply.</small><span>Captain: What did you see near the rocks?<br>Pirate: ___</span>',a:['I saw a small boat.','I see a small boat yesterday.','I did saw a small boat.'],ok:0},
  {q:'<small>Complete the mini-story.</small><span>The crew heard a strange noise. They ___ outside and saw another ship.</span>',a:['ran','run','running'],ok:0}
 ];
 const retryQuestions=[
  {q:'<small>Complete the sentence.</small><span>The captain ___ the old map yesterday.</span>',a:['reads','read','reading'],ok:1},
  {q:'<small>Choose the correct question.</small><span>___ the crew find the hidden cave?</span>',a:['Did','Do','Were'],ok:0},
  {q:'<small>Complete the story.</small><span>We ___ the storm from the deck.</span>',a:['see','saw','seen'],ok:1},
  {q:'<small>Choose the correct reply.</small><span>Did the pirates take the key?</span>',a:['Yes, they took.','Yes, they did.','Yes, they do.'],ok:1},
  {q:'<small>Complete the sentence.</small><span>Blackbeard didn’t ___ our ship.</span>',a:['found','finding','find'],ok:2},
  {q:'<small>Choose the best question.</small><span>___ did the captain hide the compass?</span>',a:['What','Where','Did'],ok:1},
  {q:'<small>Complete the report.</small><span>The sailors ___ back before sunset.</span>',a:['came','come','coming'],ok:0},
  {q:'<small>Choose the correct negative.</small><span>The crew stayed on the island.</span>',a:["The crew didn't stayed.","The crew doesn't stay.","The crew didn't stay."],ok:2},
  {q:'<small>Complete the dialogue.</small><span>Captain: What did you buy?<br>Pirate: I ___ a new rope.</span>',a:['buy','bought','buyed'],ok:1},
  {q:'<small>Complete the mini-story.</small><span>The bell rang, and everyone ___ to the deck.</span>',a:['ran','run','runned'],ok:0}
 ];
 runnerQuestions.forEach((q,i)=>{const desired=[0,1,2,1,2,0,2,1,0,2][i],correctAnswer=q.a[q.ok];q.a.splice(q.ok,1);q.a.splice(desired,0,correctAnswer);q.ok=desired});
 const chests=[410,690,1010,1320,1590,1970,2240,2580,2870,3330].map((px,i)=>({x:px,y:[447,392,437,412,392,437,377,427,417,437][i],index:i,used:false,active:false,attempts:0}));
 const flags=[{x:1120,y:405,raised:false},{x:2330,y:420,raised:false},{x:3240,y:430,raised:false}];
 const img={};
 function load(src){return new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=reject;im.src=src})}
 function hud(){const progress=Math.min(100,hero.x/(world-120)*100);$('#runnerCoins').textContent=coins;$('#runnerHearts').textContent='♥'.repeat(lives);$('#runnerProgress').style.width=`${progress}%`;$('#checkpointText').textContent=`${correct} / 10 challenges`}
 function burst(x,y,color,count=12){for(let i=0;i<count;i++)particles.push({x,y,vx:(Math.random()-.5)*210,vy:-Math.random()*260-40,life:.6+Math.random()*.45,color,size:2+Math.random()*4})}
 function drawSprite(sheet,frames,frame,dx,dy,dw,dh){const sw=sheet.width/frames;ctx.drawImage(sheet,frame*sw,0,sw,sheet.height,dx,dy,dw,dh)}
 function drawProp(frame,dx,dy,dw,dh){const sw=img.props.width/6,sy=105,sh=470;ctx.drawImage(img.props,frame*sw,sy,sw,sh,dx,dy,dw,dh)}
 function askCheckpoint(chest){run=false;chest.active=true;const q=chest.attempts?retryQuestions[chest.index]:runnerQuestions[chest.index];chest.attempts++;setTimeout(()=>askQuestion(q.q,q.a,q.ok,good=>{chest.active=false;if(good){chest.used=true;correct++;sfx('chest');burst(chest.x,chest.y,'#ffe05a',30);toast('Correct! Challenge cleared.')}else{chest.used=false;hero.x=Math.max(0,chest.x-72);toast('Try again! A new question awaits.')}hud();run=true;tryFinish()}),220)}
 function tryFinish(){if(!finished&&correct>=10&&coins>=12){finished=true;run=false;runnerReward(coins);return true}return false}
 function respawn(){hero.x=hero.respawnX;hero.y=hero.respawnY;hero.vx=0;hero.vy=0;hero.isGrounded=false;hero.state='FALL';camera=Math.max(0,hero.x-480)}
 function restartAfterGameOver(){if(restarting)return;restarting=true;run=false;hud();toast('No hearts left! Restarting the quest...');setTimeout(()=>{if(currentCleanup)currentCleanup();currentCleanup=null;startRunner()},900)}
 function die(){lives--;sfx('fall');if(lives<=0){restartAfterGameOver();return}toast('You fell! Returning to the last flag.');respawn();hud()}
 function enemyHit(){if(invulnerable>0||restarting)return;lives--;invulnerable=1.4;sfx('wrong');if(lives<=0){restartAfterGameOver();return}toast('A pirate monster got you! Back to the last flag.');respawn();hud()}
 function update(dt,time){
  const right=keys.ArrowRight||keys.d||keys.D,left=keys.ArrowLeft||keys.a||keys.A,jump=keys.ArrowUp||keys.w||keys.W||keys[' '];
  hero.vx=right&&!left?PHYS.speed:left&&!right?-PHYS.speed:0;
  if(jump&&hero.isGrounded){hero.vy=-PHYS.jump;hero.isGrounded=false;hero.state='JUMP';keys.ArrowUp=keys.w=keys.W=keys[' ']=false;sfx('jump');burst(hero.x+hero.w/2,hero.y+hero.h,'#d6b178',6)}
  const oldX=hero.x,oldY=hero.y,previousBottom=oldY+hero.h,wasGrounded=hero.isGrounded;
  hero.x=Math.max(0,Math.min(world-hero.w,hero.x+hero.vx*dt));hero.vy=Math.min(PHYS.maxFall,hero.vy+PHYS.gravity*dt);hero.y+=hero.vy*dt;
  hero.isGrounded=false;
  const surfaces=terrain,currentBottom=hero.y+hero.h;
  if(!hero.isGrounded)for(const p of surfaces){const horizontal=hero.x+hero.w-2>p.x&&hero.x+2<p.x+p.w;if(horizontal&&hero.vy>=0&&previousBottom<=p.y+3&&currentBottom>=p.y){hero.y=p.y-hero.h;if(hero.vy>260){landTimer=.13;burst(hero.x+hero.w/2,p.y,'#e7c58f',7)}hero.vy=0;hero.isGrounded=true;break}}
  if(!hero.isGrounded&&wasGrounded&&hero.vy<45){const floor=terrain.find(p=>hero.x+hero.w/2>=p.x&&hero.x+hero.w/2<p.x+p.w);if(floor){hero.y=floor.y-hero.h;hero.vy=0;hero.isGrounded=true}}
  if(hero.y>660)die();
  invulnerable=Math.max(0,invulnerable-dt);enemies.forEach(e=>{e.x+=e.v*dt;if(e.x<e.min||e.x>e.max){e.x=Math.max(e.min,Math.min(e.max,e.x));e.v*=-1}const hit=hero.x+hero.w-5>e.x-e.w/2&&hero.x+5<e.x+e.w/2&&hero.y+hero.h-5>terrain[0].y-e.h&&hero.y+5<terrain[0].y;if(hit)enemyHit()});
  if(hero.isGrounded)hero.state=landTimer>0?'LAND':Math.abs(hero.vx)>0?'RUN':'IDLE';else hero.state=hero.vy<0?'JUMP':'FALL';landTimer=Math.max(0,landTimer-dt);
  pickups.forEach(p=>{p.spin+=dt*7;if(!p.taken&&Math.abs(hero.x+hero.w/2-p.x)<34&&Math.abs(hero.y+hero.h/2-p.y)<48){p.taken=true;coins++;sfx('coin');burst(p.x,p.y,'#ffd448',16);tryFinish()}});
  if(finished){hud();return}
  chests.forEach(ch=>{if(!ch.used&&!ch.active&&Math.abs(hero.x+hero.w/2-ch.x)<48)askCheckpoint(ch)});
  flags.forEach(f=>{if(!f.raised&&hero.x>f.x){f.raised=true;hero.respawnX=f.x+18;const floor=terrain.find(p=>hero.respawnX>=p.x&&hero.respawnX<=p.x+p.w);hero.respawnY=(floor?.y||500)-hero.h;sfx('checkpoint');toast('Respawn flag raised!')}});
  const cameraTarget=Math.max(0,Math.min(world-1280,hero.x-1280*.38));camera+=(cameraTarget-camera)*(1-Math.exp(-6*dt));
  particles.forEach(p=>{p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=500*dt;p.life-=dt});particles=particles.filter(p=>p.life>0);
  if(hero.x>3500){if(correct<10){hero.x=3440;toast(`Clear all grammar challenges: ${correct}/10`)}else if(coins<12){hero.x=3440;toast('Collect at least 12 pirate coins!')}else tryFinish()}hud()
 }
 function draw(t=0){
  const elapsed=last?Math.min((t-last)/1000,.05):0;last=t;ctx.clearRect(0,0,1280,640);
  if(img.level){const sw=img.level.width*(1280/world),sx=(camera/(world-1280))*(img.level.width-sw);ctx.drawImage(img.level,sx,0,sw,img.level.height,0,0,1280,640);ctx.fillStyle='rgba(3,19,28,.06)';ctx.fillRect(0,0,1280,640)}
  ctx.save();ctx.translate(-camera,0);
  if(img.props){pickups.forEach(p=>{if(p.taken)return;const bob=Math.sin(p.spin)*6,scale=.7+.22*Math.abs(Math.cos(p.spin));ctx.save();ctx.translate(p.x,p.y+bob);ctx.scale(scale,1);ctx.shadowColor='#ffd13b';ctx.shadowBlur=18;drawProp(0,-34,-34,68,68);ctx.restore()});chests.forEach(ch=>drawProp(ch.used?2:1,ch.x-50,ch.y-64,104,84))}
  flags.forEach(f=>{ctx.strokeStyle='#4b2a16';ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(f.x,f.y+70);ctx.lineTo(f.x,f.raised?f.y:f.y+48);ctx.stroke();if(f.raised){ctx.fillStyle='#171313';ctx.beginPath();ctx.moveTo(f.x+2,f.y);ctx.lineTo(f.x+58,f.y+14);ctx.lineTo(f.x+2,f.y+31);ctx.fill();ctx.fillStyle='#e7b23c';ctx.beginPath();ctx.arc(f.x+28,f.y+14,5,0,7);ctx.fill()}});
  particles.forEach(p=>{ctx.globalAlpha=Math.min(1,p.life*2);ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(p.x,p.y,p.size,0,7);ctx.fill();ctx.globalAlpha=1});
  if(img.enemies&&img.swamp){const sw=img.enemies.width/3;enemies.forEach(e=>{ctx.save();ctx.translate(e.x,0);if(e.v>0)ctx.scale(-1,1);if(e.swamp)ctx.drawImage(img.swamp,-e.w/2,terrain[0].y-e.h,e.w,e.h);else ctx.drawImage(img.enemies,e.frame*sw,0,sw,img.enemies.height,-e.w/2,terrain[0].y-e.h,e.w,e.h);ctx.restore()})}
  if(img.hero){const frame=hero.state==='IDLE'?0:hero.state==='RUN'?1:hero.state==='LAND'?3:2,vw=100,vh=142,dx=hero.x+hero.w/2-vw/2,dy=hero.y+hero.h-vh;ctx.save();ctx.globalAlpha=invulnerable>0&&Math.floor(invulnerable*12)%2?.38:1;if(hero.vx<0){ctx.translate(hero.x+hero.w/2,0);ctx.scale(-1,1);drawSprite(img.hero,4,frame,-vw/2,dy,vw,vh)}else drawSprite(img.hero,4,frame,dx,dy,vw,vh);ctx.restore()}
  if(debug){ctx.lineWidth=2;ctx.strokeStyle='#39ff88';terrain.forEach(p=>ctx.strokeRect(p.x,p.y,p.w,4));ctx.strokeStyle='#ff405f';ctx.strokeRect(hero.x,hero.y,hero.w,hero.h)}
  ctx.restore();if(run&&!paused&&elapsed){accumulator=Math.min(accumulator+elapsed,.05);const fixedStep=1/120;while(accumulator>=fixedStep){update(fixedStep,t);accumulator-=fixedStep;if(!run)break}}raf=requestAnimationFrame(draw)
 }
 function kd(e){keys[e.key]=true;if(e.key==='h'||e.key==='H'){debug=!debug;toast(`Collision debug ${debug?'ON':'OFF'}`)}if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key))e.preventDefault()}function ku(e){keys[e.key]=false}
 document.addEventListener('keydown',kd);document.addEventListener('keyup',ku);$('.hud-back').onclick=closeGame;$('.sound-runner').onclick=()=>{toggleSound();$('.sound-runner').textContent=state.sound?'♪':'×'};$('.pause-runner').onclick=()=>{paused=!paused;run=!paused;$('.pause-runner').textContent=paused?'▶':'Ⅱ';toast(paused?'Game paused':'Adventure continues!')};$$('.runner-touch button').forEach(b=>{b.onpointerdown=()=>keys[b.dataset.key]=true;b.onpointerup=b.onpointercancel=()=>keys[b.dataset.key]=false});
 Promise.all([load('assets/runner-level-v6.png'),load('assets/runner-hero-v2.png'),load('assets/runner-props-v2.png'),load('assets/runner-enemies-v1.png'),load('assets/runner-swamp-monster-v1.png')]).then(([level,heroSheet,props,enemiesSheet,swampMonster])=>{img.level=level;img.hero=heroSheet;img.props=props;img.enemies=enemiesSheet;img.swamp=swampMonster;$('.runner-loading').remove();hud();draw();overlay('The Run to Blackrock Cove','Cross the island, collect coins and clear all 10 Past Simple challenges. Jump over pirate monsters or they will take a heart!','Begin the Quest',()=>{run=true;setTimeout(()=>$('.control-hint')?.classList.add('hide'),4500)},'<div class="runner-help"><span>← → / A D</span> Move <span>↑ / Space</span> Jump</div>')}).catch(()=>toast('The island chart could not be loaded.'));
 currentCleanup=()=>{run=false;cancelAnimationFrame(raf);document.removeEventListener('keydown',kd);document.removeEventListener('keyup',ku)}
}

let lastPirateChallenge=-1;
function pirateEliminationChallenge(done){
 const sets=[
  ['The pirate found a secret cave.','The pirate finded a secret cave.','The pirate did found a secret cave.'],
  ['The crew found an old compass.','The crew finded an old compass.','The crew did found an old compass.'],
  ['Blackbeard found gold under the deck.','Blackbeard finded gold under the deck.','Blackbeard did found gold under the deck.'],
  ['The captain went ashore at dawn.','The captain goed ashore at dawn.','The captain did went ashore at dawn.'],
  ['The sailors went back to the ship.','The sailors goed back to the ship.','The sailors did went back to the ship.'],
  ['The parrot went into the captain’s cabin.','The parrot goed into the captain’s cabin.','The parrot did went into the captain’s cabin.'],
  ['Blackbeard saw a ship on the horizon.','Blackbeard seed a ship on the horizon.','Blackbeard did saw a ship on the horizon.'],
  ['The lookout saw a storm near the island.','The lookout seed a storm near the island.','The lookout did saw a storm near the island.'],
  ['The cabin boy saw a dolphin beside the boat.','The cabin boy seed a dolphin beside the boat.','The cabin boy did saw a dolphin beside the boat.'],
  ['The crew took the treasure map.','The crew taked the treasure map.','The crew did took the treasure map.'],
  ['The captain took his sword from the chest.','The captain taked his sword from the chest.','The captain did took his sword from the chest.'],
  ['The thief took three coins from the table.','The thief taked three coins from the table.','The thief did took three coins from the table.'],
  ['The sailor came back before sunset.','The sailor comed back before sunset.','The sailor did came back before sunset.'],
  ['A merchant came aboard at noon.','A merchant comed aboard at noon.','A merchant did came aboard at noon.'],
  ['The rescue boat came through the fog.','The rescue boat comed through the fog.','The rescue boat did came through the fog.'],
  ['The cabin boy got a golden coin.','The cabin boy getted a golden coin.','The cabin boy did got a golden coin.'],
  ['The crew got fresh water on the island.','The crew getted fresh water on the island.','The crew did got fresh water on the island.'],
  ['The captain got a message from the port.','The captain getted a message from the port.','The captain did got a message from the port.'],
  ['The captain gave the order to sail.','The captain gived the order to sail.','The captain did gave the order to sail.'],
  ['The cook gave the parrot a biscuit.','The cook gived the parrot a biscuit.','The cook did gave the parrot a biscuit.'],
  ['The old sailor gave us a warning.','The old sailor gived us a warning.','The old sailor did gave us a warning.'],
  ['The pirates made a raft from wood.','The pirates maked a raft from wood.','The pirates did made a raft from wood.'],
  ['The shipwright made a new mast.','The shipwright maked a new mast.','The shipwright did made a new mast.'],
  ['The cook made soup for the hungry crew.','The cook maked soup for the hungry crew.','The cook did made soup for the hungry crew.'],
  ['The navigator wrote in the ship log.','The navigator writed in the ship log.','The navigator did wrote in the ship log.'],
  ['The captain wrote a letter to the governor.','The captain writed a letter to the governor.','The captain did wrote a letter to the governor.'],
  ['The prisoner wrote a clue on the wall.','The prisoner writed a clue on the wall.','The prisoner did wrote a clue on the wall.'],
  ['The cook ate the last mango.','The cook eated the last mango.','The cook did ate the last mango.'],
  ['The parrot ate a cracker on deck.','The parrot eated a cracker on deck.','The parrot did ate a cracker on deck.'],
  ['The hungry pirates ate dinner by the fire.','The hungry pirates eated dinner by the fire.','The hungry pirates did ate dinner by the fire.']
 ];
 let setIndex;do{setIndex=Math.floor(Math.random()*sets.length)}while(setIndex===lastPirateChallenge);lastPirateChallenge=setIndex;
 const selected=sets[setIndex];
 const choices=selected.map((text,i)=>({text,correct:i===0})).sort(()=>Math.random()-.5);
 const panel=document.createElement('div');panel.className='question-panel elimination-panel';
 panel.innerHTML=`<div class="quiz-card"><div class="prompt">Remove the 2 incorrect sentences</div><p class="elimination-count">Mistakes left: <b>2</b></p><div class="answers elimination-answers">${choices.map((a,i)=>`<button class="answer-btn" data-a="${i}">${a.text}</button>`).join('')}</div></div>`;
 $('#gameStage').append(panel);let removed=0;
 panel.querySelectorAll('.answer-btn').forEach(b=>b.onclick=()=>{const choice=choices[+b.dataset.a];if(choice.correct){panel.querySelectorAll('button').forEach(button=>button.disabled=true);b.classList.add('correct-mistake');panel.querySelector('.prompt').textContent='Wrong! This sentence is correct.';panel.querySelector('.elimination-count').textContent='New question incoming…';sfx('wrong');setTimeout(()=>{panel.remove();pirateEliminationChallenge(done)},1200);return}b.disabled=true;b.classList.add('removed');removed++;sfx('correct');panel.querySelector('.elimination-count b').textContent=2-removed;if(removed===2){const correctButton=[...panel.querySelectorAll('.answer-btn')].find(button=>choices[+button.dataset.a].correct);correctButton.disabled=true;correctButton.classList.add('survivor');panel.querySelector('.prompt').textContent='Correct sentence!';panel.querySelector('.elimination-count').textContent='✓ Anchor earned';sfx('correct');setTimeout(()=>{panel.remove();done(true)},1500)}})
}

function startTtt(){let board=Array(9).fill(''),turn=true,wins=0,losses=0,locked=false;$('#gameStage').innerHTML=`<div class="ttt-shell"><section class="ttt-play"><div class="ttt-crest">☠</div><div class="ttt-board">${board.map((_,i)=>`<button class="ttt-cell" data-cell="${i}" aria-label="Square ${i+1}"></button>`).join('')}</div></section><aside class="ttt-side"><div class="ttt-ribbon">MAP FRAGMENT 3</div><p class="kicker">Final duel</p><h2>Captain vs. Blackbeard</h2><p>Choose a square, then answer correctly to place your anchor. Get three in a row and claim the fragment!</p><div class="ttt-divider">☠</div><div class="turn-box" id="turnBox"><strong>⚓ Your turn</strong><span>Choose a square to place your anchor.</span></div><div class="ttt-treasure"><img src="assets/ttt-treasure-chest-v2.png" alt="Pirate treasure chest"></div></aside></div>`;setStats(`<span class="stat ttt-score">You: ${wins} <b>⚓</b></span><span class="stat ttt-score enemy"><b>⚔</b> Blackbeard: ${losses}</span>`);
 const winLines=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];const winner=()=>winLines.find(l=>l.every(i=>board[i]&&board[i]===board[l[0]]));
 function paint(){$$('.ttt-cell').forEach((c,i)=>{c.textContent=board[i]==='X'?'⚓':board[i]==='O'?'⚔':'';c.className=`ttt-cell ${board[i]==='X'?'anchor':board[i]==='O'?'swords':''}`})}
 function showDefeat(){const panel=document.createElement('div');panel.className='game-overlay ttt-defeat';panel.innerHTML=`<div class="mission-card"><p class="kicker">Duel lost</p><h2>Blackbeard Wins!</h2><p>The pirate captain won this round. Ready your anchor and try again.</p><button class="gold-btn">Try Again</button></div>`;$('#gameStage').append(panel);panel.querySelector('button').onclick=()=>{panel.remove();reset()}}
 function showDraw(){const panel=document.createElement('div');panel.className='game-overlay ttt-draw';panel.innerHTML=`<div class="mission-card"><p class="kicker">No winner this time</p><h2>It's a Draw!</h2><p>The board is full, but the treasure is still waiting. Try one more duel!</p><button class="gold-btn">Try Again</button></div>`;$('#gameStage').append(panel);panel.querySelector('button').onclick=()=>{panel.remove();reset()}}
 function end(){const w=winner();if(w){locked=true;if(board[w[0]]==='X'){wins++;sfx('victory');setTimeout(()=>unlock(2,wins),500)}else{losses++;sfx('wrong');$('#turnBox').textContent='Blackbeard wins this round!';setTimeout(showDefeat,450)}}else if(board.every(Boolean)){locked=true;sfx('wrong');$('#turnBox').textContent='A draw!';setTimeout(showDraw,450)}return !!w||board.every(Boolean)}
 function computer(){let spot;const free=board.map((v,i)=>v?'':i).filter(v=>v!=='');for(const mark of ['O','X']){spot=free.find(i=>{board[i]=mark;const yes=winner();board[i]='';return yes});if(spot!==undefined)break}if(spot===undefined)spot=free[Math.floor(Math.random()*free.length)];if(spot!==undefined)board[spot]='O';paint();if(!end()){$('#turnBox').textContent='Your turn — choose a square';locked=false}}
 function reset(){board.fill('');locked=false;paint();$('#turnBox').textContent='Your turn — choose a square';setStats(`<span class="stat">You: ${wins}</span><span class="stat">Blackbeard: ${losses}</span>`)}
 $$('.ttt-cell').forEach(c=>c.onclick=()=>{const i=+c.dataset.cell;if(locked||board[i])return;locked=true;c.classList.add('pending');pirateEliminationChallenge(()=>{c.classList.remove('pending');board[i]='X';paint();if(!end()){setTimeout(computer,450);$('#turnBox').textContent='Blackbeard is thinking...'}})});currentCleanup=()=>{} }

renderHome();
if(!sessionStorage.getItem('pirateProfileReady')){state.name='';showProfile(true);sessionStorage.setItem('pirateProfileReady','1')}
