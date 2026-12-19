export interface RazorpayConfigStatus {
  configured: boolean;
  mode: 'test' | 'live' | 'unconfigured';
  keyId?: string;
}

export function getRazorpayStatus(): RazorpayConfigStatus {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim();
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
  if (!keyId || !keySecret) {
    return { configured: false, mode: 'unconfigured' };
  }
  const mode = keyId.startsWith('rzp_live_') ? 'live' : 'test';
  return { configured: true, mode, keyId };
}

export interface CreateRazorpayOrderResult {
  orderId: string;
  amountPaise: number;
  currency: 'INR';
  keyId: string;
  mode: 'test' | 'live';
}

export async function createRazorpayOrder(params: {
  amountInr: number;
  receipt: string;
  notes: Record<string, string>;
}): Promise<CreateRazorpayOrderResult> {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim();
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
  if (!keyId || !keySecret) {
    const err = new Error(
      'Razorpay API credentials are not configured on the server. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in Settings → Secrets.'
    );
    (err as Error & { code?: string }).code = 'GATEWAY_NOT_CONFIGURED';
    throw err;
  }

  const amountPaise = Math.round(params.amountInr * 100);
  if (amountPaise < 100) {
    throw new Error('Order amount must be at least ₹1.00 to initiate Razorpay checkout.');
  }

  const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
  const response = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${authHeader}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      amount: amountPaise,
      currency: 'INR',
      receipt: params.receipt.slice(0, 40),
      notes: params.notes,
    }),
  });

  if (!response.ok) {
    const bodyText = await response.text().catch(() => '');
    throw new Error(`Razorpay order creation failed (${response.status}): ${bodyText || 'Gateway error'}`);
  }

  const data = (await response.json()) as { id: string; amount: number; currency: string };
  return {
    orderId: data.id,
    amountPaise: data.amount,
    currency: 'INR',
    keyId,
    mode: keyId.startsWith('rzp_live_') ? 'live' : 'test',
  };
}
