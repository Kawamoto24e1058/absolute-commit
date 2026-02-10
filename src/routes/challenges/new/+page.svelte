<script lang="ts">
    import { db } from "$lib/firebase";
    import { collection, addDoc, serverTimestamp } from "firebase/firestore";
    import { authState } from "../../../lib/auth.svelte.ts";
    import { goto } from "$app/navigation";

    let title = $state("");
    let deposit = $state(1000); // 1000 JPY as default
    let deadline = $state("");
    let loading = $state(false);
    let error = $state("");

    async function handleSubmit(e: Event) {
        e.preventDefault();
        if (!authState.user) {
            error = "Please log in first.";
            return;
        }

        loading = true;
        error = "";

        try {
            // 1. Save to Firestore
            const docRef = await addDoc(collection(db, "challenges"), {
                userId: authState.user.uid,
                title,
                deposit,
                deadline: new Date(deadline),
                status: "pending",
                createdAt: serverTimestamp(),
            });

            // 2. Call Checkout API
            const response = await fetch("/api/checkout", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    challengeId: docRef.id,
                    title,
                    amount: deposit,
                }),
            });

            const { url } = await response.json();
            if (url) {
                window.location.href = url;
            } else {
                throw new Error("Failed to create checkout session");
            }
        } catch (err: any) {
            error = err.message;
        } finally {
            loading = false;
        }
    }
</script>

<h1>Create New Challenge</h1>

<form onsubmit={handleSubmit}>
    <div class="field">
        <label for="title">Title</label>
        <input
            type="text"
            id="title"
            bind:value={title}
            required
            placeholder="e.g., Read 3 books"
        />
    </div>

    <div class="field">
        <label for="deposit">Deposit Amount (JPY)</label>
        <input
            type="number"
            id="deposit"
            bind:value={deposit}
            min="500"
            required
        />
        <small
            >Min 500 JPY. This will be authorized but not charged immediately.</small
        >
    </div>

    <div class="field">
        <label for="deadline">Deadline</label>
        <input type="date" id="deadline" bind:value={deadline} required />
    </div>

    {#if error}
        <p class="error">{error}</p>
    {/if}

    <button type="submit" disabled={loading}>
        {loading ? "Processing..." : "Secure Deposit & Start"}
    </button>
</form>

<style>
    form {
        display: flex;
        flex-direction: column;
        gap: 1.5rem;
        max-width: 400px;
    }
    .field {
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
    }
    .error {
        color: red;
    }
    button {
        padding: 0.75rem;
        background: #007bff;
        color: white;
        border: none;
        border-radius: 4px;
        cursor: pointer;
    }
    button:disabled {
        background: #ccc;
    }
</style>
