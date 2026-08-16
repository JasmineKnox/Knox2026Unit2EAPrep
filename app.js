const DATA = window.GAME_DATA;
const TOPICS = ['civil','adr','negligence','contract','misrep','ombudsman','cognition','criteria'];
const MODE_UNLOCK = {recall:0,sort:30,contract:60,negligence:90,boss:140,progress:0};
const DIFFICULTIES = {
  rookie:{label:'Rookie',questions:10,lives:4,seconds:0,multiplier:1,blurb:'Rookie: no timer, 4 lives and full feedback. Build confidence first.'},
  practitioner:{label:'Practitioner',questions:10,lives:3,seconds:120,multiplier:1.2,blurb:'Practitioner: 10 questions, 3 lives and a 2-minute clock.'},
  barrister:{label:'Barrister',questions:12,lives:2,seconds:105,multiplier:1.5,blurb:'Barrister: 12 questions, 2 lives and tighter timing.'},
  justice:{label:'Justice',questions:15,lives:2,seconds:90,multiplier:2,blurb:'Justice: 15 questions, 2 lives, 90 seconds and maximum XP.'}
};
const defaultProgress = {
  xp:0,streak:0,bestStreak:0,answered:0,correct:0,difficulty:'rookie',topic:{},
  completed:{recall:0,sort:0,contract:0,negligence:0,boss:0},
  bossCleared:[],achievements:[]
};
let progress = loadProgress();
let recallState=null, sortState=null, contractState=null, negState=null, bossState=null, recallTimer=null;

function clone(v){return JSON.parse(JSON.stringify(v))}
function loadProgress(){
  try{
    const saved=JSON.parse(localStorage.getItem('legal11Progress')||'{}');
    return {...clone(defaultProgress),...saved,completed:{...defaultProgress.completed,...(saved.completed||{})},topic:{...(saved.topic||{})},bossCleared:saved.bossCleared||[],achievements:saved.achievements||[]};
  }catch{return clone(defaultProgress)}
}
function saveProgress(){checkAchievements();localStorage.setItem('legal11Progress',JSON.stringify(progress));updateHeader();updateHome()}
function rankFor(xp){if(xp>=900)return 'Senior Counsel';if(xp>=600)return 'Advocate';if(xp>=350)return 'Case Analyst';if(xp>=150)return 'Junior Associate';return 'Rookie'}
function updateHeader(){document.querySelector('#xpDisplay').textContent=progress.xp;document.querySelector('#rankDisplay').textContent=rankFor(progress.xp);document.querySelector('#streakDisplay').textContent=progress.streak}
function shuffle(a){return [...a].sort(()=>Math.random()-.5)}
function labelTopic(t){return ({civil:'Civil foundations',adr:'ADR',negligence:'Negligence',contract:'Contracts',misrep:'Misrepresentation',ombudsman:'Ombudsmen',cognition:'Exam cognition',criteria:'Legal criteria'})[t]||t}
function modeUnlocked(mode){return progress.xp>=MODE_UNLOCK[mode]}
function modeCleared(mode){if(mode==='boss')return progress.bossCleared.length>0;return (progress.completed[mode]||0)>0}
function addResult(topic,correct,baseXp=10){
  progress.answered++;
  if(correct){progress.correct++;progress.streak++;progress.bestStreak=Math.max(progress.bestStreak,progress.streak);progress.xp+=Math.round((baseXp+5)*DIFFICULTIES[progress.difficulty].multiplier)}else progress.streak=0;
  progress.topic[topic] ||= {answered:0,correct:0};progress.topic[topic].answered++;if(correct)progress.topic[topic].correct++;
  saveProgress();
}
function accuracyFor(topic){const d=progress.topic[topic]||{answered:0,correct:0};return d.answered?Math.round(d.correct/d.answered*100):0}
function checkAchievements(){
  const add=id=>{if(!progress.achievements.includes(id))progress.achievements.push(id)};
  if(progress.correct>0)add('first');
  if(progress.bestStreak>=5)add('streak5');
  if((progress.completed.recall||0)>=8)add('recall8');
  if((progress.completed.contract||0)>=5)add('contract5');
  if((progress.completed.negligence||0)>=DATA.negligenceCases.length)add('negligence');
  if(progress.bossCleared.length>=1)add('boss');
  if(progress.bossCleared.length>=3)add('boss3');
  const strong=TOPICS.filter(t=>(progress.topic[t]?.answered||0)>=3 && accuracyFor(t)>=70).length;
  if(strong>=4 && progress.bossCleared.length)add('ready');
}
function updateHome(){
  document.querySelectorAll('.mode-card[data-mode]').forEach(card=>{
    const mode=card.dataset.mode;if(mode==='progress')return;
    const status=card.querySelector('.case-status');
    if(modeCleared(mode)){status.textContent='CLEARED';status.className='case-status cleared';card.classList.remove('locked')}
    else if(modeUnlocked(mode)){status.textContent='OPEN';status.className='case-status open';card.classList.remove('locked')}
    else{status.textContent=`LOCKED · ${MODE_UNLOCK[mode]} XP`;status.className='case-status locked';card.classList.add('locked')}
  });
  document.querySelectorAll('#difficultyRow button').forEach(b=>b.classList.toggle('active',b.dataset.difficulty===progress.difficulty));
  const d=DIFFICULTIES[progress.difficulty];document.querySelector('#difficultyBlurb').textContent=d.blurb;
}
function showScreen(id){
  if(!['home','progress'].includes(id)&&!modeUnlocked(id)){alert(`Casefile locked. Earn ${MODE_UNLOCK[id]-progress.xp} more XP to open it.`);return}
  clearRecallTimer();document.querySelectorAll('.screen').forEach(s=>s.classList.remove('active'));document.querySelector('#'+id).classList.add('active');window.scrollTo({top:0,behavior:'smooth'});
  if(id==='recall')startRecall();if(id==='sort')startSort();if(id==='contract')startContract();if(id==='negligence')startNegligence();if(id==='boss')startBossSelect();if(id==='progress')renderProgress();
}

document.querySelectorAll('[data-screen]').forEach(b=>b.addEventListener('click',()=>showScreen(b.dataset.screen)));
document.querySelectorAll('.back-btn').forEach(b=>b.addEventListener('click',()=>showScreen('home')));
document.querySelectorAll('#difficultyRow button').forEach(b=>b.addEventListener('click',()=>{progress.difficulty=b.dataset.difficulty;saveProgress()}));

function scaffoldButton(kind,targetId){return `<button class="scaffold-btn" type="button" onclick="toggleScaffold('${kind}','${targetId}')">I’m stuck — give me a legal move</button><div id="${targetId}" class="scaffold-box" hidden></div>`}
function toggleScaffold(kind,targetId){const el=document.getElementById(targetId);const stems=DATA.scaffolds[kind]||DATA.scaffolds.explain;el.innerHTML=`<strong>Try one of these:</strong><ul>${stems.map(s=>`<li>${s}</li>`).join('')}</ul>`;el.hidden=!el.hidden}

function startRecall(){
  clearRecallTimer();const cfg=DIFFICULTIES[progress.difficulty];
  recallState={qs:shuffle(DATA.rapidRecall).slice(0,Math.min(cfg.questions,DATA.rapidRecall.length)),i:0,score:0,lives:cfg.lives,timeLeft:cfg.seconds,totalTime:cfg.seconds,ended:false};
  renderRecall();if(cfg.seconds>0)startRecallTimer();
}
function startRecallTimer(){
  recallTimer=setInterval(()=>{if(!recallState||recallState.ended)return;recallState.timeLeft--;updateRecallHud();if(recallState.timeLeft<=0)endRecall('Time. The file closes here.');},1000)
}
function clearRecallTimer(){if(recallTimer){clearInterval(recallTimer);recallTimer=null}}
function updateRecallHud(){const t=document.querySelector('#timeText'),bar=document.querySelector('#timeBar'),l=document.querySelector('#livesText');if(t)t.textContent=recallState.totalTime?`${recallState.timeLeft}s`:'Untimed';if(bar&&recallState.totalTime)bar.style.width=`${Math.max(0,recallState.timeLeft/recallState.totalTime*100)}%`;if(l)l.textContent='♥'.repeat(Math.max(0,recallState.lives))}
function renderRecall(){
  const p=document.querySelector('#recallPanel');if(recallState.ended)return;
  if(recallState.i>=recallState.qs.length){endRecall('Round complete.');return}
  const q=recallState.qs[recallState.i];
  p.innerHTML=`<div class="hud"><span>${DIFFICULTIES[progress.difficulty].label}</span><span>Lives: <span id="livesText"></span></span><span>Time: <span id="timeText"></span></span>${recallState.totalTime?'<span class="timer-track"><span id="timeBar"></span></span>':''}</div><div class="progress-line"><span style="width:${recallState.i/recallState.qs.length*100}%"></span></div><div class="question-meta"><span>${labelTopic(q.topic)}</span><span>Question ${recallState.i+1}/${recallState.qs.length}</span></div><div class="question">${q.prompt}</div><div class="option-grid">${q.options.map((o,i)=>`<button class="option" data-i="${i}">${o}</button>`).join('')}</div>${scaffoldButton(q.topic==='cognition'?'explain':'describe','recallScaffold')}<div id="recallFeedback"></div>`;
  updateRecallHud();p.querySelectorAll('.option').forEach(btn=>btn.addEventListener('click',()=>answerRecall(+btn.dataset.i)))
}
function answerRecall(i){
  const q=recallState.qs[recallState.i],fb=document.querySelector('#recallFeedback');if(fb.innerHTML)return;
  const buttons=[...document.querySelectorAll('#recallPanel .option')],correct=i===q.answer;buttons[q.answer].classList.add('correct');if(!correct){buttons[i].classList.add('wrong');recallState.lives--}else recallState.score++;
  addResult(q.topic,correct,10);updateRecallHud();
  fb.innerHTML=`<div class="feedback"><strong>${correct?'Correct':'Not quite'}.</strong> ${q.explanation}<div class="upgrade"><strong>Legal Studies upgrade:</strong> ${q.upgrade}</div></div><div class="action-row"><button class="action-btn" id="nextRecall">${recallState.lives<=0?'Close file':'Next question →'}</button></div>`;
  document.querySelector('#nextRecall').onclick=()=>{if(recallState.lives<=0)endRecall('No lives left. Review the explanations, then reopen the file.');else{recallState.i++;renderRecall()}}
}
function endRecall(reason){
  if(!recallState||recallState.ended)return;recallState.ended=true;clearRecallTimer();progress.completed.recall=Math.max(progress.completed.recall,recallState.score);saveProgress();
  const total=recallState.qs.length,diagnostic=recallState.score>=Math.ceil(total*.8)?'Strong retrieval. Move into scenario and written-response practice.':'Run it again and use the explanations to repair gaps.';
  document.querySelector('#recallPanel').innerHTML=`<h3 class="question">${reason}</h3><p><strong>${recallState.score}/${total}</strong> correct. ${diagnostic}</p><div class="action-row"><button class="action-btn" onclick="startRecall()">Reopen file</button><button class="action-btn secondary" onclick="showScreen('progress')">Evidence Locker</button></div>`
}

function startSort(){sortState={set:DATA.sortSets[Math.floor(Math.random()*DATA.sortSets.length)],i:0,score:0};renderSort()}
function renderSort(){
  const p=document.querySelector('#sortPanel'),s=sortState.set;if(sortState.i>=s.items.length){progress.completed.sort=Math.max(progress.completed.sort,sortState.score);saveProgress();p.innerHTML=`<h3 class="question">${s.title}: ${sortState.score}/${s.items.length}</h3><p>Sorting is only step one. In an exam, explain <em>why</em> the category fits.</p><div class="action-row"><button class="action-btn" onclick="startSort()">Another sort</button><button class="action-btn secondary" onclick="showScreen('progress')">Diagnostic</button></div>`;return}
  const item=s.items[sortState.i];p.innerHTML=`<div class="question-meta"><span>${s.title}</span><span>${sortState.i+1}/${s.items.length}</span></div><div class="sort-card"><span class="tag">Evidence card</span><p class="question">${item.text}</p></div><div class="category-row">${s.categories.map(c=>`<button class="category-btn">${c}</button>`).join('')}</div>${scaffoldButton('explain','sortScaffold')}<div id="sortFeedback"></div>`;p.querySelectorAll('.category-btn').forEach(b=>b.onclick=()=>answerSort(b,item))
}
function answerSort(btn,item){const fb=document.querySelector('#sortFeedback');if(fb.innerHTML)return;const correct=btn.textContent===item.category;btn.classList.add(correct?'correct':'wrong');[...document.querySelectorAll('#sortPanel .category-btn')].find(b=>b.textContent===item.category).classList.add('correct');addResult('cognition',correct,8);if(correct)sortState.score++;fb.innerHTML=`<div class="feedback"><strong>${correct?'Correct':'Correct category: '+item.category}</strong><div class="upgrade">Exam move: classify it, then explain the feature that makes it fit.</div></div><div class="action-row"><button class="action-btn" id="nextSort">Next card →</button></div>`;document.querySelector('#nextSort').onclick=()=>{sortState.i++;renderSort()}}

function startContract(){contractState={cases:shuffle(DATA.contractCases),i:0,score:0};renderContract()}
function renderContract(){
  const p=document.querySelector('#contractPanel');if(contractState.i>=contractState.cases.length){progress.completed.contract=Math.max(progress.completed.contract,contractState.score);saveProgress();p.innerHTML=`<h3 class="question">Contract file closed: ${contractState.score}/${contractState.cases.length}</h3><p>For the exam: rule → decisive fact → legal effect.</p><div class="action-row"><button class="action-btn" onclick="startContract()">Reopen file</button><button class="action-btn secondary" onclick="showScreen('progress')">Diagnostic</button></div>`;return}
  const c=contractState.cases[contractState.i];p.innerHTML=`<div class="question-meta"><span>CONTRACT FILE ${contractState.i+1}</span><span>${c.title}</span></div><div class="scenario-card"><span class="tag">Facts</span><p>${c.facts}</p></div><div class="question">${c.question}</div><div class="option-grid">${c.options.map((o,i)=>`<button class="option" data-i="${i}">${o}</button>`).join('')}</div>${scaffoldButton('explain','contractScaffold')}<div id="contractFeedback"></div>`;p.querySelectorAll('.option').forEach(b=>b.onclick=()=>answerContract(+b.dataset.i,c))
}
function answerContract(i,c){const fb=document.querySelector('#contractFeedback');if(fb.innerHTML)return;const ok=i===c.answer,bs=[...document.querySelectorAll('#contractPanel .option')];bs[c.answer].classList.add('correct');if(!ok)bs[i].classList.add('wrong');addResult(c.options[c.answer].toLowerCase().includes('misrepresentation')?'misrep':'contract',ok,12);if(ok)contractState.score++;fb.innerHTML=`<div class="feedback"><strong>${ok?'Correct.':'Not quite.'}</strong> ${c.why}<div class="upgrade"><strong>Exam move:</strong> Name the rule, identify the decisive fact, then explain the legal effect.</div></div><div class="action-row"><button class="action-btn" id="nextContract">Next file →</button></div>`;document.querySelector('#nextContract').onclick=()=>{contractState.i++;renderContract()}}

function startNegligence(){negState={cases:shuffle(DATA.negligenceCases),i:0,complete:0};renderNegligence()}
function renderNegligence(){
  const p=document.querySelector('#negligencePanel');if(negState.i>=negState.cases.length){progress.completed.negligence=Math.max(progress.completed.negligence,negState.complete);saveProgress();p.innerHTML=`<h3 class="question">Lab complete.</h3><p>Remember: injury ≠ automatic negligence. Work through duty → breach → causation/damage → limits or defences.</p><div class="action-row"><button class="action-btn" onclick="startNegligence()">Run scenarios again</button><button class="action-btn secondary" onclick="showScreen('progress')">Diagnostic</button></div>`;return}
  const c=negState.cases[negState.i];p.innerHTML=`<div class="question-meta"><span>NEGLIGENCE LAB ${negState.i+1}</span><span>${c.title}</span></div><div class="scenario-card"><span class="tag">Scenario</span><p>${c.facts}</p></div><p><strong>Predict each checkpoint before revealing the legal read.</strong></p><div class="check-grid">${c.checks.map((x,i)=>`<button class="check-item" data-i="${i}"><strong>${x[0]}</strong><span>Reveal</span></button>`).join('')}</div>${scaffoldButton('explain','negScaffold')}<div id="negConclusion"></div>`;
  p.querySelectorAll('.check-item').forEach(b=>b.onclick=()=>{const i=+b.dataset.i;b.innerHTML=`<strong>${c.checks[i][0]}</strong><span>${c.checks[i][1]}</span>`;if(['strong','likely'].includes(c.checks[i][1]))b.classList.add('correct');if([...p.querySelectorAll('.check-item span')].every(s=>s.textContent!=='Reveal')){document.querySelector('#negConclusion').innerHTML=`<div class="feedback"><strong>Legal read:</strong> ${c.conclusion}</div><div class="action-row"><button class="action-btn" id="nextNeg">Next scenario →</button></div>`;document.querySelector('#nextNeg').onclick=()=>{addResult('negligence',true,15);negState.complete++;negState.i++;renderNegligence()}}})
}

function startBossSelect(){bossState=null;const p=document.querySelector('#bossPanel');p.innerHTML=`<p class="eyebrow">CHOOSE AN UNSEEN FILE</p><div class="boss-select">${DATA.bossBattles.map((b,i)=>`<button class="boss-pick" onclick="startBoss(${i})"><span>CASEFILE ${String(i+1).padStart(2,'0')}</span><strong>${b.title}</strong><span>${b.short||'Consumer dispute, access and legal alternatives.'}</span>${progress.bossCleared.includes(i)?'<span class="case-status cleared">CLEARED</span>':''}</button>`).join('')}</div><div class="feedback"><strong>Boss rule:</strong> do not hunt for a magic sentence. Use the stimulus to build legal reasoning: nature/scope → viewpoints/consequences → alternatives → recommendation + criteria + implications.</div>`}
function startBoss(index){bossState={index,stage:0,responses:['','','','']};renderBoss()}
function bossScaffoldKind(stage){return ['nature','viewpoints','alternatives','recommendation'][stage]}
function renderBoss(){
  const p=document.querySelector('#bossPanel'),b=DATA.bossBattles[bossState.index],s=b.stages[bossState.stage];
  p.innerHTML=`<div class="question-meta"><span>${b.title}</span><span>Stage ${bossState.stage+1}/${b.stages.length}</span></div><div class="boss-nav">${b.stages.map((x,i)=>`<span class="boss-step ${i===bossState.stage?'active':''}">${i+1}. ${x.title}</span>`).join('')}</div><div class="scenario-card"><span class="tag">Unseen stimulus</span><p>${b.intro}</p></div><div>${b.stimuli.map(x=>`<div class="stimulus-card"><span class="tag">${x.heading}</span><p>${x.text}</p></div>`).join('')}</div><h3 class="question">${s.title}</h3><p>${s.instruction}</p>${scaffoldButton(bossScaffoldKind(bossState.stage),'bossScaffold')}<textarea id="bossResponse" class="response-box" placeholder="Plan or draft your response here...">${bossState.responses[bossState.stage]||''}</textarea><div class="mini-rubric">${s.checks.map((c,i)=>`<label class="rubric-row"><input type="checkbox"><span>${c}</span></label>`).join('')}</div><div class="action-row">${bossState.stage?'<button class="action-btn secondary" id="prevBoss">← Previous</button>':''}<button class="action-btn" id="nextBoss">${bossState.stage===b.stages.length-1?'Clear casefile':'Next stage →'}</button><button class="action-btn secondary" id="hintBoss">Show model moves</button></div><div id="bossHints"></div>`;
  if(document.querySelector('#prevBoss'))document.querySelector('#prevBoss').onclick=()=>{bossState.responses[bossState.stage]=document.querySelector('#bossResponse').value;bossState.stage--;renderBoss()};
  document.querySelector('#hintBoss').onclick=()=>{document.querySelector('#bossHints').innerHTML=`<div class="feedback"><strong>Model moves — not a model answer:</strong><ul>${b.modelHints.map(h=>`<li>${h}</li>`).join('')}</ul></div>`};
  document.querySelector('#nextBoss').onclick=()=>{bossState.responses[bossState.stage]=document.querySelector('#bossResponse').value;if(bossState.stage===b.stages.length-1){clearBoss()}else{bossState.stage++;renderBoss()}}
}
function clearBoss(){
  const i=bossState.index,b=DATA.bossBattles[i];if(!progress.bossCleared.includes(i))progress.bossCleared.push(i);progress.completed.boss=progress.bossCleared.length;progress.xp+=Math.round(80*DIFFICULTIES[progress.difficulty].multiplier);saveProgress();
  document.querySelector('#bossPanel').innerHTML=`<h3 class="question">${b.title}: casefile cleared.</h3><p>You rehearsed the full reasoning chain.</p><div class="feedback"><strong>Final self-check:</strong> Could a marker see which stimulus evidence supports each legal claim? Did you explain consequences rather than list opinions? Is your recommendation specific about what, who and how?</div><div class="action-row"><button class="action-btn" onclick="startBossSelect()">Choose another Boss</button><button class="action-btn secondary" onclick="showScreen('progress')">Evidence Locker</button></div>`
}

function diagnostic(){
  const attempted=TOPICS.filter(t=>(progress.topic[t]?.answered||0)>0);
  if(!attempted.length)return {title:'Start with Rapid Recall',text:'You do not have enough evidence yet. Run Rapid Recall first so the game can identify your weakest area.',mode:'recall'};
  const weakest=[...attempted].sort((a,b)=>accuracyFor(a)-accuracyFor(b))[0];
  const map={civil:'recall',adr:'sort',cognition:'sort',criteria:'boss',contract:'contract',misrep:'contract',negligence:'negligence',ombudsman:'recall'};
  return {title:`Priority: ${labelTopic(weakest)}`,text:`Your current first-try accuracy here is ${accuracyFor(weakest)}%. Your next best move is ${modeName(map[weakest])}.`,mode:map[weakest]}
}
function modeName(m){return ({recall:'Rapid Recall',sort:'Sort the File',contract:'Contract Builder',negligence:'Negligence Lab',boss:'Boss Battles'})[m]||m}
function renderProgress(){
  checkAchievements();const p=document.querySelector('#progressPanel'),acc=progress.answered?Math.round(progress.correct/progress.answered*100):0,d=diagnostic();
  const cards=TOPICS.map(t=>{const x=progress.topic[t]||{answered:0,correct:0},pct=x.answered?Math.round(x.correct/x.answered*100):0;return `<div class="mastery-card"><h3>${labelTopic(t)}</h3><div class="meter"><span style="width:${pct}%"></span></div><p><strong>${pct}%</strong> first-try accuracy · ${x.answered} attempts</p></div>`}).join('');
  const ach=DATA.achievementList.map(a=>`<div class="achievement-card ${progress.achievements.includes(a.id)?'unlocked':'locked'}"><h3>${progress.achievements.includes(a.id)?'✓ ':''}${a.name}</h3><p>${a.desc}</p></div>`).join('');
  p.innerHTML=`<div class="question-meta"><span>Rank: ${rankFor(progress.xp)}</span><span>Best streak: ${progress.bestStreak}</span></div><div class="hero-copy"><h2>${progress.xp} XP</h2><p>${acc}% overall first-try accuracy across ${progress.answered} scored attempts.</p></div><div class="recommendation"><p class="eyebrow">YOUR NEXT MOVE</p><h3>${d.title}</h3><p>${d.text}</p><button class="action-btn" onclick="showScreen('${d.mode}')" ${modeUnlocked(d.mode)?'':'disabled'}>${modeUnlocked(d.mode)?'Go there →':`Unlocks at ${MODE_UNLOCK[d.mode]} XP`}</button></div><h3 class="section-mini">Topic mastery</h3><div class="mastery-grid">${cards}</div><h3 class="section-mini">Achievements</h3><div class="achievement-grid">${ach}</div><div class="action-row"><button class="action-btn secondary" id="resetProgress">Reset device progress</button></div><p class="small">Progress uses browser localStorage only. No names, accounts or written responses are sent anywhere.</p>`;
  document.querySelector('#resetProgress').onclick=()=>{if(confirm('Reset all progress on this device?')){progress=clone(defaultProgress);saveProgress();renderProgress()}}
}

updateHeader();updateHome();
