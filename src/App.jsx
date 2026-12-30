import React, { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Activity, AlertTriangle, ArrowLeftRight, BookOpen, Check, CheckCircle2, ChevronRight,
  CircleHelp, Compass, Flag, LogIn, LogOut, MessageCircle, Moon, Plus, Search,
  Settings, ShieldCheck, Star, Sun, Swords, X, Package, Users, Send, Lock,
  UserCircle, Menu, RefreshCw, ExternalLink, Filter, Edit3, Ban
} from 'lucide-react'
import { isSupabaseConfigured, supabase } from './supabase'

// Community-maintained starter list. Edit this catalog as the game changes.
const BLUEPRINTS = [
  {name:'Anvil',category:'Weapons',detail:'Hand cannon'},
  {name:'Aphelion',category:'Weapons',detail:'Battle rifle'},
  {name:'Bantam',category:'Weapons',detail:'Hand cannon'},
  {name:'Bettina',category:'Weapons',detail:'Assault rifle'},
  {name:'Bobcat',category:'Weapons',detail:'Submachine gun'},
  {name:'Burletta',category:'Weapons',detail:'Pistol'},
  {name:'Canto',category:'Weapons',detail:'Submachine gun'},
  {name:'Dolabra',category:'Weapons',detail:'Shotgun'},
  {name:'Equalizer',category:'Weapons',detail:'Energy weapon'},
  {name:'Hullcracker',category:'Weapons',detail:'Heavy weapon'},
  {name:'Il Toro',category:'Weapons',detail:'Shotgun'},
  {name:'Jupiter',category:'Weapons',detail:'Sniper rifle'},
  {name:'Osprey',category:'Weapons',detail:'Sniper rifle'},
  {name:'Rascal',category:'Weapons',detail:'Weapon'},
  {name:'Stiletto',category:'Weapons',detail:'Battle rifle'},
  {name:'Tempest',category:'Weapons',detail:'Assault rifle'},
  {name:'Torrente',category:'Weapons',detail:'Light machine gun'},
  {name:'Venator',category:'Weapons',detail:'Pistol'},
  {name:'Vulcano',category:'Weapons',detail:'Shotgun'},
  {name:'Angled Grip II',category:'Weapon Mods',detail:'Grip'},
  {name:'Angled Grip III',category:'Weapon Mods',detail:'Grip'},
  {name:'Compensator II',category:'Weapon Mods',detail:'Muzzle attachment'},
  {name:'Compensator III',category:'Weapon Mods',detail:'Muzzle attachment'},
  {name:'Extended Barrel II',category:'Weapon Mods',detail:'Barrel'},
  {name:'Extended Barrel III',category:'Weapon Mods',detail:'Barrel'},
  {name:'Extended Light Mag II',category:'Weapon Mods',detail:'Magazine'},
  {name:'Extended Light Mag III',category:'Weapon Mods',detail:'Magazine'},
  {name:'Extended Medium Mag II',category:'Weapon Mods',detail:'Magazine'},
  {name:'Extended Medium Mag III',category:'Weapon Mods',detail:'Magazine'},
  {name:'Extended Shotgun Mag II',category:'Weapon Mods',detail:'Magazine'},
  {name:'Extended Shotgun Mag III',category:'Weapon Mods',detail:'Magazine'},
  {name:'Lightweight Stock',category:'Weapon Mods',detail:'Stock'},
  {name:'Muzzle Brake II',category:'Weapon Mods',detail:'Muzzle attachment'},
  {name:'Muzzle Brake III',category:'Weapon Mods',detail:'Muzzle attachment'},
  {name:'Padded Stock',category:'Weapon Mods',detail:'Stock'},
  {name:'Shotgun Choke II',category:'Weapon Mods',detail:'Choke'},
  {name:'Shotgun Choke III',category:'Weapon Mods',detail:'Choke'},
  {name:'Shotgun Silencer',category:'Weapon Mods',detail:'Suppressor'},
  {name:'Silencer I',category:'Weapon Mods',detail:'Suppressor'},
  {name:'Silencer II',category:'Weapon Mods',detail:'Suppressor'},
  {name:'Stable Stock II',category:'Weapon Mods',detail:'Stock'},
  {name:'Stable Stock III',category:'Weapon Mods',detail:'Stock'},
  {name:'Vertical Grip II',category:'Weapon Mods',detail:'Grip'},
  {name:'Vertical Grip III',category:'Weapon Mods',detail:'Grip'},
  {name:'Heavy Gun Parts',category:'Crafting',detail:'Weapon component'},
  {name:'Light Gun Parts',category:'Crafting',detail:'Weapon component'},
  {name:'Combat Mk. 3 (Aggressive)',category:'Augments',detail:'Combat augment'},
  {name:'Combat Mk. 3 (Flanking)',category:'Augments',detail:'Combat augment'},
  {name:'Looting Mk. 3 (Safekeeper)',category:'Augments',detail:'Looting augment'},
  {name:'Looting Mk. 3 (Survivor)',category:'Augments',detail:'Looting augment'},
  {name:'Tactical Mk. 3 (Defensive)',category:'Augments',detail:'Tactical augment'},
  {name:'Tactical Mk. 3 (Healing)',category:'Augments',detail:'Tactical augment'},
  {name:'Tactical Mk. 3 (Revival)',category:'Augments',detail:'Tactical augment'},
  {name:'Tactical Mk. 3 (Smoke)',category:'Augments',detail:'Tactical augment'},
  {name:'Advanced Camera',category:'Gear & Utility',detail:'Utility'},
  {name:'Banjo',category:'Quick Use',detail:'Healing'},
  {name:'Barricade Kit',category:'Gear & Utility',detail:'Deployable'},
  {name:'Blaze Grenade',category:'Quick Use',detail:'Grenade'},
  {name:'Blue Light Stick',category:'Quick Use',detail:'Signal item'},
  {name:'Complex Gun Parts',category:'Crafting',detail:'Weapon component'},
  {name:'Crash Mat',category:'Gear & Utility',detail:'Traversal'},
  {name:'Deadline',category:'Quick Use',detail:'Trap'},
  {name:'Defibrillator',category:'Quick Use',detail:'Revival'},
  {name:'Emperor Gateway Conduit',category:'Gear & Utility',detail:'Utility'},
  {name:'Explosive Mine',category:'Quick Use',detail:'Mine'},
  {name:'Fireworks Box',category:'Quick Use',detail:'Signal item'},
  {name:'Gas Mine',category:'Quick Use',detail:'Mine'},
  {name:'Grappling Hook',category:'Gear & Utility',detail:'Traversal'},
  {name:'Green Light Stick',category:'Quick Use',detail:'Signal item'},
  {name:'Jolt Mine',category:'Quick Use',detail:'Mine'},
  {name:'Lure Grenade',category:'Quick Use',detail:'Grenade'},
  {name:'Medium Gun Parts',category:'Crafting',detail:'Weapon component'},
  {name:'Powered Descender',category:'Gear & Utility',detail:'Traversal'},
  {name:'Pulse Mine',category:'Quick Use',detail:'Mine'},
  {name:'Red Light Stick',category:'Quick Use',detail:'Signal item'},
  {name:'Remote Raider Flare',category:'Quick Use',detail:'Signal item'},
  {name:'Seeker Grenade',category:'Quick Use',detail:'Grenade'},
  {name:'Showstopper',category:'Quick Use',detail:'Grenade'},
  {name:'Smoke Grenade',category:'Quick Use',detail:'Grenade'},
  {name:'Snap Hook',category:'Gear & Utility',detail:'Traversal'},
  {name:'Surge Coil',category:'Quick Use',detail:'Trap'},
  {name:'Tagging Grenade',category:'Quick Use',detail:'Grenade'},
  {name:'Tether Launcher',category:'Gear & Utility',detail:'Traversal'},
  {name:'Trailblazer',category:'Quick Use',detail:'Explosive'},
  {name:"Trigger 'Nade",category:'Quick Use',detail:'Grenade'},
  {name:'Vita Shot',category:'Quick Use',detail:'Healing'},
  {name:'Vita Spray',category:'Quick Use',detail:'Healing'},
  {name:'White Flag',category:'Quick Use',detail:'Signal item'},
  {name:'Wolfpack',category:'Quick Use',detail:'Explosive'},
  {name:'Yank Grenade',category:'Quick Use',detail:'Grenade'},
  {name:'Yellow Light Stick',category:'Quick Use',detail:'Signal item'}
]

const NAV = [
  ['overview','Overview',Compass],['blueprints','Blueprint tracker',BookOpen],['exchange','Raider exchange',ArrowLeftRight],
  ['trades','My trades',MessageCircle],['reputation','Reputation',Star],['moderation','Moderation',ShieldCheck],['settings','Settings',Settings]
]
const dateLabel = value => value ? new Date(value).toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'}) : '—'
const timeLabel = value => value ? new Date(value).toLocaleString() : ''
const initials = value => (value || 'R').slice(0,1).toUpperCase()
const safeError = error => error?.message || 'Something went wrong. Please try again.'

export default function App(){
  const [tab,setTab] = useState('overview')
  const [mobileNav,setMobileNav] = useState(false)
  const [session,setSession] = useState(null)
  const [profile,setProfile] = useState(null)
  const [profiles,setProfiles] = useState([])
  const [listings,setListings] = useState([])
  const [trades,setTrades] = useState([])
  const [messages,setMessages] = useState([])
  const [reviews,setReviews] = useState([])
  const [reports,setReports] = useState([])
  const [auditEntries,setAuditEntries] = useState([])
  const [blueprintProgress,setBlueprintProgress] = useState({})
  const [loading,setLoading] = useState(true)
  const [busy,setBusy] = useState(false)
  const [notice,setNotice] = useState('')
  const [authOpen,setAuthOpen] = useState(false)
  const [newPasswordOpen,setNewPasswordOpen] = useState(false)
  const [newPassword,setNewPassword] = useState('')
  const [authMode,setAuthMode] = useState('signup')
  const [authForm,setAuthForm] = useState({username:'',email:'',password:''})
  const [authError,setAuthError] = useState('')
  const [forgotMode,setForgotMode] = useState(false)
  const [search,setSearch] = useState('')
  const [listingFilter,setListingFilter] = useState('All')
  const [blueprintSearch,setBlueprintSearch] = useState('')
  const [blueprintFilter,setBlueprintFilter] = useState('All')
  const [listingOpen,setListingOpen] = useState(false)
  const [listingEditId,setListingEditId] = useState(null)
  const [listingDraft,setListingDraft] = useState({title:'',description:'',category:'In-game',listing_type:'Offering',item_name:'',trade_notes:''})
  const [selectedTradeId,setSelectedTradeId] = useState(null)
  const [messageText,setMessageText] = useState('')
  const [reviewDraft,setReviewDraft] = useState({tradeId:'',rating:5,comment:''})
  const [reportDraft,setReportDraft] = useState({listingId:'',reportedUserId:'',reason:'Scam or fraud',details:''})
  const [reportOpen,setReportOpen] = useState(false)
  const [theme,setTheme] = useState(()=>localStorage.getItem('rx-theme') || 'dark')
  const [accent,setAccent] = useState(()=>localStorage.getItem('rx-accent') || '#b7f34b')
  const [profileDraft,setProfileDraft] = useState({username:'',bio:''})

  const userId = session?.user?.id || null
  const isAdmin = profile?.role === 'admin'
  const isSuspended = profile?.suspended === true
  const userMap = useMemo(()=>Object.fromEntries(profiles.map(p=>[p.id,p])),[profiles])
  const listingMap = useMemo(()=>Object.fromEntries(listings.map(l=>[l.id,l])),[listings])
  const myTrades = useMemo(()=>trades.filter(t=>t.requester_id===userId || t.owner_id===userId),[trades,userId])
  const selectedTrade = trades.find(t=>t.id===selectedTradeId) || myTrades[0] || null
  const selectedMessages = selectedTrade ? messages.filter(m=>m.trade_id===selectedTrade.id) : []
  const learnedCount = BLUEPRINTS.filter(blueprint => blueprintProgress[blueprint.name]).length
  const learnedPercent = Math.round((learnedCount / BLUEPRINTS.length) * 100)
  const openListings = useMemo(()=>listings.filter(l=>l.status==='open' && !userMap[l.owner_id]?.suspended && (listingFilter==='All' || l.category===listingFilter) && `${l.title} ${l.description} ${l.item_name||''} ${userMap[l.owner_id]?.username||''}`.toLowerCase().includes(search.toLowerCase())),[listings,listingFilter,search,userMap])
  const shownBlueprints = useMemo(()=>BLUEPRINTS.filter(b=>(blueprintFilter==='All'||b.category===blueprintFilter) && `${b.name} ${b.detail}`.toLowerCase().includes(blueprintSearch.toLowerCase())),[blueprintFilter,blueprintSearch])
  const notify = useCallback(message=>{setNotice(message);window.clearTimeout(notify.timer);notify.timer=window.setTimeout(()=>setNotice(''),5000)},[])

  const loadData = useCallback(async (uid)=>{
    if(!supabase) return
    setLoading(true)
    try {
      const [profileRes,profilesRes,listingsRes,reviewsRes] = await Promise.all([
        uid ? supabase.from('profiles').select('*').eq('id',uid).maybeSingle() : Promise.resolve({data:null,error:null}),
        supabase.from('profiles').select('id,username,bio,role,suspended,verified_trade_count,created_at'),
        supabase.from('listings').select('*').order('created_at',{ascending:false}),
        supabase.from('reviews').select('*').order('created_at',{ascending:false})
      ])
      for (const res of [profileRes,profilesRes,listingsRes,reviewsRes]) if(res.error) throw res.error
      const ownProfile = profileRes.data || null
      setProfile(ownProfile)
      setProfileDraft({username:ownProfile?.username||'',bio:ownProfile?.bio||''})
      setProfiles(profilesRes.data||[])
      setListings(listingsRes.data||[])
      setReviews(reviewsRes.data||[])
      if(uid){
        const [progressRes,tradeRes] = await Promise.all([
          supabase.from('blueprint_progress').select('blueprint_key,learned').eq('user_id',uid),
          supabase.from('trade_requests').select('*').order('created_at',{ascending:false})
        ])
        if(progressRes.error) throw progressRes.error
        if(tradeRes.error) throw tradeRes.error
        const tradeRows = tradeRes.data||[]
        setBlueprintProgress(Object.fromEntries(progressRes.data.map(p=>[p.blueprint_key,p.learned])))
        setTrades(tradeRows)
        if(tradeRows.length){
          const msgRes = await supabase.from('trade_messages').select('*').in('trade_id',tradeRows.map(t=>t.id)).order('created_at',{ascending:true})
          if(msgRes.error) throw msgRes.error
          setMessages(msgRes.data||[])
        } else setMessages([])
        if(ownProfile?.role==='admin'){
          const [reportRes,auditRes] = await Promise.all([
            supabase.from('reports').select('*').order('created_at',{ascending:false}),
            supabase.from('moderation_audit').select('*').order('created_at',{ascending:false}).limit(50)
          ])
          if(reportRes.error) throw reportRes.error
          if(auditRes.error) throw auditRes.error
          setReports(reportRes.data||[])
          setAuditEntries(auditRes.data||[])
        } else {setReports([]);setAuditEntries([])}
      } else {
        setBlueprintProgress({});setTrades([]);setMessages([]);setReports([]);setAuditEntries([])
      }
    } catch(error){ notify(`Unable to load account data: ${safeError(error)}`) }
    finally { setLoading(false) }
  },[notify])

  useEffect(()=>{
    if(!isSupabaseConfigured){setLoading(false);return}
    let mounted=true
    const init=async()=>{
      const {data,error}=await supabase.auth.getSession()
      if(error) notify(error.message)
      if(mounted){setSession(data.session);await loadData(data.session?.user?.id)}
    }
    init()
    const {data:{subscription}}=supabase.auth.onAuthStateChange((event,nextSession)=>{
      if(event==='PASSWORD_RECOVERY') setNewPasswordOpen(true)
      setSession(nextSession)
      window.setTimeout(()=>{if(mounted) loadData(nextSession?.user?.id)},0)
    })
    return ()=>{mounted=false;subscription.unsubscribe()}
  },[loadData,notify])

  useEffect(()=>{
    document.documentElement.dataset.theme=theme
    document.documentElement.style.setProperty('--accent',accent)
    localStorage.setItem('rx-theme',theme)
    localStorage.setItem('rx-accent',accent)
  },[theme,accent])

  useEffect(()=>{
    if(!userId || !supabase) return
    const channel=supabase.channel(`trade-live-${userId}`)
      .on('postgres_changes',{event:'*',schema:'public',table:'trade_messages'},async payload=>{
        const tradeId=payload.new?.trade_id || payload.old?.trade_id
        if(tradeId && myTrades.some(t=>t.id===tradeId)){
          const {data}=await supabase.from('trade_messages').select('*').in('trade_id',myTrades.map(t=>t.id)).order('created_at',{ascending:true})
          if(data) setMessages(data)
        }
      })
      .on('postgres_changes',{event:'*',schema:'public',table:'trade_requests'},()=>loadData(userId))
      .subscribe()
    return ()=>{supabase.removeChannel(channel)}
  },[userId,myTrades])

  const refresh=async()=>{await loadData(userId);notify('Your information has been refreshed.')}
  const run=async(action,success)=>{
    if(busy)return
    setBusy(true)
    try{await action();if(success)notify(success);await loadData(userId)}
    catch(error){notify(safeError(error))}
    finally{setBusy(false)}
  }
  const signInOrUp=async event=>{
    event.preventDefault();setAuthError('');setBusy(true)
    try{
      if(forgotMode){
        const {error}=await supabase.auth.resetPasswordForEmail(authForm.email,{redirectTo:window.location.href.split(/[?#]/)[0]})
        if(error)throw error
        setAuthOpen(false);setForgotMode(false);notify('Password reset email sent. Check your inbox.')
      } else if(authMode==='signup'){
        if(authForm.password.length<8) throw new Error('Use a password with at least 8 characters.')
        const {data,error}=await supabase.auth.signUp({email:authForm.email,password:authForm.password,options:{data:{username:authForm.username.trim()}}})
        if(error)throw error
        setAuthOpen(false)
        if(data.session) notify('Account created. Welcome to the Raider network.')
        else notify('Account created. Check your email to confirm your address, then sign in.')
      } else {
        const {error}=await supabase.auth.signInWithPassword({email:authForm.email,password:authForm.password})
        if(error)throw error
        setAuthOpen(false);notify('Welcome back, raider.')
      }
    }catch(error){setAuthError(safeError(error))}
    finally{setBusy(false)}
  }
  const saveNewPassword=async event=>{
    event.preventDefault()
    if(newPassword.length<8){notify('Use a password with at least 8 characters.');return}
    await run(async()=>{const {error}=await supabase.auth.updateUser({password:newPassword});if(error)throw error;setNewPassword('');setNewPasswordOpen(false)},'Password updated successfully.')
  }
  const signOut=async()=>{
    if(busy)return
    setBusy(true)
    try{const {error}=await supabase.auth.signOut();if(error)throw error;setSession(null);setProfile(null);setTrades([]);setMessages([]);setBlueprintProgress({});notify('You have signed out.')}
    catch(error){notify(safeError(error))}
    finally{setBusy(false)}
  }
  const toggleBlueprint=async blueprint=>{
    if(!userId){setAuthOpen(true);notify('Sign in to save blueprint progress.');return}
    if(isSuspended){notify('Your account is suspended; blueprint updates are disabled.');return}
    const next=!blueprintProgress[blueprint.name]
    await run(async()=>{
      const {error}=await supabase.from('blueprint_progress').upsert({user_id:userId,blueprint_key:blueprint.name,learned:next,updated_at:new Date().toISOString()},{onConflict:'user_id,blueprint_key'})
      if(error)throw error
    },next?'Blueprint marked learned.':'Blueprint marked unlearned.')
  }
  const openCreateListing=()=>{
    if(!userId){setAuthOpen(true);notify('Sign in to create a listing.');return}
    if(isSuspended){notify('Your account is suspended; you cannot publish listings.');return}
    setListingEditId(null);setListingDraft({title:'',description:'',category:'In-game',listing_type:'Offering',item_name:'',trade_notes:''});setListingOpen(true)
  }
  const saveListing=async event=>{
    event.preventDefault()
    await run(async()=>{
      const payload={title:listingDraft.title.trim(),description:listingDraft.description.trim(),category:listingDraft.category,listing_type:listingDraft.listing_type,item_name:listingDraft.item_name.trim()||null,trade_notes:listingDraft.trade_notes.trim()||null,updated_at:new Date().toISOString()}
      let result
      if(listingEditId) result=await supabase.from('listings').update(payload).eq('id',listingEditId).eq('owner_id',userId)
      else result=await supabase.from('listings').insert({...payload,owner_id:userId})
      if(result.error)throw result.error
      setListingOpen(false);setListingEditId(null)
    },listingEditId?'Listing updated.':'Your listing is now live.')
  }
  const editListing=item=>{
    setListingEditId(item.id);setListingDraft({title:item.title,description:item.description,category:item.category,listing_type:item.listing_type,item_name:item.item_name||'',trade_notes:item.trade_notes||''});setListingOpen(true)
  }
  const closeListing=item=>run(async()=>{const {error}=await supabase.rpc('close_listing',{p_listing_id:item.id});if(error)throw error},'Listing closed.')
  const requestTrade=item=>{
    if(!userId){setAuthOpen(true);notify('Sign in to request a conversation.');return}
    if(isSuspended){notify('Your account is suspended; you cannot contact other traders.');return}
    run(async()=>{const {data,error}=await supabase.rpc('request_trade',{p_listing_id:item.id});if(error)throw error;if(data)setSelectedTradeId(data);setTab('trades')},item.category==='In-game'?'Giveaway request sent. Open My trades to message the poster.':'Exchange request sent. Open My trades to message the poster.')
  }
  const tradeAction=(rpc,id,message)=>run(async()=>{const {data,error}=await supabase.rpc(rpc,{p_trade_id:id});if(error)throw error;if(rpc==='complete_trade')notify(data==='completed'?'Trade completed. Both participants confirmed.':'Your confirmation is saved. Waiting for the other participant.')},rpc==='complete_trade'?null:message)
  const sendMessage=async event=>{
    event.preventDefault();if(!messageText.trim()||!selectedTrade)return
    await run(async()=>{const {error}=await supabase.from('trade_messages').insert({trade_id:selectedTrade.id,sender_id:userId,body:messageText.trim()});if(error)throw error;setMessageText('')},'Message sent.')
  }
  const submitReview=async event=>{
    event.preventDefault()
    const trade=trades.find(t=>t.id===reviewDraft.tradeId && t.status==='completed')
    if(!trade){notify('Choose a completed trade you participated in.');return}
    const reviewee=trade.owner_id===userId?trade.requester_id:trade.owner_id
    await run(async()=>{const {error}=await supabase.from('reviews').insert({trade_id:trade.id,reviewer_id:userId,reviewee_id:reviewee,rating:Number(reviewDraft.rating),comment:reviewDraft.comment.trim()});if(error)throw error;setReviewDraft({tradeId:'',rating:5,comment:''})},'Review submitted. Thanks for helping build trust.')
  }
  const submitReport=async event=>{
    event.preventDefault()
    await run(async()=>{const {error}=await supabase.from('reports').insert({reporter_id:userId,listing_id:reportDraft.listingId||null,reported_user_id:reportDraft.reportedUserId||null,reason:reportDraft.reason,details:reportDraft.details.trim()});if(error)throw error;setReportOpen(false);setReportDraft({listingId:'',reportedUserId:'',reason:'Scam or fraud',details:''})},'Report sent to the moderation team.')
  }
  const saveProfile=async event=>{
    event.preventDefault()
    await run(async()=>{const {error}=await supabase.from('profiles').update({username:profileDraft.username.trim(),bio:profileDraft.bio.trim()}).eq('id',userId);if(error)throw error},'Profile updated.')
  }
  const moderateReport=(id,status)=>run(async()=>{const {error}=await supabase.rpc('moderate_report',{p_report_id:id,p_status:status});if(error)throw error},`Report marked ${status}.`)
  const moderateListing=(id,status)=>run(async()=>{const {error}=await supabase.rpc('moderate_listing',{p_listing_id:id,p_status:status});if(error)throw error},status==='removed'?'Listing removed.':'Listing restored.')
  const suspendUser=(id,suspended)=>run(async()=>{const {error}=await supabase.rpc('set_user_suspended',{p_user_id:id,p_suspended:suspended});if(error)throw error},suspended?'Account suspended.':'Account reinstated.')
  const averageFor=id=>{const rows=reviews.filter(r=>r.reviewee_id===id);return rows.length?{average:(rows.reduce((sum,r)=>sum+r.rating,0)/rows.length).toFixed(1),count:rows.length}:{average:'—',count:0}}
  const openReport=(listing)=>{if(!userId){setAuthOpen(true);notify('Sign in to report a listing.');return};setReportDraft({listingId:listing?.id||'',reportedUserId:listing?.owner_id||'',reason:'Scam or fraud',details:''});setReportOpen(true)}
  const go=id=>{setTab(id);setMobileNav(false)}

  if(!isSupabaseConfigured) return <SetupScreen/>

  return <div className="app-shell">
    <aside className={`sidebar ${mobileNav?'mobile-open':''}`}>
      <div className="brand"><div className="brand-mark"><Swords size={22}/></div><div><b>RAIDER</b><span>EXCHANGE</span></div></div>
      <div className="server-pill"><i/> SHARED COMMUNITY NETWORK</div>
      <nav>{NAV.filter(([id])=>id!=='moderation'||isAdmin).map(([id,label,Icon])=><button key={id} className={`nav-item ${tab===id?'active':''}`} onClick={()=>go(id)}><Icon size={17}/>{label}{id==='trades'&&myTrades.some(t=>t.status==='requested'&&t.owner_id===userId)&&<small>NEW</small>}</button>)}</nav>
      <div className="sidebar-bottom"><div className="status-card"><ShieldCheck size={18}/><div><b>Trade safer</b><span>Verify before you deal.</span></div></div>
        {session?<button className="account-row" onClick={signOut}><div className="avatar">{initials(profile?.username||session.user.email)}</div><div className="account-name"><b>{profile?.username||session.user.email}</b><span>{isAdmin?'Administrator':'Member'} · Sign out</span></div><LogOut size={16}/></button>:<button className="account-row" onClick={()=>{setAuthMode('signup');setAuthOpen(true)}}><div className="avatar">R</div><div className="account-name"><b>Guest raider</b><span>Sign in / create account</span></div><LogIn size={16}/></button>}
      </div>
    </aside>
    <main className="main">
      <header className="topbar"><button className="icon-btn mobile-menu" onClick={()=>setMobileNav(!mobileNav)}><Menu size={19}/></button><div className="crumb">COMMUNITY / <b>{NAV.find(n=>n[0]===tab)?.[1].toUpperCase()}</b></div><div className="top-actions"><i/> CLOUD SYNC <button className="icon-btn" title="Refresh" onClick={refresh}><RefreshCw size={16}/></button><button className="icon-btn" title="Toggle theme" onClick={()=>setTheme(theme==='dark'?'light':'dark')}>{theme==='dark'?<Sun size={17}/>:<Moon size={17}/>}</button>{profile&&<span className="top-user">{profile.username}</span>}</div></header>
      {notice&&<button className="notice" onClick={()=>setNotice('')}>{notice}<X size={15}/></button>}
      {isSuspended&&<div className="notice warning"><AlertTriangle size={16}/> Your account is suspended. You can view information but cannot create listings or contact traders. Contact the moderation team.</div>}
      {loading&&<div className="loading-strip"><RefreshCw size={16} className="spin"/> Syncing your Raider Exchange data…</div>}

      {tab==='overview'&&<section className="page">
        <div className="hero"><div className="hero-copy"><div className="eyebrow">THE COMMUNITY HUB · CLOUD CONNECTED</div><h1>GEAR UP.<br/><em>LINK UP.</em></h1><p>Track your blueprints, discover community listings, coordinate permitted giveaways or fan-item exchanges, and build a reputation with other raiders.</p><div className="hero-buttons"><button className="primary" onClick={()=>go('exchange')}>Explore exchange <ChevronRight size={16}/></button><button className="secondary" onClick={()=>go('blueprints')}>Track blueprints</button></div></div><div className="hero-art"><div className="orbit orbit-one"/><div className="orbit orbit-two"/><div className="hero-emblem"><Swords size={74}/></div><div className="floating-tag tag-a">FIELD LOG // 01</div><div className="floating-tag tag-b">RAIDER NETWORK</div></div></div>
        <div className="stat-grid"><Stat label="Blueprints learned" value={`${learnedCount}/${BLUEPRINTS.length}`} icon={BookOpen} sub={`${learnedPercent}% of starter catalog`}/><Stat label="Open listings" value={listings.filter(l=>l.status==='open').length} icon={Package} sub="Across all categories"/><Stat label="Your trades" value={myTrades.length} icon={ArrowLeftRight} sub="Requests and active deals"/><Stat label="Your reputation" value={userId?averageFor(userId).average:'—'} icon={Star} sub={userId?`${averageFor(userId).count} community reviews`:'Sign in to build trust'}/></div>
        <div className="two-col"><div className="panel"><div className="panel-head"><div><div className="eyebrow">LATEST ACTIVITY</div><h3>Fresh from the exchange</h3></div><button className="text-btn" onClick={()=>go('exchange')}>View all <ChevronRight size={14}/></button></div>{listings.filter(l=>l.status==='open').slice(0,4).map(l=><ListingRow key={l.id} item={l} owner={userMap[l.owner_id]} onOpen={()=>go('exchange')}/>)}{!listings.some(l=>l.status==='open')&&<div className="empty compact-empty">No open listings yet. Be the first to post an offer.</div>}</div>
          <div className="panel"><div className="eyebrow">ACCOUNT ACCESS</div><h3>{profile?`Welcome, ${profile.username}`:'Join the network'}</h3>{profile?<><p className="muted">Your profile and activity are saved to the shared community database.</p><div className="connected"><Check size={18}/> CLOUD PROFILE ACTIVE</div><button className="secondary full" onClick={()=>go('settings')}>Manage profile <ChevronRight size={14}/></button></>:<><p className="muted">Create a free account to publish listings, message traders, save your blueprints and build reputation.</p><button className="primary full" onClick={()=>{setAuthMode('signup');setAuthOpen(true)}}>Sign in or create account <ChevronRight size={15}/></button><p className="tiny-note">Email confirmation may be required depending on the project’s Supabase settings.</p></>}</div></div>
        <div className="feature-grid"><Feature icon={BookOpen} title="Blueprint intelligence" text="Track learned plans, filter by category and monitor collection progress." onClick={()=>go('blueprints')}/><Feature icon={ArrowLeftRight} title="Community exchange" text="Browse in-game coordination, physical fan items and squad requests." onClick={()=>go('exchange')}/><Feature icon={ShieldCheck} title="Trust & safety" text="Trade-specific chat, verified-completion reviews and moderator reporting." onClick={()=>go('reputation')}/></div>
        <div className="safety-inline"><ShieldCheck size={20}/><div><b>Independent community platform</b><p>Not affiliated with Embark Studios. Blueprint progress is self-reported. The website does not connect to game accounts, transfer in-game items, hold funds or provide payment escrow. Always follow the game rules and applicable laws.</p></div></div>
      </section>}

      {tab==='blueprints'&&<section className="page"><PageTitle kicker="COLLECTION INTELLIGENCE" title="Blueprint tracker" desc="Mark what you have learned and keep your collection progress synced to your account."/>
        <div className="panel blueprint-summary"><div><div className="eyebrow">YOUR COLLECTION</div><strong>{learnedCount}<small> / {BLUEPRINTS.length}</small></strong><p>{learnedPercent}% of the starter catalog learned {userId?'· Synced to cloud':'· Sign in to save across devices'}</p></div><div className="progress-track"><span style={{width:`${learnedPercent}%`}}/></div><button className="secondary compact" onClick={()=>userId?run(async()=>{const {error}=await supabase.from('blueprint_progress').delete().eq('user_id',userId);if(error)throw error},'Blueprint progress reset.'):setAuthOpen(true)}>Reset</button></div>
        <div className="exchange-tools"><div className="searchbox"><Search size={16}/><input placeholder="Search blueprints…" value={blueprintSearch} onChange={e=>setBlueprintSearch(e.target.value)}/></div><div className="filter-tabs">{['All','Weapons','Weapon Mods','Augments','Quick Use','Gear & Utility','Crafting'].map(f=><button key={f} className={blueprintFilter===f?'chosen':''} onClick={()=>setBlueprintFilter(f)}>{f}</button>)}</div></div>
        <div className="blueprint-grid">{shownBlueprints.map(bp=><button key={bp.name} className={`blueprint-card ${blueprintProgress[bp.name]?'learned':''}`} onClick={()=>toggleBlueprint(bp)}><span className="bp-icon"><BookOpen size={17}/></span><span className="bp-copy"><b>{bp.name}</b><small>{bp.category} · {bp.detail}</small></span>{blueprintProgress[bp.name]?<CheckCircle2 className="bp-check" size={18}/>:<Plus size={17}/>}</button>)}</div>
        {!userId&&<div className="panel safety-inline"><Lock size={18}/><div><b>Save progress across devices</b><p>Sign in or create an account to sync your blueprint checklist to the cloud.</p><button className="primary compact" onClick={()=>setAuthOpen(true)}>Sign in</button></div></div>}
        <p className="tiny-note">Catalog note: this is a community-maintained 91-item starter catalog, not an official or automatically updated game database. The website does not read your game inventory.</p>
      </section>}

      {tab==='exchange'&&<section className="page"><PageTitle kicker="COMMUNITY MARKET BOARD" title="Raider exchange" desc="Coordinate free in-game giveaways, exchange lawful fan/community items, or recruit a squad."/>
        <div className="exchange-tools"><div className="searchbox"><Search size={16}/><input placeholder="Search listings, items or raider handles…" value={search} onChange={e=>setSearch(e.target.value)}/></div><div className="filter-tabs">{['All','In-game','Real-world','Squad'].map(f=><button key={f} className={listingFilter===f?'chosen':''} onClick={()=>setListingFilter(f)}>{f}</button>)}</div><button className="primary" onClick={openCreateListing}><Plus size={15}/> Create listing</button></div>
        <div className="listing-grid">{openListings.map(item=><ListingCard key={item.id} item={item} owner={userMap[item.owner_id]} rating={averageFor(item.owner_id)} mine={item.owner_id===userId} onRequest={()=>requestTrade(item)} onReport={()=>openReport(item)} onEdit={()=>editListing(item)} onClose={()=>closeListing(item)}/>)}</div>
        {!openListings.length&&<div className="empty">No listings match these filters. Try another search or create the first listing.</div>}
        <div className="safety-inline"><ShieldCheck size={20}/><div><b>Read before trading</b><p>In-game posts are for free drops, giveaways and co-op coordination only. Do not request or offer money, goods, services or anything else of value in exchange for in-game items; Embark prohibits trading in-game items for anything of value. <a href="https://id.embark.games/arc-raiders/support/faq/161-ban-and-enforcement-policy" target="_blank" rel="noreferrer">Read Embark's policy</a>. Real-world listings are community posts, not a checkout system; payment, shipping and disputes are handled independently. Never post passwords, verification codes, home addresses or payment-card details.</p></div></div>
      </section>}

      {tab==='trades'&&<section className="page"><PageTitle kicker="DEAL ROOM" title="My trades" desc="Manage requests, confirm both sides of a deal and keep messages attached to each trade."/>
        {!userId?<div className="panel empty"><Lock size={22}/><p>Sign in to view your trade requests and messages.</p><button className="primary" onClick={()=>setAuthOpen(true)}>Sign in</button></div>:<div className="trade-layout"><div className="panel"><div className="panel-head"><div><div className="eyebrow">YOUR ACTIVITY</div><h3>Trade requests</h3></div><span className="muted">{myTrades.length} total</span></div>{myTrades.map(t=><TradeRow key={t.id} trade={t} me={userId} selected={selectedTrade?.id===t.id} otherName={userMap[t.owner_id===userId?t.requester_id:t.owner_id]?.username} onSelect={()=>setSelectedTradeId(t.id)}/>)}{!myTrades.length&&<div className="empty compact-empty">You have no trade requests yet. Visit the exchange to contact a listing owner.</div>}</div>
          <div className="panel chat-panel">{selectedTrade?<><div className="panel-head"><div><div className="eyebrow">TRADE THREAD</div><h3>{selectedTrade.listing_title||listingMap[selectedTrade.listing_id]?.title||'Community trade'}</h3><span className={`status ${selectedTrade.status}`}>{selectedTrade.status}</span></div></div><div className="trade-meta"><span>Owner: {userMap[selectedTrade.owner_id]?.username||'Raider'}</span><span>Requester: {userMap[selectedTrade.requester_id]?.username||'Raider'}</span></div><div className="trade-actions wide">{selectedTrade.status==='requested'&&selectedTrade.owner_id===userId&&<><button className="primary compact" disabled={busy||isSuspended} onClick={()=>tradeAction('accept_trade',selectedTrade.id,'Trade accepted. The listing is now locked to this deal.')}>Accept & lock listing</button><button className="secondary compact" disabled={busy} onClick={()=>tradeAction('decline_trade',selectedTrade.id,'Trade request declined.')}>Decline</button></>}{['requested','accepted'].includes(selectedTrade.status)&&<button className="secondary compact" disabled={busy} onClick={()=>tradeAction('cancel_trade',selectedTrade.id,'Trade cancelled. If it was locked, the listing has reopened.')}>Cancel trade</button>}{selectedTrade.status==='accepted'&&<button className="primary compact" disabled={busy||isSuspended} onClick={()=>tradeAction('complete_trade',selectedTrade.id,'Your completion confirmation was recorded. The deal closes when both sides confirm.')}>Confirm completion</button>}{selectedTrade.status==='accepted'&&<span className="tiny-note">Confirmations: owner {selectedTrade.owner_confirmed?'✓':'—'} · requester {selectedTrade.requester_confirmed?'✓':'—'}</span>}</div>
              <div className="chat-messages">{selectedMessages.map(m=><div key={m.id} className={`chat-bubble ${m.sender_id===userId?'mine':''}`}><b>{userMap[m.sender_id]?.username||'Raider'}</b><p>{m.body}</p><small>{timeLabel(m.created_at)}</small></div>)}{!selectedMessages.length&&<div className="empty compact-empty">No messages yet. Use this private trade thread to coordinate.</div>}</div><form className="chat-compose" onSubmit={sendMessage}><input value={messageText} onChange={e=>setMessageText(e.target.value)} maxLength={4000} placeholder="Write a message…" disabled={!['requested','accepted'].includes(selectedTrade.status)||isSuspended}/><button className="primary compact" disabled={busy||!messageText.trim()||!['requested','accepted'].includes(selectedTrade.status)||isSuspended}><Send size={14}/></button></form>
              <div className="trade-confirm-state">{selectedTrade.status==='completed'?'Both sides confirmed. This trade is complete.':selectedTrade.status==='accepted'?'Listing reserved while both participants coordinate. The trade completes after both sides confirm.':'Messages are visible only to the participants in this trade.'}</div>
            </>:<div className="empty">Select a trade request to open its private conversation.</div>}</div></div>}
      </section>}

      {tab==='reputation'&&<section className="page"><PageTitle kicker="COMMUNITY TRUST" title="Reputation" desc="Reviews are tied to completed trades. A user can leave one review per trade."/>
        {userId&&<div className="panel review-compose"><div><div className="eyebrow">YOUR REPUTATION</div><div className="rating-large">{averageFor(userId).average} <small>/ 5</small></div><p className="muted">{averageFor(userId).count} reviews · {profile?.verified_trade_count||0} completed trades recorded</p></div><form className="stack-form" onSubmit={submitReview}><label>Completed trade<select required value={reviewDraft.tradeId} onChange={e=>setReviewDraft({...reviewDraft,tradeId:e.target.value})}><option value="">Choose a completed trade…</option>{myTrades.filter(t=>t.status==='completed'&&!reviews.some(r=>r.trade_id===t.id&&r.reviewer_id===userId)).map(t=><option key={t.id} value={t.id}>{t.listing_title||'Community trade'} · {dateLabel(t.created_at)}</option>)}</select></label><div className="form-row"><label>Rating<select value={reviewDraft.rating} onChange={e=>setReviewDraft({...reviewDraft,rating:Number(e.target.value)})}>{[5,4,3,2,1].map(n=><option key={n} value={n}>{n} star{n===1?'':'s'}</option>)}</select></label></div><label>Review<textarea rows="3" maxLength="1000" value={reviewDraft.comment} onChange={e=>setReviewDraft({...reviewDraft,comment:e.target.value})} placeholder="Describe the trade experience…"/></label><button className="primary" disabled={busy||!reviewDraft.tradeId}>Submit review</button></form></div>}
        <div className="panel admin-panel"><div className="panel-head"><div><div className="eyebrow">COMMUNITY FEEDBACK</div><h3>Recent reviews</h3></div><span className="muted">{reviews.length} total</span></div>{reviews.map(r=><Review key={r.id} review={r} reviewer={userMap[r.reviewer_id]} reviewee={userMap[r.reviewee_id]}/>)}{!reviews.length&&<div className="empty compact-empty">No reviews have been posted yet. Reviews become available after both traders confirm completion.</div>}</div>
      </section>}

      {tab==='moderation'&&<section className="page"><PageTitle kicker="COMMUNITY OPERATIONS" title="Moderation" desc="Review member reports, remove unsafe listings and suspend accounts that violate community rules."/>
        {isAdmin?<><div className="stat-grid"><Stat label="Open reports" value={reports.filter(r=>r.status==='open').length} icon={Flag} sub="Awaiting moderator review"/><Stat label="Open listings" value={listings.filter(l=>l.status==='open').length} icon={Package} sub="Community board"/><Stat label="Registered raiders" value={profiles.length} icon={Users} sub="Cloud profiles"/><Stat label="Suspended accounts" value={profiles.filter(p=>p.suspended).length} icon={Ban} sub="Restricted access"/></div>
          <div className="panel"><div className="panel-head"><div><div className="eyebrow">SAFETY QUEUE</div><h3>Member reports</h3></div></div>{reports.map(r=><div className="report-row" key={r.id}><div><b>{r.reason}</b><span>{r.details||'No additional details'} · {dateLabel(r.created_at)}</span><small>Reporter: {userMap[r.reporter_id]?.username||'Unknown'} · Target: {userMap[r.reported_user_id]?.username||'—'}</small><small>Status: {r.status}</small></div><div className="trade-actions"><button className="secondary compact" disabled={busy||r.status==='reviewing'} onClick={()=>moderateReport(r.id,'reviewing')}>Review</button><button className="primary compact" disabled={busy||r.status==='resolved'} onClick={()=>moderateReport(r.id,'resolved')}>Resolve</button><button className="secondary compact" disabled={busy||r.status==='dismissed'} onClick={()=>moderateReport(r.id,'dismissed')}>Dismiss</button></div></div>)}{!reports.length&&<div className="empty compact-empty">The report queue is clear.</div>}</div>
          <div className="panel admin-panel"><div className="panel-head"><div><div className="eyebrow">ACCOUNT & LISTING CONTROLS</div><h3>Community members</h3></div></div>{profiles.map(p=><div className="user-row" key={p.id}><span><b>{p.username} {p.role==='admin'?'· ADMIN':''}</b><small>{p.bio||'No bio'} · {p.verified_trade_count} completed trades · {averageFor(p.id).average} / 5</small><small>{p.suspended?'SUSPENDED':'ACTIVE'}</small></span><div className="trade-actions">{p.id!==userId&&p.role!=='admin'&&<button className={p.suspended?'primary compact':'danger-btn compact'} disabled={busy} onClick={()=>suspendUser(p.id,!p.suspended)}>{p.suspended?'Reinstate':'Suspend account'}</button>}</div></div>)}</div>
          <div className="panel admin-panel"><div className="panel-head"><div><div className="eyebrow">CONTENT REVIEW</div><h3>Listings</h3></div></div>{listings.map(l=><div className="report-row" key={l.id}><div><b>{l.title}</b><span>{l.category} · {userMap[l.owner_id]?.username||'Unknown'} · {l.status}</span></div><div className="trade-actions">{l.status!=='removed'?<button className="danger-btn compact" disabled={busy} onClick={()=>moderateListing(l.id,'removed')}>Remove</button>:<button className="secondary compact" disabled={busy} onClick={()=>moderateListing(l.id,'open')}>Restore</button>}</div></div>)}{!listings.length&&<div className="empty compact-empty">No listings yet.</div>}</div>
          <div className="panel admin-panel"><div className="panel-head"><div><div className="eyebrow">ADMIN AUDIT LOG</div><h3>Recent moderator actions</h3></div><span className="muted">Latest 50</span></div>{auditEntries.map(a=><div className="report-row" key={a.id}><div><b>{a.action.replaceAll('_',' ')}</b><span>{a.target_type} · {a.target_id}</span></div><small>{timeLabel(a.created_at)}</small></div>)}{!auditEntries.length&&<div className="empty compact-empty">No moderation actions have been recorded.</div>}</div>
        </>:<div className="panel"><h3>Moderator access required</h3><p className="muted">This page is available only to accounts with the administrator role. Ask the project owner to grant moderator access in the Supabase SQL Editor.</p></div>}
      </section>}

      {tab==='settings'&&<section className="page"><PageTitle kicker="PERSONAL CONFIGURATION" title="Settings" desc="Update your public profile, manage your session and customize the interface."/>
        <div className="panel settings-panel"><div><h3>Profile</h3><p className="muted">{session?`Signed in as ${session.user.email}`:'You are browsing as a guest.'}</p></div>{session?<form className="stack-form" onSubmit={saveProfile}><label>Display name<input required minLength="3" maxLength="24" value={profileDraft.username} onChange={e=>setProfileDraft({...profileDraft,username:e.target.value})}/></label><label>About you<textarea maxLength="300" value={profileDraft.bio} onChange={e=>setProfileDraft({...profileDraft,bio:e.target.value})} placeholder="Add a short profile bio…"/></label><div className="form-row"><button className="primary" disabled={busy}>Save profile</button><button type="button" className="secondary" onClick={signOut}>Sign out</button></div></form>:<button className="primary" onClick={()=>setAuthOpen(true)}>Sign in / create account</button>}
          <div className="setting-divider"/><div><h3>Interface theme</h3><p className="muted">Choose a light or dark view.</p></div><div className="mode-switch"><button className={theme==='dark'?'selected':''} onClick={()=>setTheme('dark')}>Dark</button><button className={theme==='light'?'selected':''} onClick={()=>setTheme('light')}>Light</button></div><div><h3>Accent color</h3><p className="muted">Change highlights and buttons.</p></div><input aria-label="Accent color" type="color" value={accent} onChange={e=>setAccent(e.target.value)}/>
          <div className="setting-divider"/><div><h3>Account security</h3><p className="muted">Use password reset if you cannot sign in.</p></div>{session?<button className="secondary" onClick={async()=>{const {error}=await supabase.auth.resetPasswordForEmail(session.user.email,{redirectTo:window.location.href.split(/[?#]/)[0]});if(error)notify(error.message);else notify('Password reset email sent.')}}>Send password reset</button>:<span className="muted">Sign in to manage security.</span>}<div className="setting-divider"/><div><h3>Policies & community standards</h3><p className="muted">Review the rules before posting or contacting another raider.</p></div><div className="form-row"><a className="secondary policy-link" href="./terms.html" target="_blank" rel="noreferrer">Terms of use</a><a className="secondary policy-link" href="./privacy.html" target="_blank" rel="noreferrer">Privacy policy</a><a className="secondary policy-link" href="./community-rules.html" target="_blank" rel="noreferrer">Community rules</a></div>
        </div>
        <div className="panel safety-inline"><CircleHelp size={20}/><div><b>Platform boundaries</b><p>RAIDER EXCHANGE is a community coordination tool. It does not connect to Embark or Steam accounts, verify game ownership, process payments, offer escrow, or guarantee that a trade will complete. Do not share sensitive personal or account information in listings or chat.</p></div></div>
      </section>}
      <footer>RAIDER EXCHANGE <span>INDEPENDENT COMMUNITY PROJECT · NOT AFFILIATED WITH EMBARK STUDIOS</span></footer>
    </main>

    {newPasswordOpen&&<div className="modal-backdrop"><div className="auth-modal"><div className="eyebrow">ACCOUNT SECURITY</div><h2>Choose a new password</h2><form className="stack-form" onSubmit={saveNewPassword}><label>New password<input type="password" required minLength="8" autoComplete="new-password" value={newPassword} onChange={e=>setNewPassword(e.target.value)} placeholder="At least 8 characters"/></label><button className="primary full" disabled={busy}>Update password</button></form><p className="tiny-note">After the password is updated, you can continue using your account.</p></div></div>}

    {authOpen&&<div className="modal-backdrop" onClick={()=>{setAuthOpen(false);setAuthError('');setForgotMode(false)}}><div className="auth-modal" onClick={e=>e.stopPropagation()}><div className="panel-head"><div><div className="eyebrow">COMMUNITY IDENTITY</div><h2>{forgotMode?'Reset your password':authMode==='signin'?'Welcome back':'Create your account'}</h2></div><button className="icon-btn" onClick={()=>{setAuthOpen(false);setForgotMode(false);setAuthError('')}}><X size={18}/></button></div>
      {!forgotMode&&<div className="mode-switch"><button className={authMode==='signin'?'selected':''} onClick={()=>{setAuthMode('signin');setAuthError('')}}>Sign in</button><button className={authMode==='signup'?'selected':''} onClick={()=>{setAuthMode('signup');setAuthError('')}}>Create account</button></div>}
      <form className="stack-form" onSubmit={signInOrUp}>{authMode==='signup'&&!forgotMode&&<label>Display name<input required minLength="3" maxLength="24" value={authForm.username} onChange={e=>setAuthForm({...authForm,username:e.target.value})} placeholder="Your raider handle"/></label>}<label>Email<input type="email" required value={authForm.email} onChange={e=>setAuthForm({...authForm,email:e.target.value})} placeholder="you@example.com"/></label>{!forgotMode&&<label>Password<input type="password" required minLength="8" value={authForm.password} onChange={e=>setAuthForm({...authForm,password:e.target.value})} placeholder="At least 8 characters"/></label>}{authError&&<p className="form-error">{authError}</p>}<button className="primary full" disabled={busy}>{busy?'Please wait…':forgotMode?'Send reset email':authMode==='signin'?'Sign in':'Create account'}</button></form>
      {authMode==='signin'&&!forgotMode&&<button className="text-btn forgot-link" onClick={()=>{setForgotMode(true);setAuthError('')}}>Forgot password?</button>}{forgotMode&&<button className="text-btn forgot-link" onClick={()=>setForgotMode(false)}>Back to sign in</button>}
      <p className="tiny-note">Your account is managed securely by Supabase Auth. If email confirmation is enabled, check your inbox before signing in.</p></div></div>}

    {listingOpen&&<div className="modal-backdrop" onClick={()=>setListingOpen(false)}><div className="auth-modal wide-modal" onClick={e=>e.stopPropagation()}><div className="panel-head"><div><div className="eyebrow">COMMUNITY BOARD</div><h2>{listingEditId?'Edit listing':'Create a listing'}</h2></div><button className="icon-btn" onClick={()=>setListingOpen(false)}><X size={18}/></button></div><form className="stack-form" onSubmit={saveListing}><label>Listing title<input required minLength="3" maxLength="80" value={listingDraft.title} onChange={e=>setListingDraft({...listingDraft,title:e.target.value})} placeholder="What are you offering or looking for?"/></label><div className="form-row"><label>Category<select value={listingDraft.category} onChange={e=>{const category=e.target.value;setListingDraft({...listingDraft,category,listing_type:category==='In-game'&&listingDraft.listing_type==='Looking for'?'Offering':category!=='In-game'&&listingDraft.listing_type==='Free giveaway wanted'?'Looking for':listingDraft.listing_type})}}><option>In-game</option><option>Real-world</option><option>Squad</option></select></label><label>Listing type<select value={listingDraft.listing_type} onChange={e=>setListingDraft({...listingDraft,listing_type:e.target.value})}><option>Offering</option>{listingDraft.category==='In-game'?<option>Free giveaway wanted</option>:<option>Looking for</option>}<option>Looking for players</option></select></label></div><label>Item or subject (optional)<input maxLength="80" value={listingDraft.item_name} onChange={e=>setListingDraft({...listingDraft,item_name:e.target.value})} placeholder="Blueprint, fan item, role…"/></label><label>Description<textarea required minLength="10" maxLength="1500" rows="4" value={listingDraft.description} onChange={e=>setListingDraft({...listingDraft,description:e.target.value})} placeholder="Describe a free drop/giveaway or squad coordination only. Do not offer or request anything of value in exchange for in-game items. Never include passwords, codes, private addresses or payment details."/></label><label>{listingDraft.category==='In-game'?'Giveaway / squad coordination notes (optional)':'Exchange preferences / notes (optional)'}<textarea maxLength="700" rows="2" value={listingDraft.trade_notes} onChange={e=>setListingDraft({...listingDraft,trade_notes:e.target.value})} placeholder="Preferred platform, time window, availability and safety notes…"/></label><p className="tiny-note">{listingDraft.category==='In-game'?'IN-GAME: free giveaways and co-op coordination only. You may not request or offer money, goods, services or anything else of value in exchange for in-game items or accounts.':listingDraft.category==='Real-world'?'REAL-WORLD: community fan items only. No in-game items, game accounts, counterfeit or prohibited goods. Payment and delivery are arranged independently.':'SQUAD: recruit teammates and coordinate play respectfully.'} This website does not process payments or provide escrow.</p><button className="primary" disabled={busy}>{listingEditId?'Save changes':'Publish listing'}</button></form></div></div>}

    {reportOpen&&<div className="modal-backdrop" onClick={()=>setReportOpen(false)}><div className="auth-modal" onClick={e=>e.stopPropagation()}><div className="panel-head"><div><div className="eyebrow">SAFETY REPORT</div><h2>Report a concern</h2></div><button className="icon-btn" onClick={()=>setReportOpen(false)}><X size={18}/></button></div><form className="stack-form" onSubmit={submitReport}><label>Reason<select value={reportDraft.reason} onChange={e=>setReportDraft({...reportDraft,reason:e.target.value})}><option>Scam or fraud</option><option>Harassment or threats</option><option>Misleading listing</option><option>Prohibited or unsafe item</option><option>Spam</option><option>Other safety concern</option></select></label><label>Details<textarea required minLength="10" maxLength="1500" rows="4" value={reportDraft.details} onChange={e=>setReportDraft({...reportDraft,details:e.target.value})} placeholder="Tell moderators what happened. Do not include passwords or financial details."/></label><button className="primary" disabled={busy}>Send report</button></form></div></div>}
  </div>
}

function SetupScreen(){return <div className="setup-screen"><div className="setup-card"><div className="brand setup-brand"><div className="brand-mark"><Swords size={22}/></div><div><b>RAIDER</b><span>EXCHANGE</span></div></div><div className="eyebrow">ONE-TIME PROJECT SETUP</div><h1>Connect your community network.</h1><p>The site is installed, but it needs your Supabase project details before it can securely create accounts or share listings, trades and messages between visitors.</p><ol><li>Create a Supabase project at <a href="https://supabase.com/dashboard" target="_blank" rel="noreferrer">supabase.com/dashboard <ExternalLink size={12}/></a>.</li><li>Open <b>SQL Editor</b> and run the complete <code>supabase/schema.sql</code> file included in this ZIP.</li><li>Copy the Project URL and anon/publishable key from <b>Project Settings → API</b>.</li><li>In your Vercel project, add <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code>, then redeploy.</li></ol><div className="setup-note"><ShieldCheck size={18}/><span>Only the public anon/publishable key belongs in frontend environment variables. Never add your Supabase service-role key here.</span></div><p className="tiny-note">For local development, copy <code>.env.example</code> to <code>.env.local</code>, fill in the same two values, then run <code>npm install</code> and <code>npm run dev</code>.</p></div></div>}

function Stat({label,value,icon:Icon,sub}){return <div className="stat-card"><div className="stat-icon"><Icon size={18}/></div><span>{label}</span><strong>{value}</strong><small>{sub}</small></div>}
function PageTitle({kicker,title,desc}){return <div className="page-title"><div className="eyebrow">{kicker}</div><h1>{title}</h1><p>{desc}</p></div>}
function Feature({icon:Icon,title,text,onClick}){return <button className="feature-card" onClick={onClick}><Icon size={22}/><b>{title}</b><span>{text}</span><ChevronRight size={16}/></button>}
function ListingRow({item,owner,onOpen}){return <div className="activity-row"><div className="activity-icon"><ArrowLeftRight size={17}/></div><div className="activity-copy"><b>{item.title}</b><span>{item.category} · {owner?.username||'Raider'}</span></div><button className="text-btn" onClick={onOpen}>Open <ChevronRight size={14}/></button></div>}
function ListingCard({item,owner,rating,mine,onRequest,onReport,onEdit,onClose}){return <article className="listing-card"><div className="listing-top"><span className="category-tag">{item.category} · {item.listing_type}</span><span className="open-tag"><i/> OPEN</span></div><h3>{item.title}</h3>{item.item_name&&<div className="listing-item-name">{item.item_name}</div>}<p>{item.description}</p>{item.trade_notes&&<div className="trade-notes">NOTE · {item.trade_notes}</div>}<div className="listing-footer"><div className="seller"><div className="avatar tiny">{initials(owner?.username)}</div><span>{owner?.username||'Raider'} <small>· {rating.average} ★ ({rating.count})</small></span></div><div className="listing-buttons">{mine?<><button className="secondary compact" onClick={onEdit}><Edit3 size={13}/> Edit</button><button className="secondary compact" onClick={onClose}>Close</button></>:<><button className="secondary compact" onClick={onReport} title="Report listing"><Flag size={13}/></button><button className="primary compact" onClick={onRequest}>{item.category==='In-game'?'Request giveaway':'Request exchange'}</button></>}</div></div><small className="listing-date">Posted {dateLabel(item.created_at)}</small></article>}
function TradeRow({trade,me,selected,otherName,onSelect}){const isIncoming=trade.owner_id===me;return <button className={`trade-row trade-row-button ${selected?'selected':''}`} onClick={onSelect}><span className="trade-row-main"><b>{trade.listing_title||'Community trade'}</b><span>{isIncoming?'Request from':'Request to'} {otherName||'Raider'} · {dateLabel(trade.created_at)}</span></span><em className={`status ${trade.status}`}>{trade.status}</em></button>}
function Review({review,reviewer,reviewee}){return <div className="review-row"><div><b>{reviewer?.username||'Raider'} <small>→ {reviewee?.username||'Raider'}</small></b><span>{'★'.repeat(review.rating)}{'☆'.repeat(5-review.rating)} · {dateLabel(review.created_at)}</span><p>{review.comment||'No written comment.'}</p></div></div>}
