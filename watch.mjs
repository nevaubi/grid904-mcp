// Node 24.2+. Discovery is free. No automatic signing, retries or scheduled debits.
export async function rpc(name, args, payment) {
  const params = {name, arguments: args};
  if (payment !== undefined) params._meta = {"x402/payment": payment};
  const res = await fetch("https://api.grid904.com/mcp", {
    method: "POST", redirect: "error", signal: AbortSignal.timeout(30000),
    headers: {"Content-Type":"application/json", "Accept":"application/json, text/event-stream"},
    body: JSON.stringify({jsonrpc:"2.0", id:1, method:"tools/call", params})
  });
  if (!res.ok) throw Error("MCP transport " + res.status);
  const data = await res.json();
  if (data.error) throw Error(data.error.message);
  return data.result;
}
export async function check(feed, args={}) {
  const result = await rpc("check_feed_updates", {...args,feed});
  if (result.isError) throw Error(result.structuredContent.message);
  return result.structuredContent;
}
export async function quote(feed, args={}) {
  const result = await rpc("feed_" + feed.replaceAll("-","_"),args);
  const required = result._meta?.["x402/payment-required"];
  if (!required) throw Error("Quote unavailable");
  return required;
}
if (import.meta.main) {
  const feed="crypto-markets", args={watch:"bitcoin,ethereum"};
  const info=await check(feed,args);
  console.log(info);
  if(info.changed) {
    const challenge=await quote(feed,args);
    console.log(challenge.resource.url);
    console.table(challenge.accepts.map(({scheme,network,amount})=>({scheme,network,amount})));
  }
}
