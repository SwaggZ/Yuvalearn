// Run in the server build environment only. Never log credentials, tokens or user records.
import handler from './api/study.js'
import {randomUUID} from 'node:crypto'

async function verify(){
  let cookie=''
  const id=randomUUID()
  async function request(op,fields={},expected=200){
    let status,body
    await handler({
      method:'POST',headers:{cookie,'x-study':'1','x-vercel-forwarded-for':'build-test'},
      body:{op,id,...fields}
    },{
      setHeader(name,value){if(name==='Set-Cookie')cookie=value.split(';')[0]},
      status(value){status=value;return this},
      json(value){body=value}
    })
    if(status!==expected)throw Error(op+' returned '+status)
    return body
  }
  await request('read',{part:0},401)
  await request('login',{data:process.env.YUVALEARN_PASSWORD})
  console.log('Verified session gate')
  const materials=await request('materials')
  if(!Array.isArray(materials))throw Error('Course index unavailable')
  console.log('Verified private course index',materials.length)
  const {entries,guides,version}=await request('planner')
  const incoming=guides.filter(g=>g.focus?.sessionImport)
  if(incoming.length===1){
    const {course,focus:{sessionImport:s}}=incoming[0]
    const plans=entries.filter(e=>e.kind==='plan'&&e.course===course&&s.tasks.includes(e.id))
    const valid=plans.length===s.tasks.length&&plans.every(e=>guides.some(g=>g.task_id===e.id&&[g.original,g.title].includes(e.topic)))
    const prior=entries.filter(e=>e.kind==='log'&&e.course===course&&(e.date===s.date||s.tasks.includes(e.task)))
    if(!valid||entries.some(e=>e.id===s.id)) console.log('Import skipped')
    else if(prior.some(e=>e.date!==s.date)||prior.reduce((sum,e)=>sum+e.minutes,0)>s.minutes) console.log('Import conflict')
    else {
      const next=entries.map(e=>plans.includes(e)?{...e,done:true}:e)
      const remainder=s.minutes-prior.reduce((sum,e)=>sum+e.minutes,0)
      if(remainder)next.push({id:s.id,kind:'log',course,date:s.date,minutes:remainder,topic:s.topic,notes:s.notes,material:'',task:'',source:'',done:false})
      await request('planSave',{data:{entries:next,version}})
      const saved=await request('planner')
      if(saved.entries.filter(e=>e.course===course&&e.date===s.date&&e.kind==='log').reduce((n,e)=>n+e.minutes,0)!==s.minutes||!plans.every(p=>saved.entries.some(e=>e.id===p.id&&e.done)))throw Error('Import verification failed')
      console.log(remainder?'Import verified':'Import matched existing time')
    }
  }
  const tasks=entries.filter(e=>e.kind==='plan')
  const linked=tasks.filter(e=>guides.some(g=>g.task_id===e.id&&g.course===e.course&&g.title&&g.action))
  console.log('Verified guided tasks and scheduled minutes',linked.length,linked.reduce((sum,e)=>sum+e.minutes,0))
  console.log('Verified planner access')
  const marker=randomUUID()
  await request('write',{part:0,data:marker})
  try{
    const stored=await request('read',{part:0})
    if(stored.data!==marker)throw Error('Storage read mismatch')
    console.log('Verified private Supabase write and read')
  }finally{
    await request('remove')
    console.log('Removed temporary storage probe')
  }
  await request('logout')
  await request('read',{part:0},401)
}
if(process.env.VERCEL_ENV==='production'){
  if(!process.env.YUVALEARN_PASSWORD?.trim())throw Error('Missing production YUVALEARN_PASSWORD')
  if(!process.env.SUPABASE_SECRET_KEY){
    const alternatives=['SUPABASE_SERVICE_ROLE_KEY','SUPABASE_SERVICE_KEY','SUPABASE_ANON_KEY','NEXT_PUBLIC_SUPABASE_URL','NEXT_PUBLIC_SUPABASE_ANON_KEY','SUPABASE_KEY','SUPABASE_SECRET_KEY ']
    console.log('Recognized Supabase configuration names:',alternatives.filter(key=>process.env[key]).join(', ')||'none')
    throw Error('Missing production SUPABASE_SECRET_KEY')
  }
  await verify()
  console.log('Yuvalearn production checks passed')
}
