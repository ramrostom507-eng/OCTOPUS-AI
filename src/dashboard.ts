export const dashboardHtml = String.raw`<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>OCTOPUS AI — Control Center</title>
<style>
:root{color-scheme:dark;font-family:system-ui,-apple-system,Segoe UI,sans-serif;background:#08111f;color:#eef4ff}
*{box-sizing:border-box}body{margin:0;background:radial-gradient(circle at 85% 0,#17345b 0,transparent 35%),#08111f}
main{max-width:1050px;margin:auto;padding:28px 18px 60px}.top{display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap}
.brand{display:flex;align-items:center;gap:13px}.mark{width:52px;height:52px;border-radius:16px;background:#e8eef8;color:#10233f;display:grid;place-items:center;font-size:30px}
h1{font-size:clamp(25px,5vw,38px);margin:0}.tag{color:#8eaccf;font-size:13px;letter-spacing:1.5px}
.card{background:#101d30;border:1px solid #263b58;border-radius:18px;padding:20px;margin-top:18px}
h2{font-size:19px;margin:0 0 14px}.muted{color:#a7bad2;font-size:14px;line-height:1.7}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:14px}
input,textarea,button{font:inherit;border-radius:10px;padding:12px;border:1px solid #38516f;background:#0a1627;color:#eef4ff;width:100%;margin:5px 0}
textarea{min-height:105px;resize:vertical}button{background:#dce8f8;color:#10233f;font-weight:700;cursor:pointer;border:0}button.secondary{background:#1d3553;color:#eaf2ff;border:1px solid #456080}
.row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.row input{flex:1;min-width:190px}
pre,.item{white-space:pre-wrap;overflow-wrap:anywhere;background:#0a1627;border:1px solid #263b58;padding:12px;border-radius:10px;color:#cfe0f5}
.status{color:#92e6bb}.small{font-size:12px;color:#8da5c2}.chatbox{height:min(48vh,420px);min-height:220px;overflow:auto;display:flex;flex-direction:column;gap:10px;padding:12px;background:#0a1627;border:1px solid #263b58;border-radius:12px}.bubble{max-width:90%;padding:11px 14px;border-radius:14px;white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.7}.bubble.user{align-self:flex-start;background:#1d3553}.bubble.assistant{align-self:flex-end;background:#173c36}.chat-input{display:flex;gap:8px;align-items:flex-end}.chat-input textarea{min-height:54px;max-height:150px;flex:1;margin:5px 0}.chat-input button{width:auto;min-width:82px}.hint{font-size:12px;color:#8da5c2;line-height:1.6}
</style></head>
<body><main>
<header class="top"><div class="brand"><div class="mark">🐙</div><div><h1>OCTOPUS AI</h1><div class="tag">ONE BRAIN. UNLIMITED ARMS. REAL-WORLD RESULTS.</div></div></div><div class="small">مركز القيادة والتحكم — الإصدار الأولي</div></header>
<section class="card"><h2>الاتصال الآمن</h2><p class="muted">أدخل رمز المدير أول مرة فقط. سننشئ جلسة آمنة على هذا الجهاز لمدة 30 يوماً دون حفظ الرمز في المتصفح.</p><div class="row"><input id="token" type="password" autocomplete="current-password" placeholder="رمز المدير (للدخول الأول فقط)"><button id="connect" style="width:auto">دخول المدير</button><button id="logout" class="secondary" style="width:auto">تسجيل الخروج</button></div><div id="connection" class="muted">جارٍ التحقق من جلسة المدير...</div></section>
<section class="card">
<h2>محادثة الأخطبوط 🐙</h2>
<p class="muted">اسأل الأخطبوط بالعربية أو بأي لغة. المحادثة محفوظة مؤقتاً في هذه الصفحة فقط، ولا تُحفظ رسائلك في قاعدة البيانات.</p>
<div id="chatMessages" class="chatbox" aria-live="polite"><div class="bubble assistant">أهلاً بك! أنا الأخطبوط. اكتب سؤالك وسأحاول مساعدتك.</div></div>
<div class="chat-input"><textarea id="chatInput" maxlength="4000" placeholder="اكتب رسالتك هنا..." aria-label="رسالتك للأخطبوط"></textarea><button id="chatSend">إرسال</button></div>
<div class="hint" id="chatStatus">تحتاج إلى تسجيل دخول المدير أولاً. لا ترسل كلمات مرور أو مفاتيح سرية هنا.</div>
</section>
<section class="card">
<h2>استوديو الوسائط — صور وفيديو 🎨</h2>
<p class="muted">أنشئ صورة من وصفك ضمن الحصة اليومية المتاحة. الفيديو مسودة 5 ثوانٍ بدقة 720p وتكلفته التقديرية 0.025 دولار؛ لن يُرسل الطلب إلا بعد موافقتك في نافذة التأكيد.</p>
<textarea id="mediaPrompt" maxlength="4000" placeholder="صف الصورة أو الفيديو الذي تريد إنشاءه..."></textarea>
<div class="chat-input"><button id="generateImage" class="secondary">إنشاء صورة</button><button id="generateVideo">إنشاء فيديو</button></div>
<div id="mediaStatus" class="muted" aria-live="polite"></div><div id="mediaResult"></div>
</section>
<section class="card"><h2>حالة تكامل المشاريع</h2><p class="muted">تميّز بين المسارات المنفذة برمجياً والاتصال الخارجي الذي لم يجتز اختباراً حياً بعد.</p><button class="secondary" id="integrationRefresh">فحص التكاملات</button><div id="integrations" class="muted">اضغط فحص التكاملات بعد الاتصال.</div></section>\n<section class="grid">
<div class="card"><h2>أذرع المنظومة</h2><p class="muted">استعراض التطبيقات المسجلة في النواة.</p><button class="secondary" id="refresh">تحديث الأذرع</button><div id="arms" class="muted">لم يتم تحميل البيانات.</div></div>
<div class="card"><h2>تسجيل ذراع جديدة</h2><input id="armName" placeholder="اسم التطبيق"><input id="armUrl" placeholder="رابط API مثل https://app.example/api"><input id="armCaps" placeholder="القدرات مفصولة بفواصل"><button id="register">إرسال طلب تسجيل</button><div id="registerResult" class="muted"></div></div>
</section>
<section class="card"><h2>مصنع التطبيقات — OCTOPUS APP FACTORY</h2><p class="muted">حوّل الفكرة إلى موجز مواصفات أولي. توليد الكود والبناء والنشر التلقائي مراحل مستقبلية وتتطلب موافقات واضحة.</p><textarea id="idea" placeholder="اكتب فكرة التطبيق بالتفصيل..."></textarea><button id="makeBrief">إنشاء موجز الفكرة</button><pre id="brief" style="display:none"></pre></section>
<section class="card"><h2>سجل النشاط</h2><button class="secondary" id="audit">عرض آخر الأحداث</button><div id="events" class="muted"></div></section>
<p class="small">تنبيه أمني: لا تضع مفاتيح التطبيقات الأخرى هنا. ChatMALIK متصل عبر بوابة OCTOPUS؛ لا يُعلن أي مشروع متصلاً قبل نجاح اختبار حي للخدمة الخارجية.</p>
</main>
<script>
let apiToken='';
const $=id=>document.getElementById(id);
async function api(path,method='GET',body){
 const headers={'Content-Type':'application/json'};
 if(apiToken)headers.Authorization='Bearer '+apiToken;
 const r=await fetch(path,{method,headers,credentials:'same-origin',body:body?JSON.stringify(body):undefined});
 const data=await r.json().catch(()=>({error:'Invalid response'}));
 if(r.status===401)throw new Error('الرمز غير صحيح أو لا يطابق الرمز المضبوط في Cloudflare.');
 if(r.status===503)throw new Error('رمز الخادم غير مضبوط في Cloudflare. تحقق من السر OCTOPUS_API_TOKEN.');
 if(!r.ok)throw new Error(data.error||('HTTP '+r.status));
 return data
}
function show(id,value){$(id).textContent=value}
$('connect').onclick=async()=>{
 apiToken=$('token').value.trim();
 if(!apiToken){show('connection','أدخل رمز المدير للدخول الأول فقط.');return}
 show('connection','جارٍ إنشاء جلسة المدير الآمنة...');
 try{
   const r=await fetch('/auth/session',{method:'POST',credentials:'same-origin',headers:{Authorization:'Bearer '+apiToken}});
   const data=await r.json().catch(()=>({}));
   if(!r.ok)throw new Error(data.error||('HTTP '+r.status));
   apiToken='';$('token').value='';
   show('connection','تم تسجيل دخول المدير. ستبقى الجلسة محفوظة على هذا الجهاز لمدة 30 يوماً ✓');
   await loadArms();
 }catch(e){apiToken='';show('connection','فشل الدخول: '+e.message)}
};
$('logout').onclick=async()=>{
 try{await fetch('/auth/logout',{method:'POST',credentials:'same-origin'});show('connection','تم تسجيل الخروج من هذا الجهاز.')}
 catch(e){show('connection','تعذر تسجيل الخروج: '+e.message)}
};
(async()=>{
 try{await api('/v1/arms');show('connection','مرحباً بعودتك، جلسة المدير ما زالت فعالة ✓');await loadArms()}
 catch(e){show('connection','غير مسجل الدخول — أدخل رمز المدير لأول مرة.')}
})();
async function loadArms(){const d=await api('/v1/arms');$('arms').replaceChildren();if(!d.arms.length){show('arms','لا توجد أذرع مسجلة بعد.');return}d.arms.forEach(a=>{const el=document.createElement('div');el.className='item';el.textContent=a.name+' — '+a.status+'\n'+a.baseUrl+'\n'+(a.capabilities||[]).join(' • ');$('arms').append(el)})}
async function loadIntegrations(){const d=await api('/v1/integrations');const root=$('integrations');root.replaceChildren();const summary=document.createElement('div');summary.className='item';summary.textContent='الحالة: '+d.status+'\nمسارات البوابة المنفذة: '+(d.gatewayRoutesImplemented?'نعم':'لا')+'\nالاتصال الحي المثبت: '+(d.liveRoutingVerified?'نعم':'لم يتم التحقق بعد')+'\nالمشاريع التي اجتازت اختباراً حياً: '+(d.activeIntegrations||[]).join('، ')+'\nمسارات منفذة بانتظار اختبار الخدمة: '+(d.unverifiedIntegrations||[]).join('، ');root.append(summary);(d.integrations||[]).forEach(x=>{const el=document.createElement('div');el.className='item';el.textContent=x.name+' — '+(x.state==='gateway_implemented_unverified'?'مسار بوابة منفذ — الاتصال بالخدمة غير مثبت بعد':'بانتظار تنفيذ محول آمن');root.append(el)})}
let chatHistory=[];
function addChatBubble(role,content){
 const el=document.createElement('div');el.className='bubble '+role;el.textContent=content;
 $('chatMessages').append(el);$('chatMessages').scrollTop=$('chatMessages').scrollHeight;
}
function addChatMedia(type,data){
 const wrap=document.createElement('div');wrap.className='bubble assistant';
 if(type==='image'&&data.dataUri){
  const img=document.createElement('img');img.src=data.dataUri;img.alt='صورة مولّدة بواسطة OCTOPUS';img.style.maxWidth='100%';img.style.borderRadius='12px';wrap.append(img);
 }else if(type==='video'&&data.videoUrl){
  const video=document.createElement('video');video.src=data.videoUrl;video.controls=true;video.playsInline=true;video.style.maxWidth='100%';video.style.borderRadius='12px';wrap.append(video);
  const link=document.createElement('a');link.href=data.videoUrl;link.target='_blank';link.rel='noopener noreferrer';link.textContent='فتح / حفظ الفيديو';wrap.append(document.createElement('br'),link);
 }
 $('chatMessages').append(wrap);$('chatMessages').scrollTop=$('chatMessages').scrollHeight;
}
async function sendChat(){
 const input=$('chatInput'), message=input.value.trim();
 if(!message)return;
 input.value='';$('chatSend').disabled=true;$('chatStatus').textContent='الأخطبوط يفكر...';
 addChatBubble('user',message);
 try{
   const data=await api('/v1/chat','POST',{message,history:chatHistory});
   if(!data.answer)throw new Error('لم يصل رد من الأخطبوط.');
   chatHistory.push({role:'user',content:message},{role:'assistant',content:data.answer});
   chatHistory=chatHistory.slice(-12);
   addChatBubble('assistant',data.answer);
   if(data.toolRequest){
    const tool=data.toolRequest;
    if(tool.type==='video'&&!confirm('طلبت إنشاء فيديو. التكلفة التقديرية 0.025 دولار لمسودة 5 ثوانٍ بدقة 720p. هل توافق على تنفيذ هذا الطلب المدفوع؟')){
      addChatBubble('assistant','لم أنفّذ الفيديو؛ لم تتم الموافقة على التكلفة.');
    }else{
      $('chatStatus').textContent=tool.type==='image'?'جارٍ توليد الصورة...':'جارٍ توليد الفيديو بعد موافقتك...';
      const media=await api(tool.type==='image'?'/v1/media/image':'/v1/media/video','POST',{prompt:tool.prompt,confirm_paid:tool.type==='video'});
      addChatMedia(tool.type,media);
      const resultText=tool.type==='image'?'تم توليد الصورة وإعادتها إلى المحادثة.':'تم توليد الفيديو وإعادته إلى المحادثة.';
      chatHistory.push({role:'assistant',content:resultText});
      $('chatStatus').textContent='اكتمل التنفيذ عبر أدوات OCTOPUS.';
    }
   }else $('chatStatus').textContent='متصل — يمكنك متابعة الحديث.';
 }catch(e){
   addChatBubble('assistant','تعذر الرد: '+e.message);
   $('chatStatus').textContent='تعذر الاتصال. تحقق من الجلسة أو جرّب لاحقاً.';
 }finally{$('chatSend').disabled=false;input.focus()}
}
$('chatSend').onclick=sendChat;
async function generateMedia(kind){
 const prompt=$('mediaPrompt').value.trim();
 if(!prompt){show('mediaStatus','اكتب وصفاً أولاً.');return}
 let confirmPaid=false;
 if(kind==='video'){confirmPaid=confirm('إنشاء فيديو مسودة 5 ثوانٍ بدقة 720p. التكلفة التقديرية 0.025 دولار. هل توافق على تكلفة هذا الطلب؟');if(!confirmPaid)return}
 $('generateImage').disabled=true;$('generateVideo').disabled=true;
 show('mediaStatus',kind==='image'?'جارٍ إنشاء الصورة...':'جارٍ إنشاء الفيديو...');$('mediaResult').replaceChildren();
 try{
  const data=await api(kind==='image'?'/v1/media/image':'/v1/media/video','POST',{prompt,confirm_paid:confirmPaid});
  if(kind==='image'&&data.dataUri){const img=document.createElement('img');img.src=data.dataUri;img.alt='Generated image';img.style.maxWidth='100%';img.style.borderRadius='12px';$('mediaResult').append(img);show('mediaStatus','تم إنشاء الصورة بواسطة Cloudflare FLUX.')}
  else if(kind==='video'&&data.videoUrl){const video=document.createElement('video');video.src=data.videoUrl;video.controls=true;video.playsInline=true;video.style.maxWidth='100%';video.style.borderRadius='12px';$('mediaResult').append(video);const link=document.createElement('a');link.href=data.videoUrl;link.target='_blank';link.rel='noopener noreferrer';link.textContent='فتح / حفظ الفيديو';$('mediaResult').append(link);show('mediaStatus','تم إنشاء الفيديو. التكلفة التقديرية 0.025 دولار.')}
  else throw new Error('لم تصل نتيجة صالحة.');
 }catch(e){show('mediaStatus','تعذر التنفيذ: '+e.message)}
 finally{$('generateImage').disabled=false;$('generateVideo').disabled=false}
}
$('generateImage').onclick=()=>generateMedia('image');
$('generateVideo').onclick=()=>generateMedia('video');
$('chatInput').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();sendChat()}});
$('integrationRefresh').onclick=()=>loadIntegrations().catch(e=>show('integrations',e.message));
$('refresh').onclick=()=>loadArms().catch(e=>show('arms',e.message));
$('register').onclick=async()=>{try{const d=await api('/v1/arms','POST',{name:$('armName').value.trim(),baseUrl:$('armUrl').value.trim(),capabilities:$('armCaps').value.split(',').map(x=>x.trim()).filter(Boolean)});show('registerResult','تم إرسال التسجيل: '+d.arm.id+' — الحالة: '+d.arm.status);await loadArms()}catch(e){show('registerResult',e.message)}};
$('makeBrief').onclick=async()=>{try{const d=await api('/v1/app-factory/brief','POST',{idea:$('idea').value,language:'ar'});$('brief').style.display='block';$('brief').textContent=JSON.stringify(d,null,2)}catch(e){show('brief',e.message);$('brief').style.display='block'}};
$('audit').onclick=async()=>{try{const d=await api('/v1/audit');$('events').textContent=JSON.stringify(d.events,null,2)}catch(e){show('events',e.message)}};
</script></body></html>`;