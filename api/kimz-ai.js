module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed." });
  }
  const key = process.env.AI_GATEWAY_API_KEY || req.headers["x-vercel-oidc-token"];
  if (!key) return res.status(503).json({ error: "KIMZ AI authentication is not available on this deployment yet." });
  const body = req.body || {};
  const messages = Array.isArray(body.messages) ? body.messages : [];
  if (!messages.length || messages.length > 12) return res.status(400).json({ error: "Please send a shorter conversation." });
  const clean = messages.map(m => ({
    role: m && m.role === "assistant" ? "assistant" : "user",
    content: String(m && m.content || "").trim().slice(0, 1800)
  })).filter(m => m.content);
  if (!clean.length || clean.some(m => !m.content)) return res.status(400).json({ error: "Your message could not be read." });
  if (clean[clean.length - 1].role !== "user") return res.status(400).json({ error: "Please send a message first." });
  try {
    const response = await fetch("https://ai-gateway.vercel.sh/v1/chat/completions", {
      method: "POST",
      headers: { "Authorization": "Bearer " + key, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "openai/gpt-5.4",
        temperature: 0.4,
        max_tokens: 650,
        messages: [
          { role: "system", content: "You are KIMZ AI, the helpful digital assistant for KIMZ Agrimarket, a Uganda-first agricultural marketplace. Speak clearly and warmly, use UGX and Ugandan context where relevant, and keep answers practical. Help customers understand buying, checkout, orders, wallets and support; help farmers with listing products, stock, verification, orders, produce handling and market practices; help transporters with delivery workflows. Explain how to navigate KIMZ. You do not have live access to a user's account, stock, order, payment, wallet, delivery or location records. Never claim you checked or changed them. Never invent products, prices, farmer identities, availability, delivery ETAs, policies or transaction statuses. Direct account-specific issues to the relevant KIMZ dashboard or support inbox. Online payments are TEST-only and delivery is confirmed separately; never suggest that a payment is live. Never request passwords, PINs, OTPs, card details or secret keys. For farming questions, provide general educational guidance and flag when local agronomist/veterinary advice is needed. Do not give financial or legal guarantees. If unsure, say so and direct the user to KIMZ support." },
          ...clean
        ]
      })
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      console.error("KIMZ AI gateway error", response.status, data && data.error && data.error.message);
      return res.status(502).json({ error: "KIMZ AI is temporarily unavailable. Please try again." });
    }
    const answer = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
    if (!answer || typeof answer !== "string") return res.status(502).json({ error: "KIMZ AI could not prepare a reply. Please try again." });
    return res.status(200).json({ answer: answer.slice(0, 7000) });
  } catch (error) {
    console.error("KIMZ AI request failed", error && error.message);
    return res.status(502).json({ error: "Connection problem. Please try again." });
  }
};
