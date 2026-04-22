import { createClientFromRequest } from 'npm:@base44/sdk@0.8.23';
import { createHash } from 'node:crypto';

function generateSignature(data: Record<string, string>, passphrase: string): string {
  // Sort keys alphabetically
  const sortedKeys = Object.keys(data).sort();
  
  // Build signature string - spaces become +, @ becomes %40
  const parts = sortedKeys
    .filter(key => data[key] !== '' && data[key] !== null && data[key] !== undefined)
    .map(key => {
      const val = String(data[key])
        .replace(/%/g, '%25')  // must be first
        .replace(/\+/g, '%2B')
        .replace(/ /g, '+')
        .replace(/!/g, '%21')
        .replace(/"/g, '%22')
        .replace(/#/g, '%23')
        .replace(/\$/g, '%24')
        .replace(/&/g, '%26')
        .replace(/'/g, '%27')
        .replace(/\(/g, '%28')
        .replace(/\)/g, '%29')
        .replace(/\*/g, '%2A')
        .replace(/,/g, '%2C')
        .replace(/\//g, '%2F')
        .replace(/:/g, '%3A')
        .replace(/;/g, '%3B')
        .replace(/</g, '%3C')
        .replace(/=/g, '%3D')
        .replace(/>/g, '%3E')
        .replace(/\?/g, '%3F')
        .replace(/@/g, '%40')
        .replace(/\[/g, '%5B')
        .replace(/\\/g, '%5C')
        .replace(/\]/g, '%5D')
        .replace(/\^/g, '%5E')
        .replace(/`/g, '%60')
        .replace(/\{/g, '%7B')
        .replace(/\|/g, '%7C')
        .replace(/\}/g, '%7D')
        .replace(/~/g, '%7E');
      return `${key}=${val}`;
    });

  let sigString = parts.join('&');
  
  if (passphrase) {
    const encodedPassphrase = passphrase
      .replace(/ /g, '+')
      .replace(/\./g, '.');
    sigString += `&passphrase=${encodedPassphrase}`;
  }

  console.log('Signature string:', sigString);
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

    // Fields in alphabetical order (as PayFast requires)
    const paymentData: Record<string, string> = {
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
