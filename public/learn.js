export const sample={
 id:'sample',title:'איך הזיכרון עובד?',course:'מבוא לפסיכולוגיה · דוגמה',updated:0,
 text:`קידוד הוא התהליך שבו מידע חדש מקבל צורה שאפשר לשמור בזיכרון.
אחסון הוא שמירה של מידע לאורך זמן.
שליפה היא היכולת להחזיר לתודעה מידע שכבר נלמד.
זיכרון עבודה מאפשר להחזיק מידע ולעבד אותו בזמן ביצוע משימה, למשל בזמן פתרון תרגיל בראש.
זיכרון אפיזודי כולל חוויות אישיות שקשורות לזמן ולמקום, כמו היום הראשון ללימודים.
זיכרון סמנטי כולל ידע כללי ומושגים, כמו המשמעות של המילה ״קידוד״.
תרגול שליפה כולל ניסיון לענות על שאלה לפני שבודקים את התשובה בסיכום.
חזרה מרווחת מפזרת את הלמידה על פני כמה מפגשים בהפרשי זמן.`
}
export async function extract(file){
 const ext=file.name.toLowerCase().split('.').pop()
 if(['md','txt'].includes(ext))return file.text()
 const data=new Uint8Array(await file.arrayBuffer())
 if(ext==='pdf'){
  const pdf=await import('/vendor/pdf.mjs')
  pdf.GlobalWorkerOptions.workerSrc='/vendor/pdf.worker.mjs'
  const doc=await pdf.getDocument({data,isEvalSupported:false}).promise
  const pages=[]
  try{
   for(let i=1;i<=doc.numPages;i++){
    const page=await doc.getPage(i)
    const {items}=await page.getTextContent()
    pages.push(items.map(t=>t.str+(t.hasEOL?'\n':' ')).join(''))
    page.cleanup()
   }
  }finally{await doc.destroy()}
  return pages.join('\n\n')
 }
 if(!['docx','pptx'].includes(ext))throw Error('סוג הקובץ אינו נתמך')
 const {unzipSync,strFromU8}=await import('/vendor/zip.js')
 let size=0
 const files=unzipSync(data,{filter:f=>{
  if(!/^(word\/document|ppt\/slides\/slide\d+)\.xml$/.test(f.name))return false
  size+=f.originalSize
  if(size>30000000)throw Error('המסמך גדול מדי')
  return true
 }})
 return Object.keys(files).sort((a,b)=>a.localeCompare(b,'en',{numeric:true})).map(k=>{
  const xml=new DOMParser().parseFromString(strFromU8(files[k]),'application/xml')
  return [...xml.getElementsByTagNameNS('*','p')].map(p=>p.textContent).join('\n')
 }).join('\n\n')
}
const words=s=>s.match(/[א-תa-zA-Z]{3,}/g)||[]
const stop=new Set('הוא היא אשר את של כמו הזה זאת ולא אבל היה בין כאשר יכול ניתן יותר תוך כדי על ידי הם את עם מתוך the and that for'.split(' '))
const terms=s=>words(s).filter(w=>!stop.has(w))
const units=text=>text.split(/\n+|(?<=[.!?])\s+/).map(x=>x.trim()).filter(Boolean)
export function recap(text,notes){
 const lines=[...new Set(units(text))]
 const freq=new Map()
 for(const term of terms(text))freq.set(term,(freq.get(term)||0)+1)
 const limit=notes?350:1450
 const scores=lines.map((s,i)=>{
  const tokens=terms(s)
  const score=tokens.reduce((a,t)=>a+Math.log(1+freq.get(t)),0)/Math.max(1,tokens.length)
  return {s,i,score:score+( /[:–]| הוא | היא | מוגדר /.test(s)?2:0)+(tokens.length>3?1:0)}
 })
 const selected=[]
 let count=0
 const max=notes?Math.ceil(lines.length*.45):lines.length
 for(const item of scores.sort((a,b)=>b.score-a.score)){
  const n=item.s.split(/\s+/).length
  if(count+n>limit||selected.length>=max)continue
  selected.push(item);count+=n
 }
 return selected.length?selected.sort((a,b)=>a.i-b.i).map(x=>x.s):[text.split(/\s+/).slice(0,limit).join(' ')]
}
export function shuffle(values){
 const arr=[...values]
 for(let i=arr.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[arr[i],arr[j]]=[arr[j],arr[i]]}
 return arr
}
export function quiz(text){
 const pool=shuffle([...new Set(terms(text))])
 return [...new Set(units(text))].filter(s=>s.length<450&&terms(s).length>=2).map((s,i)=>{
  const answer=terms(s).sort((a,b)=>b.length-a.length)[0]
  const options=[]
  const start=Math.floor(Math.random()*pool.length)
  for(let offset=0;offset<pool.length&&options.length<3;offset++){
   const candidate=pool[(start+offset)%pool.length]
   if(!s.includes(candidate))options.push(candidate)
  }
  return {i,s,answer,options:shuffle([answer,...options]),prompt:s.replaceAll(answer,'____')}
 }).filter(q=>q.options.length>1)
}
