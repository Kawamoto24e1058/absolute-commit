import { json } from '@sveltejs/kit';
import type { RequestHandler } from '@sveltejs/kit';
import Stripe from 'stripe';
import { STRIPE_SECRET_KEY } from '$env/static/private';

// @ts-ignore
const stripe = new Stripe(STRIPE_SECRET_KEY || '', { apiVersion: '2024-06-20' } as any);

export const POST: RequestHandler = async ({ request, url: originUrl }: any) => {
    try {
        const { challengeId, title, amount } = await request.json();

        const session = await stripe.checkout.sessions.create({
            payment_method_types: ['card'],
            line_items: [
                {
                    price_data: {
                        currency: 'jpy',
                        product_data: {
                            name: `Challenge Deposit: ${title}`
                        },
                        unit_amount: amount
                    },
                    quantity: 1
                }
            ],
            mode: 'payment',
            payment_intent_data: {
                capture_method: 'manual',
                metadata: { challengeId }
            },
            success_url: `${originUrl.origin}/challenges/success?challengeId=${challengeId}&sessionId={CHECKOUT_SESSION_ID}`,
            cancel_url: `${originUrl.origin}/challenges/new`
        });

        return json({ url: session.url });
    } catch (err: any) {
        console.error('Stripe Error:', err);
        return json({ error: err.message }, { status: 500 });
    }
};
