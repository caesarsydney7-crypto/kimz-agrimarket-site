import { createClient } from "npm:@supabase/supabase-js@2";
const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const admin = createClient(supabaseUrl, serviceRoleKey, { auth: { persistSession: false, autoRefreshToken: false } });
const cors = {"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, apikey, content-type, x-kimz-api-key, x-kimz-device-key","Access-Control-Allow-Methods":"GET, POST, OPTIONS","Content-Type":"application/json; charset=utf-8"};
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:cors});
async function sha256(value:string){const d=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(value));return Array.from(new Uint8Array(d)).map(b=>b.toString(16).padStart(2,"0")).join("");}
function routeOf(url:URL){const p=url.pathname.split("/").filter(Boolean);const i=p.indexOf("kimz-integrations");return(i>=0?p.slice(i+1):p).join("/");}
Deno.serve(async(req:Request)=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers:cors});
 const route=routeOf(new URL(req.url));
 if(req.method==="POST"&&route==="iot/ingest"){
  const key=req.headers.get("x-kimz-device-key")||"";if(key.length<20)return json({error:"Device key required"},401);
  const {data:device,error:lookupError}=await admin.from("kimz_iot_devices").select("id,status").eq("device_key_hash",await sha256(key)).maybeSingle();
  if(lookupError||!device||device.status!=="active")return json({error:"Unknown or inactive device"},401);
  let body:Record<string,unknown>;try{body=await req.json();}catch{return json({error:"Invalid JSON body"},400);}
  const metric=String(body.metric||"").trim().slice(0,80),n=body.numeric_value;
  const numericValue=n===null||n===undefined||n===""?null:Number(n),textValue=body.text_value===undefined?null:String(body.text_value).slice(0,500);
  if(!metric||(numericValue===null&&textValue===null)||(numericValue!==null&&!Number.isFinite(numericValue)))return json({error:"Provide metric and valid numeric_value or text_value"},400);
  const observed=body.observed_at?new Date(String(body.observed_at)):new Date();
  if(Number.isNaN(observed.getTime())||observed.getTime()>Date.now()+300000)return json({error:"Invalid observed_at timestamp"},400);
  const {data,error}=await admin.from("kimz_iot_readings").insert({device_id:device.id,metric,numeric_value:numericValue,text_value:textValue,unit:body.unit?String(body.unit).slice(0,24):null,observed_at:observed.toISOString(),quality_status:"unverified",metadata:body.metadata&&typeof body.metadata==="object"?body.metadata:{}}).select("id,device_id,metric,numeric_value,text_value,unit,observed_at,quality_status").single();
  if(error)return json({error:"Telemetry could not be stored"},500);
  await admin.from("kimz_iot_devices").update({last_seen_at:new Date().toISOString()}).eq("id",device.id);
  return json({ok:true,reading:data},201);
 }
 if(req.method!=="GET")return json({error:"Method not allowed"},405);
 const key=req.headers.get("x-kimz-api-key")||"";if(key.length<24)return json({error:"API key required"},401);
 const {data:client,error:clientError}=await admin.from("kimz_api_clients").select("id,scopes,rate_limit_per_minute").eq("key_hash",await sha256(key)).eq("status","active").maybeSingle();
 if(clientError||!client)return json({error:"Invalid or revoked API key"},401);
 const {data:allowed,error:quotaError}=await admin.rpc("kimz_consume_api_quota",{p_client_id:client.id,p_limit:client.rate_limit_per_minute});
 if(quotaError)return json({error:"Rate limit service unavailable"},503);if(!allowed)return json({error:"Rate limit exceeded"},429);
 await admin.from("kimz_api_clients").update({last_used_at:new Date().toISOString()}).eq("id",client.id);
 if(route==="v1/catalog/products"||route==="v1/inventory"){
  const scope=route==="v1/inventory"?"inventory:read":"catalog:read";if(!(client.scopes||[]).includes(scope))return json({error:"Missing scope: "+scope},403);
  const fields=route==="v1/inventory"?"id,name,stock_quantity,unit,district,updated_at":"id,name,description,price,currency,unit,district,region,created_at";
  const {data,error}=await admin.from("products").select(fields).eq("status","active").order("created_at",{ascending:false}).limit(100);
  if(error)return json({error:"Catalogue query failed"},500);return json({data:data||[],count:(data||[]).length,limit:100});
 }
 if(route==="v1/tenders"){
  if(!(client.scopes||[]).includes("tenders:read"))return json({error:"Missing scope: tenders:read"},403);
  const {data,error}=await admin.from("kimz_procurement_tenders").select("tender_reference,title,commodity,quantity,unit,delivery_district,closing_at,requirements").eq("status","open").order("closing_at",{ascending:true}).limit(100);
  if(error)return json({error:"Tender query failed"},500);return json({data:data||[],count:(data||[]).length,limit:100});
 }
 return json({error:"Unknown route",available:["GET /v1/catalog/products","GET /v1/inventory","GET /v1/tenders","POST /iot/ingest"]},404);
});
