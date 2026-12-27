// Node 24.2+. One invocation checks one filter and can deliver at most one page.
// The CLI never authorizes a payment. The importing application owns its wallet.
import { check, quote, rpc } from "./watch.mjs";
import { mkdir, readFile, rename, writeFile, open, unlink } from "node:fs/promises";
import { join } from "node:path";
import { createHash, randomUUID } from "node:crypto";

const origin="https://api.grid904.com";
const usdc="0x833589fcd6edb6e08f4c7c32d4f71b54bda02913";
const seller="0x622124db00a7ad96abdd637bdfc3983df42640da";
const digest = value => createHash("sha256").update(JSON.stringify(value)).digest("hex");
const read = async path => {
  try { return JSON.parse(await readFile(path,"utf8")); }
  catch(e){ if(e.code!=="ENOENT") throw e; return null; }
};
async function save(path, obj) {
  const tmp=path+"."+randomUUID();
  await writeFile(tmp,JSON.stringify(obj,null,2)+"\n",{flag:"wx",mode:0o600,flush:true});
  await rename(tmp,path);
}
function checkedQuote(required,feed,args) {
  const url=new URL(required.resource.url);
  const target=new URL("/v1/feeds/"+feed,origin);
  target.search=new URLSearchParams(args);
  url.searchParams.sort(); target.searchParams.sort();
  if(url.href!==target.href || required.x402Version!==2) throw Error("Unexpected resource or protocol");
  const option=required.accepts.find(x=>x.scheme==="exact" && x.network==="eip155:8453"
    && x.asset?.toLowerCase()===usdc && x.payTo?.toLowerCase()===seller
    && typeof x.amount==="string" && /^[1-9]\d{0,15}$/.test(x.amount));
  if(!option) throw Error("No matching Base USDC offer");
  return {...required,accepts:[option]};
}
const remote={
  check,quote,
  async redeem(feed,args,payment) {
    const result=await rpc("feed_"+feed.replaceAll("-","_"),args,payment);
    if(result.isError) throw Error("Reconcile payment before retrying");
    return result.structuredContent?.data ?? result.structuredContent;
  }
};
export async function monitor({feed, watch="", dir=".grid904", snapshot=false,
    capMicros=0, authorize, client=remote}) {
  if(!/^[a-z][a-z0-9-]{0,70}$/.test(feed)||typeof watch!=="string"||watch.length>810)
    throw Error("Invalid feed or watch");
  if(!Number.isSafeInteger(capMicros)||capMicros<0) throw Error("Invalid run cap");
  const id=digest([feed,watch]);
  await mkdir(dir,{recursive:true,mode:0o700});
  const path=join(dir,id+".json"), lock=path+".lock";
  const handle=await open(lock,"wx",0o600);
  try {
    const state=await read(path) ?? {feed,watch};
    if(state.feed!==feed||state.watch!==watch) throw Error("State mismatch");
    if(state.pending) throw Error("Pending settlement "+state.pending+" — reconcile before another purchase");
    const args=watch?{watch}:{};
    if(state.cursor) args.cursor=state.cursor;
    else if(state.start){
      if(state.start!=="snapshot") args.since=state.start;
    } else if(!snapshot) {
      const initial=await client.check(feed,args);
      if(initial.slug!==feed||!initial.available||!Number.isFinite(Date.parse(initial.last_change))) throw Error("Cannot establish baseline");
      args.since=initial.last_change;
    }
    const info=await client.check(feed,args);
    if(info.slug!==feed||!info.available||typeof info.changed!=="boolean"||!info.version)
      throw Error("Feed unavailable or unexpected response");
    const summary={feed,watch,version:info.version,matching:info.remaining??info.matching,next:info.next_check};
    if(!info.changed) {
      if(!info.next_cursor || info.matching!==0) throw Error("Missing or inconsistent checkpoint");
      await save(path,{feed,watch,cursor:info.next_cursor});
      return {...summary,status:state.cursor?"unchanged":"baseline"};
    }
    // Persist the comparison point on the very first match, even if no signer is present.
    if(!state.cursor && !state.start) {
      state.start=args.since??"snapshot";
      await save(path,state);
    }
    const offer=checkedQuote(await client.quote(feed,args),feed,args);
    const amount=Number(offer.accepts[0].amount);
    if(!Number.isSafeInteger(amount)) throw Error("Invalid amount");
    const ticket={...summary,amountMicros:amount,url:offer.resource.url};
    if(!authorize || amount>capMicros) return {...ticket,status:authorize?"limit":"unsigned"};
    const delivery=digest([id,args,info.version]);
    const payment=await authorize(offer,{...ticket,delivery});
    if(!payment) return {...ticket,status:"declined"};
    await save(path,{...state,pending:delivery,amountMicros:amount});
    const page=await client.redeem(feed,args,payment);
    if(page?.slug!==feed || page.version!==info.version || !page.next_cursor ||
      !Array.isArray(page.records)||page.records.length<1||page.records.length>100||
      page.next_cursor===args.cursor || typeof page.more!=="boolean"){
      // Retain received data even if a new observation arrived between check and redemption.
      if(page) await save(join(dir,delivery+".review.json"),page);
      throw Error("Unexpected paid page — reconcile before retrying");
    }
    const output=join(dir,delivery+".page.json");
    await save(output,{delivery,feed,watch,amountMicros:amount,page});
    await save(path,{feed,watch,cursor:page.next_cursor,last:delivery});
    return {...ticket,status:"delivered",delivery,output,more:page.more};
  } finally {
    await handle.close();
    await unlink(lock);
  }
}
if(import.meta.main){
  const [feed,watch="",mode]=process.argv.slice(2);
  if(!feed || mode && mode!=="--snapshot") throw Error('Usage: node monitor.mjs FEED "WATCH" [--snapshot]');
  console.log(JSON.stringify(await monitor({feed,watch,snapshot:mode==="--snapshot"}),null,2));
}
