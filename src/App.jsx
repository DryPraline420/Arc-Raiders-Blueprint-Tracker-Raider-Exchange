import React, { useEffect, useMemo, useState } from 'react'
import { configured, supabase } from './supabase'
import { BLUEPRINTS, BLUEPRINT_IMAGES } from './data/blueprints.js'
import { DEFAULT_THEME, THEME_PRESETS, FONT_OPTIONS, FONT_STACKS, loadSavedTheme } from './theme.js'

const NAV = ['Overview','Blueprints','Exchange','My Trades','Messages','Reputation','Moderation','Settings','Credits']
const NAV_ICONS = {Overview:'⌂',Blueprints:'▤',Exchange:'⇄','My Trades':'⇆',Messages:'✉',Reputation:'★',Moderation:'⚑',Settings:'⚙',Credits:'✦'}
const blueprintImage = name => BLUEPRINT_IMAGES[name] || ''
const BLUEPRINT_WEAPON_NAMES = new Set(['Anvil','Aphelion','Bantam','Bettina','Bobcat','Burletta','Canto','Dolabra','Equalizer','Hullcracker','Il Toro','Jupiter','Osprey','Rascal','Stiletto','Tempest','Torrente','Venator','Vulcano'])
const BLUEPRINT_WEAPON_NO_ROMAN = new Set(['Aphelion','Dolabra','Equalizer','Jupiter','Vulcano'])
const BLUEPRINT_ENTRY_NUMBERS = new Map([...BLUEPRINTS].sort((a,b)=>a.name.localeCompare(b.name)).map((item,index)=>[item.name,index+1]))
const BLUEPRINT_CATEGORY_ICONS = {
  'Weapons':'⚔','Weapon Mods':'⌁','Augments':'◈','Gun Parts':'⬡',
  'Grenades & Traps':'✹','Medical':'✚','Gadgets':'⌖','Keys':'⚿'
}
function blueprintWikiAsset(fileName) {
  return 'https://arcraiders.wiki/wiki/Special:FilePath/'+encodeURIComponent(fileName).replace(/%20/g,'_')
}
function blueprintArtworkCandidates(name) {
  const itemName = BLUEPRINT_WEAPON_NAMES.has(name)
    ? name+(BLUEPRINT_WEAPON_NO_ROMAN.has(name)?'':' I')
    : name
  return [...new Set([
    blueprintWikiAsset(itemName+'.png'),
    blueprintWikiAsset(name+'.png'),
    blueprintWikiAsset(name+' Blueprint.png'),
    BLUEPRINT_IMAGES[name],
    blueprintWikiAsset('Blueprint.png')
  ].filter(Boolean))]
}
function BlueprintArtwork({blueprint}) {
  const candidates = blueprintArtworkCandidates(blueprint.name)
  const [imageIndex,setImageIndex] = useState(0)
  const [imageLoaded,setImageLoaded] = useState(false)
  return <span className={'bp-art'+(imageLoaded?' is-loaded':'')}>
    <span className="bp-art-fallback">{BLUEPRINT_CATEGORY_ICONS[blueprint.category]||'◇'}</span>
    {imageIndex<candidates.length&&<img key={candidates[imageIndex]} src={candidates[imageIndex]} alt={'ARC Raiders '+blueprint.name+' artwork'} loading="lazy" onLoad={()=>setImageLoaded(true)} onError={()=>{setImageLoaded(false);setImageIndex(index=>index+1)}}/>}
  </span>
}


const dateText = value => value ? new Date(value).toLocaleString() : ''
const errText = e => e?.message || 'Something went wrong. Please try again.'

function normalizeArcTrackerUserKey(value) {
  return String(value ?? '').trim().replace(/^Bearer\s+/i,'').replace(/^["']|["']$/g,'').replace(/[\s\u200B-\u200D\uFEFF]/g,'')
}
async function syncErrorMessage(error) {
  const response=error?.context
  let payload=null
  const status=response?.status||error?.status||0
  if(response&&typeof response.clone==='function'){try{payload=await response.clone().json()}catch{}}
  const upstreamStatus=payload?.upstreamStatus
  const message=payload?.error?.message||payload?.error||payload?.message
  if(upstreamStatus===404)return 'ARC Tracker has no blueprint progress for this account yet. First link your game account and sync it in ARC Tracker Link, then try again.'
  if(status===404)return 'The sync-arctracker Supabase Edge Function is not deployed to this project. Deploy the function to project kjqglhwrxndcrkpyjrek.'
  if(status===400)return message||'The sync request was invalid. Check the key format and try again.'
  if(status===401)return message||'ARC Tracker rejected the personal key. Use the player arc_u1_ key, not the app arc_k1_ key.'
  if(status===403)return message||'The personal key needs the blueprints:read permission.'
  if(status===429)return message||'ARC Tracker rate limit reached. Wait a little, then sync again.'
  if(status===503)return message||'ARC Tracker sync is not configured. An administrator must set ARC_TRACKER_APP_KEY in Supabase Edge Function secrets.'
  if(status===504)return message||'ARC Tracker timed out. Try again in a moment.'
  if(message)return String(message)
  if(error?.name==='FunctionsFetchError')return 'Could not reach the Supabase sync function. Confirm it is deployed and check your connection.'
  return error?.message||'Blueprint sync failed. Please try again.'
}
function normalizeBlueprintName(value) {
  return String(value ?? '').toLowerCase().replace(/[^a-z0-9]/g,'').replace(/blueprint$/,'')
}
function extractLocalizedBlueprintName(value) {
  if(typeof value==='string')return value
  if(!value||typeof value!=='object')return ''
  for(const key of ['en','name','display_name','displayName','value','title']){
    const candidate=value[key]
    if(typeof candidate==='string'&&candidate.trim())return candidate
    if(candidate&&typeof candidate==='object'){
      const nested=extractLocalizedBlueprintName(candidate)
      if(nested)return nested
    }
  }
  return ''
}
function extractLearnedBlueprintNames(payload) {
  const canonical=new Map(BLUEPRINTS.map(item=>[normalizeBlueprintName(item.name),item.name]))
  const found=new Set()
  const learnedKeys=new Set(['learned','learnedblueprints','blueprintslearned','knownblueprints','unlockedblueprints','ownedblueprints','blueprints','items','results','records'])
  const missingKeys=new Set(['missing','unlearned','notlearned','locked','incomplete'])
  const nameKeys=['name','blueprint_name','blueprintName','item_name','itemName','title','blueprint','id','slug','item_id','itemId']
  const flagKeys=['learned','is_learned','isLearned','unlocked','is_unlocked','isUnlocked','known','discovered','owned','has_blueprint','hasBlueprint']
  const positive=new Set(['learned','unlocked','known','discovered','owned','complete','completed','true'])
  const negative=new Set(['missing','unknown','locked','not_learned','false','incomplete'])
  const add=value=>{
    const raw=extractLocalizedBlueprintName(value)
    if(!raw)return
    const normalized=normalizeBlueprintName(raw)
    const candidates=[normalized,normalized.replace(/^(weapon|weapons|item|items)/,'')]
    for(const candidate of candidates){
      const matched=canonical.get(candidate)
      if(matched){found.add(matched);return}
    }
  }
  function visit(node,key='learned',learnedContext=true,depth=0){
    if(node==null||depth>32)return
    if(Array.isArray(node)){
      const inLearned=missingKeys.has(normalizeBlueprintName(key))?false:(learnedContext||learnedKeys.has(normalizeBlueprintName(key)))
      for(const item of node){
        if(typeof item==='string'){if(inLearned)add(item)}
        else visit(item,key,inLearned,depth+1)
      }
      return
    }
    if(typeof node!=='object')return
    const nameValue=nameKeys.map(k=>node[k]).find(v=>v!==undefined&&v!==null&&(typeof v==='string'||typeof v==='object'))
    const name=extractLocalizedBlueprintName(nameValue)
    const explicit=flagKeys.map(k=>node[k]).find(v=>v!==undefined&&v!==null)
    const status=String(node.status??node.state??'').toLowerCase()
    const learnedAt=node.learned_at??node.learnedAt??node.unlocked_at??node.unlockedAt
    const no=negative.has(status)||flagKeys.some(k=>node[k]===false)
    const yes=flagKeys.some(k=>node[k]===true)||Boolean(learnedAt)||positive.has(status)
    if(name&&!no&&(yes||(learnedContext&&explicit===undefined)))add(name)
    for(const [childKey,value] of Object.entries(node)){
      const normalized=normalizeBlueprintName(childKey)
      if(missingKeys.has(normalized)){visit(value,childKey,false,depth+1);continue}
      const direct=canonical.get(normalized)
      if(direct&&(value===true||value===1||value==='true'||(value&&typeof value==='object'&&(value.learned===true||value.is_learned===true))))found.add(direct)
      else visit(value,childKey,learnedContext||learnedKeys.has(normalized),depth+1)
    }
  }
  // API call uses filter=learned; array records without state flags are learned by definition.
  visit(payload,'learned',true)
  return [...found]
}

export default function App() {
  const [session,setSession] = useState(null)
  const [profile,setProfile] = useState(null)
  const [tab,setTab] = useState('Overview')
  const [blueprints,setBlueprints] = useState([])
  const [listings,setListings] = useState([])
  const [trades,setTrades] = useState([])
  const [messages,setMessages] = useState([])
  const [reviews,setReviews] = useState([])
  const [reports,setReports] = useState([])
  const [busy,setBusy] = useState(false)
  const [notice,setNotice] = useState('')
  const [search,setSearch] = useState('')
  const [filter,setFilter] = useState('All')
  const [authMode,setAuthMode] = useState('signin')
  const [auth,setAuth] = useState({email:'',password:'',username:''})
  const [draft,setDraft] = useState({title:'',category:'Real-world',listing_type:'Offering',item_name:'',description:'',trade_notes:''})
  const [selectedTrade,setSelectedTrade] = useState('')
  const [messageDraft,setMessageDraft] = useState('')
  const [reviewDraft,setReviewDraft] = useState({trade_id:'',rating:5,comment:''})
  const [blueprintView,setBlueprintView] = useState('all')
  const [blueprintSearch,setBlueprintSearch] = useState('')
  const [blueprintCategory,setBlueprintCategory] = useState('All')
  const [blueprintSort,setBlueprintSort] = useState('az')
  const [blueprintHideLearned,setBlueprintHideLearned] = useState(false)
  const [blueprintImportBusy,setBlueprintImportBusy] = useState(false)
  const [blueprintSaveStatus,setBlueprintSaveStatus] = useState('Cloud auto-save on')
  const [arcTrackerUserKey,setArcTrackerUserKey] = useState('')
  const [syncingBlueprints,setSyncingBlueprints] = useState(false)
  const [testingBlueprintSync,setTestingBlueprintSync] = useState(false)
  const [blueprintSyncStatus,setBlueprintSyncStatus] = useState('')
  const [reloadingBlueprints,setReloadingBlueprints] = useState(false)
  const [lastBlueprintSync,setLastBlueprintSync] = useState(()=>{try{return localStorage.getItem('raider-arc-sync-at')||''}catch{return ''}})
  const [repSearch,setRepSearch] = useState('')
  const [repMatches,setRepMatches] = useState([])
  const [repVotes,setRepVotes] = useState([])
  const [theme,setTheme] = useState(loadSavedTheme)
  const [reportDraft,setReportDraft] = useState({listing_id:'',reason:'Scam or fraud',details:''})

  async function refresh(user) {
    if (!user || !supabase) return

    // Restore the signed-in player's cloud checklist independently of marketplace queries.
    const [profileResult, blueprintResult] = await Promise.all([
      supabase.from('profiles').select('*').eq('id',user.id).maybeSingle(),
      supabase.from('blueprint_progress').select('*').eq('user_id',user.id)
    ])
    if (profileResult.error) throw profileResult.error
    if (blueprintResult.error) throw blueprintResult.error
    setProfile(profileResult.data)
    setBlueprints(blueprintResult.data || [])

    // Do not embed profiles/listings in PostgREST selects. Existing hosted projects
    // may not have these foreign-key relationships in the REST schema cache.
    const [listingResult, tradeResult, reviewResult, voteResult] = await Promise.all([
      supabase.from('listings').select('*').neq('status','removed').order('created_at',{ascending:false}).limit(100),
      supabase.from('trades').select('*').or('owner_id.eq.'+user.id+',requester_id.eq.'+user.id).order('created_at',{ascending:false}),
      supabase.from('reviews').select('*').order('created_at',{ascending:false}).limit(100),
      supabase.from('rep_votes').select('giver_id,receiver_id,created_at')
    ])
    const mainError = [listingResult,tradeResult,reviewResult,voteResult].find(result=>result.error)
    if (mainError) throw mainError.error

    const listingRows = listingResult.data || []
    const tradeRows = tradeResult.data || []
    const reviewRows = reviewResult.data || []
    const voteRows = voteResult.data || []

    const tradeIds = tradeRows.map(t=>t.id)
    const [messageResult, reportResult] = await Promise.all([
      tradeIds.length
        ? supabase.from('messages').select('*').in('trade_id',tradeIds).order('created_at')
        : Promise.resolve({data:[],error:null}),
      profileResult.data?.role === 'admin'
        ? supabase.from('reports').select('*').order('created_at',{ascending:false})
        : Promise.resolve({data:[],error:null})
    ])
    if (messageResult.error) throw messageResult.error
    if (reportResult.error) throw reportResult.error

    const messageRows = messageResult.data || []
    const reportRows = reportResult.data || []
    const profileIds = new Set([
      ...listingRows.map(row=>row.user_id),
      ...tradeRows.flatMap(row=>[row.owner_id,row.requester_id]),
      ...reviewRows.flatMap(row=>[row.reviewer_id,row.reviewee_id]),
      ...messageRows.map(row=>row.sender_id),
      ...reportRows.map(row=>row.reporter_id),
      user.id
    ].filter(Boolean))

    const lookupIds = [...profileIds]
    const peopleResult = lookupIds.length
      ? await supabase.from('profiles').select('id,username,bio,role,created_at').in('id',lookupIds)
      : {data:[],error:null}
    if (peopleResult.error) throw peopleResult.error

    const people = new Map((peopleResult.data || []).map(person=>[person.id,person]))
    const listingById = new Map(listingRows.map(row=>[row.id,row]))
    setListings(listingRows.map(row=>({...row,profiles:people.get(row.user_id)||null})))
    setTrades(tradeRows.map(row=>({
      ...row,
      listings: listingById.has(row.listing_id) ? {title:listingById.get(row.listing_id).title} : null,
      owner: people.get(row.owner_id)||null,
      requester: people.get(row.requester_id)||null
    })))
    setReviews(reviewRows.map(row=>({...row,reviewer:people.get(row.reviewer_id)||null,reviewee:people.get(row.reviewee_id)||null})))
    setMessages(messageRows.map(row=>({...row,profiles:people.get(row.sender_id)||null})))
    setReports(reportRows.map(row=>({...row,profiles:people.get(row.reporter_id)||null})))
    setRepVotes(voteRows)
  }

  useEffect(() => {
    if (!configured) return
    supabase.auth.getSession().then(({data})=>setSession(data.session))
    const {data:{subscription}} = supabase.auth.onAuthStateChange((_event,next)=>setSession(next))
    return ()=>subscription.unsubscribe()
  },[])
  useEffect(() => {
    if (!session?.user) { setProfile(null); return }
    refresh(session.user).catch(e=>setNotice(errText(e)))
  },[session])
  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(()=>setNotice(''),6000)
    return ()=>clearTimeout(timer)
  },[notice])

  const learned = useMemo(()=>new Set(blueprints.filter(b=>b.learned).map(b=>b.blueprint_name)),[blueprints])
  const learnedCount = BLUEPRINTS.filter(b=>learned.has(b.name)).length
  const missingCount = BLUEPRINTS.length-learnedCount
  const progress = Math.round(learnedCount/BLUEPRINTS.length*100)
  const blueprintCategories = ['All',...new Set(BLUEPRINTS.map(item=>item.category))]
  const searchedBlueprints = BLUEPRINTS.filter(item=>
    (blueprintCategory==='All'||item.category===blueprintCategory) &&
    item.name.toLowerCase().includes(blueprintSearch.trim().toLowerCase())
  )
  const sortedBlueprints = [...searchedBlueprints].sort((a,b)=>
    blueprintSort==='za' ? b.name.localeCompare(a.name) :
    blueprintSort==='category' ? a.category.localeCompare(b.category)||a.name.localeCompare(b.name) :
    a.name.localeCompare(b.name)
  )
  const filteredBlueprints = sortedBlueprints.filter(item=>
    blueprintView==='missing' ? !learned.has(item.name) :
    blueprintView==='learned' ? learned.has(item.name) : true
  )
  const visibleBlueprints = filteredBlueprints.filter(item=>!blueprintHideLearned||!learned.has(item.name))
  const openListings = listings.filter(x=>x.status==='open' && (filter==='All'||x.category===filter) && [x.title,x.item_name,x.description].join(' ').toLowerCase().includes(search.toLowerCase()))
  const activeTrades = trades.filter(t=>['pending','accepted'].includes(t.status))
  const currentTrade = trades.find(t=>t.id===selectedTrade) || activeTrades[0]

  async function perform(action) {
    setBusy(true); setNotice('')
    try { await action(); if (session?.user) await refresh(session.user) }
    catch(e) { setNotice(errText(e)) }
    finally { setBusy(false) }
  }
  async function signInOrUp(e) {
    e.preventDefault()
    await perform(async()=>{
      if(authMode==='signup') {
        const {error}=await supabase.auth.signUp({email:auth.email,password:auth.password,options:{data:{username:auth.username}}})
        if(error) throw error
        setNotice('Account created. Check your email if confirmation is enabled, then sign in.')
      } else {
        const {error}=await supabase.auth.signInWithPassword({email:auth.email,password:auth.password})
        if(error) throw error
      }
    })
  }
  async function reloadCloudBlueprints() {
    if(!session?.user||!supabase){setNotice('Sign in to reload cloud blueprint progress.');return}
    setReloadingBlueprints(true);setNotice('')
    try {
      const {data,error}=await supabase.from('blueprint_progress').select('*')
        .eq('user_id',session.user.id).order('updated_at',{ascending:false})
      if(error) {
        if(error.code==='42P01'||error.code==='PGRST205')throw new Error('Cloud progress table is missing. Run supabase/blueprint-progress-cloud-save.sql in the Supabase SQL Editor.')
        throw error
      }
      setBlueprints(data||[])
      const total=BLUEPRINTS.filter(item=>(data||[]).some(row=>row.blueprint_name===item.name&&row.learned)).length
      setBlueprintSaveStatus('Cloud progress reloaded')
      setNotice('Cloud progress reloaded successfully: '+total+' of '+BLUEPRINTS.length+' learned.')
    } catch(error) {
      setNotice(error?.message||'Could not reload cloud blueprint progress.')
    } finally {setReloadingBlueprints(false)}
  }

  async function toggleBlueprint(name) {
    if(!session?.user||!supabase){setNotice('Sign in to save blueprint progress to your Raider account.');return}
    const nextLearned=!learned.has(name)
    const row={user_id:session.user.id,blueprint_name:name,learned:nextLearned,updated_at:new Date().toISOString()}
    const previous=blueprints
    setBlueprints(current=>[...current.filter(item=>item.blueprint_name!==name),row])
    setBusy(true);setNotice('')
    try {
      const {error}=await supabase.from('blueprint_progress').upsert(row,{onConflict:'user_id,blueprint_name'})
      if(error) {
        if(error.code==='42P01'||error.code==='PGRST205')throw new Error('Cloud saving is not configured. Run supabase/blueprint-progress-cloud-save.sql in Supabase SQL Editor.')
        throw error
      }
      setBlueprintSaveStatus('All changes saved')
      setNotice(nextLearned?name+' marked learned and saved to your account.':name+' unmarked and saved to your account.')
    } catch(error) {
      setBlueprints(previous)
      setBlueprintSaveStatus('Save failed')
      setNotice(error?.message||'Could not save this blueprint.')
    } finally {setBusy(false)}
  }

  function handleBlueprintCardClick(name) {
    const wasLearned=learned.has(name)
    if(!wasLearned && blueprintView==='missing') setBlueprintView('learned')
    else if(wasLearned && blueprintView==='learned') setBlueprintView('missing')
    toggleBlueprint(name)
  }

  async function testBlueprintSyncService() {
    if(!session?.user||!supabase){setNotice('Sign in to Raider Exchange before testing the sync service.');return}
    setTestingBlueprintSync(true);setBlueprintSyncStatus('Checking Supabase Edge Function…');setNotice('')
    try {
      const {data,error}=await supabase.functions.invoke('sync-arctracker',{body:{action:'health'}})
      if(error) throw new Error(await syncErrorMessage(error))
      if(data?.error) throw new Error(typeof data.error==='string'?data.error:(data.error.message||'Sync service check failed.'))
      if(!data?.configured) throw new Error('The sync service is reachable but ARC_TRACKER_APP_KEY is not configured in Supabase Edge Function secrets.')
      setBlueprintSyncStatus(data.upstreamReachable?'Ready · ARC Tracker API reachable':'App key configured · ARC Tracker API could not be reached')
      setNotice(data.upstreamReachable?'Sync service is configured and ARC Tracker is reachable.':'The app key is configured, but ARC Tracker did not respond to the public API health check.')
    } catch(error) {
      const message=error?.message||'Could not test the ARC Tracker sync service.'
      setBlueprintSyncStatus('Needs setup · '+message)
      setNotice(message)
    } finally {setTestingBlueprintSync(false)}
  }

  async function setVisibleBlueprintsLearned(shouldLearn) {
    if(!session?.user||!supabase){setNotice('Sign in to save blueprint progress to your Raider account.');return}
    if(!visibleBlueprints.length){setNotice('There are no visible blueprints to update.');return}
    const previous=blueprints
    const timestamp=new Date().toISOString()
    const rows=visibleBlueprints.map(item=>({
      user_id:session.user.id,
      blueprint_name:item.name,
      learned:shouldLearn,
      updated_at:timestamp
    }))
    setBlueprints(current=>{
      const next=new Map(current.map(row=>[row.blueprint_name,row]))
      rows.forEach(row=>next.set(row.blueprint_name,row))
      return [...next.values()]
    })
    setBusy(true);setNotice('');setBlueprintSaveStatus('Saving visible entries…')
    try{
      const {error}=await supabase.from('blueprint_progress').upsert(rows,{onConflict:'user_id,blueprint_name'})
      if(error)throw error
      if(shouldLearn&&blueprintView==='missing')setBlueprintView('learned')
      if(!shouldLearn&&blueprintView==='learned')setBlueprintView('missing')
      setBlueprintSaveStatus('All changes saved')
      setNotice(rows.length+' visible blueprints '+(shouldLearn?'marked learned':'unmarked')+' and saved to your Raider account.')
    }catch(error){
      setBlueprints(previous)
      setBlueprintSaveStatus('Save failed')
      setNotice(error?.message||'Could not save visible blueprint changes.')
    }finally{setBusy(false)}
  }

  function exportBlueprintProgress() {
    const payload={
      app:'Raider Exchange Blueprint Tracker',
      version:2,
      learned:BLUEPRINTS.filter(item=>learned.has(item.name)).map(item=>item.name),
      exportedAt:new Date().toISOString()
    }
    const url=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}))
    const link=document.createElement('a')
    link.href=url
    link.download='raider-blueprint-progress.json'
    link.click()
    URL.revokeObjectURL(url)
    setNotice('Blueprint progress exported.')
  }

  async function importBlueprintProgress(event) {
    const file=event.target.files?.[0]
    if(!file)return
    if(!session?.user||!supabase){setNotice('Sign in before importing progress so it can be saved to your Raider account.');event.target.value='';return}
    setBlueprintImportBusy(true);setNotice('')
    try{
      const parsed=JSON.parse(await file.text())
      const source=parsed.learnedNames??parsed.learned??parsed.blueprints
      if(!Array.isArray(source))throw new Error('This file does not contain a valid learned-blueprint list.')
      // The standalone index.html reference exports numeric IDs in alphabetical order.
      const alphabetical=[...BLUEPRINTS].sort((a,b)=>a.name.localeCompare(b.name))
      const names=new Set()
      for(const value of source){
        const raw=typeof value==='string'?value:
          value&&typeof value==='object'?(value.blueprint_name||value.name||value.title||''):''
        if(typeof raw==='string'&&BLUEPRINTS.some(item=>item.name===raw)){names.add(raw);continue}
        const numeric=String(raw||value)
        if(/^\d+$/.test(numeric)){
          const item=alphabetical[Number(numeric)-1]
          if(item)names.add(item.name)
        }
      }
      const timestamp=new Date().toISOString()
      // Import is a restore operation: all 91 entries are upserted so unchecked entries are also restored.
      const rows=BLUEPRINTS.map(item=>({
        user_id:session.user.id,
        blueprint_name:item.name,
        learned:names.has(item.name),
        updated_at:timestamp
      }))
      const {error}=await supabase.from('blueprint_progress').upsert(rows,{onConflict:'user_id,blueprint_name'})
      if(error)throw error
      setBlueprints(rows)
      setBlueprintView('all')
      setBlueprintHideLearned(false)
      setBlueprintSaveStatus('Imported and saved')
      setNotice('Imported '+names.size+' learned blueprints and saved the restored collection to your Raider account.')
    }catch(error){
      setNotice(error?.message||'Could not import this blueprint progress file.')
    }finally{
      setBlueprintImportBusy(false)
      event.target.value=''
    }
  }

  async function syncBlueprintsFromArcTracker(e) {
    e.preventDefault()
    const userKey=normalizeArcTrackerUserKey(arcTrackerUserKey)
    setNotice('');setBlueprintSyncStatus('')
    if(!session?.user||!supabase){setNotice('Sign in to Raider Exchange before syncing.');return}
    if(!userKey) {
      setNotice('Paste your ARC Tracker personal API key first. It starts with arc_u1_.')
      return
    }
    if(!userKey.startsWith('arc_u1_')) {
      setNotice(userKey.startsWith('arc_k1_')
        ? 'That is the Raider Exchange app key (arc_k1_). Enter your personal user key (arc_u1_) here. The app key belongs only in Supabase Edge Function secrets.'
        : 'This is not an ARC Tracker personal key. Create one in ARC Tracker → Settings → Developer Access. A personal key starts with arc_u1_.')
      return
    }
    if(/[^\x21-\x7E]/.test(userKey)){setNotice('The key contains unsupported characters. Paste it exactly as copied from ARC Tracker.');return}
    setSyncingBlueprints(true)
    setBlueprintSyncStatus('Contacting Raider Exchange sync service…')
    try {
      const {data,error}=await supabase.functions.invoke('sync-arctracker',{body:{userKey}})
      if(error)throw new Error(await syncErrorMessage(error))
      if(data?.error)throw new Error(typeof data.error==='string'?data.error:(data.error.message||'ARC Tracker sync failed.'))
      const payload=data?.result??data?.data??data
      const names=extractLearnedBlueprintNames(payload)
      if(!names.length)throw new Error('ARC Tracker connected, but its learned-blueprint response did not match any of the 91 tracker entries. Ensure ARC Tracker Link has synced your game account and the personal key includes blueprints:read.')
      const now=new Date().toISOString()
      const rows=names.map(blueprint_name=>({user_id:session.user.id,blueprint_name,learned:true,updated_at:now}))
      const {error:saveError}=await supabase.from('blueprint_progress').upsert(rows,{onConflict:'user_id,blueprint_name'})
      if(saveError) {
        if(saveError.code==='42P01'||saveError.code==='PGRST205')throw new Error('ARC Tracker returned progress, but cloud saving is not installed. Run supabase/blueprint-progress-cloud-save.sql in Supabase SQL Editor.')
        throw saveError
      }
      setBlueprints(current=>{
        const merged=new Map(current.map(row=>[row.blueprint_name,row]))
        for(const row of rows)merged.set(row.blueprint_name,row)
        return [...merged.values()]
      })
      setBlueprintView('learned')
      const syncedAt=new Date().toISOString()
      setLastBlueprintSync(syncedAt)
      try{localStorage.setItem('raider-arc-sync-at',syncedAt)}catch{}
      setArcTrackerUserKey('')
      setBlueprintSyncStatus('Connected · '+names.length+' learned blueprints imported')
      setNotice('ARC Tracker sync complete: '+names.length+' learned blueprints imported and saved to your Raider Exchange account.')
    } catch(error) {
      const message=error?.message||'ARC Tracker sync failed. Please try again.'
      setBlueprintSyncStatus('Sync failed · '+message)
      setNotice(message)
    } finally {setSyncingBlueprints(false)}
  }

  async function publishListing(e) {
    e.preventDefault()
    await perform(async()=>{
      const {error}=await supabase.from('listings').insert({...draft,user_id:session.user.id})
      if(error) throw error
      setDraft({title:'',category:'Real-world',listing_type:'Offering',item_name:'',description:'',trade_notes:''})
      setNotice('Your listing is live.')
    })
  }
  async function requestTrade(id) {
    await perform(async()=>{
      const {error}=await supabase.rpc('request_trade',{p_listing_id:id})
      if(error) throw error
      setTab('My Trades'); setNotice('Trade request sent.')
    })
  }
  async function tradeAction(id,decision) {
    await perform(async()=>{
      const rpc = decision==='accepted'||decision==='declined' ? 'respond_trade' : 'close_trade'
      const {error}=await supabase.rpc(rpc,{p_trade_id:id,p_decision:decision})
      if(error) throw error
    })
  }
  async function sendMessage(e) {
    e.preventDefault()
    if(!currentTrade || !messageDraft.trim()) return
    await perform(async()=>{
      const {error}=await supabase.from('messages').insert({trade_id:currentTrade.id,sender_id:session.user.id,body:messageDraft.trim()})
      if(error) throw error
      setMessageDraft('')
    })
  }
  async function sendReview(e) {
    e.preventDefault()
    const trade=trades.find(t=>t.id===reviewDraft.trade_id)
    if(!trade) return
    await perform(async()=>{
      const reviewee = trade.owner_id===session.user.id ? trade.requester_id : trade.owner_id
      const {error}=await supabase.from('reviews').insert({trade_id:trade.id,reviewer_id:session.user.id,reviewee_id:reviewee,rating:Number(reviewDraft.rating),comment:reviewDraft.comment})
      if(error) throw error
      setReviewDraft({trade_id:'',rating:5,comment:''}); setNotice('Review submitted.')
    })
  }
  async function searchRaider(e) {
    e?.preventDefault()
    const term=repSearch.trim()
    if(term.length<2){setRepMatches([]);return}
    const {data,error}=await supabase.from('profiles').select('id,username,bio,created_at').ilike('username','%'+term.replace(/[%_]/g,'')+'%').limit(20)
    if(error){setNotice(errText(error));return}
    setRepMatches(data||[])
  }
  async function giveRep(userId) {
    if(userId===session.user.id){setNotice('You cannot give reputation to yourself.');return}
    await perform(async()=>{
      const {error}=await supabase.from('rep_votes').insert({giver_id:session.user.id,receiver_id:userId})
      if(error) throw error
      setNotice('Reputation +1 given. You can endorse each Raider once.')
      await searchRaider()
    })
  }
  function saveTheme(next) {
    const merged = {...DEFAULT_THEME,...next}
    if (merged.backgroundUrl && !/^https:\/\//i.test(merged.backgroundUrl)) {
      merged.backgroundUrl = ''
      merged.backgroundMode = merged.backgroundImage ? 'custom' : 'game-art'
    }
    setTheme(merged)
    try { localStorage.setItem('raider-theme',JSON.stringify(merged)) }
    catch { setNotice('Theme updated for this session, but browser storage is full. Remove the uploaded background or use a smaller image to save it.') }
  }
  function exportTheme() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(theme,null,2)],{type:'application/json'}))
    const link = document.createElement('a')
    link.href = url
    link.download = 'raider-exchange-theme.json'
    link.click()
    URL.revokeObjectURL(url)
  }
  async function importTheme(e) {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const parsed = JSON.parse(await file.text())
      saveTheme({...DEFAULT_THEME,...parsed})
      setNotice('Theme imported and saved.')
    } catch {
      setNotice('That theme file could not be read.')
    }
    e.target.value = ''
  }
  function uploadBackground(e) {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) { setNotice('Choose an image file.'); e.target.value=''; return }
    if (file.size > 1200000) { setNotice('Choose a background image smaller than 1.2 MB.'); e.target.value=''; return }
    const reader = new FileReader()
    reader.onload = () => saveTheme({...theme,backgroundMode:'custom',backgroundUrl:'',backgroundImage:String(reader.result)})
    reader.onerror = () => setNotice('The background image could not be loaded.')
    reader.readAsDataURL(file)
    e.target.value = ''
  }
  async function sendReport(e) {
    e.preventDefault()
    await perform(async()=>{
      const {error}=await supabase.from('reports').insert({...reportDraft,listing_id:reportDraft.listing_id||null,reporter_id:session.user.id})
      if(error) throw error
      setReportDraft({listing_id:'',reason:'Scam or fraud',details:''}); setNotice('Report sent to moderators.')
    })
  }
  async function signOut() { await supabase.auth.signOut(); setSession(null); setTab('Overview') }

  if(!configured) return <Setup />
  if(!session) return <div className="auth-page"><form className="auth-card" onSubmit={signInOrUp}><Brand/><p className="eyebrow">COMMUNITY NETWORK</p><h1>{authMode==='signin'?'Welcome back, Raider.':'Create your Raider account.'}</h1><p>Track blueprints, post community listings and coordinate with other players.</p>{authMode==='signup'&&<label>Player name<input required minLength="3" maxLength="24" value={auth.username} onChange={e=>setAuth({...auth,username:e.target.value})}/></label>}<label>Email<input type="email" required value={auth.email} onChange={e=>setAuth({...auth,email:e.target.value})}/></label><label>Password<input type="password" required minLength="8" value={auth.password} onChange={e=>setAuth({...auth,password:e.target.value})}/></label><button className="primary full" disabled={busy}>{authMode==='signin'?'Sign in':'Create account'}</button><button type="button" className="text-button full" onClick={()=>setAuthMode(authMode==='signin'?'signup':'signin')}>{authMode==='signin'?'Need an account? Sign up':'Already registered? Sign in'}</button><p className="fine">Independent community project. Not affiliated with Embark Studios.</p></form>{notice&&<div className="toast">{notice}</div>}</div>

  const imageSource = theme.backgroundMode==='custom'
    ? (theme.backgroundImage || (theme.backgroundUrl?.startsWith('https://')?theme.backgroundUrl:''))
    : theme.backgroundMode==='game-art' ? 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1808500/header.jpg' : ''
  const themeStyle = {
    '--accent':theme.accent,
    '--accent-secondary':theme.accentSecondary,
    '--accent-tertiary':theme.accentTertiary,
    '--page-bg':theme.background,
    '--panel-base':theme.panel,
    '--border-color':theme.border,
    '--theme-text':theme.text,
    '--theme-muted':theme.muted,
    '--panel-alpha':theme.panelOpacity/100,
    '--panel-radius':theme.radius+'px',
    '--blueprint-columns':theme.columns,
    '--card-padding':theme.cardSize==='compact'?'9px':theme.cardSize==='large'?'19px':'13px',
    '--app-font':FONT_STACKS[theme.font]||FONT_STACKS.system,
    '--theme-glow':theme.glow?'0 0 22px '+theme.accent+'55':'none'
  }
  const appBackgroundStyle = {
    backgroundColor:theme.background,
    backgroundImage:imageSource ? 'linear-gradient(rgba(5,8,8,'+(theme.showBackdrop?'.62':'.16')+'),rgba(5,8,8,'+(theme.showBackdrop?'.76':'.22')+')),url("'+imageSource.replace(/["\\]/g,'')+'")' : 'none',
    backgroundAttachment:'fixed',
    backgroundPosition:'center top',
    backgroundSize:'cover',
    colorScheme:theme.palette==='bright-ui'?'light':'dark'
  }
  return <div className="app" data-palette={theme.palette} style={{...themeStyle,...appBackgroundStyle}}>
    <aside className="sidebar"><Brand/><div className="nav-caption">COMMAND</div>{NAV.filter(x=>x!=='Moderation'||profile?.role==='admin').map((x,i)=><button key={x} className={tab===x?'nav-item selected':'nav-item'} onClick={()=>setTab(x)}><span>{NAV_ICONS[x]}</span>{x}</button>)}<div className="side-profile"><div className="avatar">{(profile?.username||'R').slice(0,1).toUpperCase()}</div><div><b>{profile?.username||'Raider'}</b><small>{profile?.role==='admin'?'Administrator':'Community member'}</small></div><button title="Sign out" onClick={signOut}>↪</button></div></aside>
    <main className="content"><header className="topbar"><div><p className="eyebrow">ARC RAIDERS COMMUNITY NETWORK</p><h2>{tab}</h2></div><div className="user-chip"><span className="online"/> {profile?.username||session.user.email}</div></header>
      {notice&&<div className="notice" role="status">{notice}<button onClick={()=>setNotice('')}>×</button></div>}
      {tab==='Overview'&&<><section className="hero"><div><p className="eyebrow">WELCOME BACK, RAIDER</p><h1>Stay ready.<br/><em>Know your loot.</em></h1><p>Your hub for blueprint progress, community giveaways and squad coordination.</p><button className="primary" onClick={()=>setTab('Blueprints')}>Continue tracking →</button></div><div className="hero-symbol">R<span>EXCHANGE</span></div></section><div className="stats"><Stat label="Blueprints learned" value={learnedCount+' / '+BLUEPRINTS.length} detail={progress+'% collection progress'}/><Stat label="Open listings" value={listings.filter(x=>x.status==='open').length} detail="Community posts"/><Stat label="Active trades" value={activeTrades.length} detail="Requests and accepted trades"/><Stat label="Your reviews" value={reviews.filter(x=>x.reviewee_id===session.user.id).length} detail="Community feedback"/></div><div className="section-heading"><div><p className="eyebrow">QUICK ACCESS</p><h3>Choose your next move</h3></div></div><div className="quick-grid"><Quick title="Blueprint tracker" desc="Mark learned recipes and follow your collection." onClick={()=>setTab('Blueprints')}/><Quick title="Browse exchange" desc="Explore giveaways, fan items and squad posts." onClick={()=>setTab('Exchange')}/><Quick title="Trade desk" desc="Manage requests, listing locks and completions." onClick={()=>setTab('My Trades')}/></div></>}
      {tab==='Blueprints'&&<>
      <section className="bp-tracker">
        <div className="bp-header">
          <div className="bp-brand">
            <span className="bp-logo">R//</span>
            <div><span className="eyebrow">SPERANZA FIELD DATABASE</span><h1>RAIDER <em>//</em> BLUEPRINTS</h1><p>Collection tracker · {BLUEPRINTS.length} blueprint entries</p></div>
          </div>
          <button type="button" className="secondary small" onClick={()=>setTab('Settings')}>⚙ Customize</button>
        </div>

        <div className="bp-hero">
          <section className="bp-intro">
            <span className="eyebrow">COLLECTION CONTROL</span>
            <h2>Know what you’ve learned.<br/><em>Hunt what’s missing.</em></h2>
            <p>Search and track all {BLUEPRINTS.length} ARC Raiders blueprint entries. Your progress saves automatically to your Raider Exchange account. Export a backup to move it to another account or device.</p>
            <div className="bp-actions">
              <button type="button" className="primary small" onClick={exportBlueprintProgress}>⇩ Export progress</button>
              <button type="button" className="secondary small" onClick={()=>document.getElementById('bp-import-file')?.click()} disabled={blueprintImportBusy}>{blueprintImportBusy?'Importing…':'⇧ Import progress'}</button>
              <input id="bp-import-file" type="file" accept="application/json" hidden onChange={importBlueprintProgress}/>
            </div>
          </section>

          <section className="bp-stats">
            <div className="bp-stat-line"><span className="eyebrow">COLLECTION PROGRESS</span><span className="bp-percent">{progress}%</span></div>
            <div className="bp-stat-line"><strong>{learnedCount} / {BLUEPRINTS.length}</strong><span className="bp-stat-label">LEARNED</span></div>
            <div className="bp-progress-track"><i style={{width:progress+'%'}}/></div>
            <div className="bp-stat-line"><span>{missingCount} remaining</span><span className="bp-save-status">● {session?.user?blueprintSaveStatus:'Sign in to cloud save'}</span></div>
            <button type="button" className="secondary small bp-reload" onClick={reloadCloudBlueprints} disabled={reloadingBlueprints}>{reloadingBlueprints?'Reloading cloud…':'Reload cloud progress'}</button>
          </section>
        </div>

        <details className="bp-sync">
          <summary><span>In-game sync · ARC Tracker</span><small>{lastBlueprintSync?'Last sync '+dateText(lastBlueprintSync):'Connect an ARC Tracker account to import learned blueprints'}</small></summary>
          <div className="bp-sync-content">
            <form className="bp-sync-form" onSubmit={syncBlueprintsFromArcTracker}>
              <input type="password" autoComplete="off" spellCheck="false" placeholder="Personal key · arc_u1_… (not the arc_k1_ app key)" value={arcTrackerUserKey} onChange={e=>setArcTrackerUserKey(e.target.value)} aria-label="ARC Tracker personal API key"/>
              <button type="submit" className="primary small" disabled={syncingBlueprints}>{syncingBlueprints?'Syncing…':'Sync learned blueprints'}</button>
              <button type="button" className="secondary small" onClick={testBlueprintSyncService} disabled={testingBlueprintSync}>{testingBlueprintSync?'Testing…':'Test sync service'}</button>
            </form>
            {blueprintSyncStatus&&<p className="bp-sync-status" role="status">{blueprintSyncStatus}</p>}
            <small>Requires a player personal key with <code>blueprints:read</code>. The site app key must be configured in Supabase Edge Function secrets. For game progress to appear in ARC Tracker first, use <a href="https://arctracker.io/app" target="_blank" rel="noreferrer">ARC Tracker Link</a> to link and sync your game account. <a href="https://arctracker.io/developers/docs" target="_blank" rel="noreferrer">API guide</a>.</small>
          </div>
        </details>

        <section className="bp-toolbar">
          <input className="bp-search" type="search" value={blueprintSearch} onChange={e=>setBlueprintSearch(e.target.value)} placeholder="Search blueprint name…" aria-label="Search blueprints"/>
          <select value={blueprintSort} onChange={e=>setBlueprintSort(e.target.value)} aria-label="Sort blueprint order">
            <option value="az">Sort: A to Z</option><option value="za">Sort: Z to A</option><option value="category">Sort: Category</option>
          </select>
          <button type="button" className="secondary" onClick={()=>setBlueprintHideLearned(value=>!value)}>Hide learned: {blueprintHideLearned?'On':'Off'}</button>
          <button type="button" className="secondary" onClick={()=>setVisibleBlueprintsLearned(true)} disabled={busy}>Mark visible</button>
          <button type="button" className="secondary" onClick={()=>setVisibleBlueprintsLearned(false)} disabled={busy}>Unmark visible</button>
        </section>

        <div className="bp-view-tabs" role="tablist" aria-label="Blueprint completion filter">
          <button type="button" className={blueprintView==='all'?'active':''} onClick={()=>setBlueprintView('all')}>All blueprints</button>
          <button type="button" className={blueprintView==='missing'?'active':''} onClick={()=>setBlueprintView('missing')}>Missing <b>{missingCount}</b></button>
          <button type="button" className={blueprintView==='learned'?'active':''} onClick={()=>setBlueprintView('learned')}>Learned <b>{learnedCount}</b></button>
        </div>

        <nav className="bp-categories" aria-label="Blueprint categories">
          {blueprintCategories.map(category=><button type="button" key={category} className={'bp-chip'+(blueprintCategory===category?' active':'')} onClick={()=>setBlueprintCategory(category)}>
            {category==='All'?'◇':BLUEPRINT_CATEGORY_ICONS[category]||'◇'} {category==='All'?'All categories':category}
            <span>{category==='All'?BLUEPRINTS.length:BLUEPRINTS.filter(item=>item.category===category).length}</span>
          </button>)}
        </nav>

        <div className="bp-section-head">
          <h3>{blueprintView==='all'?'All blueprints':blueprintView==='missing'?'Missing blueprints':'Learned blueprints'}{blueprintCategory!=='All'?' · '+blueprintCategory:''}</h3>
          <span>Showing {visibleBlueprints.length} of {BLUEPRINTS.length}</span>
        </div>

        <section className="bp-grid" aria-live="polite">
          {visibleBlueprints.map((item,index)=>{
            const done=learned.has(item.name)
            return <button type="button" key={item.name} className={'bp-card'+(done?' done':'')} onClick={()=>handleBlueprintCardClick(item.name)} aria-pressed={done} aria-label={(done?'Unmark ':'Mark ')+item.name+(done?' as missing':' as learned')}>
              <BlueprintArtwork blueprint={item}/>
              <span className="bp-card-info"><strong className="bp-card-name">{item.name}</strong><small>{item.category.toUpperCase()} · ENTRY {String(BLUEPRINT_ENTRY_NUMBERS.get(item.name)).padStart(2,'0')}</small></span>
              <span className="bp-check" aria-hidden="true">{done?'✓':''}</span>
            </button>
          })}
          {!visibleBlueprints.length&&<div className="bp-empty">No blueprints match this filter.</div>}
        </section>

        <footer className="bp-foot">Unofficial fan-made tracker. Not affiliated with Embark Studios. Blueprint names are a community reference list; verify against the current game version.<br/><a href="https://arcraiders.wiki/wiki/Category:Blueprints" target="_blank" rel="noreferrer">Community blueprint reference</a> · Progress is saved to your Raider Exchange account. Game artwork: ARC Raiders Wiki and matched blueprint artwork. Unofficial fan project.</footer>
      </section>
    </>}{tab==='Exchange'&&<><PageIntro title="Raider exchange" kicker="COMMUNITY BOARD" desc="Browse community posts and coordinate with other Raiders."/><div className="exchange-layout"><div><div className="toolbar"><input placeholder="Search listings…" value={search} onChange={e=>setSearch(e.target.value)}/><select value={filter} onChange={e=>setFilter(e.target.value)}>{['All','In-game','Real-world','Squad'].map(x=><option key={x}>{x}</option>)}</select></div><div className="listing-grid">{openListings.map(x=><article className="listing-card" key={x.id}><div className="listing-meta">{x.category} · {x.listing_type}<small>{dateText(x.created_at)}</small></div><h3>{x.title}</h3>{x.item_name&&<b>{x.item_name}</b>}<p>{x.description}</p>{x.trade_notes&&<p className="muted">{x.trade_notes}</p>}<div className="listing-footer"><span>by {x.profiles?.username||'Raider'}</span>{x.user_id!==session.user.id&&<button className="primary small" onClick={()=>requestTrade(x.id)}>Contact owner</button>}</div></article>)}{!openListings.length&&<Empty text="No matching community listings yet."/>}</div></div><form className="panel post-form" onSubmit={publishListing}><p className="eyebrow">CREATE A POST</p><h3>Post to the exchange</h3><label>Title<input required maxLength="100" value={draft.title} onChange={e=>setDraft({...draft,title:e.target.value})}/></label><div className="two"><label>Category<select value={draft.category} onChange={e=>setDraft({...draft,category:e.target.value})}><option>Real-world</option><option>In-game</option><option>Squad</option></select></label><label>Type<select value={draft.listing_type} onChange={e=>setDraft({...draft,listing_type:e.target.value})}><option>Offering</option><option>Looking for</option><option>Looking for players</option></select></label></div><label>Item / subject<input maxLength="80" value={draft.item_name} onChange={e=>setDraft({...draft,item_name:e.target.value})}/></label><label>Description<textarea required minLength="10" maxLength="1500" rows="4" value={draft.description} onChange={e=>setDraft({...draft,description:e.target.value})}/></label><label>Notes (optional)<textarea rows="2" maxLength="700" value={draft.trade_notes} onChange={e=>setDraft({...draft,trade_notes:e.target.value})}/></label><p className="tiny">In-game posts are only for free giveaways and co-op. Never offer or request anything of value for in-game items or accounts. Real-world posts are for legitimate fan items only; no payments or escrow are processed here.</p><button className="primary full" disabled={busy}>Publish listing</button></form></div></>}
      {tab==='My Trades'&&<><PageIntro title="Your trades" kicker="TRADE DESK" desc="Accepting a request locks its listing until completion or cancellation."/><div className="trade-list">{trades.map(t=><div className="trade-card" key={t.id}><div><b>{t.listings?.title||'Community trade'}</b><p>{t.owner_id===session.user.id?'Incoming request':'Outgoing request'} · {dateText(t.created_at)}</p></div><span className={'status '+t.status}>{t.status}</span><div className="actions">{t.status==='pending'&&t.owner_id===session.user.id&&<><button className="primary small" onClick={()=>tradeAction(t.id,'accepted')}>Accept & lock</button><button className="secondary small" onClick={()=>tradeAction(t.id,'declined')}>Decline</button></>}{t.status==='pending'&&t.requester_id===session.user.id&&<button className="secondary small" onClick={()=>tradeAction(t.id,'cancelled')}>Cancel</button>}{t.status==='accepted'&&<><button className="secondary small" onClick={()=>{setSelectedTrade(t.id);setTab('Messages')}}>Message</button><button className="primary small" onClick={()=>tradeAction(t.id,'completed')}>Mark completed</button><button className="secondary small" onClick={()=>tradeAction(t.id,'cancelled')}>Cancel</button></>}</div></div>)}{!trades.length&&<Empty text="No trade requests yet. Browse the exchange to get started."/>}</div></>}
      {tab==='Messages'&&<><PageIntro title="Trade messages" kicker="PRIVATE CHAT" desc="Conversations are limited to the two participants of each trade."/><div className="messages-layout"><div className="thread-list">{activeTrades.map(t=><button className={currentTrade?.id===t.id?'thread active':'thread'} key={t.id} onClick={()=>setSelectedTrade(t.id)}><b>{t.listings?.title||'Community trade'}</b><small>{t.status} · {t.id.slice(0,8)}</small></button>)}{!activeTrades.length&&<p className="muted">No active trade conversations.</p>}</div><div className="panel chat">{currentTrade?<><div className="chat-head"><b>{currentTrade.listings?.title||'Trade conversation'}</b><small>{currentTrade.status}</small></div><div className="chat-body">{messages.filter(m=>m.trade_id===currentTrade.id).map(m=><div className={m.sender_id===session.user.id?'bubble mine':'bubble'} key={m.id}><small>{m.profiles?.username||'Raider'} · {dateText(m.created_at)}</small><p>{m.body}</p></div>)}</div><form className="chat-send" onSubmit={sendMessage}><input placeholder="Write a message…" value={messageDraft} onChange={e=>setMessageDraft(e.target.value)}/><button className="primary" disabled={busy||!messageDraft.trim()}>Send</button></form></>:<Empty text="Choose an active trade to open its conversation."/>}</div></div></>}
      {tab==='Reputation'&&<><PageIntro title="Reputation & reviews" kicker="COMMUNITY TRUST" desc="Build trust through completed trades and one-time community endorsements. New accounts start at zero; reputation is earned, never purchased."/><div className="panel review-form"><h3>Find a Raider · give reputation +1</h3><form className="rep-search" onSubmit={searchRaider}><input placeholder="Search player name…" value={repSearch} onChange={e=>setRepSearch(e.target.value)}/><button className="primary">Search</button></form><div className="rep-results">{repMatches.map(p=>{const score=repVotes.filter(v=>v.receiver_id===p.id).length;const already=repVotes.some(v=>v.giver_id===session.user.id&&v.receiver_id===p.id);return <div className="rep-user" key={p.id}><div className="avatar">{p.username.slice(0,1).toUpperCase()}</div><div className="rep-user-info"><b>{p.username}</b><small>{score} reputation · {p.bio||'No bio yet'}</small></div><button className={already?'secondary small':'primary small'} disabled={already||p.id===session.user.id||busy} onClick={()=>giveRep(p.id)}>{p.id===session.user.id?'You':already?'Already +1':'Give +1'}</button></div>})}{repSearch.trim().length>=2&&!repMatches.length&&<Empty text="No Raiders found."/>}</div><p className="tiny">Each account can endorse another Raider once. Self-votes and repeat votes are blocked by the database. Signup never grants reputation.</p></div><form className="panel review-form" onSubmit={sendReview}><h3>Leave a trade review</h3><label>Completed trade<select required value={reviewDraft.trade_id} onChange={e=>setReviewDraft({...reviewDraft,trade_id:e.target.value})}><option value="">Choose a completed trade</option>{trades.filter(t=>t.status==='completed').map(t=><option key={t.id} value={t.id}>{t.listings?.title||'Trade'} · {t.id.slice(0,8)}</option>)}</select></label><label>Rating<select value={reviewDraft.rating} onChange={e=>setReviewDraft({...reviewDraft,rating:e.target.value})}><option value="5">5 — Excellent</option><option value="4">4 — Good</option><option value="3">3 — Okay</option><option value="2">2 — Poor</option><option value="1">1 — Bad</option></select></label><label>Comment<textarea rows="3" maxLength="1000" value={reviewDraft.comment} onChange={e=>setReviewDraft({...reviewDraft,comment:e.target.value})}/></label><button className="primary">Submit review</button></form><div className="review-list">{reviews.map(r=><article className="review-card" key={r.id}><b>{r.reviewer?.username||'Raider'} <small>reviewed {r.reviewee?.username||'Raider'}</small></b><div className="stars">{'★'.repeat(r.rating)}{'☆'.repeat(5-r.rating)}</div><p>{r.comment||'No written comment.'}</p></article>)}</div></>}
      {tab==='Moderation'&&<><PageIntro title="Moderation queue" kicker="ADMIN TOOLS" desc="Review community reports and remove listings that break the rules."/>{profile?.role==='admin'?<><div className="panel"><h3>Reports</h3>{reports.map(r=><div className="report-row" key={r.id}><div><b>{r.reason}</b><p>{r.details}</p><small>{r.profiles?.username} · {dateText(r.created_at)}</small></div><span className="status">{r.status}</span><button className="secondary small" onClick={()=>perform(async()=>{const {error}=await supabase.from('reports').update({status:'reviewed'}).eq('id',r.id);if(error)throw error})}>Mark reviewed</button></div>)}{!reports.length&&<Empty text="No reports at the moment."/>}</div><div className="panel"><h3>Open listings</h3>{listings.filter(x=>x.status==='open').map(x=><div className="report-row" key={x.id}><div><b>{x.title}</b><p>{x.description}</p></div><button className="danger small" onClick={()=>perform(async()=>{const {error}=await supabase.from('listings').update({status:'removed'}).eq('id',x.id);if(error)throw error})}>Remove</button></div>)}</div></>:<Empty text="Administrator access required."/>}</>}
      {tab==='Settings'&&<>
      <PageIntro title="Raider Workbench" kicker="CUSTOMIZE YOUR TRACKER" desc="Make the whole Raider Exchange yours. Themes, fonts, backgrounds, card layout and interface colors are saved on this device."/>
      <div className="theme-workbench panel">
        <div className="theme-workbench-head"><div><p className="eyebrow">APPEARANCE PRESETS</p><h3>Choose your field aesthetic</h3></div><span className="theme-save-indicator">Auto-save on</span></div>
        <div className="theme-preset-grid">
          {Object.entries(THEME_PRESETS).map(([key,preset])=><button type="button" key={key} className={'theme-preset '+(theme.palette===key?'active':'')} onClick={()=>saveTheme({...preset,palette:key})}><span className="preset-swatch" style={{background:'linear-gradient(135deg,'+preset.accent+','+preset.accentSecondary+','+preset.background+')'}}/><b>{preset.label}</b><small>{preset.description}</small></button>)}
        </div>
        <div className="theme-setting-grid">
          <label>Interface font<select value={theme.font} onChange={e=>saveTheme({...theme,font:e.target.value})}>{FONT_OPTIONS.map(font=><option value={font.value} key={font.value}>{font.label}</option>)}</select></label>
          <label>Background style<select value={theme.backgroundMode} onChange={e=>saveTheme({...theme,backgroundMode:e.target.value})}><option value="game-art">ARC Raiders artwork</option><option value="custom">Custom image</option><option value="none">Solid color</option></select></label>
          <label>Page background<input type="color" value={theme.background} onChange={e=>saveTheme({...theme,background:e.target.value})}/></label>
          <label>Panel / card color<input type="color" value={theme.panel} onChange={e=>saveTheme({...theme,panel:e.target.value})}/></label>
          <label>Border color<input type="color" value={theme.border} onChange={e=>saveTheme({...theme,border:e.target.value})}/></label>
          <label>Primary accent / tabs<input type="color" value={theme.accent} onChange={e=>saveTheme({...theme,accent:e.target.value})}/></label>
          <label>Secondary accent<input type="color" value={theme.accentSecondary} onChange={e=>saveTheme({...theme,accentSecondary:e.target.value})}/></label>
          <label>Tertiary highlight<input type="color" value={theme.accentTertiary} onChange={e=>saveTheme({...theme,accentTertiary:e.target.value})}/></label>
          <label>Main text color<input type="color" value={theme.text} onChange={e=>saveTheme({...theme,text:e.target.value})}/></label>
          <label>Muted text color<input type="color" value={theme.muted} onChange={e=>saveTheme({...theme,muted:e.target.value})}/></label>
          <label>Corner roundness · {theme.radius}px<input type="range" min="0" max="26" value={theme.radius} onChange={e=>saveTheme({...theme,radius:Number(e.target.value)})}/></label>
          <label>Panel transparency · {theme.panelOpacity}%<input type="range" min="45" max="100" value={theme.panelOpacity} onChange={e=>saveTheme({...theme,panelOpacity:Number(e.target.value)})}/></label>
          <label>Blueprint columns<select value={theme.columns} onChange={e=>saveTheme({...theme,columns:Number(e.target.value)})}>{[1,2,3,4].map(n=><option key={n} value={n}>{n} column{n===1?'':'s'}</option>)}</select></label>
          <label>Blueprint card size<select value={theme.cardSize} onChange={e=>saveTheme({...theme,cardSize:e.target.value})}><option value="compact">Compact</option><option value="normal">Normal</option><option value="large">Large</option></select></label>
          <label>Background image URL<input type="url" placeholder="https://… image address" value={theme.backgroundUrl} onChange={e=>saveTheme({...theme,backgroundMode:'custom',backgroundImage:'',backgroundUrl:e.target.value})}/></label>
          <label>Upload your own background<input type="file" accept="image/*" onChange={uploadBackground}/></label>
          <label className="theme-check-setting"><input type="checkbox" checked={theme.glow} onChange={e=>saveTheme({...theme,glow:e.target.checked})}/> Accent glow effects</label>
          <label className="theme-check-setting"><input type="checkbox" checked={theme.showBackdrop} onChange={e=>saveTheme({...theme,showBackdrop:e.target.checked})}/> Artwork backdrop overlay</label>
        </div>
        <div className="theme-workbench-actions">
          <button type="button" className="primary" onClick={()=>{saveTheme(theme);setNotice('Appearance saved in this browser.')}}>Save appearance</button>
          <button type="button" className="secondary" onClick={exportTheme}>Export theme</button>
          <button type="button" className="secondary" onClick={()=>document.getElementById('theme-import-file')?.click()}>Import theme</button>
          <input id="theme-import-file" type="file" accept="application/json,.json" hidden onChange={importTheme}/>
          <button type="button" className="danger" onClick={()=>saveTheme(DEFAULT_THEME)}>Reset theme</button>
        </div>
        <p className="tiny">Theme and custom background are saved locally in this browser. Blueprint progress is saved separately to your Raider Exchange account in Supabase.</p>
      </div>
      <form className="panel settings-form" onSubmit={e=>{e.preventDefault();perform(async()=>{const {error}=await supabase.from('profiles').update({username:e.target.username.value,bio:e.target.bio.value}).eq('id',session.user.id);if(error)throw error})}}>
        <h3>Player profile</h3>
        <label>Player name<input name="username" required minLength="3" maxLength="24" defaultValue={profile?.username||''}/></label>
        <label>Bio<textarea name="bio" rows="3" maxLength="300" defaultValue={profile?.bio||''}/></label>
        <button className="primary">Save profile</button>
        <p className="muted">Signed in as {session.user.email}</p>
        <button type="button" className="danger" onClick={signOut}>Sign out</button>
      </form>
      <div className="panel settings-form"><h3>Report a safety concern</h3><form onSubmit={sendReport}>
        <label>Listing (optional)<select value={reportDraft.listing_id} onChange={e=>setReportDraft({...reportDraft,listing_id:e.target.value})}><option value="">General concern</option>{listings.map(x=><option value={x.id} key={x.id}>{x.title}</option>)}</select></label>
        <label>Reason<select value={reportDraft.reason} onChange={e=>setReportDraft({...reportDraft,reason:e.target.value})}>{['Scam or fraud','Harassment or threats','Misleading listing','Prohibited or unsafe item','Spam','Other safety concern'].map(x=><option key={x}>{x}</option>)}</select></label>
        <label>Details<textarea required minLength="10" rows="3" value={reportDraft.details} onChange={e=>setReportDraft({...reportDraft,details:e.target.value})}/></label>
        <button className="secondary">Send report</button>
      </form></div>
    </>}
    {tab==='Credits'&&<>
      <PageIntro title="Credits" kicker="COMMUNITY CONTRIBUTORS" desc="Recognition for the contributors credited to this Raider Exchange project."/>
      <div className="credits-grid">
        <article className="credits-card"><div className="credits-mark">JC</div><div><b>jwt-cxtxms</b><small>Project credits</small><a href="https://github.com/jwt-cxtxms" target="_blank" rel="noreferrer">View GitHub profile ↗</a></div></article>
        <article className="credits-card"><div className="credits-mark">JW</div><div><b>jimmywangtang</b><small>Project credits</small><a href="https://github.com/jimmywangtang" target="_blank" rel="noreferrer">View GitHub profile ↗</a></div></article>
      </div>
    </>}
    <section className="discord-banner">
        <div><p className="eyebrow">NEED A HAND, RAIDER?</p><b>Find guides, ask questions and squad up.</b><small>Join the Raider Exchange Discord community for game help, updates and community discussion.</small></div>
        <a className="primary" href="https://discord.gg/cnEuFMJDqW" target="_blank" rel="noreferrer">Join Discord ↗</a>
      </section>
      <footer>Independent community project. Not affiliated with Embark Studios. In-game listings are for free giveaways and co-op coordination only.</footer>
    </main>
  </div>
}

function Brand(){return <div className="brand"><b>R</b><span>RAIDER<br/><small>EXCHANGE</small></span></div>}
function Setup(){return <div className="auth-page"><section className="auth-card"><Brand/><p className="eyebrow">SUPABASE CONNECTION REQUIRED</p><h1>Your website is running. One public database key is missing.</h1><p>The frontend is deployed and the Supabase project URL is already configured. The app needs your project's public browser key before it can enable registration and shared data.</p><ol><li>Open <a href="https://supabase.com/dashboard/project/kjqglhwrxndcrkpyjrek/settings/api-keys" target="_blank" rel="noreferrer">Supabase → Project Settings → API Keys</a>.</li><li>Copy the <b>Publishable key</b> beginning with <code>sb_publishable_</code>. Never use the Secret key.</li><li>In <a href="https://vercel.com/dry17/arc-raiders-blueprint-tracker-raider-exchange/settings/environment-variables" target="_blank" rel="noreferrer">Vercel → Settings → Environment Variables</a>, set <code>VITE_SUPABASE_PUBLISHABLE_KEY</code> to that value. The app also accepts <code>VITE_SUPABASE_ANON_KEY</code> for legacy anon keys.</li><li>Select Production, save, then redeploy the latest deployment.</li></ol><p className="fine">The Supabase project URL is preconfigured. Only a public publishable/anon key belongs in the browser. Never expose the service-role or secret key.</p></section></div>}
function Stat({label,value,detail}){return <div className="stat"><small>{label}</small><strong>{value}</strong><span>{detail}</span></div>}
function PageIntro({title,kicker,desc}){return <div className="page-intro"><p className="eyebrow">{kicker}</p><h1>{title}</h1><p>{desc}</p></div>}
function Quick({title,desc,onClick}){return <button className="quick-card" onClick={onClick}><span>↗</span><b>{title}</b><small>{desc}</small></button>}
function Empty({text}){return <div className="empty">{text}</div>}
