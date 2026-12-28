import {createClient} from '@supabase/supabase-js'
import {createHmac,timingSafeEqual,randomBytes} from 'node:crypto'

const attempts=new Map()
const bucket='yuvalearn'
let storage, database
async function connect(){
  if(storage)return storage
  const url=(process.env.SUPABASE_URL?.trim() || 'https://fkxrvsbozytnlcugkwhu.supabase.co').replace(/\/+$/,'')
  const key=process.env.SUPABASE_SECRET_KEY?.trim().replace(/^(['"])(.*)\1$/,'$2')
  if(url!=='https://fkxrvsbozytnlcugkwhu.supabase.co')console.warn('Storage uses a custom project URL')
  if(!key?.startsWith('sb_secret_'))console.warn('Storage key is not in Supabase secret key format')
  const client=createClient(url,key,{
    auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}
  })
  const {data,error}=await client.storage.getBucket(bucket)
  if(error){
    if(!/bucket not found/i.test(error.message))throw error
    const created=await client.storage.createBucket(bucket,{public:false})
    if(created.error)throw created.error
  }else if(!data||data.public!==false)throw Error('Expected a private bucket')
  database=client
  storage=client.storage.from(bucket)
  return storage
}
async function checked(request){
  const {data,error}=await request
  if(error)throw error
  return data
}
async function read(key){
  const blob=await checked(storage.download(key))
  return JSON.parse(await blob.text())
}
function put(key,json){
  return checked(storage.upload(key,Buffer.from(json),{contentType:'application/json',cacheControl:'0',upsert:true}))
}
async function keysOf(dir){
  const keys=[]
  for(;;){
    const batch=await checked(storage.list(dir,{limit:100,offset:keys.length,sortBy:{column:'name',order:'asc'}}))
    keys.push(...batch.map(file=>dir+'/'+file.name))
    if(batch.length<100)return keys
  }
}
export default async function handler(req,res){
  res.setHeader('Cache-Control','private, no-store')
  const send=(status,data={})=>res.status(status).json(data)
  if(req.method!=='POST'||req.headers['x-study']!=='1'||(req.headers.origin&&new URL(req.headers.origin).host!==req.headers.host))return send(403)
  const password=process.env.YUVALEARN_PASSWORD
  if(!password?.trim())return send(503)
  const mac=value=>createHmac('sha256',password).update(value).digest('hex')
  const eq=(a,b)=>timingSafeEqual(Buffer.from(mac(a)),Buffer.from(mac(b)))
  const {op,id,part,data}=req.body||{}
  const cookie=(value,seconds)=>res.setHeader('Set-Cookie','__Host-study='+value+'; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age='+seconds)
  if(op==='logout'){cookie('',0);return send(200)}
  if(op==='login'){
    const ip=req.headers['x-vercel-forwarded-for']||req.socket.remoteAddress
    const now=Date.now()
    for(const [key,v] of attempts)if(v.until<now)attempts.delete(key)
    const count=attempts.get(ip)||{until:now+300000,n:0}
    if(count.n>=8)return send(429)
    if(typeof data!=='string'||!eq('pass:'+data,'pass:'+password)){
      count.n++
      attempts.set(ip,count)
      return send(401)
    }
    attempts.delete(ip)
    const token=(now+604800000)+'-'+randomBytes(16).toString('hex')
    cookie(token+'.'+mac('session:'+token),604800)
    return send(200)
  }
  const [token,sig]=(req.headers.cookie?.match(/(?:^|; )__Host-study=([^;]+)/)?.[1]||'').split('.')
  if(!sig||!eq(sig,mac('session:'+token))||!(Number(token.split('-')[0])>Date.now()))return send(401)
  try{
    await connect()
    if(op==='materials'){
      const items=await checked(database.from('semester_materials').select('id,course,topic,kind'))
      return send(200,items)
    }
    if(op==='planner'||op==='planSave'){
      const path='planner/journal.json'
      const exists=(await keysOf('planner')).includes(path)
      const journal=exists?await read(path):{version:0,entries:[]}
      if(op==='planner'){
        // Read-only guidance stays separate from editable notes and tracked minutes.
        const guides=await checked(database.from('daily_guides').select('task_id,course,original,title,action,links,focus'))
        return send(200,{...journal,guides})
      }
      if(data?.version!==journal.version)return send(409)
      if(!Array.isArray(data.entries)||Buffer.byteLength(JSON.stringify(data))>3000000)return send(413)
      const next={version:journal.version+1,entries:data.entries}
      await put(path,JSON.stringify(next))
      return send(200,{version:next.version})
    }
    if(op==='list'){
      const keys=await keysOf('meta')
      const records=[]
      for(let i=0;i<keys.length;i+=12)records.push(...await Promise.all(keys.slice(i,i+12).map(read)))
      return send(200,records)
    }
    if(typeof id!=='string'||!/^([a-f0-9-]{36}|sample)$/.test(id))return send(400)
    const meta='meta/'+id+'.json'
    if(op==='save'&&data?.id===id&&JSON.stringify(data).length<50000){
      await put(meta,JSON.stringify(data))
      return send(200)
    }
    if(op==='remove'){
      const group=await keysOf('source/'+id)
      await checked(storage.remove([meta,...group]))
      return send(200)
    }
    if(!Number.isInteger(part)||part<0||part>40)return send(400)
    const key='source/'+id+'/'+part+'.json'
    if(op==='write'&&typeof data==='string'&&data.length<3500000){
      await put(key,JSON.stringify(data))
      return send(200)
    }
    if(op==='read'){
      const value=await read(key)
      return value===null?send(404):send(200,{data:value})
    }
    return send(400)
  }catch(e){const reason=['invalid api key','invalid jwt','unauthorized','forbidden','not found','row-level security','signature verification failed','already exists','private bucket','invalid key','access denied','invalid compact','invalid signature','fetch failed','invalid path','not authorized','permission denied','invalid token','invalid uuid'].find(t=>e.message?.toLowerCase().includes(t))
    console.error('Storage',op,e.name,Number(e.statusCode||e.status)||0,reason||'other');return send(502)}
}
