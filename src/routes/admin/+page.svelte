<script lang="ts">
    import { db, functions } from "$lib/firebase";
    import { collection, query, where, onSnapshot } from "firebase/firestore";
    import { httpsCallable } from "firebase/functions";
    import type { Challenge } from "$lib/types";

    let challenges = $state<Challenge[]>([]);
    let loading = $state(true);
    let processingId = $state<string | null>(null);

    // 1. Subscribe to reviewing challenges
    $effect(() => {
        const q = query(
            collection(db, "challenges"),
            where("status", "==", "reviewing"),
        );
        const unsubscribe = onSnapshot(q, (snapshot) => {
            challenges = snapshot.docs.map((doc) => {
                const data = doc.data();
                return {
                    id: doc.id,
                    userId: data.userId,
                    title: data.title,
                    deposit: data.deposit,
                    status: data.status,
                    deadline: data.deadline,
                    evidenceImageUrl: data.evidenceImageUrl,
                    createdAt: data.createdAt,
                } as any;
            });
            loading = false;
        });
        return unsubscribe;
    });

    async function approve(challengeId: string) {
        if (
            !confirm(
                "Are you sure you want to approve this challenge? This will refund the deposit.",
            )
        )
            return;

        processingId = challengeId;
        try {
            const approveChallenge = httpsCallable<
                { challengeId: string },
                { success: boolean }
            >(functions, "approveChallenge");
            await approveChallenge({ challengeId });
            alert("Challenge approved and deposit hold released!");
        } catch (err: any) {
            alert("Error: " + err.message);
        } finally {
            processingId = null;
        }
    }
</script>

<h1>Admin Dashboard</h1>
<p>Review and approve evidence submissions.</p>

{#if loading}
    <p>Loading submissions...</p>
{:else if challenges.length === 0}
    <p>No submissions to review.</p>
{:else}
    <div class="grid">
        {#each challenges as challenge}
            <div class="card">
                <h2>{challenge.title}</h2>
                <p><strong>User ID:</strong> {challenge.userId}</p>
                <p><strong>Deposit:</strong> {challenge.deposit} JPY</p>
                <div class="evidence">
                    <img src={challenge.evidenceImageUrl} alt="Evidence" />
                </div>
                <button
                    onclick={() => approve(challenge.id)}
                    disabled={processingId === challenge.id}
                >
                    {processingId === challenge.id
                        ? "Processing..."
                        : "Approve & Refund"}
                </button>
            </div>
        {/each}
    </div>
{/if}

<style>
    .grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
        gap: 1.5rem;
    }
    .card {
        border: 1px solid #ccc;
        padding: 1.5rem;
        border-radius: 8px;
        background: #f9f9f9;
    }
    .evidence img {
        max-width: 100%;
        border-radius: 4px;
        margin: 1rem 0;
    }
    button {
        width: 100%;
        padding: 0.75rem;
        background: #3182ce;
        color: white;
        border: none;
        border-radius: 4px;
        cursor: pointer;
    }
    button:disabled {
        background: #ccc;
    }
</style>
