import test from 'node:test'
import assert from 'node:assert/strict'
import {proposal,payload,sync,webhook,state} from './proposal.mjs'

const d = {number:1,title:'[Task Proposal] [Example] Quadruped Joint Actuator',category:{slug:'ideas'},
  author:{login:'alice'},body:'### Domain\r\n\r\nRobotics\r\n\r\n### Challenge\r\nDO_NOT_FORWARD'}
const id='100000000000000001', forum='100000000000000002', thread='100000000000000003'
const hook={type:1,id,channel_id:forum,guild_id:'1584796992801083465'}
const env={DISCORD_WEBHOOK_URL:'https://discord.com/api/webhooks/'+id+'/'+'x'.repeat(48),DISCORD_FORUM_ID:forum}
const author={__typename:'Bot',login:'github-actions[bot]'}
function ledger(){
  const comments=[]
  async function save(key,body){
    if (key) comments.find(c=>c.id===key).body=body
    else comments.push({id:'test',body,author})
    return 'test'
  }
  return {comments,save}
}

test('only open proposals in the selected category with a supported domain',()=>{
  assert.equal(proposal(d).domain,'Robotics')
  assert.equal(proposal({...d,category:{slug:'general'}}),null)
  assert.equal(proposal({...d,title:'Hello'}),null)
  assert.equal(proposal({...d,closed:true}),null)
  assert.throws(()=>proposal({...d,body:'### Domain\nOther'}),/Domain/)
})
test('only public metadata, no notifications, bounded title, optional tag',()=>{
  const data=payload(proposal({...d,title:d.title+'@everyone'+'🥇'.repeat(150)}),id,true)
  assert(data.thread_name.length<=100 && data.embeds[0].title.length<=256)
  assert.doesNotMatch(JSON.stringify(data),/DO_NOT_FORWARD|@everyone/)
  assert.deepEqual(data.allowed_mentions.parse,[])
  assert.deepEqual(data.applied_tags,[id])
})
test('validate destination and reject redirects or wrong guild',async()=>{
  await assert.rejects(webhook({DISCORD_WEBHOOK_URL:'https://invalid.example'}),/valid/)
  await assert.rejects(webhook(env,async()=>Response.json({...hook,guild_id:id})),/HardTech/)
  await assert.rejects(webhook(env,async()=>Response.json({...hook,channel_id:id})),/channel/)
})
test('post once, then edit same forum message, ignoring forged delivery records',async()=>{
  const requests=[]
  const dc=await webhook(env,async(url,opt)=>{
    assert.equal(opt.redirect,'error')
    if(opt.method==='GET') return Response.json(hook)
    requests.push([url,opt.method,JSON.parse(opt.body)])
    return Response.json({channel_id:thread,id:thread,webhook_id:id})
  })
  const {comments,save}=ledger()
  comments.push({id:'bad',body:'<!-- htb-discord-v1 pending -->',author:{__typename:'User',login:'github-actions'}})
  await sync(d,comments,save,dc)
  await sync(d,comments,save,dc)
  assert.equal(comments.length,2)
  assert.deepEqual(requests.map(r=>r[1]),['POST','PATCH'])
  assert(requests[0][0].endsWith('?wait=true') && requests[0][2].thread_name)
  assert(requests[1][0].endsWith('/messages/'+thread+'?thread_id='+thread))
  assert(!requests[1][2].thread_name)
  assert.equal(state(comments).previous.thread,thread)
})
test('a failed request with an uncertain outcome blocks duplicate delivery',async()=>{
  const {comments,save}=ledger()
  const dc=await webhook(env,async(url,opt)=>{
    if(opt.method==='GET') return Response.json(hook)
    throw Error(url)
  })
  await assert.rejects(sync(d,comments,save,dc),e=>!e.message.includes('https') && /connection/.test(e.message))
  await assert.rejects(sync(d,comments,save,dc),/uncertain/)
})
test('required forum tag rejection can be retried after fixing configuration',async()=>{
  const {comments,save}=ledger()
  const dc=await webhook(env,async(_,opt)=>opt.method==='GET'?Response.json(hook):new Response('',{status:400}))
  await assert.rejects(sync(d,comments,save,dc),/400/)
  await sync(d,comments,save,{publish:async()=>({thread,message:thread})})
  assert.equal(comments.length,1)
  assert.equal(state(comments).previous.message,thread)
})
