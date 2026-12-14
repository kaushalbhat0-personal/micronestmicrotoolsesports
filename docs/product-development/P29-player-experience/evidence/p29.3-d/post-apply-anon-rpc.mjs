import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
const env = Object.fromEntries(readFileSync(".env","utf8").split(/\r?\n/).filter(l=>l&&!l.startsWith("#")&&l.includes("=")).map(l=>{const i=l.indexOf("=");return[l.slice(0,i).trim(),l.slice(i+1).trim().replace(/^"|"$/g,"")];}));
const url=env.NEXT_PUBLIC_SUPABASE_URL; const anon=env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
if(!url.includes("knniommcyyhbyiwljisk")) throw new Error("wrong project");
const c=createClient(url,anon,{auth:{persistSession:false}});
const def=await c.rpc("search_teams",{p_game:null,p_region:null,p_query:null,p_limit:24,p_offset:0});
const rec=await c.rpc("search_teams",{p_game:null,p_region:null,p_query:null,p_limit:24,p_offset:0,p_recruiting:true});
const slug=await c.rpc("get_team_by_slug",{p_slug:"does-not-exist-p293d"});
console.log(JSON.stringify({
  defaultOk:!def.error, defaultErr:def.error?.message??null, defaultCount:def.data?.length??null,
  recruitingOk:!rec.error, recruitingErr:rec.error?.message??null, recruitingCount:rec.data?.length??null,
  allRecruitingTrue: Array.isArray(rec.data)?rec.data.every(r=>r.recruiting===true):null,
  slugOk:!slug.error, slugEmpty: Array.isArray(slug.data)?slug.data.length===0:slug.data==null,
},null,2));
