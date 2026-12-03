{
const DIMS=[["problem","Clear problem"],["users","Clear user"],["metrics","Measurable goals"],["scope","Clear scope"],["trace","Sources for each requirement"],["risks","Risks covered"]];
const PRI={P0:"Must have",P1:"Should have",P2:"Nice to have"};
const STAGES={home:[1,"Your notes"],thinking:[2,"A few questions"],questions:[2,"A few questions"],followups:[2,"A few questions"],working:[3,"Writing your PRD"],done:[4,"Your PRD"]};
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const $=id=>document.getElementById(id);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const norm=s=>String(s||"").toLowerCase().replace(/[^a-z0-9%₹]+/g," ").trim();
const avg=r=>Math.round(DIMS.reduce((a,[k])=>a+(Number(r?.scores?.[k])||0),0)/DIMS.length*10)/10;
const SAMPLE_INPUTS=[
 {label:"Customer call notes, plant head at a cement plant",text:"Plant head says their compressed air system is the biggest hidden energy cost. Night shift often leaves compressors running at full load when production is down. They find out only when the monthly electricity bill arrives. He wants to be told the same day, not at month end. Maintenance team checks the dashboard maybe once a week. Most supervisors only use WhatsApp on the floor. He mentioned the energy bill went up about 18% this year."},
 {label:"Email from the account manager",text:"Two other cement customers asked for something similar last quarter. They want alerts on WhatsApp, not another app. Can we also show cost in rupees, not just kWh? Engineering says sensor data comes in every 5 minutes."}
];

const DEMO={
 summary:"An alert that tells plant staff the same day when compressors waste energy during production stops.",
 questions:[
  {id:"q1",question:"Who receives the alert first, and who is expected to act on it?",why:"An alert nobody owns gets ignored."},
  {id:"q2",question:"What counts as waste: a fixed load limit, or load while production is stopped? For how long?",why:"This defines the core detection logic."},
  {id:"q3",question:"What does success look like in numbers after 3 months?",why:"Without a metric nobody can tell if the feature worked."},
  {id:"q4",question:"Is this a pilot at one plant, or all three cement customers at launch?",why:"Sets the scope and the rollout risk."},
  {id:"q5",question:"Any limits on WhatsApp messaging, such as approved templates or cost per message?",why:"The delivery channel is a dependency."}],
 answers:["Shift supervisor gets it first, plant head gets a daily summary.","Compressor load above 60% while production line is stopped for more than 20 minutes.","Not sure, reduce energy waste.","Pilot at one plant first.",null],
 followups:[{id:"f1",about:"q3",question:"You said \"reduce energy waste\". What does compressor energy cost per month today, and what reduction would make the pilot a success?",why:"A metric needs a baseline and a target."}],
 fanswers:["Compressors are roughly 4 lakh rupees a month. 10% saving in 3 months would justify rollout."],
 reviews:[
  {scores:{problem:4,users:3,metrics:2,scope:3,trace:4,risks:3},verdict:"Not ready: scope and metrics are too loose for engineering.",issues:[
   {severity:"high",section:"Scope",issue:"No out of scope list, and the draft implies rollout to all three customers.",fix:"Limit to the one plant pilot from Q4; list automatic shutdown and other equipment as out of scope."},
   {severity:"high",section:"Metrics",issue:"The cost target has no time frame.",fix:"Add \"3 months after pilot start\" from F1."},
   {severity:"medium",section:"Users",issue:"Plant head is listed with no stated need.",fix:"Add the daily summary need from Q1."},
   {severity:"medium",section:"Risks",issue:"No risk covers false alerts during planned maintenance.",fix:"Add an alert fatigue risk with a way to mark planned running."}]},
  {scores:{problem:5,users:4,metrics:4,scope:5,trace:4,risks:4},verdict:"Ready for engineering review once R6 is confirmed with the customer.",issues:[
   {severity:"medium",section:"Traceability",issue:"R6 (reply to mark an alert handled) has no source in the inputs.",fix:"Confirm with the plant head on the next call, or move it to assumptions."},
   {severity:"low",section:"Metrics",issue:"The 70% response target is proposed, not from the customer.",fix:"Validate the target in week 1 of the pilot."}]}],
 prd:{title:"Idle compressor alerts for cement plants",one_liner:"Tell the shift supervisor on WhatsApp within 20 minutes when compressors run while the line is stopped, and show the cost in rupees.",
  problem:"Compressors keep running at high load during production stops, mostly on night shifts. The plant learns about it only when the monthly bill arrives, weeks after the waste happened.",
  users:[{name:"Shift supervisor",need:"Know right away, on WhatsApp, when to switch off idle compressors.",primary:true},{name:"Plant head",need:"See daily waste in rupees and whether shifts acted on alerts."}],
  metrics:[{name:"Compressor energy cost",baseline:"About ₹4 lakh per month",target:"10% lower",timeframe:"3 months after pilot start",source:"F1",quote:"10% saving in 3 months would justify rollout"},{name:"Alerts acted on within 30 minutes",baseline:"No alerts today",target:"70% of alerts",timeframe:"Pilot period",source:null,quote:""}],
  requirements:[
   {id:"R1",text:"Detect compressor load above 60% while the production line is stopped for more than 20 minutes.",priority:"P0",source:"Q2",quote:"Compressor load above 60% while production line is stopped for more than 20 minutes"},
   {id:"R2",text:"Send the alert to the shift supervisor on WhatsApp, with no new app to install.",priority:"P0",source:"S2",quote:"They want alerts on WhatsApp, not another app"},
   {id:"R3",text:"Show wasted energy as cost in rupees as well as kWh.",priority:"P0",source:"S2",quote:"Can we also show cost in rupees, not just kWh?"},
   {id:"R4",text:"Send the plant head a daily summary of idle running, cost and alerts handled.",priority:"P1",source:"Q1",quote:"plant head gets a daily summary"},
   {id:"R5",text:"Evaluate the 20 minute window on the existing 5 minute sensor readings.",priority:"P1",source:"S2",quote:"sensor data comes in every 5 minutes"},
   {id:"R6",text:"Let the supervisor reply to mark an alert as handled or as planned running.",priority:"P1",source:null,quote:""}],
  out_of_scope:["Automatic compressor shutdown","Rollout to the other two cement customers before the pilot ends","Monitoring equipment other than compressors"],
  assumptions:["WhatsApp Business templates can be approved before pilot start (Q5 was skipped).","Production stop status is available from existing line data."],
  risks:[{risk:"Alert fatigue if planned maintenance triggers alerts",mitigation:"Supervisor can mark planned running; repeats suppressed for 2 hours."},{risk:"WhatsApp template approval delays launch",mitigation:"Fall back to SMS for the first two weeks."},{risk:"Line stop signal missing or delayed",mitigation:"Check signal quality in week 1 of the pilot."}]},
 stories:[
  {id:"US1",title:"Detect idle compressor running",as_a:"shift supervisor",i_want:"the system to detect compressors running above 60% load while the line is stopped for over 20 minutes",so_that:"I can switch them off before waste builds up",criteria:["Given the line is stopped and load is above 60% for 4 readings in a row, when the 4th reading arrives, then an idle event is created.","Given load drops below 60% before 20 minutes pass, then no event is created."],points:5,reqs:["R1","R5"]},
  {id:"US2",title:"WhatsApp alert to the supervisor",as_a:"shift supervisor",i_want:"a WhatsApp message when an idle event starts",so_that:"I hear about it on the floor without opening a dashboard",criteria:["Given an idle event is created, then the supervisor on shift gets a WhatsApp message within 2 minutes with the compressor, duration and cost so far.","Given the same compressor stays idle, then no repeat alert is sent for 2 hours."],points:5,reqs:["R2"]},
  {id:"US3",title:"Show waste in rupees",as_a:"shift supervisor",i_want:"to see the cost of idle running in rupees",so_that:"I understand how much the waste matters",criteria:["Given an idle event, then the alert shows kWh and cost in rupees using the plant tariff.","Given no tariff is set, then the alert shows kWh only and flags the missing plant setting."],points:3,reqs:["R3"]},
  {id:"US4",title:"Daily summary for the plant head",as_a:"plant head",i_want:"a morning summary of yesterday's idle running",so_that:"I can see waste and whether shifts acted",criteria:["Given it is 8 AM, then the plant head receives idle hours, cost and alerts handled for the previous day."],points:3,reqs:["R4"]},
  {id:"US5",title:"Mark planned running",as_a:"shift supervisor",i_want:"to reply PLANNED to an alert",so_that:"maintenance runs are not counted as waste",criteria:["Given an alert, when the supervisor replies PLANNED, then the event is marked planned and left out of waste totals."],points:2,reqs:["R6"]}]
};


let S,busy=false,curModel="",ollama={ok:null,models:[]},tick=null,t0=0;
function reset(mode){S={best:null,mode,stage:"home",inputs:[{label:"",text:""}],summary:"",questions:[],answers:[],followups:[],fanswers:[],versions:[],prd:null,stories:[],prog:{},note:{},log:[],tab:"prd",err:null,retry:null,thinkMsg:""};}

/* ---------- helpers ---------- */
const log=(who,text)=>{S.log.push({who,text});const el=$("logList");if(el)el.innerHTML=logHtml();};
const logHtml=()=>S.log.length?S.log.map(l=>`<li><b>${esc(l.who)}:</b> ${esc(l.text)}</li>`).join(""):"<li>Nothing yet.</li>";
function sources(){const m={};S.inputs.forEach((x,i)=>{if(x.text.trim())m["S"+(i+1)]={label:x.label||"Note "+(i+1),text:x.text}});S.questions.forEach((q,i)=>{if(S.answers[i])m["Q"+(i+1)]={label:"your answer to question "+(i+1),text:S.answers[i]}});S.followups.forEach((q,i)=>{if(S.fanswers[i])m["F"+(i+1)]={label:"your follow up answer",text:S.fanswers[i]}});return m;}
const words=t=>norm(t).split(" ").filter(w=>w.length>2);
const verified=(src,quote)=>{const m=sources();if(!(src&&quote&&m[src]))return false;const T=norm(m[src].text),Q=norm(quote);if(Q.length>3&&T.includes(Q))return true;
 const qw=words(quote);if(qw.length<3)return false;const tw=new Set(words(m[src].text));return qw.filter(w=>tw.has(w)).length/qw.length>=0.85;};
const srcBlock=()=>Object.entries(sources()).map(([k,v])=>`[${k}] ${v.label}\n${v.text}`).join("\n\n");
const qaBlock=()=>S.questions.map((q,i)=>`Q${i+1}: ${q.question}\nAnswer: ${S.answers[i]||"(skipped, treat as an open assumption)"}`).join("\n")+"\n"+S.followups.map((q,i)=>`F${i+1}: ${q.question}\nAnswer: ${S.fanswers[i]||"(skipped)"}`).join("\n");
const pack=()=>({sources:srcBlock(),qa:qaBlock()});
const unverifiedCount=()=>(S.prd?.requirements||[]).filter(r=>!verified(r.source,r.quote)).length;

/* ---------- screens ---------- */
function render(){const st=STAGES[S.stage]||[1,""];
 $("app").innerHTML=(S.mode==="demo"?`<div class="notice info">You're watching a recorded example with sample notes. <button class="link" data-act="exitDemo">Exit example</button></div>`:"")+
  `<div class="steps"><div class="steps-text">Step ${st[0]} of 4 · ${st[1]}</div><div class="track"><span style="width:${st[0]*25}%"></span></div></div>`+
  ({home,thinking,questions:()=>questionsView(false),followups:()=>questionsView(true),working,done}[S.stage])();
 startTimer();}

function ollamaBanner(){
 if(ollama.ok===false)return `<div class="notice bad">Ollama isn't running, so Spec Agent can't write yet. Open the Ollama app from the Start menu, then check again.<div class="row"><button class="btn quiet" data-act="checkModel">Check again</button></div></div>`;
 if(ollama.ok&&!ollama.models.length)return `<div class="notice warn">Ollama is running but no model is installed yet. Open PowerShell and run <b>ollama pull qwen2.5:7b</b>, then check again.<div class="row"><button class="btn quiet" data-act="checkModel">Check again</button></div></div>`;
 return "";}

function home(){
 return `${ollamaBanner()}${S.homeErr&&!S.inputs.some(x=>x.text.trim())?`<div class="notice warn">Paste at least one note to continue, or use the example notes.</div>`:""}<h1>Turn messy notes into a clear PRD</h1>
 <p class="lead">Paste whatever you have: call notes, an email, a feature request. Spec Agent asks you a few questions, writes the PRD, reviews it, and turns it into user stories.</p>
 ${S.inputs.map((x,i)=>`<div class="field"><label class="field-label" for="lab${i}">Note ${i+1}${S.inputs.length>1?` <button class="link small" data-act="removeNote" data-i="${i}">Remove</button>`:""}</label>
  <input type="text" id="lab${i}" data-i="${i}" data-f="label" placeholder="Where is this from? For example: customer call" value="${esc(x.label)}" style="margin-bottom:8px">
  <textarea id="txt${i}" data-i="${i}" data-f="text" placeholder="Paste the text here" aria-label="Note ${i+1} text">${esc(x.text)}</textarea></div>`).join("")}
 <button class="link" data-act="addNote">+ Add another note</button>
 <div class="row actions"><button class="btn" data-act="start">Continue</button><button class="btn quiet" data-act="example">Use example notes</button></div>
 <p class="small muted" style="margin-top:14px">Want to see it first? <button class="link small" data-act="demo">Watch a 20 second demo</button></p>
 <div class="how"><div><b>Paste</b>Your raw notes</div><div><b>Answer</b>A few quick questions</div><div><b>Review</b>Drafts are checked and improved</div><div><b>Export</b>PRD and Jira stories</div></div>
 <p class="small muted" style="margin-top:20px">Runs on a free model on this computer. Nothing you paste leaves your machine.</p>`;}

function thinking(){
 return `<h1>${esc(S.thinkMsg||"One moment")}</h1><p class="lead">${S.mode==="demo"?"Recorded example, so this is quick.":"This can take a minute on your laptop."} <span id="secs"></span></p>
 ${S.err?"":`<ul class="checks"><li><span class="ic work"></span><div>Working on it</div></li></ul>`}${errBox()}`;}

function questionsView(fu){
 const qs=fu?S.followups:S.questions,ans=fu?S.fanswers:S.answers,demo=S.mode==="demo";
 return `<h1>${fu?"Can you be a bit more specific?":"A few questions first"}</h1>
 <p class="lead">${fu?"A couple of answers were vague. Sharper answers make a much better PRD.":"Good PRDs start with clear answers. Answer what you can and skip what you don't know. Skipped questions are listed as assumptions."}</p>
 ${!fu&&S.summary?`<div class="notice"><b>What we understood:</b> ${esc(S.summary)}</div>`:""}
 ${qs.map((q,i)=>`<div class="q"><p class="q-text">${esc(q.question)}</p><p class="q-why">Why it matters: ${esc(q.why)}</p>
  ${ans[i]===null?`<div class="skipped">Skipped. This will be listed as an assumption. ${demo?"":`<button class="link small" data-act="unskip" data-i="${i}">Undo</button>`}</div>`
  :`<textarea class="short" data-ans="${i}" aria-label="Your answer" placeholder="Your answer" ${demo?"readonly":""}>${esc(ans[i]||"")}</textarea>${demo?"":`<button class="link small" data-act="skip" data-i="${i}">Skip this question</button>`}`}</div>`).join("")}
 <div class="row actions"><button class="btn" data-act="${fu?"submitFollow":"submitAnswers"}" ${demo?"disabled":""}>${fu?"Continue":"Write my PRD"}</button>${fu||demo?"":`<button class="btn quiet" data-act="back">Back</button>`}</div>`;}

function working(){
 const items=[["questions","Questions answered"],["draft","Writing the first draft"],["review","Reviewing and improving the draft"],["stories","Writing user stories"]];
 return `<h1>Writing your PRD</h1><p class="lead">${S.mode==="demo"?"Recorded example, so this moves fast.":"This usually takes a few minutes on your laptop. You can leave this window open."} <span id="secs"></span></p>
 <ul class="checks">${items.map(([k,t])=>{const st=S.prog[k]||"";return `<li><span class="ic ${S.err&&st==="work"?"":st}"></span><div><div class="${st?"":"pending"}">${t}</div>${S.note[k]?`<div class="sub">${esc(S.note[k])}</div>`:""}</div></li>`}).join("")}</ul>
 ${errBox()}${logBox("What the agents are doing")}`;}

function errBox(){return S.err?`<div class="notice bad">${esc(S.err)}<div class="row"><button class="btn quiet" data-act="retry">Try again</button><button class="link" data-act="restart">Start over</button></div></div>`:"";}
const logBox=t=>`<details class="log"><summary>${t}</summary><ol id="logList">${logHtml()}</ol></details>`;

function done(){
 const p=S.prd,reqs=p.requirements||[],un=unverifiedCount(),last=S.versions[S.best??S.versions.length-1],pts=S.stories.reduce((a,s)=>a+(Number(s.points)||0),0);
 const tabs=[["prd","PRD"],["feedback","Reviewer feedback"],["stories","User stories"]];
 return `<h1>${esc(p.title)}</h1><p class="lead" style="margin-bottom:8px">${esc(p.one_liner)}</p>
 <div class="summary"><span>Quality score <strong>${avg(last.review).toFixed(1)} / 5</strong></span><span><strong>${reqs.length-un} of ${reqs.length}</strong> requirements traced to your notes</span><span><strong>${S.stories.length}</strong> user stories</span></div>
 ${avg(last.review)<4?`<div class="notice">The reviewer still sees gaps (score ${avg(last.review).toFixed(1)} / 5). Open <b>Reviewer feedback</b> to see exactly what to fix. A larger model usually scores higher.</div>`:""}${un?`<div class="notice warn">${un===1?"1 requirement doesn't":un+" requirements don't"} have a clear source in your notes yet. ${un===1?"It's":"They're"} highlighted below. Check before you share the PRD.</div>`:""}
 <div class="tabs" role="tablist">${tabs.map(([k,t])=>`<button class="tab" role="tab" aria-selected="${S.tab===k}" data-act="tab" data-k="${k}">${t}</button>`).join("")}</div>
 <div class="doc">${({prd:prdTab,feedback:feedbackTab,stories:storiesTab}[S.tab])()}</div>
 <div class="export"><div class="row"><button class="btn" data-act="dlPdf">Download PDF</button><button class="btn quiet" data-act="dlDocx">Download Word</button><button class="btn quiet" data-act="dlCsv">Download stories for Jira</button><button class="btn quiet" data-act="cpMd">Copy text</button></div><p class="toast" id="toast" style="margin:10px 0 0"></p>
 <p style="margin-top:16px"><button class="link" data-act="restart">Start a new PRD</button></p></div>
 ${logBox("What the agents did")}`;}

function prdTab(){const p=S.prd;
 return `<h2>Problem</h2><p>${esc(p.problem)}</p>
 <h2>Who it's for</h2><ul class="clean">${(p.users||[]).map(u=>`<li><b>${esc(u.name)}</b>${u.primary?" (main user)":""}: ${esc(u.need)}</li>`).join("")}</ul>
 <h2>How we'll measure success</h2><table><thead><tr><th>Goal</th><th>Today</th><th>Target</th><th>By when</th></tr></thead><tbody>${(p.metrics||[]).map(m=>`<tr><td>${esc(m.name)}${m.source?"":` <span class="muted small">(suggested)</span>`}</td><td>${esc(m.baseline)}</td><td>${esc(m.target)}</td><td>${esc(m.timeframe)}</td></tr>`).join("")}</tbody></table>
 <h2>Requirements</h2>${(p.requirements||[]).map(reqView).join("")}
 <h2>Not in scope</h2><ul class="clean">${(p.out_of_scope||[]).map(x=>`<li>${esc(x)}</li>`).join("")}</ul>
 <h2>Assumptions</h2><ul class="clean">${(p.assumptions||[]).map(x=>`<li>${esc(x)}</li>`).join("")}</ul>
 <h2>Risks</h2><ul class="clean">${(p.risks||[]).map(r=>`<li><b>${esc(r.risk)}.</b> Plan: ${esc(r.mitigation)}</li>`).join("")}</ul>`;}
function reqView(r){const m=sources(),ok=verified(r.source,r.quote),pr=String(r.priority||"").toUpperCase();
 const from=ok?`<div class="from ok">From ${esc(m[r.source].label)}: “${esc(r.quote)}”</div>`:(r.source&&m[r.source])?`<div class="from no">The quote wasn't found in ${esc(m[r.source].label)}. Check this one.</div>`:`<div class="from no">No source yet. Confirm this with the customer before building.</div>`;
 return `<div class="req ${ok?"":"flag"}"><div class="req-head"><b>${esc(r.id)}</b><span class="tag ${pr==="P0"?"must":""}">${esc(PRI[pr]||pr)}</span></div><div>${esc(r.text)}</div>${from}</div>`;}
function feedbackTab(){
 return `<p class="muted" style="margin-top:16px">Each draft is scored from 1 to 5. The app checks sources, goals, scope and risks itself; the reviewer agent judges how clear the problem and the user are. Under 4, the draft goes back for another round, as long as it keeps improving.</p>`+S.versions.map((v,i)=>{const sc=avg(v.review);
  return `<div class="draft"><div class="draft-head"><h3>Draft ${i+1}${S.versions.length>1&&i===(S.best??S.versions.length-1)?` <span class="tag must">Used</span>`:""}</h3><span><span class="score-big" style="font-size:28px">${sc.toFixed(1)}</span> <span class="muted">/ 5</span></span></div><p class="muted">${esc(v.review.verdict)}</p>
  <div class="bars">${DIMS.map(([k,n])=>{const s=Number(v.review.scores?.[k])||0;return `<span>${n}</span><div class="bar-t"><span class="${s<4?"low":""}" style="width:${s*20}%"></span></div><span>${s}</span>`}).join("")}</div>
  ${(v.review.issues||[]).length?`<h3 style="margin-top:6px">What to fix</h3>`+(v.review.issues||[]).map(x=>`<div class="fb"><span class="sev ${esc(x.severity)}">${esc(String(x.severity||"").replace(/^./,c=>c.toUpperCase()))}</span><b>${esc(x.section)}:</b> ${esc(x.issue)}<div class="fix">Fix: ${esc(x.fix)}</div></div>`).join(""):`<p class="muted">No issues found.</p>`}</div>`}).join("");}
function storiesTab(){const pts=S.stories.reduce((a,s)=>a+(Number(s.points)||0),0);
 return `<p class="muted" style="margin-top:16px">${S.stories.length} stories, ${pts} points in total. Download them as a CSV to import into Jira or ClickUp.</p>`+S.stories.map(s=>`<div class="story"><div class="story-head"><h3>${esc(s.title)}</h3><span class="small muted">${esc(s.points)} points · covers ${esc((s.reqs||[]).join(", "))}</span></div>
  <p style="margin:6px 0 0">As a ${esc(s.as_a)}, I want ${esc(s.i_want)}, so that ${esc(s.so_that)}.</p><p class="small muted" style="margin:10px 0 0">Done when:</p><ol>${(s.criteria||[]).map(c=>`<li>${esc(c)}</li>`).join("")}</ol></div>`).join("");}

/* ---------- timer ---------- */
function startTimer(){clearInterval(tick);if(S.mode!=="live"||!(S.stage==="working"||S.stage==="thinking")||S.err)return;if(!t0)t0=Date.now();
 const upd=()=>{const e=$("secs");if(e){const s=Math.round((Date.now()-t0)/1000);e.textContent=`${s<60?s+(s===1?" second":" seconds"):Math.floor(s/60)+" min "+(s%60)+" sec"} so far.`}};upd();tick=setInterval(upd,1000);}
const stepStart=()=>{t0=Date.now();};

/* ---------- exports ---------- */
const slug=()=>norm(S.prd?.title).replace(/ /g,"_").slice(0,50)||"prd";
let toastT=null;const toast=(t,keep)=>{const e=$("toast");if(!e)return;clearTimeout(toastT);e.textContent=t;if(!keep)toastT=setTimeout(()=>{if(e)e.textContent=""},2600)};
async function copy(t,msg){try{await navigator.clipboard.writeText(t);toast(msg)}catch(e){toast("Copy didn't work. Try Download instead.")}}
function save(filename,data){const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([data],{type:"text/plain"}));a.download=filename;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500);toast("Saved "+filename);}
function toMd(){const p=S.prd,v=S.versions[S.best??S.versions.length-1],m=sources();return [`# ${p.title}`,"",`> ${p.one_liner}`,"",`Quality score: ${avg(v.review).toFixed(1)} of 5 after ${S.versions.length} draft(s)`,"","## Problem","",p.problem,"","## Who it's for","",...(p.users||[]).map(u=>`* **${u.name}${u.primary?" (main user)":""}:** ${u.need}`),"","## How we'll measure success","","| Goal | Today | Target | By when |","| --- | --- | --- | --- |",...(p.metrics||[]).map(x=>`| ${x.name} | ${x.baseline} | ${x.target} | ${x.timeframe} |`),"","## Requirements","",...(p.requirements||[]).flatMap(r=>[`**${r.id} (${PRI[String(r.priority).toUpperCase()]||r.priority}):** ${r.text}`,verified(r.source,r.quote)?`  Source: ${m[r.source].label}, "${r.quote}"`:"  Source: NOT VERIFIED, confirm before building",""]),"## Not in scope","",...(p.out_of_scope||[]).map(x=>"* "+x),"","## Assumptions","",...(p.assumptions||[]).map(x=>"* "+x),"","## Risks","",...(p.risks||[]).map(r=>`* **${r.risk}.** Plan: ${r.mitigation}`),"","## User stories","",...S.stories.flatMap(s=>[`### ${s.title} (${s.points} points)`,"",`As a ${s.as_a}, I want ${s.i_want}, so that ${s.so_that}.`,"","Done when:",...(s.criteria||[]).map(c=>"* "+c),""]),"## Source notes","",...Object.entries(m).filter(([k])=>k[0]==="S").map(([k,s])=>`**${s.label}:** ${s.text}`)].join("\n");}
/* PRD laid out as simple blocks, used for both the PDF and the Word file */
function prdBlocks(){const p=S.prd,v=S.versions[S.best??S.versions.length-1],m=sources(),B=[];
 const today=new Date().toLocaleDateString(undefined,{day:"numeric",month:"long",year:"numeric"});
 B.push({t:"title",text:p.title},{t:"sub",text:p.one_liner},{t:"meta",text:`Written with Spec Agent on ${today} · Quality score ${avg(v.review).toFixed(1)} of 5 · ${(p.requirements||[]).length-unverifiedCount()} of ${(p.requirements||[]).length} requirements traced to source notes`});
 B.push({t:"h",text:"Problem"},{t:"p",text:p.problem});
 B.push({t:"h",text:"Who it's for"},{t:"bullets",items:(p.users||[]).map(u=>`${u.name}${u.primary?" (main user)":""}: ${u.need}`)});
 B.push({t:"h",text:"How we'll measure success"},{t:"table",widths:[3200,2200,1700,1900],head:["Goal","Today","Target","By when"],rows:(p.metrics||[]).map(x=>[x.name+(x.source?"":" (suggested)"),x.baseline,x.target,x.timeframe])});
 B.push({t:"h",text:"Requirements"},{t:"table",widths:[700,4300,1200,2800],head:["ID","Requirement","Priority","Source"],rows:(p.requirements||[]).map(r=>[r.id,r.text,PRI[String(r.priority).toUpperCase()]||r.priority,verified(r.source,r.quote)?`${m[r.source].label.replace(/^./,c=>c.toUpperCase())}: "${r.quote}"`:"Not verified. Confirm before building."])});
 if(unverifiedCount())B.push({t:"note",text:"Requirements marked \"Not verified\" could not be matched to the source notes."});
 B.push({t:"h",text:"Not in scope"},{t:"bullets",items:p.out_of_scope||[]});
 B.push({t:"h",text:"Assumptions"},{t:"bullets",items:p.assumptions||[]});
 B.push({t:"h",text:"Risks"},{t:"table",head:["Risk","Plan"],rows:(p.risks||[]).map(r=>[r.risk,r.mitigation])});
 B.push({t:"h",text:"User stories"});
 S.stories.forEach(st=>{B.push({t:"h3",text:`${st.title} (${st.points} points)`},{t:"p",text:`As a ${st.as_a}, I want ${st.i_want}, so that ${st.so_that}.`},{t:"p",lead:"Done when:",text:""},{t:"bullets",items:st.criteria||[]});});
 B.push({t:"h",text:"Source notes"});
 Object.entries(m).filter(([k])=>k[0]==="S").forEach(([k,x])=>B.push({t:"p",lead:x.label+":",text:x.text}));
 return B;}
async function exportFile(kind){if(!window.specAgent){toast("Open this inside the Spec Agent app to save files.");return;}
 const name=S.prd?.title||"PRD";toast(kind==="pdf"?"Creating the PDF...":"Creating the Word file...",true);
 try{const r=kind==="pdf"?await window.specAgent.exportPdf(prdBlocks(),name):await window.specAgent.exportDocx(prdBlocks(),name);
  clearTimeout(toastT);const e=$("toast");if(!e)return;
  if(r?.canceled){e.textContent="";return}
  if(r?.error){e.textContent=r.error;return}
  S.lastFile=r.file;e.innerHTML=`Saved ${esc(r.file.split(/[\\/]/).pop())}. <button class="link small" data-act="showFile">Show in folder</button>`;}
 catch(err){toast("Saving failed: "+(err?.message||"unknown error"))}}
function toCsv(){const q=v=>'"'+String(v??"").replace(/"/g,'""')+'"';return ["Summary,Description,Acceptance Criteria,Story Points,Labels",...S.stories.map(s=>[q(s.title),q(`As a ${s.as_a}, I want ${s.i_want}, so that ${s.so_that}.`),q((s.criteria||[]).join("\n")),q(s.points),q((s.reqs||[]).join(" "))].join(","))].join("\n");}

/* ---------- agents ---------- */
const ask=async(agent,data)=>{if(!window.specAgent)throw new Error("Open this inside the Spec Agent app.");const r=await window.specAgent.run(agent,data);if(!r||r.error){const err=new Error(r?.error||"No answer from the model.");err.code=r?.code;throw err;}return r.result;};
function fail(e,retry){busy=false;S.err=e?.message||"Something went wrong.";S.retry=retry;log("System",S.err);render();if(e&&(e.code==="ollama_down"||e.code==="model_missing"))checkModel();}
const think=msg=>{S.stage="thinking";S.thinkMsg=msg;S.err=null;stepStart();render();};

async function startDiscovery(){
 if(!S.inputs.some(x=>x.text.trim())){S.homeErr=true;render();const t=$("txt0");if(t)t.focus();return;}
 S.inputs=S.inputs.filter(x=>x.text.trim());busy=true;log("System",`Started with ${S.inputs.length} note(s), using ${curModel||"the local model"}.`);
 think("Reading your notes");
 try{const r=await ask("discovery",{sources:srcBlock()});S.summary=r.summary||"";S.questions=(r.questions||[]).slice(0,6);if(!S.questions.length)throw new Error("The model didn't come up with any questions. Try again.");
  S.answers=S.questions.map(()=> "");log("Discovery agent",`Asked ${S.questions.length} questions.`);busy=false;S.stage="questions";render();}
 catch(e){fail(e,startDiscovery)}}
async function runPushback(){busy=true;log("You",`Answered ${S.answers.filter(Boolean).length} of ${S.questions.length} questions.`);think("Checking your answers");
 try{const r=await ask("pushback",pack());S.followups=(r.followups||[]).slice(0,2);S.fanswers=S.followups.map(()=> "");
  if(S.followups.length){log("Discovery agent",`Asked ${S.followups.length} follow up question(s) about vague answers.`);busy=false;S.stage="followups";render();}
  else{log("Discovery agent","All answers were clear enough.");runWriting();}}
 catch(e){fail(e,runPushback)}}
/* Objective checks done by the app itself: same draft, same score, every time. */
const filled=v=>{const t=String(v??"").trim().toLowerCase();return !!t&&!["...","n/a","na","tbd","unknown","none","null","-"].includes(t);};
function codeChecks(prd){const reqs=prd.requirements||[],mets=prd.metrics||[],oos=(prd.out_of_scope||[]).filter(filled),risks=(prd.risks||[]).filter(r=>filled(r.risk)&&filled(r.mitigation));const m=sources(),issues=[];
 const ok=reqs.filter(r=>verified(r.source,r.quote)).length;
 reqs.filter(r=>!verified(r.source,r.quote)).forEach(r=>issues.push({severity:"high",section:"Sources",issue:`${r.id} is not backed by your notes${r.source&&m[r.source]?`: the quote was not found in ${m[r.source].label}`:""}.`,fix:`For ${r.id}, copy the exact words from the note it came from (S1, S2, Q1...) into "quote", or move it to assumptions.`}));
 const full=mets.filter(x=>filled(x.baseline)&&filled(x.target)&&filled(x.timeframe));
 mets.filter(x=>!full.includes(x)).forEach(x=>issues.push({severity:"high",section:"Goals",issue:`The goal "${x.name||"unnamed"}" is missing ${[!filled(x.baseline)&&"today's number",!filled(x.target)&&"a target",!filled(x.timeframe)&&"a time frame"].filter(Boolean).join(" and ")}.`,fix:"Fill it from the notes or answers. If the notes have no number, say so in assumptions."}));
 if(!mets.length)issues.push({severity:"high",section:"Goals",issue:"There is no success goal.",fix:"Add at least one goal with today's number, a target and a time frame."});
 if(oos.length<2)issues.push({severity:"medium",section:"Scope",issue:"The not in scope list is too short.",fix:"List at least 2 things this version will not do."});
 if(risks.length<2)issues.push({severity:"medium",section:"Risks",issue:"Fewer than 2 risks have a plan.",fix:"Add at least 2 risks, each with a mitigation."});
 const sc=(n,steps)=>steps.findIndex(t=>n<t)<0?5:[1,3,4,5][steps.findIndex(t=>n<t)];
 return {scores:{trace:reqs.length?Math.max(1,Math.round(1+4*ok/reqs.length)):1,metrics:mets.length?Math.max(1,Math.round(1+4*full.length/mets.length)):1,scope:sc(oos.length,[1,2,3]),risks:sc(risks.length,[1,2,3])},issues};}
function merge(llm,prd){const c=codeChecks(prd),sc={...(llm.scores||{})};["problem","users"].forEach(k=>{sc[k]=Math.min(5,Math.max(1,Math.round(Number(sc[k])||3)))});Object.assign(sc,c.scores);
 const judged=(llm.issues||[]).filter(x=>!/source|trace|metric|goal|scope|risk/i.test(String(x.section||""))).slice(0,3);
 return {scores:sc,verdict:llm.verdict||"",issues:[...c.issues,...judged].slice(0,6),checked:c.issues.length};}
async function runWriting(){busy=true;S.stage="working";S.err=null;S.prog.questions="done";stepStart();render();
 try{let prd=S.prd;
  if(!prd){S.prog.draft="work";render();prd=await ask("writer",{...pack(),prev:null,issues:null});S.prd=prd;log("Writer agent",`Wrote draft 1 with ${(prd.requirements||[]).length} requirements.`);}
  S.prog.draft="done";let stalled=false;
  while(true){
   if(!(S.versions.length&&S.versions.at(-1).prd===prd)){S.prog.review="work";S.note.review=`Reviewing draft ${S.versions.length+1}`;render();
    const r=merge(await ask("critic",{...pack(),prd}),prd);S.versions.push({prd,review:r});log("Reviewer",`Draft ${S.versions.length} scored ${avg(r).toFixed(1)} out of 5. ${r.checked} problem(s) found by the app's own checks.`);
    if(S.versions.length>1&&avg(r)<=Math.max(...S.versions.slice(0,-1).map(v=>avg(v.review)))){stalled=true;}}
   const best=Math.max(...S.versions.map(v=>avg(v.review)));if(best>=4||S.versions.length>=3||stalled)break;
   const last=S.versions.at(-1);S.note.review=`Draft ${S.versions.length} scored ${avg(last.review).toFixed(1)}. Writing draft ${S.versions.length+1} with ${last.review.issues.length} fixes.`;render();
   prd=await ask("writer",{...pack(),prev:prd,issues:last.review.issues.map((x,n)=>`${n+1}. [${x.section}] ${x.issue} Fix: ${x.fix}`)});S.prd=prd;log("Writer agent",`Wrote draft ${S.versions.length+1}.`);}
  const bi=S.versions.reduce((b,v,i,a)=>avg(v.review)>avg(a[b].review)?i:b,0);S.best=bi;S.prd=S.versions[bi].prd;
  const first=avg(S.versions[0].review),top=avg(S.versions[bi].review);S.prog.review="done";
  S.note.review=S.versions.length===1?`Scored ${top.toFixed(1)} on the first draft.`:top>first?`Score improved from ${first.toFixed(1)} to ${top.toFixed(1)}. Using draft ${bi+1}.`:`Draft 1 scored ${first.toFixed(1)}. Another attempt didn't improve it, so draft 1 is used and the open fixes are listed for you.`;
  log("System",S.note.review);runStories();}
 catch(e){fail(e,runWriting)}}
async function runStories(){busy=true;S.err=null;S.prog.stories="work";render();
 try{const r=await ask("planner",{prd:S.prd});S.stories=r.stories||[];S.prog.stories="done";S.note.stories=`${S.stories.length} stories ready.`;log("Planner agent",`Wrote ${S.stories.length} user stories.`);busy=false;S.stage="done";render();window.scrollTo(0,0);}
 catch(e){fail(e,runStories)}}

/* ---------- recorded demo ---------- */
async function runDemo(){reset("demo");busy=true;S.inputs=SAMPLE_INPUTS.map(x=>({...x}));render();await sleep(1500);
 think("Reading your notes");await sleep(1200);
 S.summary=DEMO.summary;S.questions=DEMO.questions;S.answers=DEMO.answers.slice();log("Discovery agent",`Asked ${S.questions.length} questions.`);S.stage="questions";render();await sleep(3200);if(S.mode!=="demo")return;
 log("You","Answered 4 questions and skipped 1.");think("Checking your answers");await sleep(1000);if(S.mode!=="demo")return;
 S.followups=DEMO.followups;S.fanswers=DEMO.fanswers.slice();log("Discovery agent","Pushed back on a vague goal: \"reduce energy waste\" had no number.");S.stage="followups";render();await sleep(3000);if(S.mode!=="demo")return;
 S.stage="working";S.prog={questions:"done",draft:"work"};render();await sleep(1300);if(S.mode!=="demo")return;
 log("Writer agent","Wrote draft 1.");S.prog.draft="done";S.prog.review="work";S.note.review="Reviewing draft 1";render();await sleep(1200);if(S.mode!=="demo")return;
 S.versions.push({review:DEMO.reviews[0]});log("Reviewer agent",`Draft 1 scored ${avg(DEMO.reviews[0]).toFixed(1)} with 4 things to fix.`);S.note.review=`Draft 1 scored ${avg(DEMO.reviews[0]).toFixed(1)}. Writing draft 2 with the fixes.`;render();await sleep(1500);if(S.mode!=="demo")return;
 log("Writer agent","Wrote draft 2.");S.note.review="Reviewing draft 2";render();await sleep(1100);if(S.mode!=="demo")return;
 S.versions.push({review:DEMO.reviews[1]});log("Reviewer agent",`Draft 2 scored ${avg(DEMO.reviews[1]).toFixed(1)}. Passed.`);S.prog.review="done";S.note.review=`Score went from ${avg(DEMO.reviews[0]).toFixed(1)} to ${avg(DEMO.reviews[1]).toFixed(1)} over 2 drafts.`;S.prog.stories="work";render();await sleep(1200);if(S.mode!=="demo")return;
 S.prd=DEMO.prd;S.stories=DEMO.stories;S.prog.stories="done";log("Planner agent",`Wrote ${S.stories.length} user stories.`);busy=false;S.stage="done";render();window.scrollTo(0,0);}

/* ---------- events ---------- */
$("app").addEventListener("input",e=>{const t=e.target;
 if(t.dataset.f!==undefined){S.inputs[+t.dataset.i][t.dataset.f]=t.value;}
 if(t.dataset.ans!==undefined){(S.stage==="followups"?S.fanswers:S.answers)[+t.dataset.ans]=t.value;}});
$("app").addEventListener("click",e=>{const b=e.target.closest("[data-act]");if(!b||b.disabled)return;const act=b.dataset.act,i=+b.dataset.i;
 const ans=S.stage==="followups"?S.fanswers:S.answers;
 ({
  addNote:()=>{S.inputs.push({label:"",text:""});render();const n=$("lab"+(S.inputs.length-1));if(n)n.focus();},
  removeNote:()=>{S.inputs.splice(i,1);render();},
  example:()=>{S.inputs=SAMPLE_INPUTS.map(x=>({...x}));render();},
  start:()=>{if(!busy)startDiscovery();},
  demo:()=>{if(!busy)runDemo();},
  exitDemo:()=>{busy=false;reset("live");render();},
  back:()=>{S.stage="home";render();},
  skip:()=>{ans[i]=null;render();},
  unskip:()=>{ans[i]="";render();},
  submitAnswers:()=>{S.answers=S.answers.map(a=>a===null?null:(String(a).trim()||null));runPushback();},
  submitFollow:()=>{S.fanswers=S.fanswers.map(a=>a===null?null:(String(a).trim()||null));runWriting();},
  tab:()=>{S.tab=b.dataset.k;render();},
  dlPdf:()=>exportFile("pdf"),
  dlDocx:()=>exportFile("docx"),
  showFile:()=>{if(S.lastFile&&window.specAgent)window.specAgent.showFile(S.lastFile);},
  dlCsv:()=>save(slug()+"_stories.csv",toCsv()),
  cpMd:()=>copy(toMd(),"Copied"),
  retry:()=>{if(S.retry){S.err=null;S.retry();}},
  restart:()=>{busy=false;reset("live");render();},
  checkModel:()=>checkModel()
 }[act]||(()=>{}))();});

/* ---------- model picker ---------- */
async function checkModel(){
 if(!window.specAgent){ollama={ok:false,models:[]};$("mlabel").textContent="Open in the Spec Agent app";$("mdot").className="dot off";return;}
 const st=await window.specAgent.status();ollama={ok:st.ok,models:st.models||[]};curModel=st.current;
 if(st.ok&&st.models.length&&!st.models.includes(curModel))curModel=await window.specAgent.setModel(st.models[0]);
 $("mdot").className="dot "+(st.ok&&st.models.length?"on":"off");
 $("mlabel").textContent=!st.ok?"Ollama not running":!st.models.length?"No model installed":curModel;
 $("mstatus").textContent=!st.ok?"Ollama isn't running. Open the Ollama app, then check again.":!st.models.length?"No models yet. In PowerShell run: ollama pull qwen2.5:7b":"Connected to Ollama on this computer.";
 $("msel").innerHTML=st.models.map(m=>`<option ${m===curModel?"selected":""}>${esc(m)}</option>`).join("");$("msel").disabled=!st.models.length;
 if(S.stage==="home")render();}
const pop=$("modelPop");
$("modelBtn").onclick=()=>{pop.hidden=!pop.hidden;$("modelBtn").setAttribute("aria-expanded",String(!pop.hidden));if(!pop.hidden)checkModel();};
$("mclose").onclick=()=>{pop.hidden=true;$("modelBtn").setAttribute("aria-expanded","false");};
$("mrefresh").onclick=checkModel;
$("msel").onchange=async e=>{curModel=await window.specAgent.setModel(e.target.value);$("mlabel").textContent=curModel;};
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!pop.hidden){pop.hidden=true;$("modelBtn").setAttribute("aria-expanded","false");}});

reset("live");render();checkModel();
}
