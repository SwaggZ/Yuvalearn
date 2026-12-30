import {dayKey,dateOf,shift,sunday,totals,period,examples} from './journal.js'
import {sample,extract,recap,quiz,shuffle} from './learn.js'
const $=q=>document.querySelector(q),main=$('main'),header=$('header'),dialog=$('dialog')
const paths={
 courses:'M3 4h5v16H3ZM9 4h4v16H9ZM14 5l4-1 4 15-4 1Z',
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
 if(!response.ok)throw Error(({409:'היומן עודכן במכשיר אחר. רענני את העמוד לפני עריכה נוספת.',413:'היומן הגיע למגבלת האחסון.',401:'הסיסמה שגויה',503:'הכניסה הפרטית עדיין לא הוגדרה בשרת',502:'האחסון הפרטי אינו זמין כרגע',429:'יותר מדי ניסיונות. נסי שוב בעוד חמש דקות.'})[response.status]||'לא ניתן לסנכרן. נסי שוב.')
 return response.json()
}
function login(){
 drill=null;guides.clear();materials=[];activeCourse='';journal={version:0,entries:[]};courseFilter='';selected=dayKey();dialog.close();header.innerHTML='';sources=[];current=null;demo=false;view='login';questions=[];clearTimer()
 main.innerHTML='<div class="gate"><div class="panel login">'+brand+img+'<h1>היי יובל, טוב שחזרת!</h1><p>היכנסי למרחב הלמידה הפרטי שלך</p><form><label>סיסמה<input required type="password" autocomplete="current-password"></label><button class="primary">'+icon('lock')+'כניסה למרחב שלי</button><div class="error" role="alert"></div></form>'+btn('demo','התנסות ביומן לדוגמה','','link')+'</div></div>'
 $('form').onsubmit=async e=>{
  e.preventDefault();const button=$('form button');button.disabled=true
  try{await api('login',{data:$('input').value});await load()}
  catch(err){$('.error').textContent=err.message}finally{button.disabled=false}
 }
}
async function load(){
 const local=demo
 const [items,plan,indexItems]=local?[[],{version:0,entries:examples()},[
  {id:'demo1',course:'פיזיולוגיה',kind:'course'},{id:'demo2',course:'פיזיולוגיה',kind:'lesson',topic:'שיעור 6 · אוסמוזה'}
 ]]:await Promise.all([api('list'),api('planner'),api('materials').catch(()=>[])])
 if(local!==demo)return
 materials=indexItems;if(local){plan.entries[0].material=plan.entries[5].material="demo2"}
 applyGuides(plan,local)
 journal=plan;selected=dayKey();scope="week";courseFilter=""
 sources=items
 if(!sources.length)sources=[structuredClone(sample)]
 current=null;home()
}
function show(page,html){
 view=page;dialog.close()
 header.innerHTML='<div class="bar">'+brand+'<nav>'+[['home','תכנון שבועי'],['courses','קורסים'],['chart','יומן למידה'],['book','מקורות']].map(([k,t])=>btn(k,t,k,k===page?'active':'')).join('')+'</nav><div class="row">'+btn('timer','<span id="tiny"></span>','time')+btn('account','י','','avatar')+'</div></div>'
 main.innerHTML=(demo?'<div class="split" style="margin-bottom:16px"><small>מצב הדגמה · בלי שמירה בענן</small>'+btn('logout','יציאה','out','link')+'</div>':'')+html
 window.scrollTo(0,0);tick()
}
function rows(arr,action='open'){
 return '<div class="list">'+arr.map(s=>btn(action+':'+s.id,'<span class="icon c'+(s.id==='sample'?1:2)+'">'+icon('file')+'</span><span>'+esc(s.title)+'<small>'+esc(s.course)+'</small></span><small>'+((s.missed||[]).length?s.missed.length+' לחזרה':s.result?esc(s.result):s.id==='sample'?'שיעור לדוגמה':'מקור אישי')+'</small>'+icon('arrow'),'','source')).join('')+'</div>'
}


let materials=[],activeCourse=''
const driveLink=item=>!demo&&item&&/^[\w-]+$/.test(item.id)?`<a class="drive" target="_blank" rel="noopener noreferrer" href="https://drive.google.com/${item.kind==='course'?'drive/folders/'+item.id:'file/d/'+item.id+'/view'}">${item.kind==='course'?'תיקיית הקורס ↗':'פתיחה בדרייב ↗'}</a>`:''
const materialName=m=>(m.kind==='reading'?'קריאה · ':'')+m.topic
let drill=null
function practiceData(course){
 const sets=[...guides.values()].filter(g=>g.course===course&&g.focus?.practice).map(g=>g.focus.practice)
 const info=sets.find(s=>s.folder)
 const stats=journal.entries.find(e=>e.kind==='practice'&&e.course===course)?.stats||{}
 const pool=sets.flatMap(s=>s.items).map(q=>({...q,stat:stats[q.id]}))
 return {pool,info,stats}
}
function practicePanel(course){
 const {pool,info}=practiceData(course)
 if(!pool.length)return ''
 const used=pool.filter(q=>q.stat),missed=used.filter(q=>!q.stat.ok)
 const lessons=[...new Set(pool.map(q=>q.n))].sort((a,b)=>a-b)
 return '<section class="panel study"><div class="split"><h2>שחזורים ושאלות לדוגמה</h2>'+
 (info?'<a class="drive" target="_blank" rel="noopener noreferrer" href="https://drive.google.com/drive/folders/'+esc(info.folder)+'">לתיקייה ↗</a>':'')+
 '</div><p>פתרת '+used.length+' מתוך '+pool.length+' שאלות · '+(used.length-missed.length)+' נכונות בניסיון האחרון</p><progress value="'+used.length+'" max="'+pool.length+'"></progress>'+
 btn('drillLesson:all','תרגול מכל השיעורים · '+pool.length+' שאלות','quiz','wide stack primary')+'<p>או בחרי שיעור · המספרים מציינים כמה פתרת מתוך כלל השאלות</p><div class="actions">'+lessons.map(n=>btn('drillLesson:'+n,'שיעור '+n+' · '+pool.filter(q=>q.n===n&&q.stat).length+'/'+pool.filter(q=>q.n===n).length,'','outline')).join('')+'</div>'+
 (missed.length?btn('drillErrors','חזרה על טעויות · '+missed.length,'repeat','wide stack active'):'')+
 '<small class="stack">התשובות לפי הסימון בקבצים. אין כאן מפתח רשמי.</small></section>'
}
function drillPool(course,scope){
 const {pool}=practiceData(course)
 if(scope==='errors')return pool.filter(q=>q.stat&&!q.stat.ok)
 if(scope==='all')return pool
 const lessons=scope.split(',').map(Number)
 return pool.filter(q=>lessons.includes(q.n))
}
function drillChoice(course,scope){
 const pool=drillPool(course,scope)
 const unseen=pool.filter(q=>!q.stat)
 const title=scope==='errors'?'חזרה על טעויות':scope==='all'?'כל השיעורים':(scope.includes(',')?'שיעורים ':'שיעור ')+scope.replaceAll(',',', ')
 const block=(label,count,mode)=>{
  if(!count)return ''
  const sizes=[5,10,20].filter(n=>n<count)
  return '<p><b>'+label+'</b></p><div class="actions">'+[...sizes,count].map(n=>btn('drillSize:'+mode+':'+n,n===count?'הכול ('+n+')':String(n),'',n===count?'active':'outline')).join('')+'</div>'
 }
 drill={course,scope}
 modal(esc(title),'<p>'+pool.length+' שאלות במאגר הזה · '+unseen.length+' שטרם פתרת</p>'+
 (pool.length?block(scope==='errors'?'כמה שאלות לנסות שוב?':'כמה שאלות לתרגל?',pool.length,'any')+
 (unseen.length<pool.length?block('רק שאלות שטרם פתרת',unseen.length,'new'):'')+
 '<p><small>שאלות חדשות מופיעות קודם. כל תשובה נשמרת בנפרד, גם אם תעצרי באמצע.</small></p>':'<p>לא נשארו שאלות לחזרה.</p>'))
 dialog.scrollTop=0
}
function openDrill(a,id){
 const x=a==='drillTask'?journal.entries.find(e=>e.id===id):null
 const course=x?.course||materials.find(m=>m.id===activeCourse)?.course
 const scope=x?guidance(x)?.focus?.practice?.lessons.join(','):a==='drillErrors'?'errors':id
 if(!course||!scope)return
 if(!x)return drillChoice(course,scope)
 const minutes=x.minutes-totals(journal.entries.filter(e=>e.task===id)).actual
 startDrill(course,scope,minutes>=50?5:minutes>=20?3:1)
}
function startDrill(course,scope,limit,onlyNew=false){
 const {info}=practiceData(course)
 const candidates=drillPool(course,scope).filter(q=>!onlyNew||!q.stat)
 const rank=q=>!q.stat?0:!q.stat.ok?1:2
 const sorted=shuffle(candidates).sort((a,b)=>rank(a)-rank(b))
 const queue=[]
 while(sorted.length&&queue.length<limit){
  const next=sorted.findIndex(v=>!queue.some(q=>q.n===v.n)&&rank(v)===rank(sorted[0]))
  queue.push(sorted.splice(Math.max(0,next),1)[0])
 }
 if(!queue.length)return notice('אין שאלות זמינות כרגע')
 drill={course,scope,queue,info,pos:0,hits:0,answer:null}
 drawDrill()
}
function drillFeedback(q,answer){
 const correct=answer===q.key
 const chosen='אבגד'[answer]+'׳',key='אבגד'[q.key]+'׳'
 return '<div class="drill-result '+(correct?'drill-right':'drill-wrong')+'" tabindex="-1" role="status" aria-atomic="true">'+
  '<h3><span aria-hidden="true">'+(correct?'✓':'✕')+'</span>'+(correct?'צדקת!':'טעית הפעם')+'</h3>'+
  (correct?'':'<p>בחרת בתשובה '+chosen+'. התשובה הנכונה היא '+key+'.</p>')+
  '<div class="solution"><b>'+(correct?'בחרת נכון · ':'התשובה הנכונה · ')+key+'</b>'+esc(q.opts[q.key])+'</div>'+
  '<p><b>למה? </b>'+esc(q.why)+'</p></div>'
}
function drawDrill(){
 const {course,queue,info,pos,hits,answer}=drill,q=queue[pos]
 if(!q){
  const missed=practiceData(course).pool.filter(v=>v.stat&&!v.stat.ok).length
  return modal('סיימת את התרגול','<h2>'+hits+' תשובות נכונות מתוך '+queue.length+'</h2><p>התוצאות נשמרו בקורס. תעדי את זמן התרגול כחלק מזמן הלמידה.</p><p>'+missed+' שאלות לחיזוק בקורס</p>'+btn('drillMore','בחירת סבב נוסף','repeat','wide primary')+btn('drillEnd','חזרה','back','wide link'))
 }
 const source=info?.refs.find(r=>r.src===q.src),answered=answer!==null
 const choices=q.opts.map((t,i)=>{
  const label='אבגד'[i]+'. '+esc(t)
  if(!answered)return btn('drillPick:'+i,label,'','choice outline')
  const right=i===q.key,selected=i===answer
  const tag=right?(selected?'✓ בחרת נכון':'✓ התשובה הנכונה'):selected?'✕ בחרת בתשובה שגויה':''
  return '<div class="drill-option '+(right?'drill-right':selected?'drill-wrong':'')+'">'+
   (tag?'<strong>'+tag+'</strong>':'')+label+'</div>'
 }).join('')
 modal('שאלה '+(pos+1)+' מתוך '+queue.length,'<small>'+esc(course)+' · שיעור '+q.n+' · לפי הסימון בשחזור</small><progress value="'+(pos+Number(answered))+'" max="'+queue.length+'"></progress><h3>'+esc(q.q)+'</h3>'+
 (answered?drillFeedback(q,answer)+'<div class="drill-save" role="status">שומרת תשובה…</div>'+
 '<div class="drill-action"></div>':'')+choices+
 (answered&&source?'<div class="guideFiles">'+guideFiles({links:[source]})+'</div>':''))
 dialog.scrollTop=0
 if(answered){
  const result=dialog.querySelector('.drill-result')
  result.focus({preventScroll:true})
  result.scrollIntoView({block:'nearest'})
 }
}
async function pickDrill(i,retry=false){
 const run=drill,q=run?.queue?.[run.pos]
 if(!q||!q.opts[i]||(retry?!run.failed||run.answer!==i:run.answer!==null))return
 const old=journal.entries.find(e=>e.kind==='practice'&&e.course===run.course)
 const prev=old?.stats?.[q.id],ok=i===q.key
 const updated={id:old?.id||crypto.randomUUID(),kind:'practice',course:run.course,date:dayKey(),minutes:0,stats:{...old?.stats,[q.id]:{tries:(prev?.tries||0)+1,correct:(prev?.correct||0)+Number(ok),ok}}}
 const entries=old?journal.entries.map(e=>e===old?updated:e):[...journal.entries,updated]
 run.answer=i
 run.failed=false
 drawDrill()
 const saved=await persist(entries,true)
 if(drill!==run||!dialog.open)return
 const action=dialog.querySelector('.drill-action')
 const status=dialog.querySelector('.drill-save')
 if(!saved){
  run.failed=true
  status.textContent='התשובה לא נשמרה.'
  action.innerHTML=btn('drillRetry','ניסיון שמירה נוסף','repeat','wide outline')
  return
 }
 if(ok)run.hits++
 status.textContent=''
 action.innerHTML=btn('drillNext',run.pos+1===run.queue.length?'לסיכום':'לשאלה הבאה','arrow','primary wide')

}


function courses(){
 const folders=materials.filter(m=>m.kind==='course')
 if(!folders.some(f=>f.id===activeCourse))activeCourse=folders[0]?.id
 const chosen=folders.find(f=>f.id===activeCourse)
 const extras=new Map()
 for(const g of guides.values()){
  if(g.course!==chosen?.course)continue
  for(const link of [...g.links,g.focus?.supplement]){
   if(link?.library)extras.set(link.library,link)
  }
 }
 const uploads=sources.filter(s=>s.id!=='sample'&&s.course===chosen?.course)
 const list=materials.filter(m=>m.kind!=='course'&&m.course===chosen?.course)
 const num=m=>Number(m.topic.match(/\d+/)?.[0]||999)
 list.sort((a,b)=>num(a)-num(b)||a.kind.localeCompare(b.kind)||a.topic.localeCompare(b.topic,'he'))
 const forItem=m=>journal.entries.filter(e=>e.material===m.id||!e.available&&!guidance(e)?.focus?.writing&&guidance(e)?.links.some(link=>link.drive===m.id))
 const finished=m=>forItem(m).some(e=>e.kind==='log'&&!e.task&&e.material===m.id&&e.done)
 const content=list.map(m=>{
  const entries=forItem(m),spent=totals(entries).actual,done=finished(m)
  const planned=entries.find(e=>e.kind==='plan'&&!e.done)
  const status=done?'הושלם':spent||entries.some(e=>e.done)?'בתהליך':planned?'בתכנון':'ללא תיעוד'
  return `<div class="entry material"><div class="entryText"><small>${m.kind==='reading'?'חומר קריאה':'שיעור'} · ${status}${spent?' · '+fmt(spent):''}${planned?' · מתוכנן ל־'+pretty(planned.date):''}</small><b>${esc(m.topic)}</b>${driveLink(m)}</div><div class="row">${btn('scheduleFile:'+m.id,'תכנון','plus','outline')}${btn('logFile:'+m.id,'תיעוד','time','active')}</div></div>`
 }).join('')
 show('courses',`<div class="heading"><div><h1>הקורסים שלי</h1><p>מעקב לפי שיעורים וקטעי קריאה</p></div>${logButton()}</div>
 <div class="actions filters">${folders.map(f=>btn('course:'+f.id,esc(f.course),'',chosen===f?'active':'outline')).join('')}</div>
 ${chosen?`<div class="split"><h2>${esc(chosen.course)}</h2>${driveLink(chosen)}</div><p class="stack">Drive · הושלמו ${list.filter(finished).length} מתוך ${list.length} קבצים ברשימה · ${fmt(totals(journal.entries.filter(e=>e.course===chosen.course)).actual)} למידה בקורס</p>
 <small>קישורי Drive שנוספו לתוכנית · הרשימה אינה מסתנכרנת אוטומטית עם התיקייה</small>
 ${practicePanel(chosen.course)}
 ${uploads.length?'<h2>העלאות לאתר · '+uploads.length+'</h2>'+rows(uploads):''}
 ${extras.size?'<h2>ספריית ChatGPT · '+extras.size+'</h2><div class="guideFiles">'+guideFiles({links:[...extras.values()].sort((a,b)=>num({topic:a.name})-num({topic:b.name}))})+'</div>':''}
 <h2>Drive · ${list.length}</h2>
 <div class="list stack">${content||'<p class="blank">אין כרגע קישורי Drive ברשימה. אפשר לתכנן ולתעד למידה גם בלי קובץ.</p>'}</div>`:'<p class="blank">רשימת הקורסים לא זמינה כרגע.</p>'}`)
}


let journal={version:0,entries:[]},selected=dayKey(),scope='week',courseFilter='',saving=false
const fmt=n=>n<60?n+' דק׳':Math.floor(n/60)+' שע׳'+(n%60?' ו־'+n%60+' דק׳':'')
const pretty=day=>dateOf(day).toLocaleDateString('he-IL',{day:'numeric',month:'short'})
const labelDay=day=>day===dayKey()?'היום':dateOf(day).toLocaleDateString('he-IL',{weekday:'long',day:'numeric',month:'long'})
const courseNames=()=>[...new Set([...materials.map(m=>m.course),...journal.entries.map(e=>e.course),...sources.filter(s=>s.id!=='sample').map(s=>s.course)])].sort()
const kindName={plan:'משימת למידה',log:'תיעוד למידה',exam:'מבחן או בוחן'}
const logButton=()=>btn('logNew','תיעוד למידה','plus','primary')
let guides=new Map()
function applyGuides(plan,local){
 const items=local?[
  {task_id:'example1',course:'מבוא לסוציולוגיה',original:'קריאת המאמר לשיעור 4',title:'שיעור 4 · חינוך והשכלה',action:'קראי את המאמר לשיעור 4. כתבי טענה אחת, ראיה ודוגמה מהחיים. סגרי את הסיכום ונסי להסביר את הקשר ביניהן.',links:[]},
  {task_id:'example2',course:'אנטומיה',original:'חזרה על מבנה העצם',title:'שיעור 8 · מבנה העצם הארוכה',action:'פתחי את סיכום שיעור 8. ציירי עצם ארוכה מהזיכרון וסמני את לוחית הגדילה והפריאוסט. הסבירי מה משפיע על האורך ומה על הקוטר.',links:[]}
 ]:plan.guides||[]
 guides=new Map(items.map(g=>[g.task_id,g]))
 for(const entry of plan.entries){
  const guide=guides.get(entry.id)
  if(entry.kind==='plan'&&guide?.course===entry.course&&entry.topic===guide.original)entry.topic=guide.title
 }
}
function guidance(entry){
 const g=guides.get(entry.id)
 return entry.kind==='plan'&&g?.course===entry.course&&g.title===entry.topic?g:null
}
function guideFiles(g){
 return g.links.map(link=>{
  const drive=link.drive&&/^[a-zA-Z0-9_-]+$/.test(link.drive)
  const url=drive?'https://drive.google.com/file/d/'+link.drive+'/view':link.library
  if(!drive&&!/^https:\/\/chatgpt\.com\/library\?file_id=libfile_[a-z0-9]+&account_id=personal$/.test(url))return ''
  return `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${icon('file')}<span>${esc(link.name)}</span><small>${drive?'Drive':'ChatGPT'} ↗</small></a>`
 }).join('')
}
function taskLabel(x){
 const f=guidance(x)?.focus
 if(f?.pending&&x.available)return f.pending.split(',')[0]
 return f?.label||x.topic
}
function writingExam(x){
 return x.kind==='exam'&&[...guides.values()].some(g=>g.course===x.course&&g.focus?.writing)
}
function spacedReview(x,left,spent){
 if(x.done||spent>=5||left<15)return []
 const prior=journal.entries.filter(e=>e.course===x.course&&e.date<x.date)
 const logged=new Set(prior.filter(e=>e.kind==='log').map(e=>e.task))
 const preview=e=>x.date>dayKey()&&e.date>=dayKey()
 const studied=prior.filter(e=>e.kind==='log'||(e.kind==='plan'&&(e.done||preview(e))&&!logged.has(e.id)))
 const previous=prior.filter(e=>e.kind==='plan'&&e.minutes>=15&&(e.done||e.reviewed||preview(e)||logged.has(e.id))).map(e=>e.date).sort().at(-1)
 const result=new Map()
 for(const gap of [1,14,7,3]){
  const due=shift(x.date,-gap)
  const match=studied.filter(e=>e.date<=due&&(!previous||e.date>shift(previous,-gap))).sort((a,b)=>b.date.localeCompare(a.date))[0]
  if(match)result.set(taskLabel(match),match.date)
 }
 return [...result].slice(0,left>=50?4:2)
}
function guideBody(x,g,spent){
 const f=g?.focus||{},left=Math.max(0,x.minutes-spent)
 const fresh=f.pending&&x.available
 const last=journal.entries.filter(e=>e.kind==='log'&&e.course===x.course&&e.notes&&e.date<=x.date)
  .reverse().sort((a,b)=>b.date.localeCompare(a.date))[0]
 const previous=last&&!x.done?'<p><small>איפה עצרת בקורס · '+pretty(last.date)+'</small>'+esc(last.notes)+'</p>':''
 let action=f.brief||(g&&left>45?g.action:'בחרי מושג אחד מהנושא, הסבירי אותו במילים שלך ובדקי מול הסיכום.')
 if(fresh)action=f.reading?'קראי את הפתיחה בלבד. כתבי את הטענה המרכזית וראיה אחת, וסמני את הפסקה הבאה.':'פתחי את סיכום השיעור החדש בכותרת הראשונה. הסבירי מושג אחד ודוגמה אחת וסמני איפה להמשיך.'
 if(left<=10)action=f.writing?'בדקי דרישה אחת מול הטיוטה וסמני תיקון אחד.':'שלפי פרט אחד מהנושא ובדקי אותו בסיכום.'
 if(left<=2)action='סמני איפה להמשיך בפעם הבאה.'
 if(!left)action='הזמן שתכננת הסתיים. תעדי איפה עצרת, גם אם נשאר חומר.'
 const review=spacedReview(x,left,spent)
 const start=review.length?(review.length>2?10:5):left>=20?5:0,check=left>=20?5:left>=5?2:0
 const drillTime=f.practice&&left>=10&&!x.done?(left>=50?10:left>=20?5:2):0
 const timing=[start&&(review.length?fmt(start)+' לחזרה':f.writing?'5 דק׳ לקריאת ההנחיות':fresh?'5 דק׳ להתמצאות':'5 דק׳ לשליפה'),fmt(left-start-check-drillTime)+(f.writing?' לעבודה על התרגיל':' למיקוד בנושא'),drillTime&&fmt(drillTime)+' לשאלות',check&&fmt(check)+' לבדיקה ולסימון נקודת עצירה'].filter(Boolean).join(' · ')
 const more=f.more||(f.writing?'המשיכי לתרגיל דומה במודל ובדקי את התשובה לפי ההנחיות.':'המשיכי לתת־הנושא הבא בסיכום ובדקי את עצמך בשאלה אחת בכל פעם.')
 const files=g&&!fresh&&!f.writing?guideFiles(g):f.writing&&f.supplement?guideFiles({links:[f.supplement]}):''
 const availability=f.pending&&!x.done?'<p>'+esc(f.pending)+' · '+(fresh?'החומר זמין':f.optional?'רק אם יתקיים, בינתיים חזרה':'עד שהחומר יעלה, חזרה')+'</p>'+btn('availability:'+x.id,fresh?'החומר עדיין לא זמין':f.reading?'הקריאה זמינה':'השיעור התקיים','','outline'):''
 const warmup=review.length?'<div class="panel stack"><b>חזרה מרווחת · '+fmt(start)+'</b><p>'+(x.date>dayKey()?'לפי התכנון, אם למדת את הנושאים האלה<br>':'')+review.map(([topic,date])=>pretty(date)+' · '+esc(topic)).join('<br>')+'</p><small>'+(f.writing?'כתבי כלל אחד מהזיכרון ויישמי אותו במשפט.':'בלי להציץ, הסבירי נקודה אחת מכל נושא. בדקי ותקני מול הסיכום.')+'</small>'+btn('review:'+x.id,x.reviewed?'✓ חזרתי על החומר':'סימון החזרה כבוצעה','','link')+'</div>':''
 const train=f.practice?btn('drillTask:'+x.id,'תרגול משחזורים · '+(left>=50?'5 שאלות':left>=20?'3 שאלות':'שאלה אחת'),'quiz','active stack')+btn('drillCustom:'+x.id,'בחירת כמות שאלות','','link'):''
 return availability+previous+warmup+
 (f.languages?'<small>מיקוד זמני עד להעלאת חומרי הקורס</small>':'')+
 (f.writing?'<small>הכנה לעבודה אינטגרטיבית</small>':'')+
 (x.done?'<small>המקטע הושלם</small>':'<p class="instruction">'+esc(action)+'</p>'+
 (left>45?'<p>אם נשאר זמן, עבדי בסבבים של עד 25 דקות. '+esc(fresh?'המשיכי לכותרת הבאה בחומר החדש.':more)+'</p>':'')+
 (left>2?'<small class="guideTime">'+(spent?'לזמן שנותר':'חלוקה מוצעת')+' · '+timing+'</small>':''))+
 train+(files?'<div class="guideFiles">'+(g.links.length>1?'<small>למקטע קצר בחרי רק את הקטע הרלוונטי</small>':'')+files+'</div>':fresh&&!x.source?'<small>אפשר לקשר את החומר החדש דרך עריכה</small>':'')
}
function nextStudy(entries,day){
 const next=entries.filter(e=>e.kind==='plan'&&!e.done&&e.date>day).sort((a,b)=>a.date.localeCompare(b.date))[0]
 if(!next)return ''
 return btn('day:'+next.date,`<span><small>המשימה הבאה · ${labelDay(next.date)} · ${fmt(next.minutes)}</small>${esc(next.course)} · ${esc(taskLabel(next))}</span>${icon('arrow')}`,'','upNext')
}

function entryList(arr,empty,showSteps=false){
 return arr.length?'<div class="list">'+arr.map(x=>{
  const plan=x.kind==='plan',exam=x.kind==='exam',guide=showSteps&&plan
  const spent=totals(journal.entries.filter(e=>e.task===x.id)).actual
  const meta=[pretty(x.date),esc(x.course),writingExam(x)?'עבודה אינטגרטיבית':exam?'מבחן / בוחן':plan?'תכנון של '+fmt(x.minutes):fmt(x.minutes)+' בפועל',plan&&spent?'נלמדו '+fmt(spent):''].filter(Boolean).join(' · ')
  const source=sources.find(s=>s.id===x.source),material=materials.find(m=>m.id===x.material)
  return `<div class="entry ${guide?'guided':''} ${x.done?'finished':''}">
    ${plan?btn('toggle:'+x.id,x.done?'✓':'<span class="visually">סימון כהושלם</span>','','check'):`<span class="icon ${exam?'c2':'c3'}">${icon(exam?'quiz':'time')}</span>`}
    <div class="entryText"><small>${meta}</small><b>${esc(taskLabel(x))}</b>${guide?guideBody(x,guidance(x),spent):''}${x.notes?'<p>'+esc(x.notes)+'</p>':''}
    ${driveLink(material)}${source?btn('open:'+source.id,esc(source.title),'file','link'):''}</div>
    <div class="row">${plan?btn('record:'+x.id,'תיעוד','time','active'):''}${btn('modify:'+x.id,'עריכה','','link')}</div></div>`
 }).join('')+'</div>':`<p class="blank">${empty}</p>`
}
function home(){
 const today=dayKey(),start=sunday(selected),entries=journal.entries
 const daily=entries.filter(e=>e.date===selected),plans=daily.filter(e=>e.kind==='plan'),logs=daily.filter(e=>e.kind==='log')
 const late=entries.filter(e=>e.kind==='plan'&&!e.done&&e.date<today).sort((a,b)=>a.date.localeCompare(b.date))
 const exams=entries.filter(e=>e.kind==='exam'&&e.date>=today).sort((a,b)=>a.date.localeCompare(b.date))
 const t=totals(daily),week=totals(period(entries,'week',selected))
 const days=Array.from({length:7},(_,i)=>{
  const day=shift(start,i),items=entries.filter(e=>e.date===day),total=totals(items)
  return btn('day:'+day,`<span>${['א׳','ב׳','ג׳','ד׳','ה׳','ו׳','ש׳'][i]}</span><b>${dateOf(day).getDate()}</b><small>${items.some(e=>e.kind==='exam')?'מבחן':total.tasks?total.done+' / '+total.tasks:total.actual?'✓':'–'}</small>`,'',day===selected?'picked':day===today?'today':'')
 }).join('')
 const title=selected===today?'היום שלי':labelDay(selected)
 show('home',`<div class="heading"><div><h1>מה לומדים היום, יובל?</h1><p>${dateOf(today).toLocaleDateString('he-IL',{weekday:'long',day:'numeric',month:'long'})}</p></div>${logButton()}</div>
 <div class="planner">
 <div>
 <div class="panel calendar"><div class="split"><div class="row">${btn('weekBack','<span class="visually">שבוע קודם</span>','back')}<b>${pretty(start)} – ${pretty(shift(start,6))}</b>${btn('weekNext','<span class="visually">שבוע הבא</span>','arrow')}</div>${btn('day:'+today,'היום','','link')}</div><div class="days">${days}</div><p class="mobileSummary">${fmt(t.actual)} בפועל · ${fmt(t.planned)} בתכנון</p></div>
 <section><div class="split"><h2>${title}</h2>${btn('planNew','הוספת משימה','plus','outline')}</div>
 ${entryList([...daily.filter(x=>x.kind==='exam'),...plans],'אין משימות ליום הזה. אפשר להוסיף נושא, שיעור או חומר קריאה.',true)}
 ${plans.every(p=>p.done)?nextStudy(entries,selected):''}
 </section>
 ${selected===today&&late.length?`<section><h2>נשאר להשלים · ${late.length}</h2>${entryList(late,'',true)}</section>`:''}
 <section><h2>מה למדתי ${selected===today?'היום':'באותו יום'}?</h2>${entryList(logs,'עדיין אין תיעוד ליום הזה.')}</section>
 </div>
 <aside>
 <div class="panel overview"><div class="split"><b>${selected===today?'למדתי היום':pretty(selected)}</b>${img}</div><h2>${fmt(t.actual)}</h2>
 <p>תכננתי ${fmt(t.planned)}</p><progress value="${t.done}" max="${t.tasks||1}"></progress><p>${t.tasks?`השלמתי ${t.done} מתוך ${t.tasks} משימות`:'אין משימות מתוכננות'}</p>
 <hr><b>השבוע הזה</b><p>${fmt(week.actual)} בפועל · ${fmt(week.planned)} בתכנון</p>${btn('chart','פירוט לפי קורס'+icon('arrow'),'','link')}</div>
 <section><div class="split"><h2>מבחנים קרובים</h2>${btn('examNew','הוספה','plus','link')}</div>${entryList(exams,'אפשר להוסיף מועדי מבחנים ולתכנן את השבוע לפיהם.')}</section>
 </aside></div>`)
}
function report(){
 const filtered=period(journal.entries,scope).filter(x=>x.kind!=='practice'&&(!courseFilter||x.course===courseFilter))
 const t=totals(filtered)
 const groups=[...new Set(filtered.map(x=>x.course))].map(course=>({course,...totals(filtered.filter(x=>x.course===course))})).sort((a,b)=>b.actual-a.actual)
 const logs=filtered.filter(x=>x.kind==='log').reverse().sort((a,b)=>b.date.localeCompare(a.date))
 show('chart',`<div class="heading"><h1>יומן למידה</h1>${logButton()}</div>
 <div class="actions filters">${[['today','היום'],['week','השבוע'],['month','החודש'],['all','כל התקופה']].map(([k,l])=>btn('period:'+k,l,'',scope===k?'active':'')).join('')}
 <select id="courseFilter" aria-label="סינון לפי קורס"><option value="">כל הקורסים</option>${courseNames().map(c=>`<option ${courseFilter===c?'selected':''}>${esc(c)}</option>`).join('')}</select></div>
 <div class="stats">${[['זמן למידה בפועל',fmt(t.actual)],['זמן מתוכנן',fmt(t.planned)],['משימות שהושלמו',t.done+' מתוך '+t.tasks]].map(([k,v])=>`<div class="panel"><p>${k}</p><h2>${v}</h2></div>`).join('')}</div>
 <section><h2>חלוקה לפי קורס</h2><div class="list">${groups.map(g=>`<div class="group"><div class="split"><b>${esc(g.course)}</b><b>${fmt(g.actual)}</b></div><progress value="${g.actual}" max="${Math.max(1,t.actual)}"></progress><small>תכנון · ${fmt(g.planned)} · הושלמו ${g.done} מתוך ${g.tasks} משימות</small></div>`).join('')||'<p class="blank">אין נתונים לתקופה הזו.</p>'}</div></section>
 <section><h2>מפגשי למידה · ${logs.length}</h2>${entryList(logs,'כאן יופיעו הנושאים והזמן שתיעדת.')}</section>
 <section><h2>משימות פתוחות בתקופה</h2>${entryList(filtered.filter(e=>e.kind==='plan'&&!e.done),'אין משימות פתוחות בתקופה הזו.')}</section>`)
 $('#courseFilter').onchange=e=>{courseFilter=e.target.value;report()}
}


async function persist(entries,quiet=false){
 if(saving)return
 saving=true
 const before=journal
 const submit=dialog.querySelector('button[type=submit]')
 if(submit)submit.disabled=true
 try{
  const {version}=demo?{version:before.version+1}:await api('planSave',{data:{entries,version:before.version}})
  if(before!==journal)return
  journal={version,entries}
  if(quiet)return true
  if(!courseNames().includes(courseFilter))courseFilter=''
  if(view==='chart')report();else if(view==='courses')courses();else home()
  notice(demo?'עודכן בהדגמה בלבד':'נשמר ביומן')
 }catch(err){notice(err.message)}
 finally{saving=false;if(submit)submit.disabled=false}
}
function editor(kind,old,task,preset,file){
 const base=old||task||(file?{course:file.course,topic:materialName(file),material:file.id}:view==='courses'?{course:materials.find(m=>m.id===activeCourse)?.course}:{}),log=kind==='log',plan=kind==='plan'
 const date=old?.date||(log&&(task||view==='courses'||selected>dayKey()||view==='chart')?dayKey():selected)
 const linked=task||journal.entries.find(e=>e.id===old?.task)
 const choices=sources.filter(s=>s.id!=='sample')
 modal((old?'עריכת ':'')+kindName[kind],`<form id="editor">
 <label>קורס<input name="course" required maxlength="80" list="known" value="${esc(base.course||'')}" placeholder="שם הקורס"></label>
 <datalist id="known">${courseNames().map(c=>'<option>'+esc(c)+'</option>').join('')}</datalist>
 <label>${log?'מה למדת?':plan?'מה תרצי ללמוד?':'שם הבחינה'}<input required name="topic" maxlength="180" value="${esc(taskLabel(base)||'')}" placeholder="${kind==='exam'?'מבחן סיום':'שיעור, נושא או פרק לקריאה'}"></label>
 <div class="fields"><label>תאריך<input required type="date" name="date" value="${date}" ${log?'max="'+dayKey()+'"':''}></label>
 ${kind==='exam'?'':`<label>${log?'דקות בפועל':'דקות בתכנון'}<input type="number" inputmode="numeric" min="1" max="1440" required name="minutes" placeholder="דקות נטו" value="${old?.minutes||preset||(log?'':25)}"></label>`}</div>
 ${plan&&!old?'<label>חזרה שבועית<select name="weeks"><option value="1">פעם אחת</option>'+Array.from({length:15},(_,i)=>'<option value="'+(i+2)+'">כל שבוע במשך '+(i+2)+' שבועות</option>').join('')+'</select></label>':''}
 ${choices.length?`<label>מקור מקושר<select name="source"><option value="">ללא מקור</option>${choices.map(s=>`<option value="${s.id}" ${base.source===s.id?'selected':''}>${esc(s.title)}</option>`).join('')}</select></label>`:''}
 <label>${log?'איפה עצרת ומה נשאר לחזק?':'הערות'}<textarea name="notes" maxlength="600" rows="2">${esc(old?.notes||'')}</textarea></label>
 ${linked||plan||base.material?`<label class="completion"><input name="done" type="checkbox" ${(linked||old)?.done?'checked':''}>${log&&!linked&&base.material?'סיימתי את כל הקובץ':'סיימתי את המקטע שתכננתי'}</label>`:''}
 <button class="primary" type="submit">שמירה ביומן</button>
 ${old?btn('removeEntry:'+old.id,'מחיקת הרשומה','','error'):''}</form>`)
 const form=$('#editor')
 form.onsubmit=e=>{
  e.preventDefault()
  const f=new FormData(form),course=f.get('course').trim(),topic=f.get('topic').trim()
  if(!course||!topic)return notice('יש למלא קורס ונושא')
  const entries=journal.entries.map(x=>x.id===linked?.id?{...x,done:f.has('done')}:x)
  for(let i=0;i<Number(f.get('weeks')||1);i++){
   const item={id:old?.id||crypto.randomUUID(),kind,course,topic,date:shift(f.get('date'),7*i),minutes:Number(f.get('minutes')),notes:f.get('notes').trim(),source:f.get('source')||'',task:linked?.id||'',material:base.material||file?.id||'',done:(plan||(!linked&&!!base.material))&&f.has('done')}
   if(plan&&old&&topic===taskLabel(old)&&course===old.course){
    item.topic=old.topic
    if(old.available)item.available=true
    if(old.reviewed&&item.date===old.date)item.reviewed=true
   }
   if(old)entries[entries.findIndex(x=>x.id===old.id)]=item
   else entries.push(item)
  }
  selected=f.get('date')
  persist(entries)
 }
}
async function plannerAction(a,id){
 const entries=journal.entries,x=entries.find(e=>e.id===id)
 if(a==='courses')courses()
 else if(a==='course'){activeCourse=id;courses()}
 else if(a==='scheduleFile'||a==='logFile'){
  const file=materials.find(m=>m.id===id)
  const task=a==='logFile'?entries.find(t=>t.kind==='plan'&&!t.done&&(t.material===id||!t.available&&!guidance(t)?.focus?.writing&&guidance(t)?.links.some(link=>link.drive===id))&&t.date<=dayKey()):null
  editor(a==='logFile'?'log':'plan',null,task,null,file)
 }
 else if(a==='day'){selected=id;home()}
 else if(a==='weekBack'||a==='weekNext'){selected=shift(selected,a==='weekNext'?7:-7);home()}
 else if(a==='period'){scope=id;report()}
 else if(a==='planNew')editor('plan')
 else if(a==='logNew')editor('log')
 else if(a==='examNew')editor('exam')
 else if(a==='record')editor('log',null,x)
 else if(a==='modify')editor(x.kind,x)
 else if(a==='review')await persist(entries.map(e=>e===x?{...e,reviewed:!e.reviewed}:e))
 else if(a==='availability'&&guidance(x)?.focus?.pending)await persist(entries.map(e=>e===x?{...e,available:!e.available}:e))
 else if(a==='toggle')await persist(entries.map(e=>e===x?{...e,done:!e.done}:e))
 else if(a==='removeEntry')modal('למחוק את הרשומה?',`<p>${esc(x.topic)} · ${pretty(x.date)}</p><p>רק הרשומה הזאת תימחק. שאר התיעוד והמקורות יישמרו.</p>`+btn('erase:'+id,'מחיקה','','error outline'))
 else if(a==='erase')await persist(entries.filter(e=>e!==x))
 else return false
 return true
}

function library(){
 show('book','<div class="heading"><h1>המקורות שלי</h1>'+upload+'</div><input type="search" placeholder="חיפוש לפי שם או קורס"><div id="results">'+rows(sources)+'</div><section><div class="split"><h2>כלי לימוד</h2>'+btn("results","תוצאות בחנים","","link")+'</div>'+cards()+'</section>')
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
 modal(edit?'עריכת המקור':'הוספת מקור','<form>'+(edit?'<p>עריכת הטקסט תאפס את תוצאות התרגול במקור הזה.</p>':'<label>קובץ עד 60 MB · PDF, Word, PowerPoint, TXT<input type="file" accept=".pdf,.docx,.pptx,.txt,.md"></label>')+'<label>שם השיעור<input name="title" maxlength="120" required value="'+esc(old?.title||'')+'"></label><label>קורס<input name="course" maxlength="80" list="courses" value="'+esc(old?.course||'')+'"></label><datalist id="courses">'+courseNames().map(c=>'<option>'+esc(c)+'</option>').join('')+'</datalist><label>טקסט ללמידה<textarea placeholder="הדביקי טקסט או בחרי קובץ למעלה">'+esc(old?.text||'')+'</textarea></label><small>בדקי שהטקסט קריא לפני השמירה. לקובץ סרוק יש להוסיף טקסט ידנית.</small><button class="primary stack">שמירה והתחלת למידה</button></form>')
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
dialog.addEventListener('cancel',()=>{
 if(drill&&view==='courses')courses()
 drill=null
})
document.onchange=e=>{if(e.target.matches('.timer select')){duration=Number(e.target.value);clearTimer();tick()}}
document.onclick=async e=>{
 const button=e.target.closest('button[data-a]')
 if(!button||button.disabled)return
 const [a,...parts]=button.dataset.a.split(':'),id=parts.join(':')
 try{
  if(saving)return
  if(a==='close'||a==='drillEnd'){
   dialog.close()
   if(drill&&view==='courses')courses()
   drill=null
   return
  }
  if(['drillTask','drillLesson','drillErrors'].includes(a))return openDrill(a,id)
  if(a==='drillCustom'){
   const task=journal.entries.find(e=>e.id===id)
   if(task)return drillChoice(task.course,guidance(task).focus.practice.lessons.join(','))
  }
  if(a==='drillMore'&&drill)return drillChoice(drill.course,drill.scope)
  if(a==='drillSize'&&drill){
   const [mode,size]=id.split(':')
   return startDrill(drill.course,drill.scope,Number(size),mode==='new')
  }
  if(a==='drillPick')return await pickDrill(Number(id))
  if(a==='drillRetry'&&drill?.failed)return await pickDrill(drill.answer,true)
  if(a==='drillNext'&&drill&&!drill.failed&&drill.answer!==null){drill.pos++;drill.answer=null;return drawDrill()}
  if(view==='login'&&a!=='demo')return
  if(a==='demo'){demo=true;return await load()}
  if(a==='home'){selected=dayKey();return home()}
  if(await plannerAction(a,id))return
  if(a==='account')return modal('החשבון שלי',btn('logout','יציאה מהמרחב','out','wide stack outline'))
  if(a==='logout'){await pending;if(!demo)await api('logout');return login()}
  if(a==='book')return library()
  if(a==='chart'){scope='week';courseFilter='';return report()}
  if(a==='results'){
   const total=sources.reduce((n,s)=>n+(s.total||0),0),correct=sources.reduce((n,s)=>n+(s.correct||0),0)
   show('book','<div class="heading"><h1>תוצאות בחנים</h1></div><div class="panel" style="padding:24px"><h2>'+(total?correct+' תשובות נכונות מתוך '+total:'עדיין אין תוצאות')+'</h2><progress value="'+correct+'" max="'+(total||1)+'"></progress><p>כל ניסיונות התרגול, כולל חזרות</p></div><section><h2>לפי מקור</h2>'+rows(sources)+'</section>')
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
  if(a==='timer'){modal('למידה והפסקה',timerHTML()+btn('logTimer','תיעוד זמן למידה','note','wide stack outline'));tick()}
  if(a==='logTimer'){const elapsed=rest?duration:Math.round((duration*60-remaining)/60);if(!rest)until=0;selected=dayKey();editor('log',null,null,elapsed)}
  if(a==='start'){until=until?0:Date.now()+remaining*1000;tick()}
  if(a==='reset'){clearTimer();tick()}
 }catch(err){notice(err.message)}
}
login()
load().catch(()=>{})
