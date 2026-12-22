'use client';

import Image from 'next/image';
import { cn } from '@/lib/utils';
import { ImageFile } from '../types';
import {
    DndContext,
    closestCenter,
    KeyboardSensor,
    MouseSensor,
    TouchSensor,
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
            className="flex cursor-move flex-col gap-1 select-none"
        >
            <div
                className={cn('theme-fixed relative aspect-3/4 bg-white p-2 shadow-soft', isDragging && 'shadow-lift')}
            >
                <div className="relative size-full">
                    <Image
                        src={image.preview}
                        alt={image.name}
                        fill
                        unoptimized
                        draggable={false}
                        className="object-contain"
                    />
                </div>
            </div>
            <p className="truncate text-[0.9375rem] text-ink" title={image.name}>
                {index + 1}. {image.name}
            </p>
            <button
                type="button"
                aria-label={`Remove ${image.name}`}
                className="link-action self-start"
                onClick={(e) => {
                    e.stopPropagation(); // Prevent drag start
                    onRemove(image.id);
                }}
                onPointerDown={(e) => e.stopPropagation()} // Prevent drag start
                // Otherwise the card's keyboard drag sensor swallows Enter and Space.
                onKeyDown={(e) => e.stopPropagation()}
            >
                Remove
            </button>
        </div>
    );
}

export function ImageGrid({ images, onReorder, onRemove }: ImageGridProps) {
    const sensors = useSensors(
        useSensor(MouseSensor, {
            activationConstraint: {
                distance: 5,
            },
        }),
        // Press and hold, so a swipe still scrolls the grid.
        useSensor(TouchSensor, {
            activationConstraint: { delay: 200, tolerance: 8 },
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
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <div className="grid max-h-[70vh] grid-cols-2 gap-5 overflow-y-auto p-1 sm:grid-cols-3 min-[54rem]:grid-cols-[repeat(auto-fill,minmax(11rem,1fr))]">
                <SortableContext items={itemIds} strategy={rectSortingStrategy}>
                    {images.map((image, index) => (
                        <SortableImageItem key={image.id} image={image} index={index} onRemove={onRemove} />
                    ))}
                </SortableContext>
            </div>
        </DndContext>
    );
}
