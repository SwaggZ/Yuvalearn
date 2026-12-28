import {get,put,del,list} from '@vercel/blob'
import {createHmac,timingSafeEqual,randomBytes} from 'node:crypto'

const attempts=new Map()
const options={access:'private',addRandomSuffix:false,allowOverwrite:true}
async function read(key){
  const result=await get(key,{access:'private',useCache:false})
  if(!result) return null
  return new Response(result.stream).json()
}
export default async function handler(req,res){
  res.setHeader('Cache-Control','private, no-store')
  const send=(status,data={})=>res.status(status).json(data)
  if(req.method!=='POST'||req.headers['x-study']!=='1'||(req.headers.origin&&new URL(req.headers.origin).host!==req.headers.host))return send(403)
  const password=process.env.YUVALEARN_PASSWORD
  if(!password||password.length<14)return send(503)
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
    if(op==='list'){
      const keys=[]
      let cursor
      do{
        const page=await list({prefix:'meta/',cursor})
        keys.push(...page.blobs.map(b=>b.pathname))
        cursor=page.hasMore?page.cursor:null
      }while(cursor)
      return send(200,(await Promise.all(keys.map(read))).filter(Boolean))
    }
    if(typeof id!=='string'||!/^([a-f0-9-]{36}|sample)$/.test(id))return send(400)
    const meta='meta/'+id+'.json'
    if(op==='save'&&data?.id===id&&JSON.stringify(data).length<50000){
      await put(meta,JSON.stringify(data),options)
      return send(200)
    }
    if(op==='remove'){
      const group=await list({prefix:'source/'+id+'/'})
      await del([meta,...group.blobs.map(b=>b.pathname)])
      return send(200)
    }
    if(!Number.isInteger(part)||part<0||part>40)return send(400)
    const key='source/'+id+'/'+part+'.json'
    if(op==='write'&&typeof data==='string'&&data.length<3500000){
      await put(key,JSON.stringify(data),options)
      return send(200)
    }
    if(op==='read'){
      const value=await read(key)
      return value===null?send(404):send(200,{data:value})
    }
    return send(400)
  }catch(e){console.error('Storage',op,e.name);return send(502)}
}
