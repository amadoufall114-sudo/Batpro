// Supabase Edge Function - Paiement Batpro PRO (Wave / Orange Money via PayDunya + Carte Bancaire via Stripe)
// Déploiement: supabase functions deploy verify-payment
// Variables d'environnement requises dans Supabase:
//   - PayDunya (Wave / OM) : PAYDUNYA_MASTER_KEY, PAYDUNYA_PRIVATE_KEY, PAYDUNYA_TOKEN
//   - Stripe (Cartes / Diaspora) : STRIPE_SECRET_KEY
//   - Supabase : SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY

import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

function jsonResponse(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function computeExpiresAt(planType: string) {
  return planType === "mensuel"
    ? new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()
    : null;
}

async function saveSubscriptionRecord(
  supabase: ReturnType<typeof createClient>,
  {
    phone,
    planType,
    amountFcfa,
    payMethod,
    transactionRef,
    status,
    expiresAt,
  }: {
    phone: string;
    planType: string;
    amountFcfa: number;
    payMethod: string;
    transactionRef: string;
    status: "pending" | "paid";
    expiresAt: string | null;
  },
) {
  await supabase.from("pro_subscriptions").upsert(
    {
      phone,
      plan_type: planType || "mensuel",
      amount_fcfa: Number(amountFcfa) || 2000,
      payment_method: payMethod,
      transaction_ref: transactionRef,
      status,
      expires_at: expiresAt,
    },
    { onConflict: "transaction_ref" },
  );
}

async function handleStripe(
  action: string,
  payload: {
    phone: string;
    planType: string;
    amountFcfa: number;
    transactionRef: string;
    returnUrl: string;
  },
  supabase: ReturnType<typeof createClient>,
) {
  const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
  if (!stripeKey) {
    return jsonResponse(
      { ok: false, verified: false, message: "Clé STRIPE_SECRET_KEY non configurée sur le serveur." },
      503,
    );
  }

  const stripeHeaders = {
    Authorization: `Bearer ${stripeKey}`,
    "Content-Type": "application/x-www-form-urlencoded",
  };

  if (action === "create_checkout") {
    const cleanReturn = payload.returnUrl || "https://amadoufall114-sudo.github.io/Batpro/";
    const sep = cleanReturn.includes("?") ? "&" : "?";
    const planLabel = payload.planType === "pass" ? "Batpro PRO - Pass Chantier" : "Batpro PRO - Abonnement Mensuel";
    const form = new URLSearchParams({
      mode: "payment",
      "line_items[0][price_data][currency]": "xof",
      "line_items[0][price_data][unit_amount]": String(Math.max(500, Number(payload.amountFcfa) || 2000)),
      "line_items[0][price_data][product_data][name]": planLabel,
      "line_items[0][quantity]": "1",
      success_url: `${cleanReturn}${sep}payment_status=success&method=Stripe&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${cleanReturn}${sep}payment_status=cancel`,
      "metadata[plan_type]": payload.planType,
      "metadata[contact]": payload.phone,
    });
    if (payload.phone.includes("@")) {
      form.set("customer_email", payload.phone);
    }

    const res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: stripeHeaders,
      body: form.toString(),
    });
    const session = await res.json();
    if (!res.ok || !session.url) {
      return jsonResponse({ ok: false, message: session?.error?.message || "Erreur création session Stripe." }, 400);
    }

    await saveSubscriptionRecord(supabase, {
      phone: payload.phone,
      planType: payload.planType,
      amountFcfa: payload.amountFcfa,
      payMethod: "Stripe",
      transactionRef: session.id,
      status: "pending",
      expiresAt: null,
    });

    return jsonResponse({ ok: true, checkoutUrl: session.url, transactionRef: session.id });
  }

  const ref = payload.transactionRef.trim();
  if (!ref) {
    return jsonResponse({ verified: false, message: "Référence Stripe (cs_... ou pi_...) requise." }, 400);
  }

  const isPaymentIntent = ref.startsWith("pi_");
  const stripeUrl = isPaymentIntent
    ? `https://api.stripe.com/v1/payment_intents/${encodeURIComponent(ref)}`
    : `https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(ref)}`;

  const verifyRes = await fetch(stripeUrl, { headers: { Authorization: `Bearer ${stripeKey}` } });
  const verifyData = await verifyRes.json();
  const isPaid = isPaymentIntent
    ? verifyData.status === "succeeded"
    : verifyData.payment_status === "paid";

  if (verifyRes.ok && isPaid) {
    const expiresAt = computeExpiresAt(payload.planType);
    await saveSubscriptionRecord(supabase, {
      phone: payload.phone,
      planType: payload.planType,
      amountFcfa: payload.amountFcfa,
      payMethod: "Stripe",
      transactionRef: ref,
      status: "paid",
      expiresAt,
    });
    return jsonResponse({ verified: true, plan: payload.planType, expiresAt });
  }

  return jsonResponse({ verified: false, message: "Paiement Stripe non confirmé ou en attente." }, 402);
}

async function handlePaydunya(
  action: string,
  payload: {
    phone: string;
    planType: string;
    amountFcfa: number;
    payMethod: string;
    transactionRef: string;
    returnUrl: string;
  },
  supabase: ReturnType<typeof createClient>,
) {
  const masterKey = Deno.env.get("PAYDUNYA_MASTER_KEY");
  const privateKey = Deno.env.get("PAYDUNYA_PRIVATE_KEY");
  const token = Deno.env.get("PAYDUNYA_TOKEN");

  if (!masterKey || !privateKey || !token) {
    return jsonResponse(
      { ok: false, verified: false, message: "Passerelle PayDunya non configurée sur le serveur." },
      503,
    );
  }

  const pdHeaders = {
    "PAYDUNYA-MASTER-KEY": masterKey,
    "PAYDUNYA-PRIVATE-KEY": privateKey,
    "PAYDUNYA-TOKEN": token,
    "Content-Type": "application/json",
  };

  if (action === "create_checkout") {
    const cleanReturn = payload.returnUrl || "https://amadoufall114-sudo.github.io/Batpro/";
    const sep = cleanReturn.includes("?") ? "&" : "?";
    const channel = payload.payMethod === "OrangeMoney" ? "orange-money-senegal" : "wave-senegal";
    const description = payload.planType === "pass"
      ? "Batpro PRO - Pass Chantier (1 000 FCFA)"
      : "Batpro PRO - Abonnement Mensuel (2 000 FCFA)";

    const createRes = await fetch("https://app.paydunya.com/api/v1/checkout-invoice/create", {
      method: "POST",
      headers: pdHeaders,
      body: JSON.stringify({
        invoice: {
          total_amount: Number(payload.amountFcfa) || 2000,
          description,
        },
        store: {
          name: "Batpro Sénégal",
        },
        actions: {
          return_url: `${cleanReturn}${sep}payment_status=success&method=${encodeURIComponent(payload.payMethod)}`,
          cancel_url: `${cleanReturn}${sep}payment_status=cancel`,
        },
        channels: [channel],
        custom_data: {
          phone: payload.phone,
          plan_type: payload.planType,
          pay_method: payload.payMethod,
        },
      }),
    });

    const createData = await createRes.json();
    if (createData.response_code !== "00" || !createData.response_text || !createData.token) {
      return jsonResponse({ ok: false, message: createData.response_text || "Erreur création facture PayDunya." }, 400);
    }

    await saveSubscriptionRecord(supabase, {
      phone: payload.phone,
      planType: payload.planType,
      amountFcfa: payload.amountFcfa,
      payMethod: payload.payMethod,
      transactionRef: createData.token,
      status: "pending",
      expiresAt: null,
    });

    return jsonResponse({ ok: true, checkoutUrl: createData.response_text, transactionRef: createData.token });
  }

  const ref = payload.transactionRef.trim();
  if (!ref) {
    return jsonResponse({ verified: false, message: "Référence transaction Wave / Orange Money requise." }, 400);
  }

  const pdRes = await fetch(`https://app.paydunya.com/api/v1/checkout-invoice/confirm/${encodeURIComponent(ref)}`, {
    headers: pdHeaders,
  });
  const pdData = await pdRes.json();

  if (pdData.response_code === "00" && pdData.status === "completed") {
    const expiresAt = computeExpiresAt(payload.planType);
    await saveSubscriptionRecord(supabase, {
      phone: payload.phone,
      planType: payload.planType,
      amountFcfa: payload.amountFcfa,
      payMethod: payload.payMethod || "Wave",
      transactionRef: ref,
      status: "paid",
      expiresAt,
    });
    return jsonResponse({ verified: true, plan: payload.planType, expiresAt });
  }

  return jsonResponse({ verified: false, message: "Paiement non confirmé ou en attente chez l'opérateur." }, 402);
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const body = await req.json();
    const action = body.action || "verify";
    const phone = (body.phone || "").trim();
    const planType = body.planType || "mensuel";
    const amountFcfa = Number(body.amountFcfa) || 2000;
    const payMethod = body.payMethod || "Wave";
    const transactionRef = (body.transactionRef || "").trim();
    const returnUrl = (body.returnUrl || "").trim();

    if (!phone) {
      return jsonResponse({ ok: false, verified: false, message: "Numéro de téléphone ou e-mail requis." }, 400);
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, serviceRoleKey);

    if (action === "verify" && transactionRef) {
      const { data: existing } = await supabase
        .from("pro_subscriptions")
        .select("*")
        .eq("transaction_ref", transactionRef)
        .eq("status", "paid")
        .maybeSingle();

      if (existing && (!existing.expires_at || new Date(existing.expires_at) > new Date())) {
        return jsonResponse({ verified: true, plan: existing.plan_type, expiresAt: existing.expires_at });
      }
    }

    if (payMethod === "Stripe") {
      return await handleStripe(action, { phone, planType, amountFcfa, transactionRef, returnUrl }, supabase);
    }

    return await handlePaydunya(action, { phone, planType, amountFcfa, payMethod, transactionRef, returnUrl }, supabase);
  } catch (err) {
    return jsonResponse({ ok: false, verified: false, message: String(err) }, 500);
  }
});
