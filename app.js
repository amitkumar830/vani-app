const statusEl=document.getElementById('status');
const replyEl=document.getElementById('reply');
const heardEl=document.getElementById('heard');
const messageEl=document.getElementById('message');
const mic=document.getElementById('mic');

function localAnswer(text){
 const t=text.toLowerCase().trim();
 if(/^(hi|hello|hey|namaste|नमस्ते)/i.test(t)) return "Namaste! Main VANI hoon. Aapki kya madad kar sakti hoon?";
 if(t.includes("your name")||t.includes("naam")) return "Mera naam VANI hai — aapki personal assistant.";
 if(t.includes("help")||t.includes("madad")) return "Zaroor! Aap mujhse Hindi ya English mein sawaal pooch sakte hain.";
 return "Internet AI abhi connect nahi hai. Main offline preview mode mein hoon.";
}
async function getReply(text){
 // Same-origin backend; the API key stays on the server, never in this app.
 const response=await fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({message:text})});
 if(!response.ok) throw new Error('AI service unavailable');
 const data=await response.json();
 if(typeof data.reply!=='string'||!data.reply.trim()) throw new Error('Empty reply');
 return data.reply;
}
async function submitText(text){
 if(!text.trim())return;
 heardEl.textContent=text;heardEl.classList.remove('hidden');
 statusEl.textContent='VANI is thinking…';
 replyEl.textContent='…';
 try{
   replyEl.textContent=await getReply(text);
   statusEl.textContent='Online AI connected.';
 }catch(e){
   replyEl.textContent=localAnswer(text);
   statusEl.textContent='Offline preview — online AI is not configured.';
 }
 messageEl.value='';
}
function speak(){
 if(!('speechSynthesis' in window)){statusEl.textContent='Spoken replies are not supported in this browser.';return;}
 const u = new SpeechSynthesisUtterance(replyEl.textContent);
u.lang = /[\u0900-\u097F]/.test(replyEl.textContent) ? 'hi-IN' : 'en-IN';
u.rate = 0.94;

const voices = speechSynthesis.getVoices();
const hindiFemale = voices.find(v =>
  /hi-IN/i.test(v.lang) &&
  /female|lekha|aditi/i.test(v.name)
);

const hindiVoice = hindiFemale || voices.find(v => /hi-IN/i.test(v.lang));

if (hindiVoice) u.voice = hindiVoice;

speechSynthesis.speak(u);

document.getElementById('send').addEventListener('click',()=>submitText(messageEl.value));
messageEl.addEventListener('keydown',e=>{if(e.key==='Enter')submitText(messageEl.value)});
document.getElementById('speak').addEventListener('click',speak);
const SpeechRecognition=window.SpeechRecognition||window.webkitSpeechRecognition;
mic.addEventListener('click',()=>{
 if(!SpeechRecognition){statusEl.textContent='This iPhone browser may not support voice input yet. Please type, then tap Speak reply.';return;}
 const r=new SpeechRecognition();r.lang='hi-IN';r.interimResults=false;r.maxAlternatives=1;
 document.body.classList.add('listening');statusEl.textContent='Listening…';
 r.onresult=e=>submitText(e.results[0][0].transcript);
 r.onerror=()=>statusEl.textContent='Could not hear that. Please try again or type.';
 r.onend=()=>{document.body.classList.remove('listening');if(statusEl.textContent==='Listening…')statusEl.textContent='Tap the microphone and talk to me.';};
 r.start();
});
if('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('./sw.js').catch(()=>{});
