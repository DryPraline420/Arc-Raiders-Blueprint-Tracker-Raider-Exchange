import React, { useEffect, useMemo, useState } from 'react'
import { configured, supabase } from './supabase'

const BLUEPRINTS = [
  ['Anvil','Weapons'],['Aphelion','Weapons'],['Bantam','Weapons'],['Bettina','Weapons'],['Bobcat','Weapons'],['Burletta','Weapons'],['Canto','Weapons'],['Dolabra','Weapons'],['Equalizer','Weapons'],['Hullcracker','Weapons'],['Il Toro','Weapons'],['Jupiter','Weapons'],['Osprey','Weapons'],['Rascal','Weapons'],['Stiletto','Weapons'],['Tempest','Weapons'],['Torrente','Weapons'],['Venator','Weapons'],['Vulcano','Weapons'],
  ['Angled Grip I','Weapon Mods'],['Angled Grip III','Weapon Mods'],['Compensator I','Weapon Mods'],['Compensator III','Weapon Mods'],['Extended Barrel II','Weapon Mods'],['Extended Barrel III','Weapon Mods'],['Extended Light Mag II','Weapon Mods'],['Extended Light Mag III','Weapon Mods'],['Extended Medium Mag II','Weapon Mods'],['Extended Medium Mag III','Weapon Mods'],['Extended Shotgun Mag I','Weapon Mods'],['Extended Shotgun Mag III','Weapon Mods'],['Lightweight Stock','Weapon Mods'],['Muzzle Brake II','Weapon Mods'],['Muzzle Brake III','Weapon Mods'],['Padded Stock','Weapon Mods'],['Shotgun Choke II','Weapon Mods'],['Shotgun Choke III','Weapon Mods'],['Silencer I','Weapon Mods'],['Silencer II','Weapon Mods'],['Stable Stock II','Weapon Mods'],['Stable Stock III','Weapon Mods'],['Vertical Grip II','Weapon Mods'],['Vertical Grip III','Weapon Mods'],
  ['Combat Mk. 3 (Aggressive)','Augments'],['Combat Mk. 3 (Flanking)','Augments'],['Looting Mk. 3 (Safekeeper)','Augments'],['Looting Mk. 3 (Survivor)','Augments'],['Tactical Mk. 3 (Defensive)','Augments'],['Tactical Mk. 3 (Healing)','Augments'],['Tactical Mk. 3 (Revival)','Augments'],['Tactical Mk. 3 (Smoke)','Augments'],
  ['Advanced Camera','Gear & Utility'],['Barricade Kit','Gear & Utility'],['Crash Mat','Gear & Utility'],['Grappling Hook','Gear & Utility'],['Snap Hook','Gear & Utility'],['Tether Launcher','Gear & Utility'],
  ['Banjo','Quick Use'],['Blaze Grenade','Quick Use'],['Blue Light Stick','Quick Use'],['Deadline','Quick Use'],['Defibrillator','Quick Use'],['Explosive Mine','Quick Use'],['Fireworks Box','Quick Use'],['Gas Mine','Quick Use'],['Green Light Stick','Quick Use'],['Jolt Mine','Quick Use'],['Lure Grenade','Quick Use'],['Pulse Mine','Quick Use'],['Red Light Stick','Quick Use'],['Remote Raider Flare','Quick Use'],['Seeker Grenade','Quick Use'],['Showstopper','Quick Use'],['Smoke Grenade','Quick Use'],['Surge Coil','Quick Use'],['Tagging Grenade','Quick Use'],['Trigger Nade','Quick Use'],['Vita Shot','Quick Use'],['Vita Spray','Quick Use'],['White Flag','Quick Use'],['Wolfpack','Quick Use'],['Yank Grenade','Quick Use'],['Yellow Light Stick','Quick Use']
].map(([name,category]) => ({name,category}))

const NAV = ['Overview','Blueprints','Exchange','My Trades','Messages','Reputation','Moderation','Settings']
const BLUEPRINT_IMAGES = {
  "Anvil": "https://raw.githubusercontent.com/RaidTheory/arcraiders-data/main/images/items/anvil_blueprint.png",
  "Aphelion": "https://raw.githubusercontent.com/RaidTheory/arcraiders-data/main/images/items/aphelion_blueprint.png",
  "Bettina": "https://raw.githubusercontent.com/RaidTheory/arcraiders-data/main/images/items/bettina_blueprint.png",
  "Bobcat": "https://raw.githubusercontent.com/RaidTheory/arcraiders-data/main/images/items/bobcat_blueprint.png",
  "Burletta": "https://raw.githubusercontent.com/RaidTheory/arcraiders-data/main/images/items/burletta_blueprint.png",
  "Canto": "https://raw.githubusercontent.com/RaidTheory/arcraiders-data/main/images/items/canto_blueprint.png",
  "Dolabra": "https://raw.githubusercontent.com/RaidTheory/arcraiders-data/main/images/items/dolabra_blueprint.png",
  "Equalizer": "https://raw.githubusercontent.com/RaidTheory/arcraiders-data/main/images/items/equalizer_blueprint.png",
  "Hullcracker": "https://raw.githubusercontent.com/RaidTheory/arcraiders-data/main/images/items/hullcracker_blueprint.png",
  "Il Toro": "https://raw.githubusercontent.com/RaidTheory/arcraiders-data/main/images/items/il_toro_blueprint.png",
  "Jupiter": "https://raw.githubusercontent.com/RaidTheory/arcraiders-data/main/images/items/jupiter_blueprint.png",
  "Osprey": "https://raw.githubusercontent.com/RaidTheory/arcraiders-data/main/images/items/osprey_blueprint.png",
  "Tempest": "https://raw.githubusercontent.com/RaidTheory/arcraiders-data/main/images/items/tempest_blueprint.png",
  "Torrente": "https://raw.githubusercontent.com/RaidTheory/arcraiders-data/main/images/items/torrente_blueprint.png",
  "Venator": "https://raw.githubusercontent.com/RaidTheory/arcraiders-data/main/images/items/venator_blueprint.png",
  "Vulcano": "https://raw.githubusercontent.com/RaidTheory/arcraiders-data/main/images/items/vulcano_blueprint.png",
  "Angled Grip I": "https://raw.githubusercontent.com/RaidTheory/arcraiders-data/main/images/items/angled_grip_i.png",
  "Angled Grip III": "https://raw.githubusercontent.com/RaidTheory/arcraiders-data/main/images/items/angled_grip_iii_blueprint.png",
  "Compensator I": "https://raw.githubusercontent.com/RaidTheory/arcraiders-data/main/images/items/compensator_i.png",
  "Compensator III": "https://raw.githubusercontent.com/RaidTheory/arcraiders-data/main/images/items/compensator_iii_blueprint.png",
  "Extended Light Mag II": "https://raw.githubusercontent.com/RaidTheory/arcraiders-data/main/images/items/extended_light_mag_ii_blueprint.png",
  "Extended Light Mag III": "https://raw.githubusercontent.com/RaidTheory/arcraiders-data/main/images/items/extended_light_mag_iii_blueprint.png",
  "Extended Medium Mag II": "https://raw.githubusercontent.com/RaidTheory/arcraiders-data/main/images/items/extended_medium_mag_ii_blueprint.png",
  "Extended Medium Mag III": "https://raw.githubusercontent.com/RaidTheory/arcraiders-data/main/images/items/extended_medium_mag_iii_blueprint.png",
  "Extended Shotgun Mag I": "https://raw.githubusercontent.com/RaidTheory/arcraiders-data/main/images/items/extended_shotgun_mag_i.png",
  "Extended Shotgun Mag III": "https://raw.githubusercontent.com/RaidTheory/arcraiders-data/main/images/items/extended_shotgun_mag_iii_blueprint.png",
  "Lightweight Stock": "https://raw.githubusercontent.com/RaidTheory/arcraiders-data/main/images/items/lightweight_stock_blueprint.png",
  "Muzzle Brake II": "https://raw.githubusercontent.com/RaidTheory/arcraiders-data/main/images/items/muzzle_brake_ii_blueprint.png",
  "Muzzle Brake III": "https://raw.githubusercontent.com/RaidTheory/arcraiders-data/main/images/items/muzzle_brake_iii_blueprint.png",
  "Padded Stock": "https://raw.githubusercontent.com/RaidTheory/arcraiders-data/main/images/items/padded_stock_blueprint.png",
  "Shotgun Choke II": "https://raw.githubusercontent.com/RaidTheory/arcraiders-data/main/images/items/shotgun_choke_ii_blueprint.png",
  "Shotgun Choke III": "https://raw.githubusercontent.com/RaidTheory/arcraiders-data/main/images/items/shotgun_choke_iii_blueprint.png",
  "Silencer I": "https://raw.githubusercontent.com/RaidTheory/arcraiders-data/main/images/items/silencer_i_blueprint.png",
  "Silencer II": "https://raw.githubusercontent.com/RaidTheory/arcraiders-data/main/images/items/silencer_ii_blueprint.png",
  "Stable Stock II": "https://raw.githubusercontent.com/RaidTheory/arcraiders-data/main/images/items/stable_stock_ii_blueprint.png",
  "Stable Stock III": "https://raw.githubusercontent.com/RaidTheory/arcraiders-data/main/images/items/stable_stock_iii_blueprint.png",
  "Vertical Grip II": "https://raw.githubusercontent.com/RaidTheory/arcraiders-data/main/images/items/vertical_grip_ii_blueprint.png",
  "Vertical Grip III": "https://raw.githubusercontent.com/RaidTheory/arcraiders-data/main/images/items/vertical_grip_iii_blueprint.png",
  "Tactical Mk. 3 (Healing)": "https://raw.githubusercontent.com/RaidTheory/arcraiders-data/main/images/items/tactical_mk_3_healing.png",
  "Barricade Kit": "https://raw.githubusercontent.com/RaidTheory/arcraiders-data/main/images/items/barricade_kit_blueprint.png",
  "Crash Mat": "https://raw.githubusercontent.com/RaidTheory/arcraiders-data/main/images/items/crash_mat_blueprint.png",
  "Snap Hook": "https://raw.githubusercontent.com/RaidTheory/arcraiders-data/main/images/items/snap_hook_blueprint.png",
  "Blaze Grenade": "https://raw.githubusercontent.com/RaidTheory/arcraiders-data/main/images/items/blaze_grenade_blueprint.png",
  "Blue Light Stick": "https://raw.githubusercontent.com/RaidTheory/arcraiders-data/main/images/items/blue_light_stick_blueprint.png",
  "Deadline": "https://raw.githubusercontent.com/RaidTheory/arcraiders-data/main/images/items/deadline_blueprint.png",
  "Defibrillator": "https://raw.githubusercontent.com/RaidTheory/arcraiders-data/main/images/items/defibrillator_blueprint.png",
  "Explosive Mine": "https://raw.githubusercontent.com/RaidTheory/arcraiders-data/main/images/items/explosive_mine_blueprint.png",
  "Fireworks Box": "https://raw.githubusercontent.com/RaidTheory/arcraiders-data/main/images/items/fireworks_box_blueprint.png",
  "Gas Mine": "https://raw.githubusercontent.com/RaidTheory/arcraiders-data/main/images/items/gas_mine_blueprint.png",
  "Green Light Stick": "https://raw.githubusercontent.com/RaidTheory/arcraiders-data/main/images/items/green_light_stick_blueprint.png",
  "Jolt Mine": "https://raw.githubusercontent.com/RaidTheory/arcraiders-data/main/images/items/jolt_mine_blueprint.png",
  "Lure Grenade": "https://raw.githubusercontent.com/RaidTheory/arcraiders-data/main/images/items/lure_grenade_blueprint.png",
  "Pulse Mine": "https://raw.githubusercontent.com/RaidTheory/arcraiders-data/main/images/items/pulse_mine_blueprint.png",
  "Red Light Stick": "https://raw.githubusercontent.com/RaidTheory/arcraiders-data/main/images/items/red_light_stick_blueprint.png",
  "Remote Raider Flare": "https://raw.githubusercontent.com/RaidTheory/arcraiders-data/main/images/items/remote_raider_flare_blueprint.png",
  "Seeker Grenade": "https://raw.githubusercontent.com/RaidTheory/arcraiders-data/main/images/items/seeker_grenade_blueprint.png",
  "Showstopper": "https://raw.githubusercontent.com/RaidTheory/arcraiders-data/main/images/items/showstopper_blueprint.png",
  "Smoke Grenade": "https://raw.githubusercontent.com/RaidTheory/arcraiders-data/main/images/items/smoke_grenade_blueprint.png",
  "Surge Coil": "https://raw.githubusercontent.com/RaidTheory/arcraiders-data/main/images/items/surge_coil_blueprint.png",
  "Tagging Grenade": "https://raw.githubusercontent.com/RaidTheory/arcraiders-data/main/images/items/tagging_grenade_blueprint.png",
  "Trigger Nade": "https://raw.githubusercontent.com/RaidTheory/arcraiders-data/main/images/items/trigger_nade_blueprint.png",
  "Vita Shot": "https://raw.githubusercontent.com/RaidTheory/arcraiders-data/main/images/items/vita_shot_blueprint.png",
  "Vita Spray": "https://raw.githubusercontent.com/RaidTheory/arcraiders-data/main/images/items/vita_spray_blueprint.png",
  "White Flag": "https://raw.githubusercontent.com/RaidTheory/arcraiders-data/main/images/items/white_flag_blueprint.png",
  "Wolfpack": "https://raw.githubusercontent.com/RaidTheory/arcraiders-data/main/images/items/wolfpack_blueprint.png",
  "Yellow Light Stick": "https://raw.githubusercontent.com/RaidTheory/arcraiders-data/main/images/items/yellow_light_stick_blueprint.png"
}
const blueprintImage = name => BLUEPRINT_IMAGES[name] || ''
const dateText = value => value ? new Date(value).toLocaleString() : ''
const errText = e => e?.message || 'Something went wrong. Please try again.'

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
  const [repSearch,setRepSearch] = useState('')
  const [repMatches,setRepMatches] = useState([])
  const [repVotes,setRepVotes] = useState([])
  const [theme,setTheme] = useState(()=>{try{return JSON.parse(localStorage.getItem('raider-theme'))||{palette:'wasteland',font:'Inter',accent:'#b7e96d',background:'#10130f',panelOpacity:96,radius:10,density:'comfortable'}}catch{return {palette:'wasteland',font:'Inter',accent:'#b7e96d',background:'#10130f',panelOpacity:96,radius:10,density:'comfortable'}}})
  const [reportDraft,setReportDraft] = useState({listing_id:'',reason:'Scam or fraud',details:''})

  async function refresh(user) {
    if (!user || !supabase) return
    const results = await Promise.all([
      supabase.from('profiles').select('*').eq('id',user.id).maybeSingle(),
      supabase.from('blueprint_progress').select('*').eq('user_id',user.id),
      supabase.from('listings').select('*,profiles(username)').neq('status','removed').order('created_at',{ascending:false}).limit(100),
      supabase.from('trades').select('*,listings(title)').or('owner_id.eq.'+user.id+',requester_id.eq.'+user.id).order('created_at',{ascending:false}),
      supabase.from('reviews').select('*,reviewer:profiles!reviews_reviewer_id_fkey(username),reviewee:profiles!reviews_reviewee_id_fkey(username)').order('created_at',{ascending:false}).limit(100),
      supabase.from('rep_votes').select('giver_id,receiver_id,created_at')
    ])
    const failed = results.find(x=>x.error)
    if (failed) throw failed.error
    setProfile(results[0].data)
    setBlueprints(results[1].data || [])
    setListings(results[2].data || [])
    setTrades(results[3].data || [])
    setReviews(results[4].data || [])
    setRepVotes(results[5].data || [])
    if (results[3].data?.length) {
      const ids = results[3].data.map(t=>t.id)
      const {data,error} = await supabase.from('messages').select('*,profiles(username)').in('trade_id',ids).order('created_at')
      if (error) throw error
      setMessages(data || [])
    } else setMessages([])
    if (results[0].data?.role === 'admin') {
      const {data,error} = await supabase.from('reports').select('*,profiles(username)').order('created_at',{ascending:false})
      if (error) throw error
      setReports(data || [])
    } else setReports([])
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
  const progress = Math.round(learned.size/BLUEPRINTS.length*100)
  const filteredBlueprints = BLUEPRINTS.filter(b=>(filter==='All'||filter===b.category)&&b.name.toLowerCase().includes(search.toLowerCase()))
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
  async function toggleBlueprint(name) {
    if(!session) return
    await perform(async()=>{
      const {error}=await supabase.from('blueprint_progress').upsert({user_id:session.user.id,blueprint_name:name,learned:!learned.has(name),updated_at:new Date().toISOString()},{onConflict:'user_id,blueprint_name'})
      if(error) throw error
    })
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
    setTheme(next)
    try{localStorage.setItem('raider-theme',JSON.stringify(next))}catch{}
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

  const themeStyle={'--accent':theme.accent,'--page-bg':theme.background,'--panel-alpha':theme.panelOpacity/100,'--panel-radius':theme.radius+'px','--density':theme.density==='compact'?'10px':'18px','--app-font':theme.font}
  return <div className="app" data-palette={theme.palette} style={themeStyle}>
    <aside className="sidebar"><Brand/><div className="nav-caption">COMMAND</div>{NAV.filter(x=>x!=='Moderation'||profile?.role==='admin').map((x,i)=><button key={x} className={tab===x?'nav-item selected':'nav-item'} onClick={()=>setTab(x)}><span>{['⌂','▤','⇄','⇆','✉','★','⚑','⚙'][i]}</span>{x}</button>)}<div className="side-profile"><div className="avatar">{(profile?.username||'R').slice(0,1).toUpperCase()}</div><div><b>{profile?.username||'Raider'}</b><small>{profile?.role==='admin'?'Administrator':'Community member'}</small></div><button title="Sign out" onClick={signOut}>↪</button></div></aside>
    <main className="content"><header className="topbar"><div><p className="eyebrow">ARC RAIDERS COMMUNITY NETWORK</p><h2>{tab}</h2></div><div className="user-chip"><span className="online"/> {profile?.username||session.user.email}</div></header>
      {notice&&<div className="notice" role="status">{notice}<button onClick={()=>setNotice('')}>×</button></div>}
      {tab==='Overview'&&<><section className="hero"><div><p className="eyebrow">WELCOME BACK, RAIDER</p><h1>Stay ready.<br/><em>Know your loot.</em></h1><p>Your hub for blueprint progress, community giveaways and squad coordination.</p><button className="primary" onClick={()=>setTab('Blueprints')}>Continue tracking →</button></div><div className="hero-symbol">R<span>EXCHANGE</span></div></section><div className="stats"><Stat label="Blueprints learned" value={learned.size+' / '+BLUEPRINTS.length} detail={progress+'% collection progress'}/><Stat label="Open listings" value={listings.filter(x=>x.status==='open').length} detail="Community posts"/><Stat label="Active trades" value={activeTrades.length} detail="Requests and accepted trades"/><Stat label="Your reviews" value={reviews.filter(x=>x.reviewee_id===session.user.id).length} detail="Community feedback"/></div><div className="section-heading"><div><p className="eyebrow">QUICK ACCESS</p><h3>Choose your next move</h3></div></div><div className="quick-grid"><Quick title="Blueprint tracker" desc="Mark learned recipes and follow your collection." onClick={()=>setTab('Blueprints')}/><Quick title="Browse exchange" desc="Explore giveaways, fan items and squad posts." onClick={()=>setTab('Exchange')}/><Quick title="Trade desk" desc="Manage requests, listing locks and completions." onClick={()=>setTab('My Trades')}/></div></>}
      {tab==='Blueprints'&&<><PageIntro title="Blueprint tracker" kicker="YOUR COLLECTION" desc="Track what you've learned. Your progress is saved to your account."/><div className="progress-panel"><b>{learned.size} <small>/ {BLUEPRINTS.length} learned</small></b><span>{progress}%</span><div className="progress"><i style={{width:progress+'%'}}/></div></div><div className="toolbar"><input placeholder="Search blueprints…" value={search} onChange={e=>setSearch(e.target.value)}/><select value={filter} onChange={e=>setFilter(e.target.value)}><option>All</option>{[...new Set(BLUEPRINTS.map(x=>x.category))].map(x=><option key={x}>{x}</option>)}</select></div><div className="blueprint-grid">{filteredBlueprints.map(b=><button key={b.name} onClick={()=>toggleBlueprint(b.name)} className={learned.has(b.name)?'blueprint learned':'blueprint'}><span className="blueprint-art">{blueprintImage(b.name)?<img src={blueprintImage(b.name)} alt={b.name+' in-game item icon'} loading="lazy" onError={e=>{e.currentTarget.style.display='none';e.currentTarget.parentElement.classList.add('image-missing')}}/>:<i>{b.name.split(/\\s+/).map(w=>w[0]).slice(0,2).join('')}</i>}{learned.has(b.name)&&<em>✓</em>}</span><b>{b.name}</b><small>{b.category}</small></button>)}</div></>}
      {tab==='Exchange'&&<><PageIntro title="Raider exchange" kicker="COMMUNITY BOARD" desc="Browse community posts and coordinate with other Raiders."/><div className="exchange-layout"><div><div className="toolbar"><input placeholder="Search listings…" value={search} onChange={e=>setSearch(e.target.value)}/><select value={filter} onChange={e=>setFilter(e.target.value)}>{['All','In-game','Real-world','Squad'].map(x=><option key={x}>{x}</option>)}</select></div><div className="listing-grid">{openListings.map(x=><article className="listing-card" key={x.id}><div className="listing-meta">{x.category} · {x.listing_type}<small>{dateText(x.created_at)}</small></div><h3>{x.title}</h3>{x.item_name&&<b>{x.item_name}</b>}<p>{x.description}</p>{x.trade_notes&&<p className="muted">{x.trade_notes}</p>}<div className="listing-footer"><span>by {x.profiles?.username||'Raider'}</span>{x.user_id!==session.user.id&&<button className="primary small" onClick={()=>requestTrade(x.id)}>Contact owner</button>}</div></article>)}{!openListings.length&&<Empty text="No matching community listings yet."/>}</div></div><form className="panel post-form" onSubmit={publishListing}><p className="eyebrow">CREATE A POST</p><h3>Post to the exchange</h3><label>Title<input required maxLength="100" value={draft.title} onChange={e=>setDraft({...draft,title:e.target.value})}/></label><div className="two"><label>Category<select value={draft.category} onChange={e=>setDraft({...draft,category:e.target.value})}><option>Real-world</option><option>In-game</option><option>Squad</option></select></label><label>Type<select value={draft.listing_type} onChange={e=>setDraft({...draft,listing_type:e.target.value})}><option>Offering</option><option>Looking for</option><option>Looking for players</option></select></label></div><label>Item / subject<input maxLength="80" value={draft.item_name} onChange={e=>setDraft({...draft,item_name:e.target.value})}/></label><label>Description<textarea required minLength="10" maxLength="1500" rows="4" value={draft.description} onChange={e=>setDraft({...draft,description:e.target.value})}/></label><label>Notes (optional)<textarea rows="2" maxLength="700" value={draft.trade_notes} onChange={e=>setDraft({...draft,trade_notes:e.target.value})}/></label><p className="tiny">In-game posts are only for free giveaways and co-op. Never offer or request anything of value for in-game items or accounts. Real-world posts are for legitimate fan items only; no payments or escrow are processed here.</p><button className="primary full" disabled={busy}>Publish listing</button></form></div></>}
      {tab==='My Trades'&&<><PageIntro title="Your trades" kicker="TRADE DESK" desc="Accepting a request locks its listing until completion or cancellation."/><div className="trade-list">{trades.map(t=><div className="trade-card" key={t.id}><div><b>{t.listings?.title||'Community trade'}</b><p>{t.owner_id===session.user.id?'Incoming request':'Outgoing request'} · {dateText(t.created_at)}</p></div><span className={'status '+t.status}>{t.status}</span><div className="actions">{t.status==='pending'&&t.owner_id===session.user.id&&<><button className="primary small" onClick={()=>tradeAction(t.id,'accepted')}>Accept & lock</button><button className="secondary small" onClick={()=>tradeAction(t.id,'declined')}>Decline</button></>}{t.status==='pending'&&t.requester_id===session.user.id&&<button className="secondary small" onClick={()=>tradeAction(t.id,'cancelled')}>Cancel</button>}{t.status==='accepted'&&<><button className="secondary small" onClick={()=>{setSelectedTrade(t.id);setTab('Messages')}}>Message</button><button className="primary small" onClick={()=>tradeAction(t.id,'completed')}>Mark completed</button><button className="secondary small" onClick={()=>tradeAction(t.id,'cancelled')}>Cancel</button></>}</div></div>)}{!trades.length&&<Empty text="No trade requests yet. Browse the exchange to get started."/>}</div></>}
      {tab==='Messages'&&<><PageIntro title="Trade messages" kicker="PRIVATE CHAT" desc="Conversations are limited to the two participants of each trade."/><div className="messages-layout"><div className="thread-list">{activeTrades.map(t=><button className={currentTrade?.id===t.id?'thread active':'thread'} key={t.id} onClick={()=>setSelectedTrade(t.id)}><b>{t.listings?.title||'Community trade'}</b><small>{t.status} · {t.id.slice(0,8)}</small></button>)}{!activeTrades.length&&<p className="muted">No active trade conversations.</p>}</div><div className="panel chat">{currentTrade?<><div className="chat-head"><b>{currentTrade.listings?.title||'Trade conversation'}</b><small>{currentTrade.status}</small></div><div className="chat-body">{messages.filter(m=>m.trade_id===currentTrade.id).map(m=><div className={m.sender_id===session.user.id?'bubble mine':'bubble'} key={m.id}><small>{m.profiles?.username||'Raider'} · {dateText(m.created_at)}</small><p>{m.body}</p></div>)}</div><form className="chat-send" onSubmit={sendMessage}><input placeholder="Write a message…" value={messageDraft} onChange={e=>setMessageDraft(e.target.value)}/><button className="primary" disabled={busy||!messageDraft.trim()}>Send</button></form></>:<Empty text="Choose an active trade to open its conversation."/>}</div></div></>}
      {tab==='Reputation'&&<><PageIntro title="Reputation & reviews" kicker="COMMUNITY TRUST" desc="Build trust through completed trades and one-time community endorsements. New accounts start at zero; reputation is earned, never purchased."/><div className="panel review-form"><h3>Find a Raider · give reputation +1</h3><form className="rep-search" onSubmit={searchRaider}><input placeholder="Search player name…" value={repSearch} onChange={e=>setRepSearch(e.target.value)}/><button className="primary">Search</button></form><div className="rep-results">{repMatches.map(p=>{const score=repVotes.filter(v=>v.receiver_id===p.id).length;const already=repVotes.some(v=>v.giver_id===session.user.id&&v.receiver_id===p.id);return <div className="rep-user" key={p.id}><div className="avatar">{p.username.slice(0,1).toUpperCase()}</div><div className="rep-user-info"><b>{p.username}</b><small>{score} reputation · {p.bio||'No bio yet'}</small></div><button className={already?'secondary small':'primary small'} disabled={already||p.id===session.user.id||busy} onClick={()=>giveRep(p.id)}>{p.id===session.user.id?'You':already?'Already +1':'Give +1'}</button></div>})}{repSearch.trim().length>=2&&!repMatches.length&&<Empty text="No Raiders found."/>}</div><p className="tiny">Each account can endorse another Raider once. Self-votes and repeat votes are blocked by the database. Signup never grants reputation.</p></div><form className="panel review-form" onSubmit={sendReview}><h3>Leave a trade review</h3><label>Completed trade<select required value={reviewDraft.trade_id} onChange={e=>setReviewDraft({...reviewDraft,trade_id:e.target.value})}><option value="">Choose a completed trade</option>{trades.filter(t=>t.status==='completed').map(t=><option key={t.id} value={t.id}>{t.listings?.title||'Trade'} · {t.id.slice(0,8)}</option>)}</select></label><label>Rating<select value={reviewDraft.rating} onChange={e=>setReviewDraft({...reviewDraft,rating:e.target.value})}><option value="5">5 — Excellent</option><option value="4">4 — Good</option><option value="3">3 — Okay</option><option value="2">2 — Poor</option><option value="1">1 — Bad</option></select></label><label>Comment<textarea rows="3" maxLength="1000" value={reviewDraft.comment} onChange={e=>setReviewDraft({...reviewDraft,comment:e.target.value})}/></label><button className="primary">Submit review</button></form><div className="review-list">{reviews.map(r=><article className="review-card" key={r.id}><b>{r.reviewer?.username||'Raider'} <small>reviewed {r.reviewee?.username||'Raider'}</small></b><div className="stars">{'★'.repeat(r.rating)}{'☆'.repeat(5-r.rating)}</div><p>{r.comment||'No written comment.'}</p></article>)}</div></>}
      {tab==='Moderation'&&<><PageIntro title="Moderation queue" kicker="ADMIN TOOLS" desc="Review community reports and remove listings that break the rules."/>{profile?.role==='admin'?<><div className="panel"><h3>Reports</h3>{reports.map(r=><div className="report-row" key={r.id}><div><b>{r.reason}</b><p>{r.details}</p><small>{r.profiles?.username} · {dateText(r.created_at)}</small></div><span className="status">{r.status}</span><button className="secondary small" onClick={()=>perform(async()=>{const {error}=await supabase.from('reports').update({status:'reviewed'}).eq('id',r.id);if(error)throw error})}>Mark reviewed</button></div>)}{!reports.length&&<Empty text="No reports at the moment."/>}</div><div className="panel"><h3>Open listings</h3>{listings.filter(x=>x.status==='open').map(x=><div className="report-row" key={x.id}><div><b>{x.title}</b><p>{x.description}</p></div><button className="danger small" onClick={()=>perform(async()=>{const {error}=await supabase.from('listings').update({status:'removed'}).eq('id',x.id);if(error)throw error})}>Remove</button></div>)}</div></>:<Empty text="Administrator access required."/>}</>}
      {tab==='Settings'&&<><PageIntro title="Account & appearance" kicker="PERSONALIZE YOUR RAIDER HUB" desc="Appearance settings are saved in this browser and apply across every tab."/><div className="panel settings-form"><h3>Full interface customization</h3><label>Theme preset<select value={theme.palette} onChange={e=>saveTheme({...theme,palette:e.target.value})}><option value="wasteland">Wasteland green</option><option value="ember">Ember orange</option><option value="ice">Ice blue</option><option value="violet">Speranza violet</option><option value="mono">Monochrome</option></select></label><label>Font<select value={theme.font} onChange={e=>saveTheme({...theme,font:e.target.value})}>{['Inter','Arial','Verdana','Georgia','Trebuchet MS','Courier New'].map(x=><option key={x}>{x}</option>)}</select></label><div className="two"><label>Accent / tab highlight<input type="color" value={theme.accent} onChange={e=>saveTheme({...theme,accent:e.target.value})}/></label><label>Page background<input type="color" value={theme.background} onChange={e=>saveTheme({...theme,background:e.target.value})}/></label></div><label>Panel opacity · {theme.panelOpacity}%<input type="range" min="55" max="100" value={theme.panelOpacity} onChange={e=>saveTheme({...theme,panelOpacity:Number(e.target.value)})}/></label><label>Corner roundness · {theme.radius}px<input type="range" min="0" max="24" value={theme.radius} onChange={e=>saveTheme({...theme,radius:Number(e.target.value)})}/></label><label>Content density<select value={theme.density} onChange={e=>saveTheme({...theme,density:e.target.value})}><option value="comfortable">Comfortable</option><option value="compact">Compact</option></select></label><button type="button" className="secondary" onClick={()=>saveTheme({palette:'wasteland',font:'Inter',accent:'#b7e96d',background:'#10130f',panelOpacity:96,radius:10,density:'comfortable'})}>Reset appearance</button></div><form className="panel settings-form" onSubmit={e=>{e.preventDefault();perform(async()=>{const {error}=await supabase.from('profiles').update({username:e.target.username.value,bio:e.target.bio.value}).eq('id',session.user.id);if(error)throw error})}}><label>Player name<input name="username" required minLength="3" maxLength="24" defaultValue={profile?.username||''}/></label><label>Bio<textarea name="bio" rows="3" maxLength="300" defaultValue={profile?.bio||''}/></label><button className="primary">Save profile</button><p className="muted">Signed in as {session.user.email}</p><button type="button" className="danger" onClick={signOut}>Sign out</button></form><div className="panel settings-form"><h3>Report a safety concern</h3><form onSubmit={sendReport}><label>Listing (optional)<select value={reportDraft.listing_id} onChange={e=>setReportDraft({...reportDraft,listing_id:e.target.value})}><option value="">General concern</option>{listings.map(x=><option value={x.id} key={x.id}>{x.title}</option>)}</select></label><label>Reason<select value={reportDraft.reason} onChange={e=>setReportDraft({...reportDraft,reason:e.target.value})}>{['Scam or fraud','Harassment or threats','Misleading listing','Prohibited or unsafe item','Spam','Other safety concern'].map(x=><option key={x}>{x}</option>)}</select></label><label>Details<textarea required minLength="10" rows="3" value={reportDraft.details} onChange={e=>setReportDraft({...reportDraft,details:e.target.value})}/></label><button className="secondary">Send report</button></form></div></>}
      <section className="discord-banner"><div><p className="eyebrow">NEED A HAND, RAIDER?</p><b>Find guides, ask questions and squad up.</b><small>Join the official ARC Raiders Discord community for game help and community discussion.</small></div><a className="primary" href="https://discord.com/invite/arcraiders" target="_blank" rel="noreferrer">Join Discord ↗</a></section>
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
