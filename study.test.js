import {test} from 'node:test'
import assert from 'node:assert/strict'
import {sample,recap,quiz} from './public/learn.js'

test('quiz keeps stable question IDs across shuffled retries',()=>{
 const first=quiz(sample.text)
 assert.equal(first.length,8)
 assert.deepEqual(first.map(q=>q.i),quiz(sample.text).map(q=>q.i))
 for(const q of first){
  assert.equal(q.options.length,4)
  assert.equal(q.options.filter(w=>w===q.answer).length,1)
  assert.equal(q.prompt.replaceAll('____',q.answer),q.s)
 }
})
test('notes preserve order and are shorter than the reading mode',()=>{
 const notes=recap(sample.text,true)
 assert.ok(notes.length>0&&notes.length<recap(sample.text,false).length)
 let index=-1
 for(const line of notes){
  assert.ok(sample.text.indexOf(line)>index)
  index=sample.text.indexOf(line)
 }
})
test('short and long inputs',()=>{
 assert.deepEqual(quiz('שלום'),[])
 const text=Array.from({length:2500},(_,i)=>i+' '+sample.text).join('\n')
 assert.ok(recap(text,false).join(' ').split(/\s+/).length<=1450)
})
