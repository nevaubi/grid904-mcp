import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp,readFile,rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { monitor } from "./monitor.mjs";

async function scenario(t){
  const dir=await mkdtemp(join(tmpdir(),"g904-test-"));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  const feed="model-pricing", watch="openai";
  const events=[];
  const client={
    async check(slug,args){
      events.push(["check",args]);
      const same=args.since||args.cursor==="next";
      return {slug,version:"42",available:true,last_change:"2026-12-26T12:00:00Z",matching:same?0:1,changed:!same,next_cursor:same?"next":null};
    },
    async quote(slug,args){
      events.push(["quote",args]);
      return {x402Version:2,resource:{url:"https://api.grid904.com/v1/feeds/"+slug+"?"+new URLSearchParams(args)},
        accepts:[{scheme:"exact",network:"eip155:8453",amount:"20000",asset:"0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
          payTo:"0x622124Db00a7ad96AbDD637bDFc3983dF42640da"}]};
    },
    async redeem(slug){
      events.push(["redeem"]);
      return {slug,version:"42",next_cursor:"next",records:[{key:"one"}],more:false};
    }
  };
  const authorize=async offer=>{events.push(["sign"]);assert.equal(offer.accepts.length,1);return {test:true}};
  return {client,events,run:opts=>monitor({feed,dir,watch,authorize,capMicros:20000,client,...opts})};
}
test("baseline then unchanged never calls wallet or quote",async t=>{
  const {events,run}=await scenario(t);
  assert.equal((await run()).status,"baseline");
  assert.equal((await run()).status,"unchanged");
  assert.ok(events.every(([kind])=>kind==="check"));
});
test("snapshot persists through unsigned quote, cap and user refusal",async t=>{
  const {events,run}=await scenario(t);
  assert.equal((await run({snapshot:true,authorize:undefined})).status,"unsigned");
  assert.equal((await run({capMicros:19999})).status,"limit");
  assert.equal((await run({authorize:async()=>null})).status,"declined");
  assert.ok(!events.some(([kind])=>["sign","redeem"].includes(kind)));
});
test("one authorized page exported once, next run uses cursor",async t=>{
  const {events,run}=await scenario(t);
  const r=await run({snapshot:true});
  assert.equal(JSON.parse(await readFile(r.output,"utf8")).page.records[0].key,"one");
  assert.equal((await run()).status,"unchanged");
  assert.equal(events.filter(([kind])=>kind==="redeem").length,1);
  assert.equal(events.at(-1)[1].cursor,"next");
});
test("never retry an uncertain signed submission",async t=>{
  const {client,events,run}=await scenario(t);
  client.redeem=async()=>{throw Error("timeout")};
  await assert.rejects(run({snapshot:true}),/timeout/);
  await assert.rejects(run(),/Pending settlement/);
  assert.equal(events.filter(([kind])=>kind==="sign").length,1);
});
test("reject a different resource or recipient before signing",async t=>{
  const {client,events,run}=await scenario(t);
  const get=client.quote;
  client.quote=async(...args)=>{const offer=await get(...args);offer.resource.url+="&extra=1";return offer};
  await assert.rejects(run({snapshot:true}),/resource/);
  client.quote=async(...args)=>{const offer=await get(...args);offer.accepts[0].payTo="other";return offer};
  await assert.rejects(run(),/USDC/);
  assert.ok(!events.some(([kind])=>kind==="sign"));
});
test("pagination survives restarts and duplicate execution is blocked",async t=>{
  const {client,events,run}=await scenario(t);
  const redeem=client.redeem;
  client.redeem=async(slug,args)=>{
    const page=await redeem(slug);
    await assert.rejects(run(),/EEXIST/);
    return args.cursor ? page : {...page,more:true,next_cursor:"page2"};
  };
  assert.equal((await run({snapshot:true})).more,true);
  assert.equal((await run()).more,false);
  assert.equal(events.filter(([kind])=>kind==="check")[1][1].cursor,"page2");
  assert.equal((await run()).status,"unchanged");
});
test("stale checks fail closed",async t=>{
  const {client,events,run}=await scenario(t);
  client.check=async()=>{throw Error("version expired")};
  await assert.rejects(run({snapshot:true}),/expired/);
  assert.equal(events.length,0);
});
