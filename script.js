const $ = id => document.getElementById(id);
const STORAGE = "reviewer10_data";
const defaultData = {name:"Learner",bio:"",theme:"blue",background:"gradient",customBg:"",endpoint:"",token:"",stats:{quizzes:0,answered:0,correct:0,best:0,history:[]}};
let data = loadData(), attachments = [], quiz = [], quizIndex = 0, quizScore = 0, quizLocked = false;

function loadData(){try{return {...defaultData,...JSON.parse(localStorage.getItem(STORAGE)||"{}")}}catch{return structuredClone(defaultData)}}
function saveData(){localStorage.setItem(STORAGE,JSON.stringify(data));}
function toast(msg){const t=$("toast");t.textContent=msg;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),2300)}
function escapeHTML(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function applyAppearance(){
 document.body.classList.remove("theme-midnight","theme-violet","theme-green","bg-plain","bg-night","custom-bg");
 if(data.theme!=="blue")document.body.classList.add("theme-"+data.theme);
 if(data.background==="plain")document.body.classList.add("bg-plain");
 if(data.background==="night")document.body.classList.add("bg-night");
 if(data.customBg){document.body.classList.add("custom-bg");document.body.style.backgroundImage=`linear-gradient(#061d3b66,#061d3b66),url("${data.customBg}")`;}
 else document.body.style.backgroundImage="";
 $("themeSelect").value=data.theme;$("backgroundSelect").value=data.background;
}
function renderProfile(){
 $("welcomeName").textContent=data.name||"Learner";$("userName").value=data.name||"";$("userBio").value=data.bio||"";
 $("profileAvatar").textContent=(data.name||"L").trim().charAt(0).toUpperCase()||"👤";
 $("openProfile").textContent=(data.name||"L").trim().charAt(0).toUpperCase()||"👤";
}
function renderStats(){
 const s=data.stats,acc=s.answered?Math.round(s.correct/s.answered*100):0;
 $("accuracy").textContent=acc+"%";$("highestScore").textContent=s.best+"%";$("quizCount").textContent=s.quizzes;
 $("statsAccuracy").textContent=acc+"%";$("statsQuizzes").textContent=s.quizzes;$("statsAnswered").textContent=s.answered;$("statsCorrect").textContent=s.correct;$("statsBest").textContent=s.best+"%";
 $("historyList").innerHTML=s.history.length?s.history.slice(0,8).map(x=>`<div class="history-item"><span>${escapeHTML(x.title)} · ${escapeHTML(x.date)}</span><strong>${x.score}%</strong></div>`).join(""):"No quiz attempts yet.";
}
function switchPage(page){
 document.querySelectorAll(".tab").forEach(b=>b.classList.toggle("active",b.dataset.page===page));
 document.querySelectorAll(".page").forEach(p=>p.classList.toggle("active",p.id==="page-"+page));
 window.scrollTo({top:0,behavior:"smooth"});
}
document.querySelectorAll(".tab").forEach(b=>b.addEventListener("click",()=>switchPage(b.dataset.page)));
$("openProfile").onclick=()=>switchPage("profile");$("menuBtn").onclick=()=>switchPage("review");

$("fileInput").addEventListener("change",async e=>{
 const files=[...e.target.files];
 for(const f of files){
  if(f.size>12*1024*1024){toast(f.name+" is over 12 MB; skipped.");continue;}
  const item={name:f.name,type:f.type||"application/octet-stream",size:f.size};
  if(f.type.startsWith("image/")||f.type.startsWith("audio/"))item.dataUrl=await readDataURL(f);
  else if(/\.(txt|md|csv|json|html)$/i.test(f.name))item.text=await f.text();
  else if(/\.pdf$/i.test(f.name))item.note="PDF attached. Text extraction requires an AI backend or a PDF text-extraction feature.";
  else if(/\.docx?$/i.test(f.name))item.note="Word document attached. Text extraction requires an AI backend or document parser.";
  else item.note="File attached; this file type is not locally parsed.";
  attachments.push(item);
 }
 renderAttachments();e.target.value="";
});
function readDataURL(file){return new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(file);});}
function renderAttachments(){
 $("fileCount").textContent=attachments.length?attachments.length+" file(s) attached":"No files attached";
 $("attachments").innerHTML=attachments.map((a,i)=>`<span class="file-chip">${a.type.startsWith("image/")?"🖼":a.type.startsWith("audio/")?"🎧":"📄"} ${escapeHTML(a.name)} <button aria-label="Remove ${escapeHTML(a.name)}" data-remove="${i}">×</button></span>`).join("");
 $("attachments").querySelectorAll("[data-remove]").forEach(b=>b.onclick=()=>{attachments.splice(+b.dataset.remove,1);renderAttachments();});
}
function materialText(){return attachments.map(a=>a.text||a.note||"").filter(Boolean).join("\n\n");}
function sourceText(){return [$("studyPrompt").value,materialText()].filter(Boolean).join("\n\n");}
function splitSentences(text){return text.replace(/\s+/g," ").split(/(?<=[.!?])\s+/).map(s=>s.trim()).filter(s=>s.length>35);}
function makeLocalOutput(action){
 const raw=sourceText().trim();
 if(!raw&&!attachments.length){toast("Enter a topic or attach study material first.");return;}
 if(!raw&&attachments.some(a=>a.dataUrl)){renderOutput(`<h3>Files attached</h3><p>Your image/audio files are attached. Add a short prompt or connect an AI backend that can interpret these media files to generate accurate notes.</p>`);return;}
 const clean=raw.replace(/\s+/g," ").trim(), sentences=splitSentences(clean), words=clean.split(/\s+/).filter(Boolean);
 let html="";
 if(action==="summary"){
  const take=sentences.length?sentences.slice(0,Math.min(8,Math.ceil(sentences.length*.45))):[clean.slice(0,700)];
  html=`<h3>📘 Study summary</h3><p>${escapeHTML(take.join(" "))}</p><h3>🔑 Key terms and points</h3><ul>${(sentences.length?sentences.slice(0,12):[clean]).map(s=>`<li>${escapeHTML(s)}</li>`).join("")}</ul><p><b>Study tip:</b> Review the key points, then test yourself without looking at your notes.</p>`;
 }else if(action==="qa"){
  const points=(sentences.length?sentences:[clean]).slice(0,15);
  html=`<h3>✍️ Practice questions and answers</h3>${points.map((s,i)=>`<p><b>Q${i+1}. What is the main idea of this statement?</b></p><p><b>Answer:</b> ${escapeHTML(s)}</p>`).join("")}<p class="hint">These are basic question prompts generated from your text, not verified subject-matter answers. Review them against your source.</p>`;
 }else if(action==="flash"){
  const points=(sentences.length?sentences:[clean]).slice(0,15);
  html=`<h3>🗂 Flashcards</h3>${points.map((s,i)=>`<div class="history-item"><span><b>Card ${i+1} · Front</b><br>Explain this key point.</span><strong>▼</strong></div><p><b>Back:</b> ${escapeHTML(s)}</p>`).join("")}`;
 }else{
  const points=(sentences.length?sentences:[clean]).filter(s=>s.length>25).slice(0,10);
  quiz=points.map((s,i)=>({q:`Which statement is found in your study notes (Question ${i+1})?`,options:[s,`This statement is not included in the supplied notes.`,`The notes state the opposite of this idea.`,`None of the above.`],answer:0,explain:"This answer repeats a statement from the supplied material."}));
  startQuiz();
  html=`<h3>🎯 Quiz created</h3><p>${quiz.length} practice questions have been loaded in Quiz mode. These are text-recall questions based on your notes.</p><button class="primary" id="goQuiz">Open quiz</button>`;
 }
 renderOutput(html);
 if(action==="quiz")$("goQuiz").onclick=()=>switchPage("quiz");
}
function renderOutput(html){$("output").innerHTML=html;}
async function runAction(action){
 const prompt=$("studyPrompt").value.trim();
 if(data.endpoint){
  try{
   toast("Connecting to your AI service…");
   const res=await fetch(data.endpoint,{method:"POST",headers:{"Content-Type":"application/json",...(data.token?{"Authorization":"Bearer "+data.token}:{})},body:JSON.stringify({action,prompt,materials:attachments.map(a=>({name:a.name,type:a.type,text:a.text||"",dataUrl:a.dataUrl||""}))})});
   if(!res.ok)throw new Error("AI endpoint returned HTTP "+res.status);
   const result=await res.json();
   if(typeof result.text!=="string")throw new Error("Expected JSON response with a text field.");
   renderOutput(`<h3>✨ AI ${escapeHTML(action)} result</h3><div>${escapeHTML(result.text).replace(/\n/g,"<br>")}</div>`);
   return;
  }catch(err){toast("AI connection failed. Using offline helper.");}
 }
 makeLocalOutput(action);
}
$("summarizeBtn").onclick=()=>runAction("summary");
$("qaBtn").onclick=()=>runAction("qa");
$("flashBtn").onclick=()=>runAction("flashcards");
$("quizFromNotesBtn").onclick=()=>{makeLocalOutput("quiz");switchPage("quiz");};
$("copyOutput").onclick=async()=>{try{await navigator.clipboard.writeText($("output").innerText);toast("Study output copied.");}catch{toast("Copy is not available in this browser.");}};

function startQuiz(){
 if(!quiz.length){toast("Generate a quiz from your notes first.");return;}
 quizIndex=0;quizScore=0;quizLocked=false;switchPage("quiz");renderQuestion();
}
function renderQuestion(){
 const q=quiz[quizIndex];$("quizProgress").textContent=`Question ${quizIndex+1} of ${quiz.length}`;
 $("quizArea").innerHTML=`<p class="eyebrow">QUESTION ${quizIndex+1}</p><div class="quiz-question">${escapeHTML(q.q)}</div><div id="options">${q.options.map((o,i)=>`<button class="answer-option" data-choice="${i}">${String.fromCharCode(65+i)}. ${escapeHTML(o)}</button>`).join("")}</div><div id="quizFeedback"></div><button class="primary" id="nextQuestion" disabled>${quizIndex===quiz.length-1?"Finish quiz":"Next question →"}</button>`;
 $("quizArea").querySelectorAll("[data-choice]").forEach(b=>b.onclick=()=>chooseAnswer(+b.dataset.choice));
 $("nextQuestion").onclick=()=>{if(quizIndex<quiz.length-1){quizIndex++;quizLocked=false;renderQuestion();}else finishQuiz();};
}
function chooseAnswer(choice){
 if(quizLocked)return;quizLocked=true;const q=quiz[quizIndex],correct=choice===q.answer;if(correct)quizScore++;
 $("quizArea").querySelectorAll("[data-choice]").forEach((b,i)=>{b.disabled=true;if(i===q.answer)b.classList.add("correct");if(i===choice&&!correct)b.classList.add("wrong");});
 $("quizFeedback").innerHTML=`<div class="feedback ${correct?"good":"bad"}"><b>${correct?"Correct!":"Not quite."}</b> ${escapeHTML(q.explain||"Review the correct answer.")}</div>`;
 $("nextQuestion").disabled=false;
}
function finishQuiz(){
 const total=quiz.length,score=Math.round(quizScore/total*100),s=data.stats;
 s.quizzes++;s.answered+=total;s.correct+=quizScore;s.best=Math.max(s.best,score);
 s.history.unshift({title:"Study practice",score,date:new Date().toLocaleDateString()});s.history=s.history.slice(0,20);saveData();renderStats();
 $("quizProgress").textContent="Completed";
 $("quizArea").innerHTML=`<div class="empty-state"><span>🏆</span><strong>Quiz completed!</strong><h2>${score}%</h2><p>You got ${quizScore} out of ${total} correct.</p><button class="primary" id="retryQuiz">Try again</button></div>`;
 $("retryQuiz").onclick=()=>startQuiz();
}
function quickQuiz(){
 quiz=[
 {q:"Which is the best way to prepare for an exam?",options:["Review and practice retrieval","Only read once","Skip difficult topics","Study without breaks"],answer:0,explain:"Active recall and practice support learning."},
 {q:"What should you do when a question is difficult?",options:["Guess without reading","Review the related lesson","Stop studying","Ignore feedback"],answer:1,explain:"Return to the source material and understand the concept."},
 {q:"What does a quiz score measure?",options:["Your current performance","Your personality","Your attendance only","Your age"],answer:0,explain:"A score summarizes performance on that quiz."}
 ];startQuiz();
}
$("quickQuizBtn").onclick=quickQuiz;
$("saveProfile").onclick=()=>{data.name=$("userName").value.trim()||"Learner";data.bio=$("userBio").value.trim();saveData();renderProfile();toast("Profile saved on this device.");};
$("themeSelect").onchange=e=>{data.theme=e.target.value;saveData();applyAppearance();};
$("backgroundSelect").onchange=e=>{data.background=e.target.value;data.customBg="";saveData();applyAppearance();};
$("backgroundFile").onchange=async e=>{const f=e.target.files[0];if(!f)return;if(f.size>3*1024*1024){toast("Choose an image under 3 MB.");return;}data.customBg=await readDataURL(f);saveData();applyAppearance();toast("Background updated.");};
$("resetAppearance").onclick=()=>{data.theme="blue";data.background="gradient";data.customBg="";saveData();applyAppearance();toast("Appearance reset.");};
$("saveAI").onclick=()=>{data.endpoint=$("aiEndpoint").value.trim();data.token=$("aiToken").value;saveData();toast("AI endpoint settings saved locally.");};
$("resetStats").onclick=()=>{if(confirm("Reset all quiz statistics on this device?")){data.stats={quizzes:0,answered:0,correct:0,best:0,history:[]};saveData();renderStats();toast("Statistics reset.");}};
function init(){
 renderProfile();renderStats();applyAppearance();$("aiEndpoint").value=data.endpoint||"";$("aiToken").value=data.token||"";
 if("serviceWorker" in navigator && location.protocol.startsWith("http"))navigator.serviceWorker.register("/service-worker.js").catch(()=>{});
}
init();