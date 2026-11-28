export type SecurityAction = 'protect' | 'unlock';

export interface PdfPermissions {
    printing: boolean;
    modifying: boolean;
    copying: boolean;
    annotating: boolean;
}

export interface SecurityOptions {
    action: SecurityAction;
    password: string;
    ownerPassword: string;
    permissions: PdfPermissions;
}
