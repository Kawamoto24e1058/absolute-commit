<script lang="ts">
    import { authState } from "../lib/auth.svelte.ts";
</script>

<h1>Welcome to Absolute Commit</h1>

<div class="debug-info">
    <h2>Firebase Connection Check</h2>
    <p>
        Status:
        {#if authState.loading}
            <strong>Loading...</strong>
        {:else if authState.user}
            <strong style="color: green;">Connected & Logged In</strong> <br />
            User: {authState.user.email}
        {:else}
            <strong style="color: orange;">Connected (Not Logged In)</strong>
        {/if}
    </p>
    <p>
        If you see the status above change from Loading, Firebase is connected
        correctly.
    </p>
</div>

<style>
    .debug-info {
        margin-top: 2rem;
        padding: 1rem;
        border: 1px dashed #ccc;
        background-color: #f9f9f9;
        border-radius: 4px;
    }
</style>
