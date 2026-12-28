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
  const password=process.env.YUVALEARN_PASSWORD
  const issue=!password?'Missing production YUVALEARN_PASSWORD':password.length<14?'Production password below 14-character minimum':null
  // If sign-in is misconfigured, still test storage in this isolated build process.
  if(issue){
    console.error(issue)
    process.env.YUVALEARN_PASSWORD=randomUUID()
  }
  for(const key of ['SUPABASE_URL','SUPABASE_SECRET_KEY']){
    if(!process.env[key])throw Error('Missing production '+key)
  }
  await verify()
  if(issue)throw Error(issue)
  console.log('Yuvalearn production checks passed')
}
