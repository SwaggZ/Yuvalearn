import {test} from 'node:test'
import assert from 'node:assert/strict'
import {dayKey,period,shift,sunday,totals,examples} from './public/journal.js'
test('only logged minutes count, including unplanned work',()=>{
 const items=examples()
 assert.deepEqual(totals(period(items,'today')),{planned:125,done:1,tasks:3,actual:45})
 assert.equal(totals(items).actual,95)
 assert.equal(totals(items.filter(x=>x.kind!=='log')).actual,0)
})
test('Sunday weeks and month boundaries',()=>{
 assert.equal(sunday('2027-01-02'),'2026-12-27')
 assert.equal(shift('2026-12-31',1),'2027-01-01')
 const arr=['2026-12-26','2026-12-27','2027-01-02','2027-01-03'].map(date=>({date}))
 assert.deepEqual(period(arr,'week','2026-12-28'),arr.slice(1,3))
 assert.deepEqual(period(arr,'month','2026-12-28'),arr.slice(0,2))
 assert.equal(shift('2027-03-25',1),'2027-03-26')
})
