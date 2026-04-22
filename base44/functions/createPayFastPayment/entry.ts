import { createClientFromRequest } from 'npm:@base44/sdk@0.8.23';
import { createHash } from 'node:crypto';

function generateSignature(data: Record<string, string>, passphrase: string): string {
  // Step 1: Remove empty values
  const filtered: Record<string, string> = {};
  for (const [key, val] of Object.entries(data)) {
    if (val !== '' && val !== null && val !== undefined) {
      filtered[key] = val;
    }
  }

  // Step 2: Sort keys alphabetically
  const sorted = Object.keys(filtered).sort();

  // Step 3: Build signature string with URL encoding
  const parts = sorted.map(key => `${key}=${encodeURIComponent(filtered[key]).replace(/%20/g, '+')}`);
  let sigString = parts.join('&');

  // Step 4: Append passphrase if set
  if (passphrase) {
    sigString += `&passphrase=${encodeURIComponent(passphrase).replace(/%20/g, '+')}`;
  }

  // Step 5: MD5 hash
  return createHash('md5').update(sigString).digest('hex');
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

    // All payment fields
    const paymentData: Record<string, string> = {
      amount: amountNum.toFixed(2),
      billing_date: new Date().toISOString().split('T')[0],
      cancel_url: `${appOrigin}/Pricing`,
      custom_str1: String(user.id),
      custom_str2: grade,
      custom_str3: tier,
      cycles: '0',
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

    const signature = generateSignature(paymentData, passphrase);

    return Response.json({
      paymentUrl,
      paymentData: { ...paymentData, signature },
    });
  } catch (error) {
    console.error('createPayFastPayment error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});
