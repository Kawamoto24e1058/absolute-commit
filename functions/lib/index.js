"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.approveChallenge = exports.checkOverdueChallenges = void 0;
const functions = __importStar(require("firebase-functions"));
const admin = __importStar(require("firebase-admin"));
const stripe_1 = __importDefault(require("stripe"));
admin.initializeApp();
const db = admin.firestore();
// Note: Stripe key should be set via environment variables or secret manager
// For demo: process.env.STRIPE_SECRET_KEY
const stripe = new stripe_1.default(process.env.STRIPE_SECRET_KEY || '');
/**
 * Scheduled function to check for overdue challenges every hour.
 */
exports.checkOverdueChallenges = functions.pubsub
    .schedule('every 1 hours')
    .onRun(async (context) => {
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
    const promises = snapshot.docs.map(async (doc) => {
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
            }
            catch (err) {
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
exports.approveChallenge = functions.https.onCall(async (data, context) => {
    const { challengeId } = data;
    const challengeRef = db.collection('challenges').doc(challengeId);
    const doc = await challengeRef.get();
    if (!doc.exists)
        throw new functions.https.HttpsError('not-found', 'Challenge not found');
    const challenge = doc.data();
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
    }
    catch (err) {
        throw new functions.https.HttpsError('internal', err.message);
    }
});
//# sourceMappingURL=index.js.map