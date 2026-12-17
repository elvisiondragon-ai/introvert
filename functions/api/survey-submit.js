export async function onRequestPost(context) {
  const { request, env } = context;
  try {
    const body = await request.json();
    const p = body.survey_data || {};
    const aiPrompt = String(body.ai_prompt || "");

    const summaryMsg =
      `🚀 *NEW DFY LP SURVEY BRIEF*\n\n` +
      `*Brand:* ${p.brand_name || "-"}\n` +
      `*Email:* ${p.email || "-"}\n` +
      `*WhatsApp:* ${p.whatsapp || "-"}\n` +
      `*Market/Lang:* ${p.market_lang || "-"}\n` +
      `*Niche:* ${p.niche || "-"}\n` +
      `*Product:* ${p.product_title || "-"} (${p.price || "-"})\n` +
      `*Theme:* ${p.theme_name || "-"} (${p.color_bg || ""}, ${p.color_accent || ""})\n` +
      `*Payment:* ${p.payment_processor || "-"} (${p.currency || "-"})\n` +
      `*Ads Geo:* ${p.ads_countries || "-"}\n\n` +
      `--- *AI MASTER PROMPT* ---\n${aiPrompt}`;

    const wapiUrl = env.WAPI_URL || "https://api.elvisiongroup.com/api/send";
    const wapiToken = env.WAPI_TOKEN || "rvpwk8dkih9m";
    const wapiSession = env.WAPI_SESSION || "renata";
    const adminPhone = env.ADMIN_WA_PHONE || "6289530415457";

    const waRes = await fetch(wapiUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        session: wapiSession,
        token: wapiToken,
        to: adminPhone,
        message: summaryMsg,
      }),
    });

    let dbSaved = false;
    if (body.supabase_url && body.supabase_key) {
      const dbRes = await fetch(`${body.supabase_url}/rest/v1/lp_surveys`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: body.supabase_key,
          Authorization: `Bearer ${body.supabase_key}`,
          Prefer: "return=minimal",
        },
        body: JSON.stringify({
          email: p.email || "",
          whatsapp: p.whatsapp || "",
          brand_name: p.brand_name || "",
          niche: p.niche || "",
          payment_processor: p.payment_processor || "",
          theme_name: p.theme_name || "",
          survey_data: p,
          ai_prompt: aiPrompt,
        }),
      });
      dbSaved = dbRes.ok;
    }

    return Response.json({
      success: waRes.ok || dbSaved,
      wa_sent: waRes.ok,
      db_saved: dbSaved,
    });
  } catch (err) {
    return Response.json({ success: false, error: err.message }, { status: 500 });
  }
}
