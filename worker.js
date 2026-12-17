export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/tiktok/token" && request.method === "POST") {
      try {
        const { code, redirect_uri } = await request.json();
        const body = new URLSearchParams({
          client_key: env.TIKTOK_CLIENT_KEY,
          client_secret: env.TIKTOK_CLIENT_SECRET,
          code,
          grant_type: "authorization_code",
          redirect_uri,
        });

        const tokRes = await fetch("https://open.tiktokapis.com/v2/oauth/token/", {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: body.toString(),
        });
        const tokData = await tokRes.json();

        let userInfo = null;
        if (tokData.access_token) {
          const uRes = await fetch(
            "https://open.tiktokapis.com/v2/user/info/?fields=open_id,display_name,avatar_url",
            { headers: { Authorization: `Bearer ${tokData.access_token}` } }
          );
          userInfo = await uRes.json();
        }

        return Response.json({ token: tokData, user: userInfo }, { status: tokRes.status });
      } catch (err) {
        return Response.json({ error: err.message }, { status: 500 });
      }
    }

    if (url.pathname === "/api/tiktok/publish-carousel" && request.method === "POST") {
      try {
        const { access_token, title, description, photo_images, post_mode } = await request.json();
        const payload = {
          post_info: {
            title: (title || "").slice(0, 90),
            description: (description || "").slice(0, 4000),
            privacy_level: "SELF_ONLY",
            disable_comment: false,
            auto_add_music: true,
          },
          source_info: {
            source: "PULL_FROM_URL",
            photo_cover_index: 0,
            photo_images,
          },
          post_mode: post_mode || "MEDIA_UPLOAD",
          media_type: "PHOTO",
        };

        const pubRes = await fetch("https://open.tiktokapis.com/v2/post/publish/content/init/", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${access_token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        });
        const pubData = await pubRes.json();
        return Response.json(pubData, { status: pubRes.status });
      } catch (err) {
        return Response.json({ error: err.message }, { status: 500 });
      }
    }

    if (url.pathname === "/api/survey-submit" && request.method === "POST") {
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

    if (request.method !== "GET" && request.method !== "HEAD") {
      return env.ASSETS.fetch(new Request(request.url, { method: "GET", headers: request.headers }));
    }

    return env.ASSETS.fetch(request);
  },
};
