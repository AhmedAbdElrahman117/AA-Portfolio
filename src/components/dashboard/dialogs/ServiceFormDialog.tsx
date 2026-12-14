'use client';

import { useState, useEffect, useRef } from 'react';
import BaseDialog from './BaseDialog';
import { FieldLabel, TextInput, TextArea, ValidationBanner } from './FormFields';

export default function ServiceFormDialog({ open, onClose, initialService, isEdit, onSave }) {
    const [title, setTitle] = useState('');
    const [icon, setIcon] = useState('fas fa-star');
    const [description, setDescription] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');
    const initialSnapshotRef = useRef({ title: '', icon: 'fas fa-star', description: '' });

    useEffect(() => {
        if (!open) return;
        const svc = isEdit && initialService ? initialService : { title: '', description: '', icon: 'fas fa-star' };
        setTitle(svc.title || '');
        setIcon(svc.icon || 'fas fa-star');
        setDescription(svc.description || '');
        initialSnapshotRef.current = {
            title: (svc.title || '').trim(),
            icon: (svc.icon || 'fas fa-star').trim(),
            description: (svc.description || '').trim(),
        };
        setError('');
        setSubmitting(false);
    }, [open, initialService, isEdit]);

    const isFormValid =
        title.trim().length > 0 &&
        icon.trim().length > 0 &&
        description.trim().length > 0;

    const snap = initialSnapshotRef.current;
    const hasChanges =
        title.trim() !== snap.title ||
        icon.trim() !== snap.icon ||
        description.trim() !== snap.description;

    const canSave = !submitting && isFormValid && (!isEdit || hasChanges);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!canSave) return;
        setError('');
        setSubmitting(true);
        try {
            await onSave({ title, icon, description });
            onClose();
        } catch (err) {
            setError(err.message || 'Failed to save service.');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <BaseDialog
            open={open}
            onClose={onClose}
            busy={submitting}
            title={isEdit ? 'Edit Service' : 'Add Service'}
            subtitle="Define the service title, Font Awesome icon class, and description."
            icon="fas fa-concierge-bell"
            size="md"
            footer={
                <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={submitting}
                        className="w-full min-h-11 px-5 py-2.5 rounded-xl bg-white/6 border border-white/10 text-white text-sm font-medium transition-all duration-150 sm:w-auto sm:min-h-10 hover:bg-white/12 disabled:opacity-50"
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        form="service-dialog-form"
                        disabled={!canSave}
                        className="w-full min-h-11 px-6 py-2.5 rounded-xl bg-linear-to-r from-brand-light to-brand-dark text-white text-sm font-medium shadow-[0_6px_20px_-4px_rgba(33,150,243,0.45)] transition-all duration-150 flex items-center justify-center gap-2 sm:w-auto sm:min-h-10 enabled:hover:brightness-110 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {submitting ? (
                            <>
                                <i className="fas fa-spinner fa-spin" aria-hidden="true" />
                                Saving...
                            </>
                        ) : (
                            <>
                                <i className="fas fa-check text-xs" aria-hidden="true" />
                                Save
                            </>
                        )}
                    </button>
                </div>
            }
        >
            <form id="service-dialog-form" onSubmit={handleSubmit} className="flex flex-col gap-5">
                <ValidationBanner message={error} />

                <div>
                    <FieldLabel htmlFor="service-title">Service Title</FieldLabel>
                    <TextInput
                        id="service-title"
                        type="text"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="e.g. Mobile App Development"
                        disabled={submitting}
                    />
                </div>

                <div>
                    <FieldLabel htmlFor="service-icon" hint="Font Awesome class">
                        Font Awesome Icon Class
                    </FieldLabel>
                    <div className="flex items-center gap-3">
                        <div
                            aria-hidden="true"
                            className="rounded-xl bg-linear-to-br from-brand-light/25 to-brand-dark/30 border border-brand-light/30 flex items-center justify-center shrink-0 size-11"
                        >
                            <i className={`${icon || 'fas fa-star'} text-lg text-white`} />
                        </div>
                        <TextInput
                            id="service-icon"
                            type="text"
                            value={icon}
                            onChange={(e) => setIcon(e.target.value)}
                            placeholder="fas fa-mobile-alt"
                            className="font-mono"
                            disabled={submitting}
                        />
                    </div>
                </div>

                <div>
                    <FieldLabel htmlFor="service-description">Description</FieldLabel>
                    <TextArea
                        id="service-description"
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        placeholder="Describe what this service offers..."
                        className="min-h-30"
                        disabled={submitting}
                    />
                </div>
            </form>
        </BaseDialog>
    );
}
