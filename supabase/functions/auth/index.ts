import { createClient } from "npm:@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey, X-Session-Token",
};

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const body = await req.json().catch(() => ({}));
    const action = body.action || "me";

    // ============ SIGNUP ============
    if (action === "signup") {
      const { email, password, full_name, role, phone, city } = body;
      if (!email || !password || !full_name || !role) {
        return jsonResponse({ error: "Champs requis manquants" }, 400);
      }
      if (password.length < 6) {
        return jsonResponse({ error: "Le mot de passe doit contenir au moins 6 caractères" }, 400);
      }

      const { data: existing } = await supabase
        .from("profiles")
        .select("id")
        .eq("email", email.toLowerCase())
        .maybeSingle();
      if (existing) {
        return jsonResponse({ error: "Un compte existe déjà avec cet email" }, 409);
      }

      const userId = crypto.randomUUID();
      const { error: createError } = await supabase.rpc("create_auth_user", {
        p_id: userId,
        p_email: email.toLowerCase(),
        p_password: password,
        p_full_name: full_name,
        p_role: role,
        p_phone: phone || "",
        p_city: city || "",
      });

      if (createError) {
        return jsonResponse({ error: "Erreur: " + createError.message }, 500);
      }

      const token = crypto.randomUUID() + crypto.randomUUID();
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 30);

      await supabase.from("sessions").insert({
        token,
        user_id: userId,
        expires_at: expiresAt.toISOString(),
      });

      const { data: profile } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", userId)
        .maybeSingle();

      return jsonResponse({ token, profile, user_id: userId });
    }

    // ============ SIGNIN ============
    if (action === "signin") {
      const { email, password } = body;
      if (!email || !password) {
        return jsonResponse({ error: "Email et mot de passe requis" }, 400);
      }

      const { data: userId, error: authError } = await supabase.rpc("verify_password", {
        p_email: email.toLowerCase(),
        p_password: password,
      });

      if (authError || !userId) {
        return jsonResponse({ error: "Email ou mot de passe incorrect" }, 401);
      }

      const token = crypto.randomUUID() + crypto.randomUUID();
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 30);

      await supabase.from("sessions").insert({
        token,
        user_id: userId,
        expires_at: expiresAt.toISOString(),
      });

      const { data: profile } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", userId)
        .maybeSingle();

      return jsonResponse({ token, profile, user_id: userId });
    }

    // ============ SIGNOUT ============
    if (action === "signout") {
      const token = req.headers.get("x-session-token");
      if (token) {
        await supabase.from("sessions").delete().eq("token", token);
      }
      return jsonResponse({ success: true });
    }

    // ============ ME ============
    if (action === "me") {
      const token = req.headers.get("x-session-token");
      if (!token) return jsonResponse({ error: "Non authentifié" }, 401);

      const { data: session } = await supabase
        .from("sessions")
        .select("user_id, expires_at")
        .eq("token", token)
        .maybeSingle();

      if (!session || new Date(session.expires_at) < new Date()) {
        return jsonResponse({ error: "Session expirée" }, 401);
      }

      const { data: profile } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", session.user_id)
        .maybeSingle();

      return jsonResponse({ profile, user_id: session.user_id });
    }

    return jsonResponse({ error: "Action non reconnue" }, 404);
  } catch (err) {
    return jsonResponse({ error: err.message }, 500);
  }
});
