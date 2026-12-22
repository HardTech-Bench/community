const guild = '1584796992801083465'
const snow = s => typeof s === 'string' && /^\d{16,21}$/.test(s)
const check = (ok, message) => { if (!ok) throw new Error(message) }
const domains = ['Robotics','Energy','Industrial','Automotive','Compute','Instruments']
const marker = '<!-- htb-discord-v1 '
const shorten = (s,n) => s.length <= n ? s : s.slice(0,n-1).replace(/[\uD800-\uDBFF]$/,'') + '…'

export function proposal(d) {
  if (d.closed || !['ideas','task-proposals'].includes(d.category.slug) || !/^\[Task Proposal\]\s+/i.test(d.title)) return null
  const domain = d.body.replaceAll('\r','').match(/^### Domain[ \t]*\n\s*([^\n]+)/m)?.[1].trim()
  check(domains.includes(domain), 'Select a supported Domain in the proposal form.')
  check(/^[\w-]{1,39}$/.test(d.author?.login ?? ''), 'An identifiable GitHub author is required.')
  const title = d.title.replace(/^\[Task Proposal\]\s+/i,'')
    .replace(/[\p{Cc}\p{Cf}]/gu,'').replace(/[@<>]/g,'').replace(/\s+/g,' ').trim()
  check(title && !/(?:https?:|discord\.gg\/|www\.)/i.test(title),'Use a descriptive title without links.')
  check(Number.isSafeInteger(d.number) && d.number > 0,'Invalid Discussion number.')
  return {title, domain, number:d.number, author:d.author.login}
}

export function payload(p, tag, create) {
  const prefix = '[Task Proposal #' + p.number + '] '
  const url = 'https://github.com/HardTech-Bench/community/discussions/' + p.number
  const data = {
    allowed_mentions:{parse:[]},
    embeds:[{
      title:shorten(prefix + p.title,256), url, color:0x323b49,
      fields:[{name:'Domain',value:p.domain,inline:true},
              {name:'Submitted by',value:p.author,inline:true}],
      description:'[Read the proposal and discuss it on GitHub](' + url + ')',
      footer:{text:'HardTech-Bench · Community proposals'}
    }]
  }
  if (create) {
    data.thread_name = shorten(prefix + p.title,100)
    if (tag) data.applied_tags = [tag]
  }
  return data
}

// Never include a webhook URL, a network exception or an untrusted response body in logs.
export async function webhook(env, send=fetch) {
  const match = /^https:\/\/(?:canary\.|ptb\.)?discord(?:app)?\.com\/api\/(?:v\d+\/)?webhooks\/(\d{16,21})\/([A-Za-z0-9._-]{20,})$/.exec(env.DISCORD_WEBHOOK_URL?.trim() ?? '')
  check(match,'Set a valid DISCORD_WEBHOOK_URL in repository Actions secrets.')
  const base = 'https://discord.com/api/v10/webhooks/' + match[1] + '/' + match[2]
  const tag = env.DISCORD_PROPOSAL_TAG_ID?.trim()
  check(!tag || snow(tag),'DISCORD_PROPOSAL_TAG_ID must be a numeric tag ID.')
  async function request(path, method, data) {
    let result
    try {
      result = await send(base + path, {method, redirect:'error', signal:AbortSignal.timeout(20000),
        headers:{'Content-Type':'application/json'},body:data && JSON.stringify(data)})
    } catch { throw new Error('Discord connection failed. Inspect the forum before retrying.') }
    if (!result.ok) {
      const error = new Error('Discord HTTP ' + result.status + '. Check forum, required Proposal tag and webhook permissions.')
      error.rejected = [400,401,403,404,405,429].includes(result.status)
      throw error
    }
    try { return await result.json() } catch { throw new Error('Incomplete Discord response. Check the forum.') }
  }
  const hook = await request('','GET')
  check(hook.type===1 && hook.guild_id===guild && hook.id===match[1] && snow(hook.channel_id),'Use an incoming webhook on the HardTech-Bench server.')
  check(!env.DISCORD_FORUM_ID || hook.channel_id===env.DISCORD_FORUM_ID.trim(),'Unexpected Discord channel.')
  return {
    async publish(p,previous) {
      const path = previous ? '/messages/' + previous.message + '?thread_id=' + previous.thread : '?wait=true'
      const reply = await request(path,previous?'PATCH':'POST',payload(p,tag,!previous))
      check(snow(reply.channel_id) && reply.channel_id!==hook.channel_id && snow(reply.id) && reply.webhook_id===hook.id,
        'Unexpected response. Check the Discord forum before retrying.')
      if (previous) check(reply.id===previous.message && reply.channel_id===previous.thread,'Unexpected message identity.')
      return {thread:reply.channel_id,message:reply.id}
    }
  }
}

export function state(comments) {
  const matches = comments.filter(c=>c.author?.__typename==='Bot' && ['github-actions','github-actions[bot]'].includes(c.author.login) && c.body.startsWith(marker))
  check(matches.length<=1,'Multiple delivery records. Review manually.')
  if (!matches.length) return {}
  const c = matches[0]
  const m = c.body.match(/^<!-- htb-discord-v1 (\d{16,21}) (\d{16,21}) -->/)
  if (m) return {id:c.id,previous:{thread:m[1],message:m[2]}}
  check(c.body.startsWith(marker+'rejected -->'),'Delivery pending or uncertain. Check Discord before retrying.')
  return {id:c.id}
}

export async function sync(d, comments, save, hook) {
  const p = proposal(d)
  if (!p) return 'Skipped non-proposal or closed Discussion.'
  const {id,previous} = state(comments)
  // Reserve before sending so that a timeout cannot silently duplicate a thread.
  const record = previous ? id : await save(id,marker + 'pending -->\nPreparing the Discord forum post.')
  let result
  try { result = await hook.publish(p, previous) }
  catch (e) {
    if (!previous && e.rejected) await save(record,marker+'rejected -->\nDiscord delivery needs maintainer attention.')
    throw e
  }
  if (!previous) {
    const body = marker + result.thread + ' ' + result.message + ' -->\n[Open the Discord discussion](https://discord.com/channels/' + guild + '/' + result.thread + ')'
    await save(record,body)
  }
  return previous ? 'Updated the existing Discord message.' : 'Created the Discord forum post.'
}
