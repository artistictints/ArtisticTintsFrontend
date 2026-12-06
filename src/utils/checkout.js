import { shopRequest } from '../api/shopApi.js';

let razorpayCheckoutScriptPromise;

function loadRazorpayCheckout() {
  if (window.Razorpay) return Promise.resolve(true);
  if (!razorpayCheckoutScriptPromise) {
    razorpayCheckoutScriptPromise = new Promise((resolve) => {
      let script = document.getElementById('razorpay-checkout-script');
      if (!script) {
        script = document.createElement('script');
        script.id = 'razorpay-checkout-script';
        script.src = 'https://checkout.razorpay.com/v1/checkout.js';
        script.async = true;
        document.body.appendChild(script);
      }
      if (script.dataset.loaded === 'true') {
        resolve(Boolean(window.Razorpay));
        return;
      }
      script.addEventListener('load', () => {
        script.dataset.loaded = 'true';
        resolve(Boolean(window.Razorpay));
      }, { once: true });
      script.addEventListener('error', () => resolve(false), { once: true });
    });
  }
  return razorpayCheckoutScriptPromise;
}

export async function startHostedCheckout(order, { onVerified, onError, onDismiss }) {
  let paymentResponseReceived = false;

  async function verify(paymentResult) {
    try {
      const verification = await shopRequest('/api/payment/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(paymentResult),
      });
      if (verification.status !== 'SUCCESS') {
        onError(verification.message || 'Payment verification failed.');
        return;
      }
      onVerified(verification.orderId);
    } catch (verificationError) {
      onError(verificationError.message || 'We could not verify this payment.');
    }
  }

  try {
    if (order.autoCompleted) {
      paymentResponseReceived = true;
      onVerified(order.orderId);
      return;
    }

    if (order.keyId === 'demo') {
      paymentResponseReceived = true;
      await verify({
        razorpay_order_id: order.orderId,
        razorpay_payment_id: `demo_${order.orderId}`,
        razorpay_signature: 'demo',
      });
      return;
    }

    const scriptLoaded = await loadRazorpayCheckout();
    if (!scriptLoaded || !window.Razorpay) {
      throw new Error('Could not load Razorpay Checkout. Please try again.');
    }

    const checkout = new window.Razorpay({
      key: order.keyId,
      order_id: order.orderId,
      amount: order.amount,
      currency: order.currency,
      name: 'Artistic Tints',
      description: 'Your Artistic Tints order',
      prefill: {
        name: order.customerName,
        email: order.customerEmail,
      },
      handler: async (paymentResult) => {
        paymentResponseReceived = true;
        await verify(paymentResult);
      },
      modal: {
        ondismiss: () => {
          if (!paymentResponseReceived) onDismiss();
        },
      },
    });

    checkout.on('payment.failed', (event) => {
      paymentResponseReceived = true;
      onError(event.error?.description || 'Payment could not be completed. Please try again.');
    });
    checkout.open();
  } catch (checkoutError) {
    onError(checkoutError.message || 'We could not start checkout.');
  }
}
