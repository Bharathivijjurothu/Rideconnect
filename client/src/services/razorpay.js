let razorpayScriptPromise = null;

/**
 * Dynamically loads the official Razorpay Checkout script only when a real
 * Razorpay order (Test Mode or Live Mode) is initiated.
 */
export function loadRazorpayCheckout() {
  if (typeof window !== 'undefined' && window.Razorpay) {
    return Promise.resolve(window.Razorpay);
  }
  if (razorpayScriptPromise) return razorpayScriptPromise;

  razorpayScriptPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector('script[src="https://checkout.razorpay.com/v1/checkout.js"]');
    if (existing) {
      existing.addEventListener('load', () => resolve(window.Razorpay));
      existing.addEventListener('error', () => reject(new Error('Failed to load Razorpay Checkout')));
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => {
      if (window.Razorpay) {
        resolve(window.Razorpay);
      } else {
        reject(new Error('Razorpay Checkout SDK unavailable after loading.'));
      }
    };
    script.onerror = () => {
      razorpayScriptPromise = null;
      reject(new Error('Could not load Razorpay Checkout. Check your internet connection or ad blocker.'));
    };
    document.body.appendChild(script);
  });

  return razorpayScriptPromise;
}

/**
 * Opens the Razorpay Checkout popup and resolves with the payment response
 * ({ razorpay_order_id, razorpay_payment_id, razorpay_signature }).
 */
export async function openRazorpayModal({ order, user, description = 'Rideconnect Shared Trip Contribution' }) {
  const Razorpay = await loadRazorpayCheckout();

  return new Promise((resolve, reject) => {
    const options = {
      key: order.keyId || import.meta.env.VITE_RAZORPAY_KEY_ID,
      amount: order.amountPaise,
      currency: order.currency || 'INR',
      name: 'Rideconnect',
      description,
      order_id: order.orderId,
      prefill: {
        name: user?.fullName || '',
        email: user?.email || '',
        contact: user?.phone || '',
      },
      theme: {
        color: '#7a40ed',
      },
      handler: (response) => resolve(response),
      modal: {
        ondismiss: () => reject(new Error('PAYMENT_CANCELLED')),
      },
    };

    const rzp = new Razorpay(options);
    rzp.on('payment.failed', (resp) => {
      const msg = resp?.error?.description || 'Payment failed in Razorpay Checkout.';
      reject(new Error(msg));
    });
    rzp.open();
  });
}
