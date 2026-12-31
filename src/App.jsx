import React, { useEffect, useMemo, useRef, useState } from 'react'
import { configured, supabase } from './supabase'
import { BLUEPRINTS, BLUEPRINT_IMAGES } from './data/blueprints.js'
import { WORKBENCHES } from './data/workbenches.js'
import { QUESTS, QUEST_DETAILS_SNAPSHOT, QUEST_DETAILS_PATCH } from './data/quests.js'
import { DEFAULT_THEME, THEME_PRESETS, FONT_OPTIONS, FONT_STACKS, loadSavedTheme } from './theme.js'

const NAV = ['Overview','Blueprints','Workbenches','Questline','Live Feed','ExchangeVault','My Trades','Messages','Reputation','Moderation','Settings','Credits']
const NAV_ICONS = {Overview:'⌂',Blueprints:'▤',Workbenches:'⚒',Questline:'◎','Live Feed':'◉',ExchangeVault:'⇄','My Trades':'⇆',Messages:'✉',Reputation:'★',Moderation:'⚑',Settings:'⚙',Credits:'✦'}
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



function MatrixRain({settings}) {
  const canvasRef=useRef(null)
  useEffect(()=>{
    if(!settings?.matrixEnabled)return
    const canvas=canvasRef.current
    if(!canvas)return
    const context=canvas.getContext('2d')
    if(!context)return
    let width=0,height=0,drops=[],frame=0,lastPaint=0
    const glyphSets={matrix:'アカサタナハマヤラワ012345789ABCDEFGHIJKLMNOPQRSTUVWXYZ$+-*/=%',numbers:'0123456789',symbols:'!@#$%^&*()_+-=[]{}<>?/\\|',emoji:Array.from(settings.matrixEmoji||'⚔️🔧🛠️🛰️🧪🧬💊⚡🔋').join('')}
    const glyphs=settings.matrixGlyphSet==='emoji'
      ? (settings.matrixEmoji||'⚔️ 🔧 🛠️ 🛰️ 🧪 🧬 💊 ⚡ 🔋').split(/[\\s,]+/).filter(Boolean)
      : Array.from(glyphSets[settings.matrixGlyphSet]||glyphSets.matrix)
    const resize=()=>{
      const ratio=Math.min(window.devicePixelRatio||1,2)
      width=window.innerWidth;height=window.innerHeight
      canvas.width=Math.floor(width*ratio);canvas.height=Math.floor(height*ratio)
      canvas.style.width=width+'px';canvas.style.height=height+'px'
      context.setTransform(ratio,0,0,ratio,0,0)
      const fontSize=17, density=Math.max(.35,Math.min(1.6,Number(settings.matrixDensity)||1))
      const columnSpacing=fontSize/density
      const columns=Math.ceil(width/columnSpacing)
      drops=Array.from({length:columns},()=>Math.random()*Math.max(2,height/fontSize))
    }
    resize();window.addEventListener('resize',resize)
    const speed=Math.max(1,Math.min(10,Number(settings.matrixSpeed)||4))
    const opacity=Math.max(.04,Math.min(.85,(Number(settings.matrixOpacity)||.32)*1.35))
    const draw=time=>{
      frame=requestAnimationFrame(draw)
      if(time-lastPaint<Math.max(18,110-speed*9))return
      lastPaint=time
      context.fillStyle='rgba(3,8,6,0.12)';context.fillRect(0,0,width,height)
      context.font='15px monospace';context.fillStyle='rgba(105,255,145,'+opacity+')'
      for(let i=0;i<drops.length;i++){
        context.fillText(glyphs[Math.floor(Math.random()*glyphs.length)]||'0',i*(17/Math.max(.35,Number(settings.matrixDensity)||1)),drops[i]*17)
        if(drops[i]*17>height&&Math.random()>.972)drops[i]=0
        drops[i]+=.55+speed*.13
      }
    }
    frame=requestAnimationFrame(draw)
    return ()=>{cancelAnimationFrame(frame);window.removeEventListener('resize',resize);context.clearRect(0,0,width,height)}
  },[settings?.matrixEnabled,settings?.matrixSpeed,settings?.matrixGlyphSet,settings?.matrixEmoji,settings?.matrixOpacity,settings?.matrixDensity])
  return settings?.matrixEnabled?<canvas ref={canvasRef} className="matrix-rain" aria-hidden="true"/>:null
}

const dateText = value => value ? new Date(value).toLocaleString() : ''
const errText = e => e?.message || 'Something went wrong. Please try again.'

export default function App() {
  const [session,setSession] = useState(null)
  const [sessionLoading,setSessionLoading] = useState(true)
  const [workspaceLoading,setWorkspaceLoading] = useState(false)
  const [profile,setProfile] = useState(null)
  const [tab,setTab] = useState('Overview')
  const [blueprints,setBlueprints] = useState([])
  const blueprintRowsRef = useRef([])
  const [workbenchProgress,setWorkbenchProgress] = useState([])
  const workbenchRowsRef = useRef([])
  const [questProgress,setQuestProgress] = useState([])
  const questRowsRef = useRef([])
  const [savingWorkbenchKeys,setSavingWorkbenchKeys] = useState(new Set())
  const savingWorkbenchRef = useRef(new Set())
  const [savingQuestIds,setSavingQuestIds] = useState(new Set())
  const savingQuestRef = useRef(new Set())
  const [workbenchOpen,setWorkbenchOpen] = useState('gunsmith')
  const [workbenchFlipCounts,setWorkbenchFlipCounts] = useState({})
  const [blueprintFlipCounts,setBlueprintFlipCounts] = useState({})
  const [questSearch,setQuestSearch] = useState('')
  const [questTrader,setQuestTrader] = useState('All')
  const [showHiddenQuests,setShowHiddenQuests] = useState(true)
  const [liveVisitorCount,setLiveVisitorCount] = useState(0)
  const [liveVisitorRows,setLiveVisitorRows] = useState([])
  const [expandedQuestIds,setExpandedQuestIds] = useState({})
  const savingBlueprintNamesRef = useRef(new Set())
  const [savingBlueprints,setSavingBlueprints] = useState(new Set())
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
  const [repSearch,setRepSearch] = useState('')
  const [repMatches,setRepMatches] = useState([])
  const [repVotes,setRepVotes] = useState([])
  const [theme,setTheme] = useState(loadSavedTheme)
  const [reportDraft,setReportDraft] = useState({listing_id:'',reason:'Scam or fraud',details:''})

  async function refresh(user) {
    if(!user||!supabase)return
    const [profileResult,blueprintResult,workbenchResult,questResult]=await Promise.all([
      supabase.from('profiles').select('*').eq('id',user.id).maybeSingle(),
      supabase.from('blueprint_progress').select('*').eq('user_id',user.id).order('updated_at',{ascending:false}),
      supabase.from('workbench_progress').select('*').eq('user_id',user.id),
      supabase.from('quest_progress').select('*').eq('user_id',user.id).order('updated_at',{ascending:false})
    ])
    const coreError=profileResult.error||blueprintResult.error||workbenchResult.error||questResult.error
    if(coreError){
      if(coreError.code==='42P01'||coreError.code==='PGRST205')throw new Error('ExchangeVault database setup is incomplete. Run the single SQL file supabase/setup.sql in Supabase SQL Editor.')
      throw coreError
    }
    if(!profileResult.data)throw new Error('Your player profile is missing. Run supabase/setup.sql, then sign out and sign in again.')

    const optionalErrors=[]
    const rows=async(label,query)=>{
      const result=await query
      if(result.error){optionalErrors.push(label+': '+result.error.message);return []}
      return result.data||[]
    }
    const [listingRows,tradeRows,reviewRows,voteRows]=await Promise.all([
      rows('Listings',supabase.from('listings').select('*').neq('status','removed').order('created_at',{ascending:false}).limit(500)),
      rows('Trades',supabase.from('trades').select('*').or('owner_id.eq.'+user.id+',requester_id.eq.'+user.id).order('created_at',{ascending:false})),
      rows('Reviews',supabase.from('reviews').select('*').order('created_at',{ascending:false}).limit(500)),
      rows('Reputation',supabase.from('rep_votes').select('giver_id,receiver_id,created_at'))
    ])
    const tradeIds=tradeRows.map(row=>row.id)
    const [messageRows,reportRows]=await Promise.all([
      tradeIds.length?rows('Messages',supabase.from('messages').select('*').in('trade_id',tradeIds).order('created_at',{ascending:true})):Promise.resolve([]),
      profileResult.data.role==='admin'?rows('Reports',supabase.from('reports').select('*').order('created_at',{ascending:false})):Promise.resolve([])
    ])
    const profileIds=new Set([
      user.id,
      ...listingRows.map(row=>row.user_id),
      ...tradeRows.flatMap(row=>[row.owner_id,row.requester_id]),
      ...reviewRows.flatMap(row=>[row.reviewer_id,row.reviewee_id]),
      ...messageRows.map(row=>row.sender_id),
      ...reportRows.map(row=>row.reporter_id)
    ].filter(Boolean))
    const peopleRows=await rows('Player profiles',supabase.from('profiles').select('id,username,bio,role,created_at').in('id',[...profileIds]))
    const people=new Map(peopleRows.map(person=>[person.id,person]))
    const listingById=new Map(listingRows.map(row=>[row.id,row]))

    const {data:activeSession}=await supabase.auth.getSession()
    if(activeSession?.session?.user?.id!==user.id)return

    const progressRows=blueprintResult.data||[]
    blueprintRowsRef.current=progressRows
    workbenchRowsRef.current=workbenchResult.data||[]
    questRowsRef.current=questResult.data||[]
    setProfile(profileResult.data)
    setBlueprints(progressRows)
    setWorkbenchProgress(workbenchResult.data||[])
    setQuestProgress(questResult.data||[])
    setListings(listingRows.map(row=>({...row,profiles:people.get(row.user_id)||null})))
    setTrades(tradeRows.map(row=>({
      ...row,
      listings:listingById.has(row.listing_id)?{title:listingById.get(row.listing_id).title}:null,
      owner:people.get(row.owner_id)||null,
      requester:people.get(row.requester_id)||null
    })))
    setReviews(reviewRows.map(row=>({...row,reviewer:people.get(row.reviewer_id)||null,reviewee:people.get(row.reviewee_id)||null})))
    setMessages(messageRows.map(row=>({...row,profiles:people.get(row.sender_id)||null})))
    setReports(reportRows.map(row=>({...row,profiles:people.get(row.reporter_id)||null})))
    setRepVotes(voteRows)
    if(optionalErrors.length)setNotice('Some ExchangeVault sections could not refresh: '+optionalErrors.join(' · ')+'. Check that supabase/setup.sql completed successfully.')
  }

  useEffect(()=>{
    if(!configured||!supabase){setSessionLoading(false);return}
    let alive=true
    const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,next)=>{
      if(alive){setSession(next);setSessionLoading(false)}
    })
    supabase.auth.getSession().then(({data,error})=>{
      if(error)throw error
      if(alive){setSession(data.session);setSessionLoading(false)}
    }).catch(error=>{
      if(alive){setNotice(errText(error));setSessionLoading(false)}
    })
    return ()=>{alive=false;subscription.unsubscribe()}
  },[])
  useEffect(()=>{
    if(!session?.user){
      setProfile(null);setBlueprints([]);blueprintRowsRef.current=[]
      setWorkbenchProgress([]);workbenchRowsRef.current=[];setQuestProgress([]);questRowsRef.current=[]
      setListings([]);setTrades([]);setMessages([]);setReviews([]);setReports([]);setRepVotes([]);setRepMatches([])
      setSelectedTrade('');setWorkspaceLoading(false)
      return
    }
    let alive=true
    setProfile(null);setBlueprints([]);blueprintRowsRef.current=[]
    setWorkbenchProgress([]);workbenchRowsRef.current=[];setQuestProgress([]);questRowsRef.current=[]
    setListings([]);setTrades([]);setMessages([]);setReviews([]);setReports([]);setRepVotes([])
    setWorkspaceLoading(true)
    refresh(session.user).catch(error=>{if(alive)setNotice(errText(error))}).finally(()=>{if(alive)setWorkspaceLoading(false)})
    return ()=>{alive=false}
  },[session?.user?.id])
  useEffect(()=>{if(!notice)return;const timer=setTimeout(()=>setNotice(''),7000);return ()=>clearTimeout(timer)},[notice])


  // Public realtime presence shares only anonymous session tokens and an aggregate count.
  useEffect(()=>{
    if(!supabase)return
    let alive=true
    const token=globalThis.crypto?.randomUUID?.()||String(Date.now())+'-'+Math.random().toString(36).slice(2)
    const channel=supabase.channel('exchangevault-live-visitors',{config:{presence:{key:token}}})
    const syncCount=()=>{
      if(!alive)return
      const state=channel.presenceState()
      setLiveVisitorCount(Object.values(state).reduce((total,metas)=>total+(metas||[]).length,0))
    }
    channel.on('presence',{event:'sync'},syncCount)
    channel.subscribe(async status=>{
      if(status==='SUBSCRIBED'){
        await channel.track({session_token:token,kind:'viewer'})
        syncCount()
      }
    })
    return ()=>{alive=false;setLiveVisitorCount(0);supabase.removeChannel(channel)}
  },[session?.user?.id])

  const isExchangeVaultOwner=String(session?.user?.email||'').trim().toLowerCase()==='lopezfabian2375@gmail.com'

  // Signed-in visitor heartbeat. Only a public display name is stored, never an email address.
  useEffect(()=>{
    if(!supabase||!session?.user?.id||!profile?.username)return
    const sessionId=globalThis.crypto?.randomUUID?.()||String(Date.now())+'-'+Math.random().toString(36).slice(2)
    const firstSeen=new Date().toISOString()
    let stopped=false
    const heartbeat=async()=>{
      if(stopped)return
      const {error}=await supabase.from('live_visitors').upsert({
        session_id:sessionId,user_id:session.user.id,username:profile.username,
        first_seen:firstSeen,last_seen:new Date().toISOString()
      },{onConflict:'session_id'})
      if(error&&error.code!=='42P01'&&error.code!=='PGRST205')setNotice('Live visitor status could not be updated: '+error.message)
    }
    const removeHeartbeat=()=>{void supabase.from('live_visitors').delete().eq('session_id',sessionId)}
    heartbeat()
    const interval=setInterval(heartbeat,25000)
    window.addEventListener('pagehide',removeHeartbeat)
    return ()=>{
      stopped=true;clearInterval(interval);window.removeEventListener('pagehide',removeHeartbeat);removeHeartbeat()
    }
  },[session?.user?.id,profile?.username])

  // The detailed list is queried only for the configured owner; RLS enforces the same rule.
  useEffect(()=>{
    if(!supabase||!isExchangeVaultOwner){setLiveVisitorRows([]);return}
    let alive=true
    const loadLiveVisitors=async()=>{
      const cutoff=new Date(Date.now()-90000).toISOString()
      const {data,error}=await supabase.from('live_visitors')
        .select('session_id,username,first_seen,last_seen')
        .gte('last_seen',cutoff).order('last_seen',{ascending:false}).limit(300)
      if(!alive)return
      if(error){setNotice('Owner live feed could not load: '+error.message);return}
      setLiveVisitorRows(data||[])
      await supabase.from('live_visitors').delete().lt('last_seen',cutoff)
    }
    loadLiveVisitors()
    const interval=setInterval(loadLiveVisitors,15000)
    return ()=>{alive=false;clearInterval(interval)}
  },[isExchangeVaultOwner])

  useEffect(()=>{
    if(tab==='Live Feed'&&!isExchangeVaultOwner)setTab('Overview')
  },[tab,isExchangeVaultOwner])

  const learned = useMemo(()=>new Set(blueprints.filter(b=>b.learned).map(b=>b.blueprint_name)),[blueprints])
  const learnedCount = BLUEPRINTS.filter(b=>learned.has(b.name)).length
  const missingCount = BLUEPRINTS.length-learnedCount

  const completedQuestIds=useMemo(()=>new Set(questProgress.filter(row=>row.completed).map(row=>row.quest_id)),[questProgress])
  const completedQuestCount=completedQuestIds.size
  const filteredQuests=QUESTS.filter(quest=>
    (showHiddenQuests||!quest.hidden) &&
    (questTrader==='All'||quest.trader===questTrader) &&
    (quest.name.toLowerCase().includes(questSearch.trim().toLowerCase())||
     quest.trader.toLowerCase().includes(questSearch.trim().toLowerCase())||
     quest.map.toLowerCase().includes(questSearch.trim().toLowerCase()))
  )
  const completedWorkbenchLevels=workbenchProgress.reduce((total,row)=>total+(Array.isArray(row.completed_levels)?row.completed_levels.length:0),0)
  const totalWorkbenchLevels=WORKBENCHES.reduce((total,station)=>total+station.levels.length,0)
  const questTraders=['All',...new Set(QUESTS.map(quest=>quest.trader))]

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
        setNotice('Your account request was accepted. If email confirmation is enabled in Supabase, verify your email and then sign in. No invitation or owner approval is required.')
      } else {
        const {error}=await supabase.auth.signInWithPassword({email:auth.email,password:auth.password})
        if(error) throw error
      }
    })
  }
  async function toggleBlueprint(name) {
    if(!session?.user||!supabase){setNotice('Sign in to save blueprint progress to your ExchangeVault account.');return}
    if(savingBlueprintNamesRef.current.has(name))return
    const currentRows=blueprintRowsRef.current
    const previousRow=currentRows.find(row=>row.blueprint_name===name)||null
    const wasLearned=Boolean(previousRow?.learned)
    const nextLearned=!wasLearned
    const row={user_id:session.user.id,blueprint_name:name,learned:nextLearned,updated_at:new Date().toISOString()}
    const nextRows=[...currentRows.filter(item=>item.blueprint_name!==name),row]

    // Update immediately and track the rollback for this card only, so another
    // card can be toggled while this one is saving without losing its change.
    blueprintRowsRef.current=nextRows
    setBlueprints(nextRows)
    setBlueprintView('all')
    setBlueprintHideLearned(false)
    savingBlueprintNamesRef.current.add(name)
    setSavingBlueprints(new Set(savingBlueprintNamesRef.current))
    setBlueprintSaveStatus('Saving…')
    setNotice('')
    try{
      const {error}=await supabase.from('blueprint_progress').upsert(row,{onConflict:'user_id,blueprint_name'})
      if(error){
        if(error.code==='42P01'||error.code==='PGRST205')throw new Error('Cloud progress storage is missing. Run supabase/setup.sql in Supabase SQL Editor.')
        throw error
      }
      setBlueprintSaveStatus('Saved to your account')
      setNotice(name+(nextLearned?' marked learned. Click again to remove its highlight.':' unmarked. Its highlight has been removed.'))
    }catch(error){
      const rolledBack=blueprintRowsRef.current.filter(item=>item.blueprint_name!==name)
      if(previousRow)rolledBack.push(previousRow)
      blueprintRowsRef.current=rolledBack
      setBlueprints(rolledBack)
      setBlueprintSaveStatus('Save failed')
      setNotice(error?.message||'Could not save this blueprint.')
    }finally{
      savingBlueprintNamesRef.current.delete(name)
      setSavingBlueprints(new Set(savingBlueprintNamesRef.current))
    }
  }


  async function saveWorkbenchProgress(stationKey,patch) {
    if(!session?.user||!supabase){setNotice('Sign in to save workshop levels and materials to your Raider account.');return}
    if(savingWorkbenchRef.current.has(stationKey))return
    const before=workbenchRowsRef.current
    const previous=before.find(row=>row.station_key===stationKey)||null
    const next={user_id:session.user.id,station_key:stationKey,
      completed_levels:Array.isArray(patch.completed_levels)?patch.completed_levels:(previous?.completed_levels||[]),
      checked_materials:patch.checked_materials&&typeof patch.checked_materials==='object'?patch.checked_materials:(previous?.checked_materials||{}),
      updated_at:new Date().toISOString()}
    workbenchRowsRef.current=[...before.filter(row=>row.station_key!==stationKey),next]
    setWorkbenchProgress(workbenchRowsRef.current)
    savingWorkbenchRef.current.add(stationKey);setSavingWorkbenchKeys(new Set(savingWorkbenchRef.current))
    try{
      const {error}=await supabase.from('workbench_progress').upsert(next,{onConflict:'user_id,station_key'})
      if(error)throw error
      setNotice('Saved '+(WORKBENCHES.find(item=>item.key===stationKey)?.name||'workbench')+' progress to your account.')
    }catch(error){
      const rollback=workbenchRowsRef.current.filter(row=>row.station_key!==stationKey)
      if(previous)rollback.push(previous)
      workbenchRowsRef.current=rollback;setWorkbenchProgress(rollback)
      setNotice(error?.message||'Could not save workbench progress. Check that supabase/setup.sql is up to date.')
    }finally{savingWorkbenchRef.current.delete(stationKey);setSavingWorkbenchKeys(new Set(savingWorkbenchRef.current))}
  }

  async function persistQuestRow(quest,next) {
    if(!session?.user||!supabase){setNotice('Sign in to save quest progress to your Raider account.');return}
    if(savingQuestRef.current.has(quest.id))return
    const before=questRowsRef.current
    const previous=before.find(row=>row.quest_id===quest.id)||null
    questRowsRef.current=[...before.filter(row=>row.quest_id!==quest.id),next]
    setQuestProgress(questRowsRef.current)
    savingQuestRef.current.add(quest.id);setSavingQuestIds(new Set(savingQuestRef.current))
    try{
      const {error}=await supabase.from('quest_progress').upsert(next,{onConflict:'user_id,quest_id'})
      if(error)throw error
    }catch(error){
      const rollback=questRowsRef.current.filter(row=>row.quest_id!==quest.id)
      if(previous)rollback.push(previous)
      questRowsRef.current=rollback;setQuestProgress(rollback)
      setNotice(error?.message||'Could not save quest progress.')
    }finally{
      savingQuestRef.current.delete(quest.id);setSavingQuestIds(new Set(savingQuestRef.current))
    }
  }

  async function toggleQuest(quest) {
    if(!session?.user||!supabase){setNotice('Sign in to save quest progress to your Raider account.');return}
    const previous=questRowsRef.current.find(row=>row.quest_id===quest.id)||null
    const completed=!Boolean(previous?.completed)
    const next={
      user_id:session.user.id,quest_id:quest.id,completed,
      completed_at:completed?new Date().toISOString():null,
      completed_objectives:completed?objectiveTreeTaskIds(quest.details?.objectiveTree):[],
      updated_at:new Date().toISOString()
    }
    await persistQuestRow(quest,next)
  }

  async function toggleQuestObjective(quest,objectiveId) {
    if(!session?.user||!supabase){setNotice('Sign in to save quest progress to your Raider account.');return}
    const previous=questRowsRef.current.find(row=>row.quest_id===quest.id)||null
    const checkedIds=new Set(previous?.completed_objectives||[])
    if(checkedIds.has(objectiveId))checkedIds.delete(objectiveId);else checkedIds.add(objectiveId)
    const completed=objectiveTreeIsComplete(quest.details?.objectiveTree,checkedIds)
    const next={
      user_id:session.user.id,quest_id:quest.id,completed,
      completed_at:completed?new Date().toISOString():null,
      completed_objectives:[...checkedIds],
      updated_at:new Date().toISOString()
    }
    await persistQuestRow(quest,next)
  }

  function activateBlueprint(name) {
    setBlueprintFlipCounts(current=>({...current,[name]:(current[name]||0)+1}))
    toggleBlueprint(name)
  }

  async function refreshWorkspace() {
    if(!session?.user||!supabase)return
    setWorkspaceLoading(true);setNotice('')
    try{
      await refresh(session.user)
      setBlueprintSaveStatus('Account data refreshed')
      setNotice('Your profile, blueprints, listings, trades, messages, reviews and reputation have been refreshed.')
    }catch(error){setNotice(errText(error))}
    finally{setWorkspaceLoading(false)}
  }

  async function setVisibleBlueprintsLearned(shouldLearn) {
    if(!session?.user||!supabase){setNotice('Sign in to save blueprint progress to your ExchangeVault account.');return}
    if(!visibleBlueprints.length){setNotice('There are no visible blueprints to update.');return}
    const previous=blueprintRowsRef.current
    const timestamp=new Date().toISOString()
    const rows=visibleBlueprints.map(item=>({
      user_id:session.user.id,
      blueprint_name:item.name,
      learned:shouldLearn,
      updated_at:timestamp
    }))
    const nextMap=new Map(blueprintRowsRef.current.map(row=>[row.blueprint_name,row]))
    rows.forEach(row=>nextMap.set(row.blueprint_name,row))
    const optimisticRows=[...nextMap.values()]
    blueprintRowsRef.current=optimisticRows
    setBlueprints(optimisticRows)
    setBusy(true);setNotice('');setBlueprintSaveStatus('Saving visible entries…')
    try{
      const {error}=await supabase.from('blueprint_progress').upsert(rows,{onConflict:'user_id,blueprint_name'})
      if(error)throw error
      setBlueprintView('all')
      setBlueprintHideLearned(false)
      setBlueprintSaveStatus('All changes saved')
      setNotice(rows.length+' visible blueprints '+(shouldLearn?'marked learned':'unmarked')+' and saved to your Raider account.')
    }catch(error){
      blueprintRowsRef.current=previous
      setBlueprints(previous)
      setBlueprintSaveStatus('Save failed')
      setNotice(error?.message||'Could not save visible blueprint changes.')
    }finally{setBusy(false)}
  }

  function exportBlueprintProgress() {
    const payload={
      app:'ARC Raiders ExchangeVault',
      version:2,
      learned:BLUEPRINTS.filter(item=>learned.has(item.name)).map(item=>item.name),
      exportedAt:new Date().toISOString()
    }
    const url=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}))
    const link=document.createElement('a')
    link.href=url
    link.download='arc-raiders-exchangevault-blueprints.json'
    link.click()
    URL.revokeObjectURL(url)
    setNotice('Blueprint progress exported.')
  }

  async function importBlueprintProgress(event) {
    const file=event.target.files?.[0]
    if(!file)return
    if(!session?.user||!supabase){setNotice('Sign in before importing progress so it can be saved to your ExchangeVault account.');event.target.value='';return}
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
      blueprintRowsRef.current=rows
      setBlueprints(rows)
      setBlueprintView('all')
      setBlueprintHideLearned(false)
      setBlueprintSaveStatus('Imported and saved')
      setNotice('Imported '+names.size+' learned blueprints and saved the restored collection to your ExchangeVault account.')
    }catch(error){
      setNotice(error?.message||'Could not import this blueprint progress file.')
    }finally{
      setBlueprintImportBusy(false)
      event.target.value=''
    }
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
  if(sessionLoading) return <div className="auth-page"><section className="auth-card"><Brand/><p className="eyebrow">RESTORING YOUR ACCOUNT</p><h1>Opening ExchangeVault…</h1><p>Your blueprints, workbench upgrades, quest log, listings, trades and messages are loading.</p></section></div>
  if(!session) return <div className="auth-page"><form className="auth-card" onSubmit={signInOrUp}><Brand/><p className="eyebrow">COMMUNITY NETWORK</p><h1>{authMode==='signin'?'Welcome back to ExchangeVault, Raider.':'Create your ExchangeVault account.'}</h1><p>Public sign-up is open to every Raider — no invite or manual approval is required. Create an account to save blueprints, quests, workbench upgrades and community activity across devices.</p>{authMode==='signup'&&<label>Player name<input required minLength="3" maxLength="24" value={auth.username} onChange={e=>setAuth({...auth,username:e.target.value})}/></label>}<label>Email<input type="email" required value={auth.email} onChange={e=>setAuth({...auth,email:e.target.value})}/></label><label>Password<input type="password" required minLength="8" value={auth.password} onChange={e=>setAuth({...auth,password:e.target.value})}/></label><button className="primary full" disabled={busy}>{authMode==='signin'?'Sign in':'Create account'}</button><button type="button" className="text-button full" onClick={()=>setAuthMode(authMode==='signin'?'signup':'signin')}>{authMode==='signin'?'Need an account? Sign up':'Already registered? Sign in'}</button><p className="fine">ARC Raiders ExchangeVault is an independent community project and is not affiliated with Embark Studios.</p></form>{notice&&<div className="toast">{notice}</div>}<div className="site-presence-footer auth-presence-footer" aria-live="polite"><span className="site-presence-indicator"/><strong>{liveVisitorCount}</strong><span>Raiders viewing ExchangeVault now</span><small>Anonymous live count</small></div></div>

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
  return <div className={'app'+(theme.matrixEnabled?' matrix-active':'')} data-palette={theme.palette} style={{...themeStyle,...appBackgroundStyle}}>
    <MatrixRain settings={theme}/>
    <aside className="sidebar"><Brand/><nav className="sidebar-nav" aria-label="Main navigation"><div className="nav-caption">COMMAND</div>{NAV.filter(x=>(x!=='Moderation'||profile?.role==='admin')&&(x!=='Live Feed'||isExchangeVaultOwner)).map((x,i)=><button key={x} className={tab===x?'nav-item selected':'nav-item'} onClick={()=>setTab(x)}><span>{NAV_ICONS[x]}</span>{x==='ExchangeVault'?'ARC Raiders ExchangeVault':x}</button>)}</nav><div className="side-profile"><div className="avatar">{(profile?.username||'R').slice(0,1).toUpperCase()}</div><div><b>{profile?.username||'Raider'}</b><small>{profile?.role==='admin'?'Administrator':'Community member'}</small></div><button title="Sign out" onClick={signOut}>↪</button></div></aside>
    <main className="content"><header className="topbar"><div><p className="eyebrow">ARC RAIDERS COMMUNITY NETWORK</p><h2>{tab}</h2></div><div className="topbar-actions"><button type="button" className="secondary small" onClick={refreshWorkspace} disabled={workspaceLoading}>{workspaceLoading?'Refreshing…':'↻ Refresh data'}</button><div className="user-chip"><span className="online"/> {profile?.username||session.user.email}</div></div></header>
      {notice&&<div className="notice" role="status">{notice}<button onClick={()=>setNotice('')}>×</button></div>}
      {tab==='Overview'&&<><section className="hero"><div><p className="eyebrow">WELCOME BACK, RAIDER</p><h1>Stay ready.<br/><em>Know your loot.</em></h1><p>Your hub for blueprint progress, community giveaways and squad coordination.</p><button className="primary" onClick={()=>setTab('Blueprints')}>Continue tracking →</button></div><div className="hero-symbol">AV<span>EXCHANGEVAULT</span></div></section><div className="stats"><Stat label="Blueprints learned" value={learnedCount+' / '+BLUEPRINTS.length} detail={progress+'% collection progress'}/><Stat label="Open listings" value={listings.filter(x=>x.status==='open').length} detail="Community posts"/><Stat label="Active trades" value={activeTrades.length} detail="Requests and accepted trades"/><Stat label="Your reviews" value={reviews.filter(x=>x.reviewee_id===session.user.id).length} detail="Community feedback"/></div><div className="section-heading"><div><p className="eyebrow">QUICK ACCESS</p><h3>Choose your next move</h3></div></div><div className="quick-grid"><Quick title="Blueprint tracker" desc="Mark learned recipes and follow your collection." onClick={()=>setTab('Blueprints')}/><Quick title="Browse ExchangeVault" desc="Explore giveaways, fan items and squad posts." onClick={()=>setTab('ExchangeVault')}/><Quick title="Trade desk" desc="Manage requests, listing locks and completions." onClick={()=>setTab('My Trades')}/></div></>}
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
            <p>Search and track all {BLUEPRINTS.length} ARC Raiders blueprint entries. Your progress saves automatically to your ARC Raiders ExchangeVault account. Export a backup to move it to another account or device.</p>
            <div className="bp-actions">
              <button type="button" className="primary small" onClick={exportBlueprintProgress}>⇩ Save progress (.json)</button>
              <button type="button" className="secondary small" onClick={()=>document.getElementById('bp-import-file')?.click()} disabled={blueprintImportBusy}>{blueprintImportBusy?'Importing…':'⇧ Load progress (.json)'}</button>
              <input id="bp-import-file" type="file" accept="application/json" hidden onChange={importBlueprintProgress}/>
            </div>
          </section>

          <section className="bp-stats">
            <div className="bp-stat-line"><span className="eyebrow">COLLECTION PROGRESS</span><span className="bp-percent">{progress}%</span></div>
            <div className="bp-stat-line"><strong>{learnedCount} / {BLUEPRINTS.length}</strong><span className="bp-stat-label">LEARNED</span></div>
            <div className="bp-progress-track"><i style={{width:progress+'%'}}/></div>
            <div className="bp-stat-line"><span>{missingCount} remaining</span><span className="bp-save-status">● {session?.user?blueprintSaveStatus:'Sign in to cloud save'}</span></div>
          </section>
        </div>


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
            return <button type="button" key={item.name} className={'bp-card'+(done?' done':'')+((blueprintFlipCounts[item.name]||0)>0?((blueprintFlipCounts[item.name]%2)?' flip-one':' flip-two'):'')} onClick={()=>activateBlueprint(item.name)} aria-pressed={done} aria-label={(done?'Unmark ':'Mark ')+item.name+(done?' as missing':' as learned')} disabled={savingBlueprints.has(item.name)}>
              <BlueprintArtwork blueprint={item}/>
              <span className="bp-card-info"><strong className="bp-card-name">{item.name}</strong><small>{item.category.toUpperCase()} · ENTRY {String(BLUEPRINT_ENTRY_NUMBERS.get(item.name)).padStart(2,'0')}</small></span>
              <span className="bp-check" aria-hidden="true">{savingBlueprints.has(item.name)?'…':done?'✓':''}</span>
            </button>
          })}
          {!visibleBlueprints.length&&<div className="bp-empty">No blueprints match this filter.</div>}
        </section>

        <footer className="bp-foot">Unofficial fan-made tracker. Not affiliated with Embark Studios. Blueprint names are a community reference list; verify against the current game version.<br/><a href="https://arcraiders.wiki/wiki/Category:Blueprints" target="_blank" rel="noreferrer">Community blueprint reference</a> · Progress is saved to your ARC Raiders ExchangeVault account. Game artwork: ARC Raiders Wiki and matched blueprint artwork. Unofficial fan project.</footer>
      </section>
    </>}

      {tab==='Workbenches'&&<>
        <PageIntro title="Workshop upgrades" kicker="SPERANZA WORKSHOP" desc="Track every material needed to upgrade your stations. Mark a level complete when you have finished it; check off materials as you collect them. Progress saves to your Raider account."/>
        <div className="progress-panel"><span>Completed station levels</span><b>{completedWorkbenchLevels} / {totalWorkbenchLevels}</b><div className="bp-progress-track"><i style={{width:Math.round(completedWorkbenchLevels/totalWorkbenchLevels*100)+'%'}}/></div><small>{WORKBENCHES.length} stations · Basic Workbench is level 1 · Gunsmith and Research Station cap at level 4 · Gear, Medical, Explosives, Utility and Refiner cap at level 3</small></div>
        <div className="workbench-grid">
          {WORKBENCHES.map(station=>{
            const saved=workbenchProgress.find(row=>row.station_key===station.key)||{completed_levels:[],checked_materials:{}}
            const completed=Array.isArray(saved.completed_levels)?saved.completed_levels:[]
            const checked=saved.checked_materials&&typeof saved.checked_materials==='object'?saved.checked_materials:{}
            const opened=workbenchOpen===station.key,flips=workbenchFlipCounts[station.key]||0
            return <article className={'workbench-card'+(opened?' expanded':'')} key={station.key}>
              <button type="button" className={'workbench-head'+(flips?(flips%2?' flip-one':' flip-two'):'')} onClick={()=>{setWorkbenchOpen(opened?'':station.key);setWorkbenchFlipCounts(current=>({...current,[station.key]:(current[station.key]||0)+1}))}} aria-expanded={opened}>
                <span className="workbench-image"><img src={station.image} alt={station.name+' ARC Raiders station'} loading="lazy" onError={e=>{e.currentTarget.style.display='none';e.currentTarget.parentElement.classList.add('image-fallback')}}/></span>
                <span className="workbench-title"><small>{station.category.toUpperCase()} · MAX LEVEL {station.maxLevel}</small><strong>{station.name}</strong><em>{station.description}</em><span className="workbench-level-summary">{completed.length} / {station.maxLevel} levels completed</span></span>
                <span className="workbench-chevron">{opened?'−':'＋'}</span>
              </button>
              {opened&&<div className="workbench-levels">
                {station.levels.map(level=>{
                  const levelDone=completed.includes(level.level)
                  return <section className={'workbench-level'+(levelDone?' completed':'')} key={level.level}>
                    <header><div><b>LEVEL {level.level}</b><small>{levelDone?'COMPLETED':'UPGRADE REQUIREMENTS'}</small></div><button type="button" className={levelDone?'secondary small':'primary small'} disabled={savingWorkbenchKeys.has(station.key)} onClick={()=>saveWorkbenchProgress(station.key,{completed_levels:levelDone?completed.filter(value=>value!==level.level):[...completed,level.level]})}>{levelDone?'Undo completion':'Mark complete'}</button></header>
                    {level.note&&<p className="workbench-note">{level.note}</p>}
                    {level.materials.length>0?<div className="material-list">{level.materials.map(([material,quantity])=>{
                      const materialKey=level.level+':'+material,isChecked=Boolean(checked[materialKey])
                      return <label className={'material-row'+(isChecked?' checked':'')} key={materialKey}><input type="checkbox" checked={isChecked} disabled={savingWorkbenchKeys.has(station.key)} onChange={e=>saveWorkbenchProgress(station.key,{checked_materials:{...checked,[materialKey]:e.target.checked}})}/><span>{material}</span><b>× {quantity}</b></label>
                    })}</div>:<p className="workbench-note">No material checklist for this unlock. Mark the station level complete after the intro round.</p>}
                  </section>
                })}
                <div className="workbench-source"><a href="https://arcraiders.wiki/wiki/Workshop" target="_blank" rel="noreferrer">Station reference ↗</a><span>{savingWorkbenchKeys.has(station.key)?'Saving…':'Account save enabled'}</span></div>
              </div>}
            </article>
          })}
        </div>
        <p className="tiny workbench-disclaimer">Upgrade material lists are a community reference and may change with game updates. Confirm quantities in-game before spending rare materials.</p>
      </>}


      {tab==='Questline'&&<>
        <PageIntro title="Full questline" kicker="RAIDER CAMPAIGN LOG" desc="Track the main ARC Raiders quest progression from the opening missions to the end of the current quest tree. Prerequisites and map notes are shown on each entry; completion is saved to your account."/>
        <div className="quest-progress panel"><div><small>QUESTS COMPLETED</small><strong>{completedQuestCount} / {QUESTS.length}</strong></div><div className="quest-progress-bar"><i style={{width:Math.round(completedQuestCount/QUESTS.length*100)+'%'}}/></div><span>{Math.round(completedQuestCount/QUESTS.length*100)}% campaign log complete · {QUESTS.filter(q=>q.hidden).length} special quests included</span></div>
        <div className="quest-toolbar"><input type="search" value={questSearch} onChange={e=>setQuestSearch(e.target.value)} placeholder="Search quests, traders or maps…"/><select value={questTrader} onChange={e=>setQuestTrader(e.target.value)}>{questTraders.map(name=><option key={name}>{name}</option>)}</select><label><input type="checkbox" checked={showHiddenQuests} onChange={e=>setShowHiddenQuests(e.target.checked)}/> Include special quests</label></div>
        <div className="quest-list">{filteredQuests.map(quest=>{
          const done=completedQuestIds.has(quest.id)
          const saved=questProgress.find(row=>row.quest_id===quest.id)
          const checkedIds=new Set(saved?.completed_objectives||[])
          const expanded=Boolean(expandedQuestIds[quest.id])
          const objectiveIds=objectiveTreeTaskIds(quest.details?.objectiveTree)
          const checkedCount=objectiveIds.filter(id=>checkedIds.has(id)).length
          return <article className={'quest-card'+(done?' completed':'')+(quest.hidden?' hidden-quest':'')} key={quest.id}>
            <label className="quest-check"><input type="checkbox" checked={done} disabled={savingQuestIds.has(quest.id)} onChange={()=>toggleQuest(quest)}/><span>{done?'✓':''}</span></label>
            <div className="quest-info">
              <div className="quest-kicker"><span>{quest.hidden?'SPECIAL QUEST':'QUEST '+String(quest.order).padStart(3,'0')}</span><span>{quest.step?'PROGRESSION '+quest.step:'SECRET'}</span></div>
              <h3>{quest.name}</h3><p>{quest.trader} · {quest.map}</p>
              {quest.prerequisites?.length>0&&<small>Unlocks after: {quest.prerequisites.join(' · ')}</small>}
              {quest.unlockNote&&<small>{quest.unlockNote}</small>}
              <div className="quest-detail-toolbar"><span>{checkedCount}/{objectiveIds.length} objective steps checked</span><button type="button" className="secondary small" onClick={()=>setExpandedQuestIds(old=>({...old,[quest.id]:!old[quest.id]}))}>{expanded?'Hide full instructions':'Show full instructions'}</button></div>
              {expanded&&<div className="quest-detail-panel">
                {quest.details?.objectiveTree?<div className="quest-objective-tree"><QuestObjectiveNode node={quest.details.objectiveTree} checkedIds={checkedIds} onToggle={id=>toggleQuestObjective(quest,id)} disabled={savingQuestIds.has(quest.id)}/></div>:<p className="quest-detail-missing">Detailed objective instructions are not available in the current source snapshot.</p>}
                <div className="quest-requirements-grid">
                  <section><h4>HAND-IN ITEMS</h4>{quest.details?.requiredItems?.length?<ul>{quest.details.requiredItems.map(item=><li key={item.itemId}>{item.name} <b>× {item.qty}</b></li>)}</ul>:<p>No separate hand-in items are listed in this source snapshot.</p>}</section>
                  <section><h4>QUEST REWARDS</h4>{quest.details?.rewards?.length?<ul>{quest.details.rewards.map(item=><li key={item.itemId}>{item.name} <b>× {item.qty}</b></li>)}</ul>:<p>Reward data not listed.</p>}{quest.details?.xp>0&&<p className="quest-xp">XP reward: <b>{quest.details.xp.toLocaleString()}</b></p>}</section>
                </div>
                <p className="quest-source-note">Objective dataset snapshot {QUEST_DETAILS_SNAPSHOT} · game patch {QUEST_DETAILS_PATCH}. Later patches may change steps; verify updates in-game.</p>
              </div>}
            </div>
            <span className="quest-status">{done?'DONE':savingQuestIds.has(quest.id)?'SAVING':'OPEN'}</span>
          </article>
        })}{!filteredQuests.length&&<Empty text="No quests match those filters."/>}</div>
        <p className="tiny">Quest unlocks can be affected by new patches and alternate quest branches. The checklist is flexible: you can mark any entry complete manually. Quest count and trader assignments: <a href="https://ggforums.com/trackers/arc-raiders/quests" target="_blank" rel="noreferrer">current quest tracker ↗</a>. Detailed objectives, hand-in items and rewards: <a href="https://github.com/djuvinall/arc-raiders-data" target="_blank" rel="noreferrer">arc-raiders-data dataset ↗</a> (CC BY-SA 4.0; snapshot 2026-11-15 / game patch 2.4.1). Later patches may change objectives; verify updates in-game.</p>
      </>}


      {tab==='Live Feed'&&isExchangeVaultOwner&&<>
        <PageIntro title="Live visitor feed" kicker="OWNER-ONLY PRESENCE" desc="Private visitor view for the configured ExchangeVault owner. Only the owner email can open this page; other players see only the anonymous live count in the footer."/>
        <div className="live-summary panel"><div className="live-pulse"><span/><b>{liveVisitorRows.length}</b><small>ACTIVE SIGNED-IN RAIDERS</small></div><div><h3>Current authenticated visitors</h3><p>Visitors with an active account heartbeat in the last 90 seconds.</p><small>Private owner view · updates every 15 seconds · email addresses are never shown</small></div></div>
        <div className="visitor-feed">{liveVisitorRows.map(visitor=><article className="visitor-row" key={visitor.session_id}><span className="visitor-avatar">{visitor.username.slice(0,1).toUpperCase()}</span><div><b>{visitor.username}</b><small>Signed-in Raider · last seen {dateText(visitor.last_seen)}</small></div><span className="visitor-online"><i/> ONLINE</span></article>)}{!liveVisitorRows.length&&<Empty text="No signed-in visitors are active right now. Open the site in another browser or ask a Raider to sign in."/>}</div>
        <p className="tiny">Presence is temporary. Entries expire after 90 seconds without a heartbeat and are not kept as a browsing history.</p>
      </>}
      
{tab==='ExchangeVault'&&<><PageIntro title="ARC Raiders ExchangeVault" kicker="COMMUNITY BOARD" desc="Browse community posts and coordinate with other Raiders."/><div className="exchange-layout"><div><div className="toolbar"><input placeholder="Search listings…" value={search} onChange={e=>setSearch(e.target.value)}/><select value={filter} onChange={e=>setFilter(e.target.value)}>{['All','In-game','Real-world','Squad'].map(x=><option key={x}>{x}</option>)}</select></div><div className="listing-grid">{openListings.map(x=><article className="listing-card" key={x.id}><div className="listing-meta">{x.category} · {x.listing_type}<small>{dateText(x.created_at)}</small></div><h3>{x.title}</h3>{x.item_name&&<b>{x.item_name}</b>}<p>{x.description}</p>{x.trade_notes&&<p className="muted">{x.trade_notes}</p>}<div className="listing-footer"><span>by {x.profiles?.username||'Raider'}</span>{x.user_id!==session.user.id&&<button className="primary small" onClick={()=>requestTrade(x.id)}>Contact owner</button>}</div></article>)}{!openListings.length&&<Empty text="No matching community listings yet."/>}</div></div><form className="panel post-form" onSubmit={publishListing}><p className="eyebrow">CREATE A POST</p><h3>Post to ExchangeVault</h3><label>Title<input required maxLength="100" value={draft.title} onChange={e=>setDraft({...draft,title:e.target.value})}/></label><div className="two"><label>Category<select value={draft.category} onChange={e=>setDraft({...draft,category:e.target.value})}><option>Real-world</option><option>In-game</option><option>Squad</option></select></label><label>Type<select value={draft.listing_type} onChange={e=>setDraft({...draft,listing_type:e.target.value})}><option>Offering</option><option>Looking for</option><option>Looking for players</option></select></label></div><label>Item / subject<input maxLength="80" value={draft.item_name} onChange={e=>setDraft({...draft,item_name:e.target.value})}/></label><label>Description<textarea required minLength="10" maxLength="1500" rows="4" value={draft.description} onChange={e=>setDraft({...draft,description:e.target.value})}/></label><label>Notes (optional)<textarea rows="2" maxLength="700" value={draft.trade_notes} onChange={e=>setDraft({...draft,trade_notes:e.target.value})}/></label><p className="tiny">In-game posts are only for free giveaways and co-op. Never offer or request anything of value for in-game items or accounts. Real-world posts are for legitimate fan items only; no payments or escrow are processed here.</p><button className="primary full" disabled={busy}>Publish listing</button></form></div></>}
      {tab==='My Trades'&&<><PageIntro title="Your trades" kicker="TRADE DESK" desc="Accepting a request locks its listing until completion or cancellation."/><div className="trade-list">{trades.map(t=><div className="trade-card" key={t.id}><div><b>{t.listings?.title||'Community trade'}</b><p>{t.owner_id===session.user.id?'Incoming request':'Outgoing request'} · {dateText(t.created_at)}</p></div><span className={'status '+t.status}>{t.status}</span><div className="actions">{t.status==='pending'&&t.owner_id===session.user.id&&<><button className="primary small" onClick={()=>tradeAction(t.id,'accepted')}>Accept & lock</button><button className="secondary small" onClick={()=>tradeAction(t.id,'declined')}>Decline</button></>}{t.status==='pending'&&t.requester_id===session.user.id&&<button className="secondary small" onClick={()=>tradeAction(t.id,'cancelled')}>Cancel</button>}{t.status==='accepted'&&<><button className="secondary small" onClick={()=>{setSelectedTrade(t.id);setTab('Messages')}}>Message</button><button className="primary small" onClick={()=>tradeAction(t.id,'completed')}>Mark completed</button><button className="secondary small" onClick={()=>tradeAction(t.id,'cancelled')}>Cancel</button></>}</div></div>)}{!trades.length&&<Empty text="No trade requests yet. Browse the exchange to get started."/>}</div></>}
      {tab==='Messages'&&<><PageIntro title="Trade messages" kicker="PRIVATE CHAT" desc="Conversations are limited to the two participants of each trade."/><div className="messages-layout"><div className="thread-list">{activeTrades.map(t=><button className={currentTrade?.id===t.id?'thread active':'thread'} key={t.id} onClick={()=>setSelectedTrade(t.id)}><b>{t.listings?.title||'Community trade'}</b><small>{t.status} · {t.id.slice(0,8)}</small></button>)}{!activeTrades.length&&<p className="muted">No active trade conversations.</p>}</div><div className="panel chat">{currentTrade?<><div className="chat-head"><b>{currentTrade.listings?.title||'Trade conversation'}</b><small>{currentTrade.status}</small></div><div className="chat-body">{messages.filter(m=>m.trade_id===currentTrade.id).map(m=><div className={m.sender_id===session.user.id?'bubble mine':'bubble'} key={m.id}><small>{m.profiles?.username||'Raider'} · {dateText(m.created_at)}</small><p>{m.body}</p></div>)}</div><form className="chat-send" onSubmit={sendMessage}><input placeholder="Write a message…" value={messageDraft} onChange={e=>setMessageDraft(e.target.value)}/><button className="primary" disabled={busy||!messageDraft.trim()}>Send</button></form></>:<Empty text="Choose an active trade to open its conversation."/>}</div></div></>}
      {tab==='Reputation'&&<><PageIntro title="Reputation & reviews" kicker="COMMUNITY TRUST" desc="Build trust through completed trades and one-time community endorsements. New accounts start at zero; reputation is earned, never purchased."/><div className="panel review-form"><h3>Find a Raider · give reputation +1</h3><form className="rep-search" onSubmit={searchRaider}><input placeholder="Search player name…" value={repSearch} onChange={e=>setRepSearch(e.target.value)}/><button className="primary">Search</button></form><div className="rep-results">{repMatches.map(p=>{const score=repVotes.filter(v=>v.receiver_id===p.id).length;const already=repVotes.some(v=>v.giver_id===session.user.id&&v.receiver_id===p.id);return <div className="rep-user" key={p.id}><div className="avatar">{p.username.slice(0,1).toUpperCase()}</div><div className="rep-user-info"><b>{p.username}</b><small>{score} reputation · {p.bio||'No bio yet'}</small></div><button className={already?'secondary small':'primary small'} disabled={already||p.id===session.user.id||busy} onClick={()=>giveRep(p.id)}>{p.id===session.user.id?'You':already?'Already +1':'Give +1'}</button></div>})}{repSearch.trim().length>=2&&!repMatches.length&&<Empty text="No Raiders found."/>}</div><p className="tiny">Each account can endorse another Raider once. Self-votes and repeat votes are blocked by the database. Signup never grants reputation.</p></div><form className="panel review-form" onSubmit={sendReview}><h3>Leave a trade review</h3><label>Completed trade<select required value={reviewDraft.trade_id} onChange={e=>setReviewDraft({...reviewDraft,trade_id:e.target.value})}><option value="">Choose a completed trade</option>{trades.filter(t=>t.status==='completed').map(t=><option key={t.id} value={t.id}>{t.listings?.title||'Trade'} · {t.id.slice(0,8)}</option>)}</select></label><label>Rating<select value={reviewDraft.rating} onChange={e=>setReviewDraft({...reviewDraft,rating:e.target.value})}><option value="5">5 — Excellent</option><option value="4">4 — Good</option><option value="3">3 — Okay</option><option value="2">2 — Poor</option><option value="1">1 — Bad</option></select></label><label>Comment<textarea rows="3" maxLength="1000" value={reviewDraft.comment} onChange={e=>setReviewDraft({...reviewDraft,comment:e.target.value})}/></label><button className="primary">Submit review</button></form><div className="review-list">{reviews.map(r=><article className="review-card" key={r.id}><b>{r.reviewer?.username||'Raider'} <small>reviewed {r.reviewee?.username||'Raider'}</small></b><div className="stars">{'★'.repeat(r.rating)}{'☆'.repeat(5-r.rating)}</div><p>{r.comment||'No written comment.'}</p></article>)}</div></>}
      {tab==='Moderation'&&<><PageIntro title="Moderation queue" kicker="ADMIN TOOLS" desc="Review community reports and remove listings that break the rules."/>{profile?.role==='admin'?<><div className="panel"><h3>Reports</h3>{reports.map(r=><div className="report-row" key={r.id}><div><b>{r.reason}</b><p>{r.details}</p><small>{r.profiles?.username} · {dateText(r.created_at)}</small></div><span className="status">{r.status}</span><button className="secondary small" onClick={()=>perform(async()=>{const {error}=await supabase.from('reports').update({status:'reviewed'}).eq('id',r.id);if(error)throw error})}>Mark reviewed</button></div>)}{!reports.length&&<Empty text="No reports at the moment."/>}</div><div className="panel"><h3>Open listings</h3>{listings.filter(x=>x.status==='open').map(x=><div className="report-row" key={x.id}><div><b>{x.title}</b><p>{x.description}</p></div><button className="danger small" onClick={()=>perform(async()=>{const {error}=await supabase.from('listings').update({status:'removed'}).eq('id',x.id);if(error)throw error})}>Remove</button></div>)}</div></>:<Empty text="Administrator access required."/>}</>}
      {tab==='Settings'&&<>
      <PageIntro title="Raider Workbench" kicker="CUSTOMIZE YOUR TRACKER" desc="Make the whole ARC Raiders ExchangeVault yours. Themes, fonts, backgrounds, card layout and interface colors are saved on this device."/>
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
          <label className="theme-check-setting"><input type="checkbox" checked={Boolean(theme.matrixEnabled)} onChange={e=>saveTheme({...theme,matrixEnabled:e.target.checked})}/> Enable optional Matrix rain background</label>
          <label>Matrix animation speed · {theme.matrixSpeed||4}<input type="range" min="1" max="10" value={theme.matrixSpeed||4} onChange={e=>saveTheme({...theme,matrixSpeed:Number(e.target.value)})}/></label>
          <label>Matrix symbols<select value={theme.matrixGlyphSet||'matrix'} onChange={e=>saveTheme({...theme,matrixGlyphSet:e.target.value})}><option value="matrix">Katakana + numbers</option><option value="numbers">Numbers only</option><option value="symbols">Symbols</option><option value="emoji">Emoji</option></select></label>
          <label>Emoji set (used when Emoji is selected)<input maxLength="48" value={theme.matrixEmoji||'⚔️🔧🛠️🛰️🧪🧬💊⚡🔋'} onChange={e=>saveTheme({...theme,matrixEmoji:e.target.value})}/></label>
          <label>Matrix opacity · {Math.round((theme.matrixOpacity||.22)*100)}%<input type="range" min="4" max="70" value={Math.round((theme.matrixOpacity||.22)*100)} onChange={e=>saveTheme({...theme,matrixOpacity:Number(e.target.value)/100})}/></label>
          <label>Matrix density<select value={theme.matrixDensity||1} onChange={e=>saveTheme({...theme,matrixDensity:Number(e.target.value)})}><option value="0.5">Sparse</option><option value="1">Normal</option><option value="1.4">Dense</option></select></label>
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
        <p className="tiny">Theme, Matrix animation and custom background are saved locally in this browser. Blueprint, workbench and quest progress are saved separately to your ARC Raiders ExchangeVault account in Supabase.</p>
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
      <PageIntro title="Credits" kicker="COMMUNITY CONTRIBUTORS" desc="Recognition for the contributors credited to this ARC Raiders ExchangeVault project."/>
      <div className="credits-grid">
        <article className="credits-card"><div className="credits-mark">JC</div><div><b>jwt-cxtxms</b><small>Project credits</small><a href="https://github.com/jwt-cxtxms" target="_blank" rel="noreferrer">View GitHub profile ↗</a></div></article>
        <article className="credits-card"><div className="credits-mark">JW</div><div><b>jimmywangtang</b><small>Project credits</small><a href="https://github.com/jimmywangtang" target="_blank" rel="noreferrer">View GitHub profile ↗</a></div></article>
      </div>
    </>}
    <section className="discord-banner">
        <div><p className="eyebrow">NEED A HAND, RAIDER?</p><b>Find guides, ask questions and squad up.</b><small>Join the ARC Raiders ExchangeVault Discord community for game help, updates and community discussion.</small></div>
        <a className="primary" href="https://discord.gg/cnEuFMJDqW" target="_blank" rel="noreferrer">Join Discord ↗</a>
      </section>
      <footer>ARC Raiders ExchangeVault is an independent community project and is not affiliated with Embark Studios. In-game listings are for free giveaways and co-op coordination only.</footer>
      <div className="site-presence-footer" aria-live="polite"><span className="site-presence-indicator"/><strong>{liveVisitorCount}</strong><span>Raiders viewing ExchangeVault now</span><small>Anonymous live count · no visitor history</small>{isExchangeVaultOwner&&<button type="button" className="secondary small" onClick={()=>setTab('Live Feed')}>Open owner live feed</button>}</div>
    </main>
  </div>
}

function objectiveTreeIsComplete(node,checkedIds) {
  if(!node)return true
  if(node.type==='task')return Boolean(node.optional||checkedIds.has(node.id))
  const children=node.children||[]
  if(!children.length)return true
  if(node.mode==='any')return children.some(child=>objectiveTreeIsComplete(child,checkedIds))
  return children.every(child=>objectiveTreeIsComplete(child,checkedIds))
}
function objectiveTreeTaskIds(node) {
  if(!node)return []
  if(node.type==='task')return [node.id]
  return (node.children||[]).flatMap(objectiveTreeTaskIds)
}
function QuestObjectiveNode({node,checkedIds,onToggle,disabled}) {
  if(!node)return null
  if(node.type==='task')return <label className={'quest-objective-task'+(checkedIds.has(node.id)?' checked':'')+(node.optional?' optional':'')}>
    <input type="checkbox" checked={checkedIds.has(node.id)} disabled={disabled} onChange={()=>onToggle(node.id)}/>
    <span className="quest-objective-box">{checkedIds.has(node.id)?'✓':''}</span>
    <span className="quest-objective-copy"><b>{node.text}</b>
      {node.optional&&<small>OPTIONAL</small>}
      {!!node.maps?.length&&<small>MAP: {node.maps.join(', ')}</small>}
      {!!node.itemNames?.length&&<small>ITEMS: {node.itemNames.join(', ')}</small>}
    </span>
  </label>
  const children=node.children||[]
  const label=node.label||(node.mode==='any'?'Complete any one of these steps':node.mode==='all'?'Complete every required branch':node.mode==='sequence'?'Complete these steps in order':'Complete these steps')
  return <div className={'quest-objective-group mode-'+node.mode}>
    <div className="quest-objective-group-label">{label}</div>
    <div className="quest-objective-children">{children.map(child=><QuestObjectiveNode key={child.id} node={child} checkedIds={checkedIds} onToggle={onToggle} disabled={disabled}/>)}</div>
  </div>
}

function Brand(){return <div className="brand"><b>AV</b><span>ARC RAIDERS<br/><small>EXCHANGEVAULT</small></span></div>}
function Setup(){return <div className="auth-page"><section className="auth-card"><Brand/><p className="eyebrow">SUPABASE CONNECTION REQUIRED</p><h1>Your website is running. One public database key is missing.</h1><p>The frontend is deployed and the Supabase project URL is already configured. The app needs your project's public browser key before it can enable registration and shared data.</p><ol><li>Open <a href="https://supabase.com/dashboard/project/kjqglhwrxndcrkpyjrek/settings/api-keys" target="_blank" rel="noreferrer">Supabase → Project Settings → API Keys</a>.</li><li>Copy the <b>Publishable key</b> beginning with <code>sb_publishable_</code>. Never use the Secret key.</li><li>In <a href="https://vercel.com/dry17/arc-raiders-blueprint-tracker-raider-exchange/settings/environment-variables" target="_blank" rel="noreferrer">Vercel → Settings → Environment Variables</a>, set <code>VITE_SUPABASE_PUBLISHABLE_KEY</code> to that value. The app also accepts <code>VITE_SUPABASE_ANON_KEY</code> for legacy anon keys.</li><li>Select Production, save, then redeploy the latest deployment.</li></ol><p className="fine">The Supabase project URL is preconfigured. Only a public publishable/anon key belongs in the browser. Never expose the service-role or secret key.</p></section></div>}
function Stat({label,value,detail}){return <div className="stat"><small>{label}</small><strong>{value}</strong><span>{detail}</span></div>}
function PageIntro({title,kicker,desc}){return <div className="page-intro"><p className="eyebrow">{kicker}</p><h1>{title}</h1><p>{desc}</p></div>}
function Quick({title,desc,onClick}){return <button className="quick-card" onClick={onClick}><span>↗</span><b>{title}</b><small>{desc}</small></button>}
function Empty({text}){return <div className="empty">{text}</div>}
