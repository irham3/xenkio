'use client';

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { SymmetricPanel } from '@/features/text-encryptor/components/symmetric-panel';
import { AsymmetricPanel } from '@/features/text-encryptor/components/asymmetric-panel';

export default function TextEncryptorClient() {
    return (
        <div className="w-full max-w-5xl mx-auto space-y-8 pb-20">
            {/* Type Selection Tabs */}
            <Tabs defaultValue="symmetric" className="w-full">
                <TabsList className="grid w-full grid-cols-2 mb-8">
                    <TabsTrigger value="symmetric" className="cursor-pointer">
                        Symmetric encryption
                    </TabsTrigger>
                    <TabsTrigger value="asymmetric" className="cursor-pointer">
                        Asymmetric (RSA/PGP)
                    </TabsTrigger>
                </TabsList>

                {/* ================= SYMMETRIC TAB ================= */}
                <TabsContent value="symmetric" className="space-y-6">
                    <SymmetricPanel />
                </TabsContent>

                {/* ================= ASYMMETRIC TAB ================= */}
                <TabsContent value="asymmetric" className="space-y-6">
                    <AsymmetricPanel />
                </TabsContent>
            </Tabs>
        </div>
    );
}
