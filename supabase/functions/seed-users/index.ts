import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const users = [
      { broj_kartice: "20210001", password: "15031999", dom: "Studentski grad", blok: "Blok 1", role: "student" },
      { broj_kartice: "20210002", password: "22062000", dom: "Studentski grad", blok: "Blok 2", role: "student" },
      { broj_kartice: "20210003", password: "10111998", dom: "Karaburma", blok: null, role: "student" },
      { broj_kartice: "ADMIN001", password: "01011990", dom: "Studentski grad", blok: "Blok 1", role: "admin" },
      { broj_kartice: "admin", password: "admin1", dom: "Studentski grad", blok: "Blok 1", role: "admin" },
    ];

    const results = [];

    for (const u of users) {
      const email = `${u.broj_kartice}@cleantrack.local`;

      // Check if user already exists
      const { data: existing } = await supabase.auth.admin.listUsers();
      const exists = existing?.users?.find((eu: { email?: string }) => eu.email === email);
      if (exists) {
        results.push({ broj_kartice: u.broj_kartice, status: "already_exists" });
        continue;
      }

      const { data, error } = await supabase.auth.admin.createUser({
        email,
        password: u.password,
        email_confirm: true,
        user_metadata: {
          broj_kartice: u.broj_kartice,
          dom: u.dom,
          blok: u.blok,
          role: u.role,
        },
      });

      if (error) {
        results.push({ broj_kartice: u.broj_kartice, status: "error", error: error.message });
      } else {
        results.push({ broj_kartice: u.broj_kartice, status: "created", id: data.user.id });
      }
    }

    return new Response(JSON.stringify({ results }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: (error as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
