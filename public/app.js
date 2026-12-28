import {sample,extract,recap,quiz,shuffle} from './learn.js'
const $=q=>document.querySelector(q),main=$('main'),header=$('header'),dialog=$('dialog')
const paths={
 home:'M3 10 12 3l9 7v11h-6v-7H9v7H3Z',
 book:'M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15',
 chart:'M4 20v-7m8 7V4m8 16V9',plus:'M12 4v16M4 12h16',
 arrow:'M21 12H3m7-7-7 7 7 7',back:'M3 12h18m-7-7 7 7-7 7',
 time:'M9 2h6m-3 0v3m6 2 2-2m-8 5v4l3 1M12 5a8.5 8.5 0 1 1-.1 0Z',
 reset:'M3 11a9 9 0 1 1 2 7M3 5v6h6',play:'M7 4v16l13-8Z',pause:'M8 5v14m8-14v14',
 bus:'M5 18V6Q5 3 12 3t7 3v12ZM5 11h14M8 15h1m6 0h1M7 18v3m10-3v3M2 8v3m20-3v3',
 note:'M14 4H4v17h16v-9M9 15l1-4 9-9 3 3-9 9Z',
 quiz:'M5 4h14v17H5ZM9 3h6v3H9ZM8 11l1 1 2-2m2 1h3M8 16l1 1 2-2m2 1h3',
 repeat:'M3 11a9 9 0 1 1 2 7M3 5v6h6m0 2 2 2 5-5',
 file:'M5 2h9l5 5v15H5ZM14 2v6h5M9 12h6m-6 4h5',
 close:'M5 5l14 14M19 5 5 19',out:'M10 3H3v18h7m-1-9h12m-5-5 5 5-5 5',
 lock:'M5 10h14v11H5Zm3 0V7a4 4 0 1 1 8 0v3m-4 4v3',
 sun:'M12 7a5 5 0 1 1-.1 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2'
}
const icon=k=>k?'<svg aria-hidden="true" viewBox="0 0 24 24" fill="'+(k==='play'?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[k]+'"/></svg>':''
const brand='<button class="brand" data-a="home"><svg viewBox="0 0 44 44" fill="#297860"><path d="M22 23C17 8 10 15 6 5Q24 2 22 23M23 20Q22 2 39 4Q35 17 23 20M2 17Q13 16 21 25V41Q14 35 2 34ZM42 17Q31 16 23 25V41Q30 35 42 34Z"/></svg>Yuvalearn</button>'
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const btn=(a,label,k='',c='')=>'<button '+(a==='timer'?'aria-label="טיימר ריכוז" ':a==='account'?'aria-label="חשבון" ':'')+'type="button" class="'+c+'" data-a="'+a+'">'+icon(k)+label+'</button>'
const close=btn('close','','close').replace('<button','<button aria-label="סגירה"')
const img='<img src="/cat.svg" alt="">'
const upload=btn('upload','הוספת מקור','plus','primary')
const modes=[['bus','חזרה באוטובוס','עד 10 דקות קריאה'],['note','סיכום למחברת','נקודות קצרות להעתקה'],['quiz','בוחן עצמי','שאלות עם משוב מיידי'],['repeat','חזרה על טעויות','תרגול ממוקד לחיזוק']]
const cards=()=>'<div class="grid">'+modes.map(([k,t,d],i)=>btn(k,'<span class="icon c'+i+'">'+icon(k)+'</span><span><b>'+t+'</b><small>'+d+'</small></span>','','tile')).join('')+'</div>'
let sources=[],current,view='',demo=false,questions=[],index,score,locked,mode,timeout,pending=Promise.resolve()
function notice(msg){
 const el=$('#notice')
 if(dialog.open){dialog.querySelector('.error').textContent=msg;return}
 el.textContent=msg;clearTimeout(timeout);timeout=setTimeout(()=>el.textContent='',5000)
}
function modal(title,html){
 dialog.innerHTML='<div class="split"><h2>'+title+'</h2>'+close+'</div>'+html+'<div class="error" role="alert"></div>'
 dialog.showModal()
}
async function api(op,args={}){
 const response=await fetch('/api/study',{method:'POST',headers:{'Content-Type':'application/json','X-Study':'1'},body:JSON.stringify({op,...args})})
 if(response.status===401&&op!=='login'&&view!=='login'&&!demo){login();throw Error('נא להתחבר מחדש')}
 if(!response.ok)throw Error(({401:'הסיסמה שגויה',503:'הכניסה הפרטית עדיין לא הוגדרה בשרת',502:'האחסון הפרטי אינו זמין כרגע',429:'יותר מדי ניסיונות. נסי שוב בעוד חמש דקות.'})[response.status]||'לא ניתן לסנכרן. נסי שוב.')
 return response.json()
}
function login(){
 dialog.close();header.innerHTML='';sources=[];current=null;demo=false;view='login';questions=[];clearTimer()
 main.innerHTML='<div class="gate"><div class="panel login">'+brand+img+'<h1>היי יובל, טוב שחזרת!</h1><p>היכנסי למרחב הלמידה הפרטי שלך</p><form><label>סיסמה<input required type="password" autocomplete="current-password"></label><button class="primary">'+icon('lock')+'כניסה למרחב שלי</button><div class="error" role="alert"></div></form>'+btn('demo','התנסות עם שיעור לדוגמה','','link')+'</div></div>'
 $('form').onsubmit=async e=>{
  e.preventDefault();const button=$('form button');button.disabled=true
  try{await api('login',{data:$('input').value});await load()}
  catch(err){$('.error').textContent=err.message}finally{button.disabled=false}
 }
}
async function load(){
 const local=demo
 const items=local?[]:await api('list')
 if(local!==demo)return
 sources=items
 if(!sources.length)sources=[structuredClone(sample)]
 current=null;home()
}
function show(page,html){
 view=page;dialog.close()
 header.innerHTML='<div class="bar">'+brand+'<nav>'+[['home','בית'],['book','המקורות שלי'],['repeat','חזרות'],['chart','התקדמות']].map(([k,t])=>btn(k,t,k,k===page?'active':'')).join('')+'</nav><div class="row">'+btn('timer','<span id="tiny"></span>','time')+btn('account','י','','avatar')+'</div></div>'
 main.innerHTML=(demo?'<div class="split" style="margin-bottom:16px"><small>מצב הדגמה · בלי שמירה בענן</small>'+btn('logout','יציאה','out','link')+'</div>':'')+html
 window.scrollTo(0,0);tick()
}
function rows(arr,action='open'){
 return '<div class="list">'+arr.map(s=>btn(action+':'+s.id,'<span class="icon c'+(s.id==='sample'?1:2)+'">'+icon('file')+'</span><span>'+esc(s.title)+'<small>'+esc(s.course)+'</small></span><small>'+((s.missed||[]).length?s.missed.length+' לחזרה':s.result?esc(s.result):s.id==='sample'?'שיעור לדוגמה':'מקור אישי')+'</small>'+icon('arrow'),'','source')).join('')+'</div>'
}
function home(){
 sources.sort((a,b)=>b.updated-a.updated)
 const s=sources[0],date=new Date(),hour=date.getHours()
 const greet=hour<5?'לילה טוב':hour<12?'בוקר טוב':hour<17?'צהריים טובים':'ערב טוב'
 show('home','<div class="heading"><div><h1>'+greet+', יובל <span style="color:#d99022">'+icon('sun')+'</span></h1><p>'+date.toLocaleDateString('he-IL',{weekday:'long',day:'numeric',month:'long'})+'</p></div>'+upload+'</div><div class="tools"><div class="hero panel">'+img+'<div><span class="chip">'+icon('book')+(s.updated?'ממשיכות מאיפה שעצרת':'שיעור לדוגמה')+'</span><h2>'+esc(s.title)+'</h2><p>'+esc(s.course)+'</p>'+btn('open:'+s.id,(s.updated?'המשך למידה':'נתחיל ללמוד')+icon('arrow'),'','primary')+'</div></div>'+timerHTML()+'</div><section><h2>איך בא לך ללמוד?</h2>'+cards()+'</section><section><div class="split"><h2>מקורות אחרונים</h2>'+btn('book','לכל המקורות'+icon('arrow'),'','link')+'</div>'+rows(sources.slice(0,4))+'</section>')
}
function library(){
 show('book','<div class="heading"><h1>המקורות שלי</h1>'+upload+'</div><input type="search" placeholder="חיפוש לפי שם או קורס"><div id="results">'+rows(sources)+'</div>')
 $('input').oninput=e=>{
  const arr=sources.filter(s=>(s.title+' '+s.course).toLowerCase().includes(e.target.value.trim().toLowerCase()))
  $('#results').innerHTML=arr.length?rows(arr):'לא נמצאו מקורות'
 }
}
function save(s){
 s.updated=Date.now()
 const {text,...data}=structuredClone(s)
 if(!demo)pending=pending.then(()=>api('save',{id:s.id,data})).catch(()=>notice('השינויים לא נשמרו בענן. בדקי את החיבור.'))
}
async function openSource(id,action='open'){
 const s=sources.find(x=>x.id===id)
 if(!s)return
 if(!s.text){
  s.text=id==='sample'?sample.text:(await api('read',{id,part:0})).data
  if(!sources.includes(s))return
 }
 current=s;save(s);dialog.close()
 if(action!=='open')return study(action)
 show('book',btn('book','למקורות שלי','back','link')+'<div class="heading"><div><p>'+esc(s.course)+'</p><h1>'+esc(s.title)+'</h1></div></div>'+cards()+'<section class="study"><div class="split"><h2>טקסט המקור</h2>'+btn('edit','עריכה','note','link')+'</div><div class="actions">'+(s.parts?btn('download','הורדת הקובץ המקורי','file','outline'):'')+(id!=='sample'?btn('delete','מחיקת מקור','','error'):'')+'</div><p dir="auto">'+esc(s.text)+'</p></section>')
}
function choose(action){
 const arr=action==='repeat'?sources.filter(s=>s.missed?.length):sources
 modal('בחירת מקור',arr.length?rows(arr,action):'<p>אין כרגע טעויות לחזרה. אחרי בוחן יופיעו כאן השאלות שתרצי לחזק.</p>'+btn('quiz','לבוחן עצמי','quiz','primary'))
}
function study(action){
 mode=action
 const s=current
 if(['quiz','repeat'].includes(action)){
  questions=shuffle(quiz(s.text).filter(q=>action==='quiz'||s.missed?.includes(q.i))).slice(0,10)
  if(!questions.length)return notice(action==='quiz'?'אין מספיק טקסט לתרגול. הוסיפי משפטים למקור.':'אין טעויות לחזרה במקור הזה')
  score=0;index=0;question();return
 }
 const lines=recap(s.text,action==='note')
 const minutes=Math.ceil(lines.join(' ').split(/\s+/).length/150)
 show('study','<article class="study">'+btn('open:'+s.id,esc(s.title),'back','link')+'<h2>'+modes.find(m=>m[0]===action)[1]+'</h2><small>קטעים נבחרים לפי סדר המקור · כ־'+minutes+' דק׳ קריאה</small>'+lines.map(l=>'<p>'+(action==='note'?'• ':'')+esc(l)+'</p>').join('')+'<div class="actions">'+btn('quiz','בוחן עצמי','quiz','primary')+btn('print','הדפסה או שמירה כ־PDF','file','outline')+'</div></article>')
}
function question(){
 locked=false
 const q=questions[index]
 show('study','<article class="study">'+btn('open:'+current.id,esc(current.title),'back','link')+'<div class="split"><h3>שאלה '+(index+1)+' מתוך '+questions.length+'</h3><small>'+score+' נכונות</small></div><progress value="'+index+'" max="'+questions.length+'"></progress><small>מה חסר במשפט?</small><p dir="auto">'+esc(q.prompt)+'</p>'+q.options.map((w,i)=>btn('answer:'+i,esc(w),'','choice outline')).join('')+'<div id="feedback" aria-live="polite"></div></article>')
}
function answer(i){
 if(locked)return
 locked=true
 const q=questions[index],ok=q.options[i]===q.answer,s=current
 s.missed=(s.missed||[]).filter(n=>n!==q.i)
 if(ok)score++;else s.missed.push(q.i)
 s.total=(s.total||0)+1;s.correct=(s.correct||0)+Number(ok)
 const last=index===questions.length-1
 if(last)s.result=score+' / '+questions.length
 save(s)
 document.querySelectorAll('.choice').forEach((b,j)=>{
  b.disabled=true
  if(q.options[j]===q.answer)b.classList.add('good')
  else if(j===i)b.classList.add('bad')
 })
 $('#feedback').innerHTML='<div class="feedback '+(ok?'good':'bad')+'"><b>'+(ok?'נכון מאוד!':'התשובה היא '+esc(q.answer)+' · נשמר לחזרה')+'</b><p>'+esc(q.s)+'</p></div>'+btn('next',last?'לתוצאות':'לשאלה הבאה','','primary stack')
 $('#feedback').scrollIntoView({block:'nearest'})
}
function next(){
 if(++index<questions.length)return question()
 show('study','<div class="study"><h1>סיימת! <bdi>'+esc(current.result)+'</bdi></h1><p>'+current.missed.length+' שאלות נשארו לחזרה במקור הזה</p><div class="actions">'+(current.missed.length?btn('repeat','חזרה על טעויות','repeat','primary'):'')+btn('quiz','בוחן נוסף','quiz','outline')+btn('home','חזרה לבית','home')+'</div></div>')
}
const chunk=2000000
async function encode(blob){
 return new Promise((resolve,reject)=>{
  const reader=new FileReader()
  reader.onload=()=>resolve(reader.result.split(',')[1])
  reader.onerror=reject;reader.readAsDataURL(blob)
 })
}
function uploader(edit=false){
 if(demo&&!edit)return notice('להעלאת מקור פרטי יש להתחבר עם סיסמה')
 const old=edit?current:null
 if(old?.id==='sample')return notice('זהו שיעור לדוגמה. אפשר לערוך מקורות אישיים.')
 modal(edit?'עריכת המקור':'הוספת מקור','<form>'+(edit?'<p>עריכת הטקסט תאפס את תוצאות התרגול במקור הזה.</p>':'<label>קובץ עד 60 MB · PDF, Word, PowerPoint, TXT<input type="file" accept=".pdf,.docx,.pptx,.txt,.md"></label>')+'<label>שם השיעור<input name="title" maxlength="120" required value="'+esc(old?.title||'')+'"></label><label>קורס<input name="course" maxlength="80" list="courses" value="'+esc(old?.course||'')+'"></label><datalist id="courses">'+[...new Set(sources.filter(s=>s.id!=='sample').map(s=>s.course))].map(c=>'<option>'+esc(c)+'</option>').join('')+'</datalist><label>טקסט ללמידה<textarea placeholder="הדביקי טקסט או בחרי קובץ למעלה">'+esc(old?.text||'')+'</textarea></label><small>בדקי שהטקסט קריא לפני השמירה. לקובץ סרוק יש להוסיף טקסט ידנית.</small><button class="primary stack">שמירה והתחלת למידה</button></form>')
 const form=$('dialog form'),field=form.querySelector('textarea'),fileInput=form.querySelector('[type=file]'),button=form.querySelector('button'),title=form.elements.namedItem('title')
 if(fileInput)fileInput.onchange=async()=>{
  const f=fileInput.files[0]
  if(!f)return
  field.value='';button.disabled=true;button.textContent='קוראת את הקובץ…'
  title.value=f.name.replace(/\.[^.]+$/,'').slice(0,120)
  fileInput.disabled=true
  try{
   if(f.size>60000000){fileInput.value='';return notice('בחרי קובץ קטן יותר')}
   field.value=(await extract(f)).trim()
   notice(field.value?'':'לא נמצא טקסט קריא. הדביקי טקסט ללמידה.')
  }catch{notice('לא ניתן לקרוא את הקובץ אוטומטית. אפשר להדביק את הטקסט כאן.')}
  finally{button.disabled=false;fileInput.disabled=false;button.textContent='שמירה והתחלת למידה'}
 }
 form.onsubmit=async e=>{
  e.preventDefault()
  const text=field.value.trim(),f=fileInput?.files[0]
  if(!text||!title.value.trim())return notice('הוסיפי שם וטקסט ללמידה')
  if(text.length>600000)return notice('הטקסט ארוך מדי. חלקי אותו לשיעורים.')
  button.disabled=true
  const s={...old,id:old?.id||crypto.randomUUID(),title:title.value.trim(),course:form.elements.course.value.trim()||'כללי',updated:Date.now(),filename:f?.name||old?.filename,parts:f?Math.ceil(f.size/chunk):old?.parts||0}
  if(old&&old.text!==text)Object.assign(s,{missed:[],total:0,correct:0,result:null})
  try{
   await pending
   button.textContent='שומרת…'
   for(let i=0;f&&i<s.parts;i++){
    button.textContent='מעלה חלק '+(i+1)+' מתוך '+s.parts
    await api('write',{id:s.id,part:i+1,data:await encode(f.slice(i*chunk,(i+1)*chunk))})
   }
   await api('write',{id:s.id,part:0,data:text})
   await api('save',{id:s.id,data:s})
   sources=[{...s,text},...sources.filter(x=>x.id!==s.id)]
   await openSource(s.id)
  }catch(err){notice(err.message);button.disabled=false;button.textContent='ניסיון נוסף'}
 }
}
async function download(){
 const s=current,parts=[]
 for(let part=1;part<=s.parts;part++){
  notice('מורידה חלק '+part+' מתוך '+s.parts)
  const {data}=await api('read',{id:s.id,part})
  parts.push(Uint8Array.from(atob(data),c=>c.charCodeAt(0)))
 }
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob(parts,{type:'application/octet-stream'}))
 a.download=s.filename;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);notice('')
}
let duration=25,rest=false,remaining=1500,until=0
function clearTimer(){until=0;rest=false;remaining=duration*60}
function timerHTML(){
 return '<div class="panel timer"><div class="split"><h3>'+icon('time')+'טיימר ריכוז</h3><select aria-label="דקות למידה והפסקה" dir="ltr"><option value="25">25 / 5</option><option value="50" '+(duration===50?'selected':'')+'>50 / 10</option></select></div><div><div dir="ltr" class="clock"></div><small class="phase"></small></div><div class="row">'+btn('start','','','primary')+btn('reset','','reset','outline').replace('<button','<button aria-label="איפוס"')+'</div></div>'
}
function tick(){
 if(until){
  remaining=Math.max(0,Math.ceil((until-Date.now())/1000))
  if(!remaining){
   until=0;rest=!rest;remaining=(rest?duration/5:duration)*60
   notice(rest?'הגיע הזמן להפסקה! לחצי על הטיימר כדי להתחיל.':'ההפסקה נגמרה. אפשר לחזור ללמידה.')
  }
 }
 const time=[Math.floor(remaining/60),remaining%60].map(n=>String(n).padStart(2,'0')).join(':')
 if($('#tiny'))$('#tiny').textContent=until||rest?time:''
 document.querySelectorAll('.timer').forEach(el=>{
  el.querySelector('.clock').textContent=time
  el.querySelector('.phase').textContent=rest?'הפסקה':'זמן למידה'
  el.querySelector('select').value=duration
  el.querySelector('[data-a=start]').innerHTML=icon(until?'pause':'play')+(until?'השהיה':rest?'להפסקה':'התחלה')
 })
}
setInterval(tick,1000)
document.onchange=e=>{if(e.target.matches('.timer select')){duration=Number(e.target.value);clearTimer();tick()}}
document.onclick=async e=>{
 const button=e.target.closest('button[data-a]')
 if(!button||button.disabled)return
 const [a,id]=button.dataset.a.split(':')
 try{
  if(a==='close')return dialog.close()
  if(view==='login'&&a!=='demo')return
  if(a==='demo'){demo=true;return await load()}
  if(a==='home')return home()
  if(a==='account')return modal('החשבון שלי',btn('logout','יציאה מהמרחב','out','wide stack outline'))
  if(a==='logout'){await pending;if(!demo)await api('logout');return login()}
  if(a==='book')return library()
  if(a==='chart'){
   const total=sources.reduce((n,s)=>n+(s.total||0),0),correct=sources.reduce((n,s)=>n+(s.correct||0),0)
   show('chart','<div class="heading"><h1>ההתקדמות שלי</h1></div><div class="panel" style="padding:24px"><h2>'+(total?correct+' תשובות נכונות מתוך '+total:'עדיין אין תוצאות')+'</h2><progress value="'+correct+'" max="'+(total||1)+'"></progress><p>כל ניסיונות התרגול, כולל חזרות</p></div><section><h2>לפי מקור</h2>'+rows(sources)+'</section>')
   return
  }
  if(a==='upload'||a==='edit')return uploader(a==='edit')
  if(a==='download')return await download()
  if(a==='delete')return modal('למחוק את המקור?', '<p>הקובץ וכל נתוני התרגול שלו יימחקו לצמיתות.</p>'+btn('confirm','כן, למחוק','','error outline'))
  if(a==='confirm'){const target=current.id;await pending;await api('remove',{id:target});sources=sources.filter(s=>s.id!==target);if(!sources.length)sources=[structuredClone(sample)];return home()}
  if(a==='open'||(id&&a!=='answer'))return await openSource(id,a)
  if(modes.some(m=>m[0]===a)){
   if(button.closest('nav')||!current||!['study','book'].includes(view)||dialog.open||!$('.study'))return choose(a)
   return study(a)
  }
  if(a==='answer')return answer(Number(id))
  if(a==='next')return next()
  if(a==='print')return window.print()
  if(a==='timer'){modal('למידה והפסקה',timerHTML());tick()}
  if(a==='start'){until=until?0:Date.now()+remaining*1000;tick()}
  if(a==='reset'){clearTimer();tick()}
 }catch(err){notice(err.message)}
}
login()
load().catch(()=>{})
