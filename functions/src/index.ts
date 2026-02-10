import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';
import Stripe from 'stripe';

admin.initializeApp();
const db = admin.firestore();

// Note: Stripe key should be set via environment variables or secret manager
// For demo: process.env.STRIPE_SECRET_KEY
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '');

/**
 * Scheduled function to check for overdue challenges every hour.
 */
export const checkOverdueChallenges = functions.pubsub
    .schedule('every 1 hours')
    .onRun(async (context: functions.EventContext) => {
        const now = admin.firestore.Timestamp.now();

        // 1. Find active challenges past their deadline
        const overdueQuery = db.collection('challenges')
            .where('status', '==', 'active')
            .where('deadline', '<', now);

        const snapshot = await overdueQuery.get();

        if (snapshot.empty) {
            console.log('No overdue challenges found.');
            return null;
        }

        console.log(`Found ${snapshot.size} overdue challenges.`);

        const batch = db.batch();
        const promises = snapshot.docs.map(async (doc: admin.firestore.QueryDocumentSnapshot) => {
            const challenge = doc.data();
            const challengeId = doc.id;

            // Logic: If no evidence exists or it's not approved, capture the payment
            // For now, we assume if it's still 'active', it hasn't been completed.
            if (challenge.paymentIntentId) {
                try {
                    console.log(`Capturing payment for challenge ${challengeId}: ${challenge.paymentIntentId}`);

                    // 2. Force capture the payment
                    await stripe.paymentIntents.capture(challenge.paymentIntentId);

                    // 3. Update status to failed
                    batch.update(doc.ref, {
                        status: 'failed',
                        resolvedAt: now,
                        resolutionReason: 'deadline_passed_no_evidence'
                    });
                } catch (err: any) {
                    console.error(`Failed to capture payment for ${challengeId}:`, err.message);
                }
            }
        });

        await Promise.all(promises);
        await batch.commit();

        return null;
    });

/**
 * Logic to manually/AI approve and cancel (refund) the payment intent.
 * (This would typically be called by a different trigger/API)
 */
export const approveChallenge = functions.https.onCall(async (data: any, context: functions.https.CallableContext) => {
    const { challengeId } = data;
    const challengeRef = db.collection('challenges').doc(challengeId);
    const doc = await challengeRef.get();

    if (!doc.exists) throw new functions.https.HttpsError('not-found', 'Challenge not found');
    const challenge = doc.data()!;

    if (challenge.status !== 'active') {
        throw new functions.https.HttpsError('failed-precondition', 'Challenge is not active');
    }

    try {
        // 1. Cancel the payment (release the hold)
        if (challenge.paymentIntentId) {
            await stripe.paymentIntents.cancel(challenge.paymentIntentId);
        }

        // 2. Mark as completed
        await challengeRef.update({
            status: 'completed',
            resolvedAt: admin.firestore.Timestamp.now()
        });

        return { success: true };
    } catch (err: any) {
        throw new functions.https.HttpsError('internal', err.message);
    }
});
