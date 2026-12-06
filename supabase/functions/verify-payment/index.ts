// Supabase Edge Function - Vérification réelle paiement Wave / Orange Money via PayDunya (ou API marchande)
// Déploiement: supabase functions deploy verify-payment
// Variables d'environnement requises dans Supabase:
//   PAYDUNYA_MASTER_KEY, PAYDUNYA_PRIVATE_KEY, PAYDUNYA_TOKEN, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY

import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const { phone, planType, amountFcfa, payMethod, transactionRef } = await req.json();

    if (!phone || !transactionRef) {
      return new Response(
        JSON.stringify({ verified: false, message: "Numéro de téléphone et référence transaction requis." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, serviceRoleKey);

    // 1. Vérifier si la transaction existe déjà comme payée dans Supabase
    const { data: existing } = await supabase
      .from("pro_subscriptions")
      .select("*")
      .eq("transaction_ref", transactionRef.trim())
      .eq("status", "paid")
      .maybeSingle();

    if (existing) {
      return new Response(
        JSON.stringify({ verified: true, plan: existing.plan_type, expiresAt: existing.expires_at }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // 2. Appel API PayDunya pour confirmer l'encaissement réel Wave / Orange Money
    const masterKey = Deno.env.get("PAYDUNYA_MASTER_KEY");
    const privateKey = Deno.env.get("PAYDUNYA_PRIVATE_KEY");
    const token = Deno.env.get("PAYDUNYA_TOKEN");

    if (!masterKey || !privateKey || !token) {
      return new Response(
        JSON.stringify({
          verified: false,
          message: "Passerelle PayDunya non configurée sur le serveur. Contactez l'administrateur."
        }),
        { status: 503, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const pdRes = await fetch(`https://app.paydunya.com/api/v1/checkout-invoice/confirm/${encodeURIComponent(transactionRef.trim())}`, {
      headers: {
        "PAYDUNYA-MASTER-KEY": masterKey,
        "PAYDUNYA-PRIVATE-KEY": privateKey,
        "PAYDUNYA-TOKEN": token,
      },
    });
    const pdData = await pdRes.json();

    if (pdData.response_code === "00" && pdData.status === "completed") {
      const expiresAt = planType === "mensuel"
        ? new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()
        : null;

      await supabase.from("pro_subscriptions").insert({
        phone,
        plan_type: planType || "mensuel",
        amount_fcfa: Number(amountFcfa) || 2000,
        payment_method: payMethod || "Wave",
        transaction_ref: transactionRef.trim(),
        status: "paid",
        expires_at: expiresAt,
      });

      return new Response(
        JSON.stringify({ verified: true, plan: planType, expiresAt }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(
      JSON.stringify({ verified: false, message: "Paiement non confirmé ou en attente chez l'opérateur." }),
      { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ verified: false, message: String(err) }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
