import test from 'node:test'
import assert from 'node:assert/strict'
import {proposal,payload,sync,webhook,state,firstAttempt} from './proposal.mjs'

const d = {number:1,title:'[Task Proposal] [Example] Quadruped Joint Actuator',category:{slug:'ideas'},
  author:{login:'alice'},body:'### Domain\r\n\r\nRobotics\r\n\r\n### Challenge\r\nDO_NOT_FORWARD'}
const id='100000000000000001', forum='100000000000000002', thread='100000000000000003'
const hook={type:1,id,channel_id:forum,guild_id:'1584796992801083465'}
const env={DISCORD_WEBHOOK_URL:'https://discord.com/api/webhooks/'+id+'/'+'x'.repeat(48),DISCORD_FORUM_ID:forum}
const author={__typename:'Bot',login:'github-actions[bot]'}
function ledger(){
  const comments=[]
  async function save(body){
    comments.push({id:'test',body,author})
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
  await sync(d,comments,save,dc,{create:true})
  await sync(d,comments,save,dc)
  assert.equal(comments.length,2)
  assert.deepEqual(requests.map(r=>r[1]),['POST','PATCH'])
  assert(requests[0][0].endsWith('?wait=true') && requests[0][2].thread_name)
  assert(requests[1][0].endsWith('/messages/'+thread+'?thread_id='+thread))
  assert(!requests[1][2].thread_name)
  for (const [, , body] of requests) {
    const card = body.embeds[0]
    assert.equal(card.url, 'https://github.com/HardTech-Bench/community/discussions/1')
    assert(card.description.includes('[Discuss on GitHub](' + card.url + ')'))
    assert(card.description.includes('[Propose a task](https://hardtech-bench.com/contribute)'))
  }
  assert.equal(state(comments).previous.thread,thread)
})
test('a failed request with an uncertain outcome blocks duplicate delivery',async()=>{
  const {comments,save}=ledger()
  const dc=await webhook(env,async(url,opt)=>{
    if(opt.method==='GET') return Response.json(hook)
    throw Error(url)
  })
  await assert.rejects(sync(d,comments,save,dc,{create:true}),e=>!e.message.includes('https') && /connection/.test(e.message))
  await assert.rejects(sync(d,comments,save,dc),/Unlinked/)
})
test('required forum tag rejection can be retried after fixing configuration',async()=>{
  const {comments,save}=ledger()
  const dc=await webhook(env,async(_,opt)=>opt.method==='GET'?Response.json(hook):new Response('',{status:400}))
  await assert.rejects(sync(d,comments,save,dc,{create:true}),/400/)
  await sync(d,comments,save,{publish:async()=>({thread,message:thread})},{create:true})
  assert.equal(comments.length,1)
  assert.equal(state(comments).previous.message,thread)
})
test('status and domain IDs are attached on creation only',()=>{
  const p=proposal(d)
  assert.deepEqual(payload(p,id,true,{Robotics:forum}).applied_tags,[id,forum])
  assert.equal(payload(p,id,false,{Robotics:forum}).applied_tags,undefined)
  assert.deepEqual(payload(p,id,true,{Energy:forum}).applied_tags,[id])
  assert.throws(()=>payload(p,id,true,{Robotics:id}),/distinct/)
})
test('automatic publication is limited to first attempts, never blind retries',()=>{
  assert(firstAttempt({GITHUB_EVENT_NAME:'discussion',GITHUB_RUN_ATTEMPT:'1'}))
  assert(!firstAttempt({GITHUB_EVENT_NAME:'discussion',GITHUB_RUN_ATTEMPT:'2'}))
  assert(!firstAttempt({GITHUB_EVENT_NAME:'workflow_dispatch',GITHUB_RUN_ATTEMPT:'1'}))
})
test('link an existing webhook post only if it points to this exact proposal',async()=>{
  const {comments,save}=ledger()
  comments.push({author,body:'<!-- htb-discord-v1 pending -->'})
  const dc=await webhook(env,async(url,opt)=>{
    assert.equal(opt.method,'GET')
    if(!url.includes('/messages/'))return Response.json(hook)
    return Response.json({channel_id:thread,id:thread,webhook_id:id,embeds:[{url:'https://github.com/HardTech-Bench/community/discussions/1'}]})
  })
  await assert.rejects(sync({...d,number:2},comments,save,dc,{thread}),/does not belong/)
  await sync(d,comments,save,dc,{thread})
  await sync(d,comments,save,dc,{thread})
  assert.equal(comments.length,2)
  assert.equal(state(comments).previous.thread,thread)
})
test('read-only tag preview agrees with the real creation payload for all six domains',async()=>{
  const domains=['Robotics','Energy','Industrial','Automotive','Compute','Instruments']
  const tags=Object.fromEntries(domains.map((n,i)=>[n,'20000000000000000'+i]))
  const cfg={...env,DISCORD_PROPOSAL_TAG_ID:id,DISCORD_DOMAIN_TAGS:JSON.stringify(tags)}
  let sent=[]
  const dc=await webhook(cfg,async(_,opt)=>{
    if(opt.method==='GET')return Response.json(hook)
    sent.push(JSON.parse(opt.body).applied_tags)
    return Response.json({channel_id:thread,id:thread,webhook_id:id})
  })
  assert.deepEqual(dc.inspectTags(),{pinned:true,proposal:true,configured:domains,missing:[]})
  assert.equal(sent.length,0)
  for(const domain of domains)await dc.publish({...proposal(d),domain})
  assert.deepEqual(sent,domains.map(domain=>[id,tags[domain]]))
  await assert.rejects(webhook({...cfg,DISCORD_PROPOSAL_TAG_ID:tags.Robotics}),/different ID/)
})
test('missing domain tags are identified without creating a thread',async()=>{
  const dc=await webhook({...env,DISCORD_PROPOSAL_TAG_ID:id,DISCORD_DOMAIN_TAGS:JSON.stringify({Robotics:thread})},
    async(_,opt)=>{assert.equal(opt.method,'GET'); return Response.json(hook)})
  assert.deepEqual(dc.inspectTags().configured,['Robotics'])
  assert.equal(dc.inspectTags().missing.length,5)
})
test('one personalized receipt, stable binding, no raw title, credentials or task body', async()=>{
  const {comments,save}=ledger()
  const current={...d,number:20,title:'[Task Proposal] @everyone test'}
  const dc={publish:async()=>({thread,message:thread})}
  await sync(current,comments,save,dc,{create:true})
  await sync(current,comments,save,dc)
  assert.equal(comments.length,1)
  assert.equal(state(comments).previous.thread,thread)
  assert.match(comments[0].body,/Proposal received.*@alice/)
  assert.match(comments[0].body,/\/link`.*Connect GitHub.*@alice.*Link accounts/)
  assert.match(comments[0].body,/After approval.*\/link`.*View invitation.*Open workspace/)
  assert.doesNotMatch(comments[0].body,/DO_NOT_FORWARD|@everyone|contributor-alice/)
  const other=ledger()
  await sync(d,other.comments,other.save,dc,{create:true})
  assert.doesNotMatch(other.comments[0].body,/\/link|@alice/)
})
