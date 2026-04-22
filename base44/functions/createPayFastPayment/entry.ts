import { createClientFromRequest } from 'npm:@base44/sdk@0.8.23';
import { createHash } from 'node:crypto';

type PayfastData = Record<string, string>;

function generatePayfastSignature(data: PayfastData, passphrase?: string): string {
  const filtered: PayfastData = {};
  Object.keys(data).forEach((key) => {
    const value = data[key];
    if (value !== undefined && value !== null && value !== "") {
      filtered[key] = value;
    }
  });

  const queryString = Object.keys(filtered).map((key) => {
    const value = encodeURIComponent(filtered[key].toString().trim()).replace(/%20/g, "+");
    return `${key}=${value}`;
  }).join("&");

  const finalString = passphrase
    ? `${queryString}&passphrase=${encodeURIComponent(passphrase.trim()).replace(/%20/g, "+")}`
    : queryString;

  console.log('Signature string:', finalString);
  return createHash("md5").update(finalString).digest("hex");
}

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();

    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { grade, tier, amount } = await req.json();

    if (!grade || !tier || !amount) {
      return Response.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // LIVE credentials - DO NOT use sandbox
    const merchantId = Deno.env.get('PAYFAST_MERCHANT_ID') || '33954157';
    const merchantKey = Deno.env.get('PAYFAST_MERCHANT_KEY') || 'f5dfdtf71uqh2';
    const passphrase = Deno.env.get('PAYFAST_PASSPHRASE') || 'Lusindiso.1974';

    // LIVE URL - NOT sandbox
    const paymentUrl = 'https://www.payfast.co.za/eng/process';
    const appOrigin = 'https://princemath.co.za';

    const nameParts = (user.full_name || 'Student User').trim().split(' ');
    const nameFirst = nameParts[0] || 'Student';
    const nameLast = nameParts.slice(1).join(' ') || 'User';

    const amountNum = parseFloat(String(amount).replace(/[^0-9.]/g, ''));
    if (isNaN(amountNum) || amountNum <= 0) {
      return Response.json({ error: 'Invalid amount' }, { status: 400 });
    }

    // Field order matches PayFast working example exactly
    const paymentData: PayfastData = {
      merchant_id: merchantId,
      merchant_key: merchantKey,
      return_url: `${appOrigin}/PaymentSuccess`,
      cancel_url: `${appOrigin}/Pricing`,
      notify_url: `${appOrigin}/api/payfast-webhook`,
      name_first: nameFirst,
      name_last: nameLast,
      email_address: user.email,
      m_payment_id: `${user.id}_${Date.now()}`,
      amount: amountNum.toFixed(2),
      item_name: `${grade} ${tier} Subscription`,
      custom_str1: String(user.id),
      custom_str2: grade,
      custom_str3: tier,
      subscription_type: '1',
      frequency: '3',
      cycles: '3',
    };

    const signature = generatePayfastSignature(paymentData, passphrase);

    return Response.json({
      paymentUrl,
      paymentData: { ...paymentData, signature },
    });
  } catch (error) {
    console.error('createPayFastPayment error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});
