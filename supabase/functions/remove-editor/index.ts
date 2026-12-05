import { createClient } from "npm:@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const json = (body: Record<string, unknown>, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { ...corsHeaders, "Content-Type": "application/json" },
});

Deno.serve(async (request: Request) => {
  if (request.method === "OPTIONS") return new Response(null, { status: 200, headers: corsHeaders });
  if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    const authorization = request.headers.get("Authorization");
    if (!authorization?.startsWith("Bearer ")) return json({ error: "Authentication required" }, 401);

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!supabaseUrl || !anonKey || !serviceRoleKey) return json({ error: "Service unavailable" }, 503);

    const callerClient = createClient(supabaseUrl, anonKey, {
      auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
      global: { headers: { Authorization: authorization } },
    });
    const { data: callerData, error: callerError } = await callerClient.auth.getUser();
    if (callerError || !callerData.user) return json({ error: "Authentication required" }, 401);

    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
    });
    const { data: callerProfile, error: profileError } = await adminClient
      .from("profiles")
      .select("role, status")
      .eq("id", callerData.user.id)
      .maybeSingle();
    if (profileError || callerProfile?.role !== "super_admin" || callerProfile.status !== "active") {
      return json({ error: "Not authorized" }, 403);
    }

    const body = await request.json() as { profileId?: unknown };
    if (typeof body.profileId !== "string" || !/^[0-9a-fA-F-]{36}$/.test(body.profileId)) {
      return json({ error: "Invalid profile" }, 400);
    }
    const profileId = body.profileId;

    const { data: targetProfile, error: targetError } = await adminClient
      .from("profiles")
      .select("id, role, email")
      .eq("id", profileId)
      .maybeSingle();
    if (targetError || !targetProfile) return json({ error: "Editor not found" }, 404);
    if (targetProfile.id === callerData.user.id) return json({ error: "Cannot remove yourself" }, 400);
    if (targetProfile.role === "super_admin") return json({ error: "Cannot remove a super admin" }, 400);

    // Uploaded media for this editor is removed first so the account deletion
    // cannot leave orphaned files behind in the storage bucket.
    const { data: mediaObjects } = await adminClient.storage.from("media").list(profileId, { limit: 1000 });
    if (mediaObjects && mediaObjects.length > 0) {
      const { error: removeMediaError } = await adminClient.storage
        .from("media")
        .remove(mediaObjects.map((object) => `${profileId}/${object.name}`));
      if (removeMediaError) console.error("editor media cleanup failed", removeMediaError);
    }

    const { error: deleteUserError } = await adminClient.auth.admin.deleteUser(profileId);
    if (deleteUserError) {
      console.error("editor account deletion failed", deleteUserError);
      return json({ error: "Unable to remove editor" }, 500);
    }

    return json({ ok: true });
  } catch (error) {
    console.error("remove-editor failed", error);
    return json({ error: "Unable to remove editor" }, 500);
  }
});
