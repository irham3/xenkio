import { useState } from 'react';
import { LockKey } from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';

interface PasswordDialogProps {
    password: string;
    onChange: (password: string) => void;
}

/** A password the saved file asks for when it is opened. Kept only in this tab. */
export function PasswordDialog({ password, onChange }: PasswordDialogProps) {
    const [shown, setShown] = useState(false);
    return (
        <Dialog>
            <DialogTrigger asChild>
                <Button
                    type="button"
                    variant={password ? 'default' : 'ghost'}
                    size="icon"
                    className="size-10"
                    aria-label="Password for the saved file"
                    title="Password for the saved file"
                >
                    <LockKey className="size-5" weight="bold" />
                </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
                <DialogHeader>
                    <DialogTitle>Password for the saved file</DialogTitle>
                    <DialogDescription>
                        The file will ask for this password to open. The password is not sent anywhere.
                    </DialogDescription>
                </DialogHeader>
                <div className="space-y-3 text-sm text-gray-700">
                    <label className="block space-y-1">
                        <span>Password</span>
                        <input
                            type={shown ? 'text' : 'password'}
                            autoComplete="new-password"
                            maxLength={64}
                            value={password}
                            className="h-10 w-full rounded-full border border-gray-300 bg-surface px-4 text-ink outline-none focus:border-primary focus:ring-2 focus:ring-primary/30"
                            onChange={(e) => onChange(e.target.value)}
                        />
                    </label>
                    <label className="flex items-center gap-2.5">
                        <input
                            type="checkbox"
                            className="size-5 accent-primary"
                            checked={shown}
                            onChange={(e) => setShown(e.target.checked)}
                        />
                        Show the password
                    </label>
                    <p>
                        A lost password cannot be recovered. Leave it empty to save without one. Marks added after a
                        password is set stay readable by anyone who has it.
                    </p>
                </div>
            </DialogContent>
        </Dialog>
    );
}
