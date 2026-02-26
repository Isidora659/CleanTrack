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

    // Find PENDING reservations where the slot starts within 30 minutes or has already passed
    const now = new Date();
    const today = now.toISOString().split("T")[0];
    const currentTime = now.toTimeString().slice(0, 8);

    // Calculate time 30 minutes from now
    const thirtyMinLater = new Date(now.getTime() + 30 * 60 * 1000);
    const thirtyMinTime = thirtyMinLater.toTimeString().slice(0, 8);

    // Cancel PENDING reservations where:
    // 1. The date has passed, OR
    // 2. The date is today AND the start time is within 30 minutes
    const { data: expired, error } = await supabase
      .from("reservations")
      .update({ status: "CANCELED" })
      .eq("status", "PENDING")
      .or(
        `datum.lt.${today},and(datum.eq.${today},vreme_pocetka.lte.${thirtyMinTime})`
      )
      .select("id");

    if (error) throw error;

    return new Response(
      JSON.stringify({
        message: `Canceled ${expired?.length ?? 0} expired PENDING reservations`,
        canceled_ids: expired?.map((r: { id: string }) => r.id) ?? [],
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ error: (error as Error).message }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
