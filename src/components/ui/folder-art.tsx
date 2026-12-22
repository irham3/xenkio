import type { CSSProperties, ReactNode } from 'react';
import { CATEGORY_COLORS } from '@/components/icons/ki';
import { cn } from '@/lib/utils';

interface FolderArtProps {
    categoryId: string;
    className?: string;
    /** Drawn on the top sheet, such as the icon of a tool in the folder. */
    children?: ReactNode;
}

/** A category drawn as a paper folder. Put `folder-link` on the control around it so it opens on hover. */
export function FolderArt({ categoryId, className, children }: FolderArtProps) {
    return (
        <span
            aria-hidden="true"
            className={cn('folder-art', className)}
            style={{ '--folder': CATEGORY_COLORS[categoryId] } as CSSProperties}
        >
            <span className="folder-back" />
            <span className="folder-page folder-page-under" />
            <span className="folder-page folder-page-over">{children}</span>
            <span className="folder-front" />
        </span>
    );
}
