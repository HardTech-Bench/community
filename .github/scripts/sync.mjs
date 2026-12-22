import {proposal, webhook, sync, firstAttempt} from './proposal.mjs'
const env = process.env
async function graph(query,variables) {
  const r = await fetch('https://api.github.com/graphql',{
    method:'POST',redirect:'error',signal:AbortSignal.timeout(20000),
    headers:{Authorization:'Bearer '+env.GH_TOKEN,'Content-Type':'application/json'},
    body:JSON.stringify({query,variables})
  })
  if (!r.ok) throw Error('GitHub HTTP '+r.status)
  const {data,errors} = await r.json()
  if (errors?.length) throw Error('GitHub GraphQL failed: '+(errors[0].type ?? 'query error'))
  return data
}
const read = `query($number:Int!,$after:String) {
  repository(owner:"HardTech-Bench",name:"community") {
    discussion(number:$number) {
      id number title body closed category {slug} author {login}
      comments(first:100,after:$after) {
        nodes {id body author {__typename login}}
        pageInfo {hasNextPage endCursor}
      }
    }
  }
}`
async function main() {
  const number = env.DISCUSSION_NUMBER
  if (!number) {
    const data = await graph('query {repository(owner:"HardTech-Bench",name:"community"){hasDiscussionsEnabled}}',{})
    if (!data.repository?.hasDiscussionsEnabled) throw Error('Enable GitHub Discussions.')
    console.log('Discussions API accessible.')
    if (!env.DISCORD_WEBHOOK_URL) return console.log('::warning::No webhook configured. GitHub checks only.')
    const hook=await webhook(env)
    const tags=hook.inspectTags()
    console.log('Verified the HTB webhook without sending a message.')
    if (!tags.pinned) console.log('::warning::No expected forum ID configured.')
    if (!tags.proposal) console.log('::warning::The Proposal tag is missing.')
    if (tags.configured.length) console.log('Tag preview: Proposal + domain for '+tags.configured.join(', '))
    if (tags.missing.length) console.log('::warning::Missing tag pairs for '+tags.missing.join(', '))
    return
  }
  if (!/^[1-9]\d{0,8}$/.test(number)) throw Error('Invalid Discussion number.')
  let after=null, d
  const comments=[]
  do {
    const data = await graph(read,{number:Number(number),after})
    d=data.repository.discussion
    if (!d) throw Error('Discussion not found.')
    if (!proposal(d)) return console.log('Skipping non-proposal or closed Discussion.')
    comments.push(...d.comments.nodes)
    const page=d.comments.pageInfo
    after=page.hasNextPage ? page.endCursor : null
  } while (after)
  if (!env.DISCORD_WEBHOOK_URL) {
    console.log('Validated proposal #' + number + '.')
    throw Error('Missing DISCORD_WEBHOOK_URL. Set the Actions secret, then run this workflow again with the Discussion number.')
  }
  const hook=await webhook(env)
  const card=proposal(d)
  if (hook.inspectTags().missing.includes(card.domain)) console.log('::warning::Incomplete tag mapping for '+card.domain)
  async function save(body) {
    const query='mutation($id:ID!,$body:String!) { addDiscussionComment(input:{discussionId:$id,body:$body}) { comment { id } } }'
    await graph(query,{id:d.id,body})
  }
  console.log(await sync(d,comments,save,hook,{create:firstAttempt(env),thread:env.EXISTING_THREAD}))
}
main().catch(e=>{console.error(e.message);process.exitCode=1})
