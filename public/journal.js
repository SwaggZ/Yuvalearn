// Work in local calendar days, including across DST changes.
export function dayKey(d=new Date()){
 return [d.getFullYear(),d.getMonth()+1,d.getDate()].map(n=>String(n).padStart(2,'0')).join('-')
}
export const dateOf=day=>new Date(day+'T12:00:00')
export function shift(day,n){
 const d=dateOf(day)
 d.setDate(d.getDate()+n)
 return dayKey(d)
}
export const sunday=day=>shift(day,-dateOf(day).getDay())
export function totals(entries){
 const plans=entries.filter(e=>e.kind==='plan')
 return {
  planned:plans.reduce((n,e)=>n+e.minutes,0),
  done:plans.filter(e=>e.done).length,
  tasks:plans.length,
  actual:entries.reduce((n,e)=>n+(e.kind==='log'?e.minutes:0),0)
 }
}
export function period(entries,scope,today=dayKey()){
 const start=scope==='week'?sunday(today):scope==='month'?today.slice(0,8)+'01':today
 const end=scope==='week'?shift(start,6):scope==='month'?dayKey(new Date(dateOf(start).getFullYear(),dateOf(start).getMonth()+1,0)):today
 return entries.filter(e=>scope==='all'||(e.date>=start&&e.date<=end))
}
export function examples(){
 const today=dayKey()
 return [
  ['plan','פיזיולוגיה','שיעור 6 · אוסמוזה',50,0,true],
  ['plan','מבוא לסוציולוגיה','קריאת המאמר לשיעור 4',25,0],
  ['plan','אנטומיה','חזרה על מבנה העצם',50,0],
  ['plan','פיזיולוגיה','חזרה על תרגילי אוסמוזה',25,2],
  ['exam','אנטומיה','בוחן',0,5],
  ['log','פיזיולוגיה','שיעור 6 · אוסמוזה',45,0],
  ['log','אנטומיה','סיכום שיעור 3',50,-1]
 ].map(([kind,course,topic,minutes,offset,done],i)=>({id:'example'+i,kind,course,topic,minutes,date:shift(today,offset),done:!!done,task:i===5?'example0':''}))
}
