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

export function payload(p, tag, create, domainTags={}) {
  const prefix = '[Task Proposal #' + p.number + '] '
  const url = 'https://github.com/HardTech-Bench/community/discussions/' + p.number
  const data = {
    allowed_mentions:{parse:[]},
    embeds:[{
      title:shorten(prefix + p.title,256), url, color:0x323b49,
      fields:[{name:'Domain',value:p.domain,inline:true},
              {name:'Submitted by',value:p.author,inline:true}],
      description:'[Discuss on GitHub](' + url + ') · [Propose a task](https://hardtech-bench.com/contribute)',
      footer:{text:'HardTech-Bench · Community proposals'}
    }]
  }
  if (create) {
    data.thread_name = shorten(prefix + p.title,100)
    const ids = [tag,domainTags[p.domain]].filter(Boolean)
    check(ids.every(snow) && new Set(ids).size===ids.length,'Use distinct, numeric Discord forum tag IDs.')
    if (ids.length) data.applied_tags = ids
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
  let domainTags
  try { domainTags=JSON.parse(env.DISCORD_DOMAIN_TAGS || '{}') }
  catch { throw Error('DISCORD_DOMAIN_TAGS must be a JSON object with quoted tag IDs.') }
  check(domainTags && typeof domainTags==='object' && !Array.isArray(domainTags) &&
    Object.entries(domainTags).every(([key,id])=>domains.includes(key) && snow(id)),
    'Check the names and quoted Discord IDs in DISCORD_DOMAIN_TAGS.')
  const allIDs=[tag,...Object.values(domainTags)].filter(Boolean)
  check(allIDs.length===new Set(allIDs).size,'Each proposal and domain tag must have a different ID.')
  function build(p, create) { return payload(p,tag,create,domainTags) }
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
    inspectTags() {
      const configured=[], missing=[]
      for (const domain of domains) {
        const data=build({number:1,domain,title:'Tag preview',author:'example'},true)
        if (data.applied_tags?.length===2) configured.push(domain)
        else missing.push(domain)
      }
      return {pinned:!!env.DISCORD_FORUM_ID,proposal:!!tag,configured,missing}
    },
    async recover(p,thread) {
      check(snow(thread),'Supply the numeric Discord forum post ID.')
      const reply=await request('/messages/'+thread+'?thread_id='+thread,'GET')
      check(reply.id===thread && reply.channel_id===thread && reply.webhook_id===hook.id &&
        reply.embeds?.some(e=>e.url==='https://github.com/HardTech-Bench/community/discussions/'+p.number),
        'This post does not belong to the webhook and Discussion combination.')
      return {thread,message:reply.id}
    },
    async publish(p,previous) {
      const path = previous ? '/messages/' + previous.message + '?thread_id=' + previous.thread : '?wait=true'
      const reply = await request(path,previous?'PATCH':'POST',build(p,!previous))
      check(snow(reply.channel_id) && reply.channel_id!==hook.channel_id && snow(reply.id) && reply.webhook_id===hook.id,
        'Unexpected response. Check the Discord forum before retrying.')
      if (previous) check(reply.id===previous.message && reply.channel_id===previous.thread,'Unexpected message identity.')
      return {thread:reply.channel_id,message:reply.id}
    }
  }
}

export function state(comments) {
  const matches = comments.filter(c=>c.author?.__typename==='Bot' && ['github-actions','github-actions[bot]'].includes(c.author.login) && c.body.startsWith(marker))
  const records=matches.map(c=>c.body.match(/^<!-- htb-discord-v1 (\d{16,21}) (\d{16,21}) -->/)).filter(Boolean)
  check(records.length<=1,'Multiple delivery records. Review manually.')
  if (records.length) return {previous:{thread:records[0][1],message:records[0][2]}}
  return {pending:matches.some(c=>!c.body.startsWith(marker+'rejected -->'))}
}

export function deliveryBody(result, p) {
  const link = 'https://discord.com/channels/' + guild + '/' + result.thread
  const receipt = marker + result.thread + ' ' + result.message + ' -->\n'
  if(p.number===1 || /\[example\]/i.test(p.title))
    return receipt + '[View the example on Discord](' + link + '). To propose your own task, [start a new draft](https://hardtech-bench.com/contribute).'
  return receipt + [
    '**Proposal received.** Thanks for contributing, @' + p.author + '! Your proposal is public and awaiting review.',
    '1. [Open your Discord thread](' + link + ') and run `/link`. Select **Connect GitHub** and authorize **HTB Identity** as @' + p.author + '. Check both usernames and select **Link accounts**.',
    '2. Keep feedback here. When ready, reply here to request Committee review. Include any help you need.',
    '3. After approval, run `/link` again in your thread. Select **View invitation**, accept on GitHub, then choose **Open workspace** and start with `BRIEF.md`.',
    '',
    '[Contributor guide](https://github.com/HardTech-Bench/community/blob/main/CONTRIBUTING.md) · [Worked example](https://hardtech-bench.com/example)  ',
    'Keep private designs, credentials and hidden tests out of public posts.'
  ].join('\n')
}

export function firstAttempt(env) {
  return env.GITHUB_RUN_ATTEMPT==='1' && (env.GITHUB_EVENT_NAME==='discussion' ||
    (env.GITHUB_EVENT_NAME==='workflow_dispatch' && env.CONFIRMED_MISSING==='true'))
}

export async function sync(d, comments, save, hook, options={}) {
  const p = proposal(d)
  if (!p) return 'Skipped non-proposal or closed Discussion.'
  const {previous,pending} = state(comments)
  if (previous) {
    if (options.thread) {
      check(previous.thread===options.thread,'A different forum post is already linked.')
      await hook.recover(p,options.thread)
      return 'Verified the existing Discord post.'
    }
    await hook.publish(p, previous)
    return 'Updated the existing Discord message.'
  }
  // Only the initial creation event may post automatically. A manual retry after an
  // uncertain delivery must verify the original or explicitly confirm its absence.
  check(options.thread || (!pending && options.create),'Unlinked delivery. Check Discord before retrying.')
  const result = options.thread ? await hook.recover(p,options.thread) : await hook.publish(p)
  console.log('Confirmed Discord thread '+result.thread+' for Discussion #'+p.number)
  // The integration can add a comment but may not be allowed to edit it.
  await save(deliveryBody(result,p))
  return options.thread ? 'Linked the verified Discord post.' : 'Created the Discord forum post.'
}
