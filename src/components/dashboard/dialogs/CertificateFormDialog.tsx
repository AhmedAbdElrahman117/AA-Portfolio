'use client';

import { useState, useEffect, useRef } from 'react';
import BaseDialog from './BaseDialog';
import { FieldLabel, TextInput, ImagePickerField, ValidationBanner } from './FormFields';
import { UploadService } from '../../../lib/uploadService';

function isValidOptionalUrl(value: string): boolean {
    const trimmed = value.trim();
    if (!trimmed) return true;
    try {
        const parsed = new URL(trimmed);
        return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch {
        return false;
    }
}

export default function CertificateFormDialog({ open, onClose, initialCert, isEdit, onSave }) {
    const [title, setTitle] = useState('');
    const [image, setImage] = useState('');
    const [previewUrl, setPreviewUrl] = useState('');
    const [isPendingImage, setIsPendingImage] = useState(false);
    const [url, setUrl] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');
    const objectUrlRef = useRef('');
    const initialSnapshotRef = useRef({ title: '', image: '', url: '' });

    useEffect(() => {
        if (!open) return;

        UploadService.clearPendingFile('cert_image');
        if (objectUrlRef.current) {
            URL.revokeObjectURL(objectUrlRef.current);
            objectUrlRef.current = '';
        }

        const cert = isEdit && initialCert ? initialCert : { title: '', image: '', url: '' };
        setTitle(cert.title || '');
        setImage(cert.image || '');
        setPreviewUrl('');
        setIsPendingImage(false);
        setUrl(cert.url || '');
        initialSnapshotRef.current = {
            title: (cert.title || '').trim(),
            image: (cert.image || '').trim(),
            url: (cert.url || '').trim(),
        };
        setError('');
        setSubmitting(false);
    }, [open, initialCert, isEdit]);

    useEffect(() => {
        return () => {
            if (objectUrlRef.current) {
                URL.revokeObjectURL(objectUrlRef.current);
                objectUrlRef.current = '';
            }
        };
    }, []);

    const handlePickImage = async () => {
        const file = await UploadService.openFilePicker('cert_image', 'image/*');
        if (file) {
            if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
            const localUrl = URL.createObjectURL(file);
            objectUrlRef.current = localUrl;
            setPreviewUrl(localUrl);
            setImage(file.name);
            setIsPendingImage(true);
            setError('');
        }
    };

    const isFormValid =
        title.trim().length > 0 &&
        image.trim().length > 0 &&
        isValidOptionalUrl(url);

    const snap = initialSnapshotRef.current;
    const hasChanges =
        title.trim() !== snap.title ||
        isPendingImage ||
        image.trim() !== snap.image ||
        url.trim() !== snap.url;

    const canSave = !submitting && isFormValid && (!isEdit || hasChanges);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!canSave) return;
        setError('');
        setSubmitting(true);

        try {
            let finalImage = image;
            const pendingFile = UploadService.getPendingFile('cert_image');
            if (pendingFile) {
                finalImage = await UploadService.uploadPendingFile('cert_image', 'portfolio');
            }

            await onSave({ title, image: finalImage, url });
            onClose();
        } catch (err) {
            setError(`Upload failed: ${err.message}`);
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <BaseDialog
            open={open}
            onClose={onClose}
            busy={submitting}
            title={isEdit ? 'Edit Certificate' : 'Add Certificate'}
            subtitle="Add a certificate title, preview image, and optional verification link."
            icon="fas fa-certificate"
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
                        form="certificate-dialog-form"
                        disabled={!canSave}
                        className="w-full min-h-11 px-6 py-2.5 rounded-xl bg-linear-to-r from-brand-light to-brand-dark text-white text-sm font-medium shadow-[0_6px_20px_-4px_rgba(33,150,243,0.45)] transition-all duration-150 flex items-center justify-center gap-2 sm:w-auto sm:min-h-10 enabled:hover:brightness-110 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {submitting ? (
                            <>
                                <i className="fas fa-spinner fa-spin" aria-hidden="true" />
                                Uploading & Saving...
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
            <form id="certificate-dialog-form" onSubmit={handleSubmit} className="flex flex-col gap-5">
                <ValidationBanner message={error} />

                <div>
                    <FieldLabel htmlFor="cert-title">Title</FieldLabel>
                    <TextInput
                        id="cert-title"
                        type="text"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="e.g. Flutter Certification"
                        disabled={submitting}
                    />
                </div>

                <ImagePickerField
                    id="cert-image"
                    label="Image File"
                    value={image}
                    previewUrl={previewUrl}
                    isPending={isPendingImage}
                    placeholder="Click to select image..."
                    onPick={handlePickImage}
                    disabled={submitting}
                    aspect="wide"
                />

                <div>
                    <FieldLabel htmlFor="cert-url" hint="Optional">
                        Verification URL
                    </FieldLabel>
                    <TextInput
                        id="cert-url"
                        type="url"
                        value={url}
                        onChange={(e) => setUrl(e.target.value)}
                        placeholder="https://coursera.org/verify/..."
                        className="font-mono"
                        disabled={submitting}
                    />
                </div>
            </form>
        </BaseDialog>
    );
}
