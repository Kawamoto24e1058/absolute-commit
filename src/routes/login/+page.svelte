<script lang="ts">
	import { auth } from '$lib/firebase';
	import { signInWithEmailAndPassword } from 'firebase/auth';
	import { goto } from '$app/navigation';

	let email = $state('');
	let password = $state('');
	let error = $state('');

	async function handleLogin(e: Event) {
		e.preventDefault();
		error = '';
		try {
			await signInWithEmailAndPassword(auth, email, password);
			goto('/');
		} catch (err: any) {
			error = err.message;
		}
	}
</script>

<h1>Login</h1>

<form onsubmit={handleLogin}>
	<div>
		<label for="email">Email</label>
		<input type="email" id="email" bind:value={email} required />
	</div>
	<div>
		<label for="password">Password</label>
		<input type="password" id="password" bind:value={password} required />
	</div>
	{#if error}
		<p class="error">{error}</p>
	{/if}
	<button type="submit">Login</button>
</form>

<style>
	form {
		display: flex;
		flex-direction: column;
		gap: 1rem;
		max-width: 300px;
	}
	div {
		display: flex;
		flex-direction: column;
	}
	.error {
		color: red;
	}
</style>
