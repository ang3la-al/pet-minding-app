import Stripe from 'stripe';


export async function POST(request) {
  try {
    // Extract the data (amount, currency) from the request body
    const { amount, currency } = await request.json();

    // Initialize Stripe with your SECRET key (server-side only)
    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
      apiVersion: '2022-11-15',
    });

    // Create a PaymentIntent on Stripe's servers
    const paymentIntent = await stripe.paymentIntents.create({
      amount,   // smallest currency unit (e.g. 1000 => $10.00 if USD)
      currency, // e.g. "usd"
    });

    // Return the PaymentIntent client secret to the client
    return new Response(
      JSON.stringify({ clientSecret: paymentIntent.client_secret }),
      {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    console.error(error);
    return new Response(JSON.stringify({ error: error.message }), { status: 400 });
  }
}
