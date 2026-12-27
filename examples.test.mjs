import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = name => JSON.parse(readFileSync(new URL("./"+name+".json", import.meta.url)));
test("discovery-only Grok allowlist",()=>{
  const m=read("grok-tools");
  assert.equal(m.server_url,"https://api.grid904.com/mcp");
  assert.deepEqual(m.allowed_tools,["list_change_feeds","get_feed_status","check_feed_updates","estimate_agent_cost"]);
});
test("n8n emits one change and ignores the next unchanged observation",()=>{
  const {nodes,connections,active}=read("n8n-model-prices");
  assert.equal(active,false);
  assert.equal(nodes.length,5);
  for(let i=0;i<nodes.length-1;i++)assert.equal(connections[nodes[i].name].main[0][0].node,nodes[i+1].name);
  const state={};
  const simulate=(i,json)=>Function("$input","$getWorkflowStaticData",nodes[i].parameters.jsCode)({first:()=>({json})},()=>state);
  const row={slug:"model-pricing",available:true,version:"11",last_change:"2026-12-26T01:00:00Z"};
  assert.equal(simulate(2,row)[0].json.baseline,row.last_change);
  assert.deepEqual(simulate(4,{...row,changed:false}),[]);
  const v2={...row,version:"12",last_change:"2026-12-26T02:00:00Z"};
  assert.equal(simulate(2,v2)[0].json.baseline,row.last_change);
  assert.equal(simulate(4,{...v2,changed:true,matching:2})[0].json.matching,2);
  assert.deepEqual(simulate(4,{...v2,changed:false}),[]);
  assert.throws(()=>simulate(4,{...v2,available:false}));
});
