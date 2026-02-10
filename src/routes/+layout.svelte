<script lang="ts">
	import favicon from "$lib/assets/favicon.svg";
	import { authState } from "../lib/auth.svelte.ts";
	import { auth } from "$lib/firebase";
	import "../app.css";

	let { children } = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

<nav>
	<a href="/">Home</a>
	{#if authState.user}
		<span>Logged in as: {authState.user.email}</span>
		<button onclick={() => authState.user && auth.signOut()}>Log out</button
		>
	{:else}
		<a href="/login">Login</a>
	{/if}
</nav>

{#if authState.loading}
	<p>Loading...</p>
{:else}
	{@render children()}
{/if}

<style>
	nav {
		padding: 1rem;
		display: flex;
		gap: 1rem;
		border-bottom: 1px solid #ccc;
		margin-bottom: 1rem;
	}
</style>
