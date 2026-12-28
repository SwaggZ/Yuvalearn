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
  await request('planner')
  // One-time private import into an empty journal. Never overwrite an existing file.
  const journal=await request('planner')
  if(journal.version===0&&!journal.entries.length){
    const {createClient}=await import('@supabase/supabase-js')
    const remote=createClient(process.env.SUPABASE_URL?.trim()||'https://fkxrvsbozytnlcugkwhu.supabase.co',process.env.SUPABASE_SECRET_KEY.trim().replace(/^(['"])(.*)\1$/,'$2'))
    const {data,error}=await remote.from('planner_imports').select('entries').eq('id',1).single()
    if(error||!data?.entries?.length)throw Error('Import unavailable')
    const entries=data.entries
    if(new Set(entries.map(x=>x.id)).size!==entries.length||entries.some(x=>x.done||!['exam','plan'].includes(x.kind)))throw Error('Invalid schedule')
    const upload=await remote.storage.from('yuvalearn').upload('planner/journal.json',Buffer.from(JSON.stringify({version:1,entries})),{cacheControl:'0',contentType:'application/json',upsert:false})
    if(upload.error)throw Error('Journal creation failed')
    const saved=await request('planner')
    if(JSON.stringify(saved.entries)!==JSON.stringify(entries))throw Error('Journal verification failed')
    console.log('Verified planner import',saved.entries.length)
  }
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
