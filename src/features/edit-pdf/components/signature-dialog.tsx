import { useState } from 'react';
import { PenNib, Signature, TextT, UploadSimple } from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { SignatureCanvas } from '@/features/sign-pdf/components/signature-canvas';
import { TextSignature } from '@/features/sign-pdf/components/text-signature';
import { UploadSignature } from '@/features/sign-pdf/components/upload-signature';
import { COLORS } from '@/features/sign-pdf/constants';
import type { SignatureImage } from '@/features/sign-pdf/lib/signature-image';

/** Draw, type or upload a signature, then place it on the page like a picture. */
export function SignatureDialog({ onAdd }: { onAdd: (image: SignatureImage) => void }) {
    const [open, setOpen] = useState(false);
    const [color, setColor] = useState<string>(COLORS.black);
    const add = (image: SignatureImage) => {
        onAdd(image);
        setOpen(false);
    };
    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-10"
                    aria-label="Add signature"
                    title="Add signature"
                >
                    <Signature className="size-5" weight="bold" />
                </Button>
            </DialogTrigger>
            <DialogContent className="max-w-xl">
                <DialogHeader>
                    <DialogTitle>Add signature</DialogTitle>
                    <DialogDescription>
                        The signature is placed as a picture. It is not a digital signature that can be verified.
                    </DialogDescription>
                </DialogHeader>
                <div className="flex items-center gap-2 text-sm text-gray-700">
                    <span>Ink</span>
                    {Object.entries(COLORS).map(([name, value]) => (
                        <button
                            key={name}
                            type="button"
                            aria-label={name}
                            aria-pressed={color === value}
                            className={`size-7 rounded-full border-2 ${color === value ? 'border-ink' : 'border-gray-300'}`}
                            style={{ backgroundColor: value }}
                            onClick={() => setColor(value)}
                        />
                    ))}
                </div>
                <Tabs defaultValue="draw" className="w-full">
                    <TabsList className="grid w-full grid-cols-3">
                        <TabsTrigger value="draw" className="gap-2">
                            <PenNib weight="bold" className="size-4" />
                            Draw
                        </TabsTrigger>
                        <TabsTrigger value="type" className="gap-2">
                            <TextT className="size-4" weight="bold" />
                            Type
                        </TabsTrigger>
                        <TabsTrigger value="upload" className="gap-2">
                            <UploadSimple className="size-4" weight="bold" />
                            Upload
                        </TabsTrigger>
                    </TabsList>
                    <TabsContent value="draw" className="mt-4 outline-none">
                        <SignatureCanvas onSave={add} color={color} />
                    </TabsContent>
                    <TabsContent value="type" className="mt-4 outline-none">
                        <TextSignature onSave={add} color={color} />
                    </TabsContent>
                    <TabsContent value="upload" className="mt-4 outline-none">
                        <UploadSignature onSave={add} />
                    </TabsContent>
                </Tabs>
            </DialogContent>
        </Dialog>
    );
}
