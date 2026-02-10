import { json } from '@sveltejs/kit';
import type { RequestHandler } from '@sveltejs/kit';
import Stripe from 'stripe';
import { STRIPE_SECRET_KEY } from '$env/static/private';

// @ts-ignore
const stripe = new Stripe(STRIPE_SECRET_KEY || '', { apiVersion: '2024-06-20' } as any);

export const GET: RequestHandler = async ({ url }: any) => {
    const sessionId = url.searchParams.get('sessionId');
    if (!sessionId) {
        return json({ error: 'Session ID required' }, { status: 400 });
    }

    try {
        const session = await stripe.checkout.sessions.retrieve(sessionId);
        return json({
            status: session.status,
            payment_intent: session.payment_intent
        } as any);
    } catch (err: any) {
        return json({ error: err.message }, { status: 500 });
    }
};
