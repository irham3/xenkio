'use client';

import { LIST_DRAG } from '@/lib/list-drag';
import { cn } from '@/lib/utils';
import { X } from '@phosphor-icons/react/dist/ssr';
import { ImageFile } from '../types';
import {
    DndContext,
    closestCenter,
    KeyboardSensor,
    PointerSensor,
    useSensor,
    useSensors,
    DragEndEvent,
} from '@dnd-kit/core';
import {
    arrayMove,
    SortableContext,
    sortableKeyboardCoordinates,
    rectSortingStrategy,
    useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import Image from 'next/image';

interface ImageGridProps {
    images: ImageFile[];
    onReorder: (newImages: ImageFile[]) => void;
    onRemove: (id: string) => void;
}

interface SortableImageItemProps {
    image: ImageFile;
    index: number;
    onRemove: (id: string) => void;
}

function SortableImageItem({ image, index, onRemove }: SortableImageItemProps) {
    const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: image.id });

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        zIndex: isDragging ? 50 : 'auto',
        opacity: isDragging ? 0.5 : 1,
    };

    return (
        <div
            ref={setNodeRef}
            style={style}
            {...attributes}
            {...listeners}
            className={cn(
                'relative min-w-0 cursor-move touch-none rounded-md transition',
                isDragging && 'z-10 ring-2 ring-primary',
            )}
        >
            <div className="theme-fixed bg-white p-2 shadow-soft">
                <div className="relative aspect-square">
                    <Image src={image.preview} alt={image.name} fill unoptimized className="object-contain" />
                </div>
            </div>
            <div className="flex items-center gap-2">
                <p className="min-w-0 flex-1 truncate text-[0.9375rem] text-gray-700" title={image.name}>
                    {index + 1}. {image.name}
                </p>
                <button
                    type="button"
                    className="grid size-11 shrink-0 place-items-center rounded-full text-error-600 hover:bg-error-50"
                    onPointerDown={(e) => e.stopPropagation()}
                    onKeyDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                        e.stopPropagation();
                        onRemove(image.id);
                    }}
                    aria-label={`Remove ${image.name}`}
                >
                    <X className="size-4" weight="bold" />
                </button>
            </div>
        </div>
    );
}

export function ImageGrid({ images, onReorder, onRemove }: ImageGridProps) {
    const sensors = useSensors(
        useSensor(PointerSensor, {
            activationConstraint: {
                distance: 5,
            },
        }),
        useSensor(KeyboardSensor, {
            coordinateGetter: sortableKeyboardCoordinates,
        }),
    );

    function handleDragEnd(event: DragEndEvent) {
        const { active, over } = event;

        if (over && active.id !== over.id) {
            const oldIndex = images.findIndex((img) => img.id === active.id);
            const newIndex = images.findIndex((img) => img.id === over.id);

            if (oldIndex !== -1 && newIndex !== -1) {
                onReorder(arrayMove(images, oldIndex, newIndex));
            }
        }
    }

    // Pass image IDs to SortableContext
    const itemIds = images.map((img) => img.id);

    return (
        <DndContext {...LIST_DRAG} sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <div
                className={cn(
                    'grid gap-x-4 gap-y-3',
                    images.length === 1
                        ? 'max-w-xl grid-cols-1'
                        : 'max-h-[75vh] grid-cols-2 overflow-y-auto p-1 sm:grid-cols-3 xl:grid-cols-4',
                )}
            >
                <SortableContext items={itemIds} strategy={rectSortingStrategy}>
                    {images.map((image, index) => (
                        <SortableImageItem key={image.id} image={image} index={index} onRemove={onRemove} />
                    ))}
                </SortableContext>
            </div>
        </DndContext>
    );
}
