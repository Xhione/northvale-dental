// Checks the Gemini key and the Resend email setup from .env. Never prints the keys.
// Run: npm run check:integrations            (Gemini + a test email)
//      npm run check:integrations -- --no-email

const env = process.env;
const sendEmail = !process.argv.includes("--no-email");
let failed = false;
const ok = (msg) => console.log(`  OK   ${msg}`);
const bad = (msg) => {
  failed = true;
  console.log(`  FAIL ${msg}`);
};

async function checkGemini() {
  console.log("\nGemini");
  const key = env.GEMINI_API_KEY;
  if (!key) return bad("GEMINI_API_KEY is empty in .env");
  const base = env.GEMINI_BASE_URL || "https://generativelanguage.googleapis.com";
  const headers = { "x-goog-api-key": key };

  const list = await fetch(`${base}/v1beta/models?pageSize=200`, { headers }).then((r) => r.json().then((d) => ({ s: r.status, d })));
  if (list.d.error) return bad(`key rejected: ${list.d.error.status ?? list.s} ${list.d.error.message ?? ""}`);
  const flash = (list.d.models ?? [])
    .filter((m) => m.supportedGenerationMethods?.includes("generateContent"))
    .map((m) => m.name.replace("models/", ""));
  ok(`key works (${flash.length} models available)`);

  // Same order as the site: main model, then fallbacks.
  const chain = [...new Set([
    env.GEMINI_MODEL || "gemini-3.8-flash",
    ...(env.GEMINI_FALLBACK_MODELS ?? "gemini-3.6-flash,gemini-3.5-flash-lite,gemini-flash-lite-latest").split(",").map((m) => m.trim()).filter(Boolean),
  ])];
  const missing = chain.filter((m) => !flash.includes(m));
  if (missing.length) {
    bad(`not available for this key: ${missing.join(", ")}`);
    console.log(`       Models you can use: ${flash.filter((n) => n.includes("flash")).join(", ") || "none"}`);
  }

  for (const model of chain.filter((m) => flash.includes(m))) {
    const res = await fetch(`${base}/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: "POST",
      headers: { ...headers, "content-type": "application/json" },
      body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: "Reply with the single word: ready" }] }] }),
    });
    const data = await res.json();
    if (data.error) {
      console.log(`  ...  ${model}: ${data.error.status ?? res.status}, trying the next model`);
      continue;
    }
    const text = (data.candidates?.[0]?.content?.parts ?? []).filter((p) => !p.thought).map((p) => p.text).join("").trim();
    return ok(`${model} answered: "${text.slice(0, 60)}"`);
  }
  bad("no model answered right now (Google may be overloaded, try again in a few minutes)");
}

async function checkEmail() {
  console.log("\nEmail (Resend)");
  const key = env.RESEND_API_KEY;
  const to = env.NOTIFY_EMAIL_TO;
  if (!key) return bad("RESEND_API_KEY is empty in .env");
  if (!to) return bad("NOTIFY_EMAIL_TO is empty in .env");
  if (!sendEmail) return ok("keys are filled (test email skipped)");

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${key}` },
    body: JSON.stringify({
      from: env.NOTIFY_EMAIL_FROM || "Northvale Website <onboarding@resend.dev>",
      to: [to],
      subject: "Northvale: test alert",
      text: "If you see this, new-lead email alerts are working.",
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    bad(`Resend ${res.status}: ${data.message ?? data.name ?? "unknown error"}`);
    if (res.status === 403)
      console.log("       With the test sender onboarding@resend.dev, NOTIFY_EMAIL_TO must be the email of your Resend account.");
    return;
  }
  ok("test email sent, check the inbox (and the spam folder)");
}

await checkGemini().catch((e) => bad(`Gemini check crashed: ${e.message}`));
await checkEmail().catch((e) => bad(`Email check crashed: ${e.message}`));
console.log(failed ? "\nSome checks failed.\n" : "\nAll good. Restart `npm run dev` so the site picks up the new .env.\n");
process.exit(failed ? 1 : 0);
