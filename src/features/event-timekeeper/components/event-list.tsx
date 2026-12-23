'use client';

import { LIST_DRAG } from '@/lib/list-drag';
import { cn } from '@/lib/utils';
import { ScheduleEvent, EventItem } from '../types';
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
    useSortable,
    verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { DotsSixVertical, Trash, PencilSimple, Plus, Minus } from '@phosphor-icons/react/dist/ssr';
import { useState } from 'react';
import { MAX_DURATION_MINUTES } from '../constants';

interface EventListProps {
    schedule: ScheduleEvent[];
    items: EventItem[];
    activeIndex: number;
    isRunning: boolean;
    onReorder: (items: EventItem[]) => void;
    onAddEvent: (event: EventItem) => void;
    onRemoveEvent: (id: string) => void;
    onUpdateEvent: (id: string, updates: Partial<EventItem>) => void;
    onAdjustDuration: (id: string, delta: number) => void;
    onJumpTo: (index: number) => void;
}

interface SortableRowProps {
    event: ScheduleEvent;
    index: number;
    isRunning: boolean;
    onRemove: (id: string) => void;
    onUpdate: (id: string, updates: Partial<EventItem>) => void;
    onAdjust: (id: string, delta: number) => void;
    onJumpTo: (index: number) => void;
}

const iconButton =
    'inline-flex size-11 shrink-0 cursor-pointer items-center justify-center text-gray-600 hover:text-ink';

function toDuration(value: string, fallback: number): number {
    const minutes = Math.round(Number(value));
    return minutes >= 1 ? Math.min(MAX_DURATION_MINUTES, minutes) : fallback;
}

function SortableRow({ event, index, isRunning, onRemove, onUpdate, onAdjust, onJumpTo }: SortableRowProps) {
    const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: event.id });

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
    };

    const [isEditing, setIsEditing] = useState(false);
    const [editTitle, setEditTitle] = useState(event.title);
    const [editPresenter, setEditPresenter] = useState(event.presenter);
    const [editDuration, setEditDuration] = useState(String(event.durationMinutes));
    const [editNotes, setEditNotes] = useState(event.notes);

    const openEditor = () => {
        setEditTitle(event.title);
        setEditPresenter(event.presenter);
        setEditDuration(String(event.durationMinutes));
        setEditNotes(event.notes);
        setIsEditing(true);
    };

    const handleSave = () => {
        onUpdate(event.id, {
            title: editTitle.trim() || event.title,
            presenter: editPresenter.trim() || '-',
            durationMinutes: toDuration(editDuration, event.durationMinutes),
            notes: editNotes.trim(),
        });
        setIsEditing(false);
    };

    return (
        <li
            ref={setNodeRef}
            style={style}
            className={cn(
                'flex flex-wrap items-center gap-x-3 border-b border-gray-300 py-2 sm:flex-nowrap',
                isDragging && 'z-50 opacity-50',
                event.status === 'ongoing' && 'theme-fixed bg-[#ffe08a] px-2',
            )}
        >
            <button
                {...attributes}
                {...listeners}
                type="button"
                aria-label={`Reorder ${event.title}`}
                className={cn(iconButton, 'cursor-grab touch-none active:cursor-grabbing')}
            >
                <DotsSixVertical className="size-5" weight="bold" aria-hidden="true" />
            </button>

            <div className="w-20 shrink-0">
                <span className="block font-mono text-lg text-ink">{event.startTime}</span>
                <span className="block text-gray-600">
                    {event.status === 'completed' ? 'Done' : event.status === 'ongoing' ? 'Now' : ''}
                </span>
                {isRunning && event.delayMinutes !== 0 && (
                    <span
                        className={cn('font-semibold', event.delayMinutes > 0 ? 'text-error-600' : 'text-success-700')}
                    >
                        {event.delayMinutes > 0 ? `+${event.delayMinutes}m` : `${event.delayMinutes}m`}
                    </span>
                )}
            </div>

            {/* Content */}
            {isEditing ? (
                <form
                    className="order-last flex min-w-0 basis-full flex-wrap gap-2 sm:order-none sm:flex-1 sm:basis-0"
                    onSubmit={(e) => {
                        e.preventDefault();
                        handleSave();
                    }}
                    onKeyDown={(e) => {
                        if (e.key === 'Escape') setIsEditing(false);
                    }}
                >
                    <input
                        type="text"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        className="field min-w-32 flex-1"
                        placeholder="Session title"
                        aria-label="Session title"
                        autoFocus
                    />
                    <input
                        type="text"
                        value={editPresenter}
                        onChange={(e) => setEditPresenter(e.target.value)}
                        className="field w-32"
                        placeholder="Speaker"
                        aria-label="Speaker"
                    />
                    <input
                        type="number"
                        min={1}
                        max={MAX_DURATION_MINUTES}
                        value={editDuration}
                        onChange={(e) => setEditDuration(e.target.value)}
                        className="field w-24"
                        aria-label="Duration in minutes"
                    />
                    <input
                        type="text"
                        value={editNotes}
                        onChange={(e) => setEditNotes(e.target.value)}
                        className="field w-full"
                        placeholder="Notes"
                        aria-label="Notes"
                    />
                    <button type="submit" className="btn-secondary">
                        Save
                    </button>
                </form>
            ) : (
                <div className="min-w-0 flex-1 cursor-pointer" onDoubleClick={openEditor}>
                    <p
                        className={cn(
                            'text-lg font-semibold break-words text-ink',
                            event.status === 'completed' && 'line-through',
                        )}
                    >
                        {event.title}
                    </p>
                    <p className="truncate text-gray-600">
                        {event.presenter && event.presenter !== '-' && event.presenter}
                        {isRunning &&
                            event.delayMinutes !== 0 &&
                            ` (${event.actualStartTime} to ${event.actualEndTime})`}
                    </p>
                    {event.notes && <p className="truncate text-gray-600">{event.notes}</p>}
                </div>
            )}

            <div className="flex w-full shrink-0 items-center justify-end sm:w-auto">
                <div className="flex shrink-0 items-center">
                    <button
                        type="button"
                        onClick={() => onAdjust(event.id, -1)}
                        className={iconButton}
                        title="−1 minute"
                        aria-label="Subtract one minute"
                    >
                        <Minus className="size-4" weight="bold" aria-hidden="true" />
                    </button>
                    <span className="w-12 text-center font-mono text-ink">{event.durationMinutes}m</span>
                    <button
                        type="button"
                        onClick={() => onAdjust(event.id, 1)}
                        className={iconButton}
                        title="+1 minute"
                        aria-label="Add one minute"
                    >
                        <Plus className="size-4" weight="bold" aria-hidden="true" />
                    </button>
                </div>

                <div className="flex shrink-0 items-center">
                    {isRunning && event.status === 'upcoming' && (
                        <button
                            type="button"
                            onClick={() => onJumpTo(index)}
                            className="link-action mr-2"
                            aria-label={`Jump to ${event.title}`}
                        >
                            Jump
                        </button>
                    )}
                    <button
                        type="button"
                        onClick={openEditor}
                        className={iconButton}
                        title="Edit"
                        aria-label={`Edit ${event.title}`}
                    >
                        <PencilSimple className="size-5" weight="bold" aria-hidden="true" />
                    </button>
                    <button
                        type="button"
                        onClick={() => onRemove(event.id)}
                        className={iconButton}
                        title="Remove"
                        aria-label={`Remove ${event.title}`}
                    >
                        <Trash className="size-5" weight="bold" aria-hidden="true" />
                    </button>
                </div>
            </div>
        </li>
    );
}

export function EventList({
    schedule,
    items,
    isRunning,
    onReorder,
    onAddEvent,
    onRemoveEvent,
    onUpdateEvent,
    onAdjustDuration,
    onJumpTo,
}: EventListProps) {
    const [showAddForm, setShowAddForm] = useState(false);
    const [newTitle, setNewTitle] = useState('');
    const [newPresenter, setNewPresenter] = useState('');
    const [newDuration, setNewDuration] = useState('15');

    const sensors = useSensors(
        useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
        useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
    );

    const handleDragEnd = (event: DragEndEvent) => {
        const { active, over } = event;
        if (!over || active.id === over.id) return;

        const oldIndex = items.findIndex((e) => e.id === active.id);
        const newIndex = items.findIndex((e) => e.id === over.id);
        onReorder(arrayMove(items, oldIndex, newIndex));
    };

    const handleAdd = () => {
        if (!newTitle.trim()) return;
        onAddEvent({
            id: crypto.randomUUID(),
            title: newTitle.trim(),
            presenter: newPresenter.trim() || '-',
            durationMinutes: toDuration(newDuration, 15),
            notes: '',
        });
        setNewTitle('');
        setNewPresenter('');
        setNewDuration('15');
        setShowAddForm(false);
    };

    return (
        <div>
            <DndContext
                {...LIST_DRAG}
                id="timekeeper"
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragEnd={handleDragEnd}
            >
                <SortableContext items={schedule.map((e) => e.id)} strategy={verticalListSortingStrategy}>
                    <ol className="border-t border-gray-300">
                        {schedule.map((event, i) => (
                            <SortableRow
                                key={event.id}
                                event={event}
                                index={i}
                                isRunning={isRunning}
                                onRemove={onRemoveEvent}
                                onUpdate={onUpdateEvent}
                                onAdjust={onAdjustDuration}
                                onJumpTo={onJumpTo}
                            />
                        ))}
                    </ol>
                </SortableContext>
            </DndContext>

            {showAddForm ? (
                <form
                    className="mt-3 flex flex-wrap items-end gap-3"
                    onSubmit={(e) => {
                        e.preventDefault();
                        handleAdd();
                    }}
                >
                    <label className="block min-w-48 flex-1">
                        <span className="block font-medium text-ink">Session title</span>
                        <input
                            type="text"
                            value={newTitle}
                            onChange={(e) => setNewTitle(e.target.value)}
                            className="field mt-1"
                            autoFocus
                        />
                    </label>
                    <label className="block w-40">
                        <span className="block font-medium text-ink">Speaker</span>
                        <input
                            type="text"
                            value={newPresenter}
                            onChange={(e) => setNewPresenter(e.target.value)}
                            className="field mt-1"
                        />
                    </label>
                    <label className="block w-28">
                        <span className="block font-medium text-ink">Minutes</span>
                        <input
                            type="number"
                            value={newDuration}
                            onChange={(e) => setNewDuration(e.target.value)}
                            min={1}
                            max={MAX_DURATION_MINUTES}
                            aria-label="Duration in minutes"
                            className="field mt-1"
                        />
                    </label>
                    <button type="submit" className="btn-secondary">
                        Add session
                    </button>
                    <button type="button" onClick={() => setShowAddForm(false)} className="link-action">
                        Cancel
                    </button>
                </form>
            ) : (
                <button type="button" onClick={() => setShowAddForm(true)} className="btn-secondary mt-3">
                    Add session
                </button>
            )}
        </div>
    );
}
