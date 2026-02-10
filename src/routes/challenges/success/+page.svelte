<script lang="ts">
    import { onMount } from "svelte";
    import { page } from "$app/state";
    import { db } from "$lib/firebase";
    import { doc, updateDoc } from "firebase/firestore";
    import { goto } from "$app/navigation";

    let status = $state("processing");
    let error = $state("");

    onMount(async () => {
        const challengeId = page.url.searchParams.get("challengeId");

        if (!challengeId) {
            error = "No challenge ID found.";
            status = "error";
            return;
        }

        try {
            // 1. Get Session Details to get payment_intent ID
            const sessionId = page.url.searchParams.get("sessionId");
            let paymentIntentId = null;
            if (sessionId) {
                const res = await fetch(
                    `/api/session-details?sessionId=${sessionId}`,
                );
                const data = await res.json();
                paymentIntentId = data.payment_intent;
            }

            // 2. Update status to active and store paymentIntentId
            const challengeRef = doc(db, "challenges", challengeId);
            await updateDoc(challengeRef, {
                status: "active",
                paymentIntentId,
                activatedAt: new Date(),
            } as any);
            status = "success";
        } catch (err: any) {
            error = err.message;
            status = "error";
        }
    });
</script>

{#if status === "processing"}
    <h1>Updating your challenge...</h1>
    <p>Please wait a moment.</p>
{:else}
    <div class="container">
        {#if status === "success"}
            <div class="success-card">
                <h1>🎉 Challenge Activated!</h1>
                <p>Your deposit has been secured. Good luck with your goal!</p>
                <button onclick={() => goto("/")}>Go to Dashboard</button>
            </div>
        {:else}
            <div class="error-card">
                <h1>Oops!</h1>
                <p>Something went wrong: {error}</p>
                <button onclick={() => goto("/challenges/new")}
                    >Try Again</button
                >
            </div>
        {/if}
    </div>
{/if}

<style>
    .container {
        display: flex;
        justify-content: center;
        margin-top: 4rem;
    }
    .success-card,
    .error-card {
        padding: 2rem;
        border-radius: 8px;
        text-align: center;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
        max-width: 400px;
    }
    .success-card {
        background: #e6fffa;
        border: 1px solid #38b2ac;
    }
    .error-card {
        background: #fff5f5;
        border: 1px solid #f56565;
    }
    h1 {
        margin-bottom: 1rem;
    }
    button {
        margin-top: 1.5rem;
        padding: 0.75rem 1.5rem;
        border: none;
        border-radius: 4px;
        cursor: pointer;
        background: #3182ce;
        color: white;
    }
</style>
