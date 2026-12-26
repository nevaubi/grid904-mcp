"""Free checks and unsigned quotes for Grid904. Standard library only."""
import json
from urllib.request import Request, urlopen

ORIGIN = "https://api.grid904.com"


def rpc(name, arguments, payment=None):
    """Pass only a buyer-approved x402 v2 object. This function never signs or retries."""
    params = {"name": name, "arguments": arguments}
    if payment is not None:
        params["_meta"] = {"x402/payment": payment}
    payload = {"jsonrpc": "2.0", "id": 1, "method": "tools/call", "params": params}
    request = Request(ORIGIN + "/mcp", data=json.dumps(payload).encode(),
                      headers={"Content-Type": "application/json", "Accept": "application/json, text/event-stream"})
    with urlopen(request, timeout=30) as response:
        result = json.load(response)
    if "error" in result:
        raise RuntimeError(result["error"]["message"])
    return result["result"]


def check(feed, **args):
    result = rpc("check_feed_updates", {"feed": feed, **args})
    if result["isError"]:
        raise RuntimeError(result["structuredContent"]["message"])
    return result["structuredContent"]


def quote(feed, **args):
    """A 402 on a metered feed is expected. Nothing is purchased."""
    result = rpc("feed_" + feed.replace("-", "_"), args)
    return result["_meta"]["x402/payment-required"]


if __name__ == "__main__":
    feed = "model-pricing"
    args = {"watch": "openai,anthropic"}
    status = check(feed, **args)
    print(json.dumps(status, indent=2))
    if status["changed"]:
        challenge = quote(feed, **args)
        print(challenge["resource"]["url"])
        for offer in challenge["accepts"]:
            print(offer["scheme"], offer["network"], offer["amount"], "atomic units")
