import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth } from './firebase';

class AuthState {
    user = $state<User | null>(null);
    loading = $state(true);

    constructor() {
        if (typeof window !== 'undefined') {
            onAuthStateChanged(auth, (u) => {
                this.user = u;
                this.loading = false;
            });
        }
    }
}

export const authState = new AuthState();
