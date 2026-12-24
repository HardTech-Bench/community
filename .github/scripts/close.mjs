import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {state} from './proposal.mjs'
const {number,thread,reason}=JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH,'utf8')).client_payload
assert(Number.isSafeInteger(number)&&number>1&&/^\d{17,20}$/.test(thread))
assert(typeof reason==='string'&&reason.trim()&&reason.length<=400&&!/[\x00-\x1f@<>]/.test(reason))
async function graph(query,variables){
  const r=await fetch('https://api.github.com/graphql',{method:'POST',redirect:'error',
    headers:{Authorization:'Bearer '+process.env.GH_TOKEN,'Content-Type':'application/json'},
    body:JSON.stringify({query,variables})})
  assert(r.ok,'GitHub unavailable')
  const {data,errors}=await r.json()
  if(errors?.length)throw Error('GitHub failed: '+errors[0].type)
  return data
}
let after=null,d
const comments=[]
do{
  const result=await graph(`query($number:Int!,$after:String){repository(owner:"HardTech-Bench",name:"community"){
    discussion(number:$number){id number title closed category{slug} comments(first:100,after:$after){
      nodes{author{__typename login} body} pageInfo{hasNextPage endCursor}
    }}}}`,{number,after})
  d=result.repository.discussion
  assert(d.number===number&&/^\[Task Proposal\] /i.test(d.title)&&! /\[example\]/i.test(d.title))
  assert(['ideas','task-proposals'].includes(d.category.slug))
  comments.push(...d.comments.nodes)
  after=d.comments.pageInfo.hasNextPage?d.comments.pageInfo.endCursor:null
}while(after)
assert.deepEqual(state(comments).previous,{thread,message:thread})
const marker='<!-- htb-close-v1 '+thread+' -->'
const old=comments.find(c=>c.author?.__typename==='Bot'&&/^github-actions(\[bot\])?$/.test(c.author.login)&&c.body.startsWith(marker))
const body=marker+'\n**Proposal closed by the HardTech-Bench Committee**\n\n'+reason.replace(/([\\`*_{}\[\]()#!|~])/g,'\\$1')
if(old)assert(old.body===body,'A different decision is already recorded.')
if(!d.closed){
  if(!old)await graph('mutation($input:AddDiscussionCommentInput!){addDiscussionComment(input:$input){comment{id}}}',{input:{discussionId:d.id,body}})
  const done=await graph('mutation($input:CloseDiscussionInput!){closeDiscussion(input:$input){discussion{closed}}}',{input:{discussionId:d.id,reason:'RESOLVED'}})
  assert(done.closeDiscussion.discussion.closed)
}
