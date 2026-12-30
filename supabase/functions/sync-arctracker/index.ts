import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const corsHeaders={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS","Content-Type":"application/json"};
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:corsHeaders});
Deno.serve(async(req)=>{
  if(req.method==="OPTIONS")return new Response("ok",{headers:corsHeaders});
  if(req.method!=="POST")return json({error:"Method not allowed"},405);
  const authorization=req.headers.get("Authorization");
  if(!authorization?.startsWith("Bearer "))return json({error:"Sign in to Raider Exchange first."},401);
  const supabaseUrl=Deno.env.get("SUPABASE_URL");
  const supabaseKey=Deno.env.get("SUPABASE_ANON_KEY")||Deno.env.get("SUPABASE_PUBLISHABLE_KEY");
  const appKey=(Deno.env.get("ARC_TRACKER_APP_KEY")||"").trim();
  if(!supabaseUrl||!supabaseKey)return json({error:"Supabase function environment is incomplete. Check SUPABASE_URL and SUPABASE_ANON_KEY/PUBLISHABLE_KEY."},503);
  if(!appKey.startsWith("arc_k1_"))return json({error:"The administrator has not configured ARC_TRACKER_APP_KEY with the Raider Exchange app key (arc_k1_…). Add it under Supabase Edge Function secrets."},503);
  const sb=createClient(supabaseUrl,supabaseKey,{global:{headers:{Authorization:authorization}},auth:{persistSession:false,autoRefreshToken:false}});
  const {data:{user},error:authError}=await sb.auth.getUser();
  if(authError||!user)return json({error:"Your Raider Exchange sign-in has expired. Sign in again."},401);
  let body:{userKey?:string};try{body=await req.json()}catch{return json({error:"Invalid sync request body."},400)}
  const userKey=String(body.userKey||"").trim().replace(/^Bearer\\s+/i,"").replace(/[\\s\\u200B-\\u200D\\uFEFF]/g,"");
  if(!userKey.startsWith("arc_u1_")||userKey.length<16||/[^\\x21-\\x7E]/.test(userKey)){
    return json({error:"Enter the full ARC Tracker personal key beginning with arc_u1_. The arc_k1_ key is the app key and belongs in Supabase secrets."},400);
  }
  try{
    const upstream=await fetch("https://arctracker.io/api/v2/user/blueprints?locale=en&filter=learned",{
      headers:{"X-App-Key":appKey,"Authorization":`Bearer ${userKey}`,"Accept":"application/json"},
      signal:AbortSignal.timeout(20000)
    });
    const raw=await upstream.text();let result:any;
    try{result=JSON.parse(raw)}catch{result={message:"ARC Tracker returned a non-JSON response."}}
    if(!upstream.ok){
      const message=result?.error?.message||result?.message||"ARC Tracker rejected the sync request.";
      const status=[400,401,403,404,429].includes(upstream.status)?upstream.status:upstream.status>=500?502:400;
      return json({error:message,code:result?.error?.code||null,upstreamStatus:upstream.status},status);
    }
    return json({source:"ARC Tracker",result:result?.data??result});
  }catch(error){
    if(error instanceof DOMException&&error.name==="TimeoutError")return json({error:"ARC Tracker took too long to respond. Wait a moment and try again."},504);
    return json({error:"Could not reach ARC Tracker. Please try again."},502);
  }
});
