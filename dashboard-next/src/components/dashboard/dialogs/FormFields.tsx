'use client';

import {
    DndContext,
    closestCenter,
    KeyboardSensor,
    PointerSensor,
    TouchSensor,
    useSensor,
    useSensors,
} from '@dnd-kit/core';
import {
    arrayMove,
    SortableContext,
    sortableKeyboardCoordinates,
    useSortable,
    verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { optimizeImageUrl } from '../../../lib/imageOptimizer';

export function FieldLabel({
    htmlFor,
    children,
    hint,
    required,
}: {
    htmlFor?: string;
    children?: React.ReactNode;
    hint?: string;
    required?: boolean;
}) {
    return (
        <label
            htmlFor={htmlFor}
            className="flex items-center justify-between gap-2 text-[13px] font-medium text-white/85 mb-1.5"
        >
            <span>
                {children}
                {required && <span className="text-red-400 ml-1" aria-hidden="true">*</span>}
            </span>
            {hint && <span className="text-[11px] font-normal text-text-muted">{hint}</span>}
        </label>
    );
}

export function TextInput({ id, className = '', ...props }) {
    return (
        <input
            id={id}
            {...props}
            className={`w-full min-h-11 bg-white/4 border border-white/12 rounded-xl px-3.5 py-2.5 text-sm text-white transition-all duration-150 hover:bg-white/6 focus:bg-white/7 focus:border-brand-light focus:outline-none focus:ring-2 focus:ring-brand-light/25 placeholder:text-white/30 disabled:opacity-50 ${className}`}
        />
    );
}

export function TextArea({ id, className = '', ...props }) {
    return (
        <textarea
            id={id}
            {...props}
            className={`w-full min-h-27.5 bg-white/4 border border-white/12 rounded-xl px-3.5 py-2.5 text-sm text-white transition-all duration-150 resize-y hover:bg-white/6 focus:bg-white/7 focus:border-brand-light focus:outline-none focus:ring-2 focus:ring-brand-light/25 placeholder:text-white/30 disabled:opacity-50 ${className}`}
        />
    );
}

export function ValidationBanner({ message }) {
    if (!message) return null;
    return (
        <div
            role="alert"
            className="flex items-start gap-2.5 px-3.5 py-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-xs/relaxed sm:text-[13px]"
        >
            <i className="fas fa-circle-exclamation text-red-400 mt-0.5 shrink-0" aria-hidden="true" />
            <span>{message}</span>
        </div>
    );
}

export function ImagePickerField({
    id,
    label,
    required,
    value,
    previewUrl,
    isPending,
    placeholder = 'Click to select image...',
    onPick,
    disabled,
    aspect = 'square',
}: {
    id?: string;
    label?: string;
    required?: boolean;
    value?: string;
    previewUrl?: string;
    isPending?: boolean;
    placeholder?: string;
    onPick?: () => void;
    disabled?: boolean;
    aspect?: string;
}) {
    const resolvedPreview = previewUrl
        ? previewUrl
        : value
        ? optimizeImageUrl(value, { width: 160, height: aspect === 'wide' ? 120 : 160, crop: 'fill', gravity: 'auto' })
        : '';

    return (
        <div>
            {label && <FieldLabel htmlFor={id} required={required}>{label}</FieldLabel>}
            <div className="flex items-center gap-3">
                <div
                    className={`${
                        aspect === 'wide' ? 'w-16 h-12' : 'size-2xl'
                    } rounded-xl bg-black/50 border border-white/10 overflow-hidden flex items-center justify-center shrink-0`}
                >
                    {resolvedPreview ? (
                        <img
                            src={resolvedPreview}
                            alt="Selected preview"
                            className="object-cover size-full"
                        />
                    ) : (
                        <i className="fas fa-image text-white/25 text-base" aria-hidden="true" />
                    )}
                </div>

                <button
                    id={id}
                    type="button"
                    onClick={onPick}
                    disabled={disabled}
                    className="flex-1 min-w-0 min-h-11 px-3.5 py-2.5 rounded-xl bg-white/4 border border-white/12 text-left flex items-center justify-between gap-2 transition-all duration-150 hover:bg-white/8 hover:border-brand-light/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-light disabled:opacity-50"
                >
                    <span
                        className={`text-sm truncate ${
                            isPending
                                ? 'text-brand-light font-medium'
                                : value
                                ? 'text-white'
                                : 'text-white/35'
                        }`}
                    >
                        {value || placeholder}
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-brand-light/15 text-brand-light text-xs font-medium shrink-0">
                        Browse
                    </span>
                </button>
            </div>
        </div>
    );
}

export function DynamicTextList({
    label,
    hint,
    required,
    items,
    onChange,
    placeholder,
    addLabel,
    disabled,
}) {
    const updateItem = (index, val) => {
        const next = [...items];
        next[index] = val;
        onChange(next);
    };

    const removeItem = (index) => {
        const next = items.filter((_, i) => i !== index);
        onChange(next.length > 0 ? next : ['']);
    };

    const addItem = () => {
        onChange([...items, '']);
    };

    return (
        <div>
            <FieldLabel hint={hint} required={required}>
                {label}
            </FieldLabel>
            <div className="flex flex-col gap-2">
                {items.map((item, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                        <input
                            type="text"
                            value={item}
                            disabled={disabled}
                            onChange={(e) => updateItem(idx, e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                    e.preventDefault();
                                    addItem();
                                }
                            }}
                            placeholder={placeholder}
                            className="flex-1 min-w-0 min-h-10.5 bg-white/4 border border-white/12 rounded-xl px-3.5 py-2 text-sm text-white transition-all duration-150 hover:bg-white/6 focus:bg-white/7 focus:border-brand-light focus:outline-none focus:ring-2 focus:ring-brand-light/25 placeholder:text-white/30 disabled:opacity-50"
                        />
                        <button
                            type="button"
                            onClick={() => removeItem(idx)}
                            disabled={disabled}
                            aria-label={`Remove ${label} item ${idx + 1}`}
                            className="w-10 h-10.5 shrink-0 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 flex items-center justify-center transition-all duration-150 hover:bg-red-500 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400 disabled:opacity-50"
                        >
                            <i className="fas fa-times text-xs" aria-hidden="true" />
                        </button>
                    </div>
                ))}
            </div>
            <button
                type="button"
                onClick={addItem}
                disabled={disabled}
                className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/4 border border-white/12 text-xs font-medium text-white/85 transition-all duration-150 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-light disabled:opacity-50"
            >
                <i className="fas fa-plus text-[10px]" aria-hidden="true" />
                {addLabel}
            </button>
        </div>
    );
}

function SortableTextRow({
    item,
    index,
    label,
    placeholder,
    disabled,
    onChange,
    onEnter,
    onRemove,
}) {
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging,
    } = useSortable({ id: item.id, disabled });

    const style = {
        transform: CSS.Translate.toString(transform),
        transition,
        opacity: isDragging ? 0.55 : 1,
        zIndex: isDragging ? 30 : 'auto',
        willChange: isDragging ? 'transform' : 'auto',
    };

    return (
        <div
            ref={setNodeRef}
            style={style}
            className={`flex items-center gap-1.5 rounded-xl transition-shadow ${
                isDragging ? 'ring-1 ring-brand-light/50 bg-[#151822]/90 shadow-lg' : ''
            }`}
        >
            <button
                type="button"
                {...attributes}
                {...listeners}
                disabled={disabled}
                style={{ touchAction: 'none' }}
                aria-label={`Drag to reorder ${label} item ${index + 1}`}
                title="Drag to reorder"
                className="w-8 h-10.5 shrink-0 rounded-lg text-white/30 flex items-center justify-center cursor-grab transition-colors hover:text-white hover:bg-white/8 active:cursor-grabbing focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-light disabled:opacity-40 disabled:cursor-not-allowed"
            >
                <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                    <circle cx="5" cy="3" r="1.5" />
                    <circle cx="11" cy="3" r="1.5" />
                    <circle cx="5" cy="8" r="1.5" />
                    <circle cx="11" cy="8" r="1.5" />
                    <circle cx="5" cy="13" r="1.5" />
                    <circle cx="11" cy="13" r="1.5" />
                </svg>
            </button>
            <input
                type="text"
                value={item.value}
                disabled={disabled}
                onChange={(e) => onChange(e.target.value)}
                onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                        e.preventDefault();
                        onEnter();
                    }
                }}
                placeholder={placeholder}
                className="flex-1 min-w-0 min-h-10.5 bg-white/4 border border-white/12 rounded-xl px-3.5 py-2 text-sm text-white transition-all duration-150 hover:bg-white/6 focus:bg-white/7 focus:border-brand-light focus:outline-none focus:ring-2 focus:ring-brand-light/25 placeholder:text-white/30 disabled:opacity-50"
            />
            <button
                type="button"
                onClick={onRemove}
                disabled={disabled}
                aria-label={`Remove ${label} item ${index + 1}`}
                className="w-10 h-10.5 shrink-0 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 flex items-center justify-center transition-all duration-150 hover:bg-red-500 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400 disabled:opacity-50"
            >
                <i className="fas fa-times text-xs" aria-hidden="true" />
            </button>
        </div>
    );
}

export function SortableDynamicTextList({
    label,
    hint,
    required,
    items,
    onChange,
    placeholder,
    addLabel,
    disabled,
}) {
    const sensors = useSensors(
        useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
        useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 8 } }),
        useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
    );

    const makeItem = (value = '') => ({
        id: `row_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        value,
    });

    const updateItem = (id, val) => {
        onChange(items.map((item) => (item.id === id ? { ...item, value: val } : item)));
    };

    const removeItem = (id) => {
        const next = items.filter((item) => item.id !== id);
        onChange(next.length > 0 ? next : [makeItem('')]);
    };

    const addItem = () => {
        onChange([...items, makeItem('')]);
    };

    const handleDragEnd = (event) => {
        const { active, over } = event;
        if (!over || active.id === over.id) return;
        const oldIndex = items.findIndex((i) => i.id === active.id);
        const newIndex = items.findIndex((i) => i.id === over.id);
        if (oldIndex === -1 || newIndex === -1) return;
        onChange(arrayMove(items, oldIndex, newIndex));
    };

    return (
        <div>
            <FieldLabel hint={hint} required={required}>
                {label}
            </FieldLabel>
            <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragEnd={handleDragEnd}
            >
                <SortableContext
                    items={items.map((i) => i.id)}
                    strategy={verticalListSortingStrategy}
                >
                    <div className="flex flex-col gap-2">
                        {items.map((item, idx) => (
                            <SortableTextRow
                                key={item.id}
                                item={item}
                                index={idx}
                                label={label}
                                placeholder={placeholder}
                                disabled={disabled}
                                onChange={(val) => updateItem(item.id, val)}
                                onEnter={addItem}
                                onRemove={() => removeItem(item.id)}
                            />
                        ))}
                    </div>
                </SortableContext>
            </DndContext>
            <button
                type="button"
                onClick={addItem}
                disabled={disabled}
                className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/4 border border-white/12 text-xs font-medium text-white/85 transition-all duration-150 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-light disabled:opacity-50"
            >
                <i className="fas fa-plus text-[10px]" aria-hidden="true" />
                {addLabel}
            </button>
        </div>
    );
}
