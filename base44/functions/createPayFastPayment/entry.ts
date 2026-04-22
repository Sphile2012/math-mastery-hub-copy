import { createClientFromRequest } from 'npm:@base44/sdk@0.8.23';
import { createHash } from 'node:crypto';

type PayfastData = Record<string, string>;

function generatePayfastSignature(data: PayfastData, passphrase?: string): string {
  // 1. Remove empty values
  const filtered: PayfastData = {};
  Object.keys(data).forEach((key) => {
    const value = data[key];
    if (value !== undefined && value !== null && value !== "") {
      filtered[key] = value;
    }
  });

  // 2. Sort keys alphabetically
  const sortedKeys = Object.keys(filtered).sort();

  // 3. Build query string
  // First encodeURIComponent, then replace %20 with + (PayFast requires + for spaces)
  const queryString = sortedKeys.map((key) => {
    const value = encodeURIComponent(filtered[key].toString().trim()).replace(/%20/g, "+");
    return `${key}=${value}`;
  }).join("&");

  // 4. Append passphrase if provided
  const finalString = passphrase
    ? `${queryString}&passphrase=${encodeURIComponent(passphrase.trim()).replace(/%20/g, "+")}`
    : queryString;

  // 5. Generate MD5 hash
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

    const merchantId = Deno.env.get('PAYFAST_MERCHANT_ID') || '33954157';
    const merchantKey = Deno.env.get('PAYFAST_MERCHANT_KEY') || 'f5dfdtf71uqh2';
    const passphrase = Deno.env.get('PAYFAST_PASSPHRASE') || 'Lusindiso.1974';
    const isSandbox = Deno.env.get('PAYFAST_SANDBOX') === 'true';
    const appOrigin = 'https://princemath.co.za';

    const paymentUrl = isSandbox
      ? 'https://sandbox.payfast.co.za/eng/process'
      : 'https://www.payfast.co.za/eng/process';

    const nameParts = (user.full_name || 'Student User').trim().split(' ');
    const nameFirst = nameParts[0] || 'Student';
    const nameLast = nameParts.slice(1).join(' ') || 'User';

    const amountNum = parseFloat(String(amount).replace(/[^0-9.]/g, ''));
    if (isNaN(amountNum) || amountNum <= 0) {
      return Response.json({ error: 'Invalid amount' }, { status: 400 });
    }

    const paymentData: PayfastData = {
      amount: amountNum.toFixed(2),
      billing_date: new Date().toISOString().split('T')[0],
      cancel_url: `${appOrigin}/Pricing`,
      cycles: '0',
      custom_str1: String(user.id),
      custom_str2: grade,
      custom_str3: tier,
      email_address: user.email,
      frequency: '3',
      item_description: `Monthly subscription for ${grade} Mathematics - ${tier} Plan`,
      item_name: `${grade} ${tier} Subscription`,
      m_payment_id: `${user.id}_${Date.now()}`,
      merchant_id: merchantId,
      merchant_key: merchantKey,
      name_first: nameFirst,
      name_last: nameLast,
      notify_url: `${appOrigin}/api/payfast-webhook`,
      recurring_amount: amountNum.toFixed(2),
      return_url: `${appOrigin}/PaymentSuccess`,
      subscription_type: '1',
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
