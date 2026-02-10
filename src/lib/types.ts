export interface Challenge {
    id: string;
    userId: string;
    title: string;
    deposit: number;
    deadline: any;
    status: 'pending' | 'active' | 'reviewing' | 'completed' | 'failed';
    paymentIntentId?: string;
    evidenceImageUrl?: string;
    evidenceUploadedAt?: any;
    activatedAt?: any;
    createdAt: any;
}
