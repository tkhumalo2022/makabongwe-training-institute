import assert from "node:assert/strict";
import {test} from "node:test";
import {AdminRequestError, readAdminJson, readAdminSession} from "../app/lib/admin-client-session.ts";

test("session response must explicitly confirm both authentication and configuration", async () => {
  const valid = await readAdminSession(Response.json({authenticated: false, configured: false, mode:"supabase"}));
  assert.equal(valid.configured, false);
  await assert.rejects(readAdminSession(Response.json({authenticated: true})), /unexpected response/i);
});
test("the hosting gateway HTML is distinguished from missing configuration", async () => {
  const r = new Response("<html>Sign in</html>", {status: 503, headers:{"content-type":"text/html"}});
  await assert.rejects(readAdminSession(r), (error) => error instanceof AdminRequestError && error.status === 503 && /could not be reached/i.test(error.message));
});
test("expired session and service errors preserve HTTP status and approved API message", async () => {
  for (const [status, error] of [[401,"Administrator sign-in required."],[503,"Programme data is unavailable. Check admin settings."]]) {
    await assert.rejects(readAdminJson(Response.json({error}, {status})), (e) => e instanceof AdminRequestError && e.status === status && e.message === error);
  }
});
test("an HTTP success without valid JSON is not accepted", async () => {
  const r = new Response("not json", {status: 200});
  await assert.rejects(readAdminJson(r), /unexpected response/i);
});
