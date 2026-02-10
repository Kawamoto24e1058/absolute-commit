<script lang="ts">
    import { page } from "$app/state";
    import { db, storage } from "$lib/firebase";
    import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
    import { doc, updateDoc, serverTimestamp } from "firebase/firestore";
    import { goto } from "$app/navigation";

    let file = $state<File | null>(null);
    let uploading = $state(false);
    let error = $state("");

    const challengeId = page.params.id as string;

    async function handleUpload(e: Event) {
        e.preventDefault();
        if (!file) return;

        uploading = true;
        error = "";

        try {
            // 1. Upload to Storage
            const storageRef = ref(
                storage,
                `evidence/${challengeId}/${file.name}`,
            );
            const snapshot = await uploadBytes(storageRef, file);
            const downloadURL = await getDownloadURL(snapshot.ref);

            // 2. Update Firestore
            const challengeRef = doc(db, "challenges", challengeId);
            await updateDoc(challengeRef, {
                status: "reviewing",
                evidenceImageUrl: downloadURL,
                evidenceUploadedAt: serverTimestamp(),
            } as any);

            goto("/");
        } catch (err: any) {
            error = err.message;
        } finally {
            uploading = false;
        }
    }

    function onFileChange(e: Event) {
        const target = e.target as HTMLInputElement;
        if (target.files && target.files.length > 0) {
            file = target.files[0];
        }
    }
</script>

<h1>Submit Evidence</h1>
<p>Upload a photo to prove you completed your goal.</p>

<form onsubmit={handleUpload}>
    <div class="field">
        <label for="file">Evidence Photo</label>
        <input
            type="file"
            id="file"
            accept="image/*"
            onchange={onFileChange}
            required
        />
    </div>

    {#if error}
        <p class="error">{error}</p>
    {/if}

    <button type="submit" disabled={uploading || !file}>
        {uploading ? "Uploading..." : "Submit for Review"}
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
        background: #48bb78;
        color: white;
        border: none;
        border-radius: 4px;
        cursor: pointer;
    }
    button:disabled {
        background: #ccc;
    }
</style>
