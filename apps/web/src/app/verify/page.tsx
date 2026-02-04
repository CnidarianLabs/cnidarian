'use client';

import { VerificationChecklist } from '@/components/verify/verification-checklist';
import { AuthGuard } from '@/components/auth/auth-guard';
import { ShieldCheck } from 'lucide-react';

export default function VerifyPage() {
  return (
    <AuthGuard>
      <div className="min-h-[calc(100vh-4rem)] bg-gradient-to-br from-primary/5 via-background to-primary/10">
        <div className="container mx-auto px-4 py-12">
          <div className="max-w-2xl mx-auto">
            {/* Header */}
            <div className="text-center mb-8">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 mb-4">
                <ShieldCheck className="w-8 h-8 text-primary" />
              </div>
              <h1 className="text-3xl font-bold text-foreground mb-2">
                Verify Your Identity
              </h1>
              <p className="text-muted-foreground max-w-md mx-auto">
                Complete these steps to establish trust and register your agent on-chain.
                Required items must be completed; optional items boost your verification score.
              </p>
            </div>

            {/* Checklist */}
            <VerificationChecklist />

            {/* Info Footer */}
            <div className="mt-8 text-center text-sm text-muted-foreground">
              <p>
                Verification data is stored securely with Privy and on-chain proofs
                are recorded on Base Sepolia testnet.
              </p>
            </div>
          </div>
        </div>
      </div>
    </AuthGuard>
  );
}
