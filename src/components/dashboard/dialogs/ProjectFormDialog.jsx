import React, { useState, useEffect, useRef } from 'react';
import BaseDialog from './BaseDialog';
import {
    FieldLabel,
    TextInput,
    TextArea,
    ImagePickerField,
    SortableDynamicTextList,
    ValidationBanner,
} from './FormFields';
import { UploadService } from '../../../lib/uploadService';
import { optimizeImageUrl } from '../../../lib/imageOptimizer';

const toSortableItems = (arr, prefix) =>
    arr.length > 0
        ? arr.map((value, i) => ({ id: `${prefix}_${i}_${Date.now()}`, value }))
        : [{ id: `${prefix}_0_${Date.now()}`, value: '' }];

export default function ProjectFormDialog({ open, onClose, initialProject, isEdit, onSave }) {
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [image, setImage] = useState('');
    const [imagePreview, setImagePreview] = useState('');
    const [isPendingImage, setIsPendingImage] = useState(false);

    const [technologies, setTechnologies] = useState([{ id: 'tech_init', value: '' }]);
    const [packages, setPackages] = useState([{ id: 'pkg_init', value: '' }]);
    const [features, setFeatures] = useState([{ id: 'feat_init', value: '' }]);
    // Each screenshot: { id, value, previewUrl, uploadId, pending }
    const [screenshots, setScreenshots] = useState([]);

    const [github, setGithub] = useState('');
    const [store, setStore] = useState('');

    const [submitting, setSubmitting] = useState(false);
    const [statusText, setStatusText] = useState('');
    const [error, setError] = useState('');

    const objectUrlsRef = useRef([]);

    const trackUrl = (url) => {
        objectUrlsRef.current.push(url);
        return url;
    };

    const revokeTrackedUrls = () => {
        objectUrlsRef.current.forEach((u) => URL.revokeObjectURL(u));
        objectUrlsRef.current = [];
    };

    useEffect(() => {
        if (!open) return;

        UploadService.clearPendingFile('project_image');
        revokeTrackedUrls();

        const proj =
            isEdit && initialProject
                ? initialProject
                : { title: '', description: '', image: '', tags: [], github: '', store: '' };

        const initTech = proj.technologies || proj.tags || [];
        const initPkg = proj.packages || [];
        const initFeat = proj.features || [];
        const initShots = proj.screenshots || [];

        setTitle(proj.title || '');
        setDescription(proj.description || '');
        setImage(proj.image || '');
        setImagePreview('');
        setIsPendingImage(false);

        setTechnologies(toSortableItems(initTech, 'tech'));
        setPackages(toSortableItems(initPkg, 'pkg'));
        setFeatures(toSortableItems(initFeat, 'feat'));
        setScreenshots(
            initShots.map((src, idx) => ({
                id: `existing_${idx}_${Date.now()}`,
                value: src,
                previewUrl: optimizeImageUrl(src, { width: 160, height: 120, crop: 'fill', gravity: 'auto' }),
                uploadId: null,
                pending: false,
            }))
        );

        setGithub(proj.github || '');
        setStore(proj.store || '');
        setError('');
        setStatusText('');
        setSubmitting(false);

        return () => {
            revokeTrackedUrls();
        };
    }, [open, initialProject, isEdit]);

    const handlePickMainImage = async () => {
        const file = await UploadService.openFilePicker('project_image', 'image/*');
        if (file) {
            const localUrl = trackUrl(URL.createObjectURL(file));
            setImagePreview(localUrl);
            setImage(file.name);
            setIsPendingImage(true);
            setError('');
        }
    };

    const handleAddScreenshots = async () => {
        const filesData = await UploadService.openMultiFilePicker('screenshot_multi', 'image/*');
        if (filesData && filesData.length > 0) {
            const added = filesData.map((fileData) => ({
                id: fileData.id,
                value: fileData.file.name,
                previewUrl: trackUrl(URL.createObjectURL(fileData.file)),
                uploadId: fileData.id,
                pending: true,
            }));
            setScreenshots((prev) => [...prev, ...added]);
        }
    };

    const handleReplaceScreenshot = async (shotId) => {
        const uniqueUploadId = `screenshot_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
        const file = await UploadService.openFilePicker(uniqueUploadId, 'image/*');
        if (file) {
            const localUrl = trackUrl(URL.createObjectURL(file));
            setScreenshots((prev) =>
                prev.map((s) =>
                    s.id === shotId
                        ? {
                              ...s,
                              value: file.name,
                              previewUrl: localUrl,
                              uploadId: uniqueUploadId,
                              pending: true,
                          }
                        : s
                )
            );
        }
    };

    const handleRemoveScreenshot = (shotId) => {
        setScreenshots((prev) => {
            const target = prev.find((s) => s.id === shotId);
            if (target?.uploadId) {
                UploadService.clearPendingFile(target.uploadId);
            }
            return prev.filter((s) => s.id !== shotId);
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        const cleanTechnologies = technologies.map((t) => t.value.trim()).filter(Boolean);
        const cleanPackages = packages.map((p) => p.value.trim()).filter(Boolean);
        const cleanFeatures = features.map((f) => f.value.trim()).filter(Boolean);

        if (cleanTechnologies.length === 0) {
            setError('At least 1 Technology is required.');
            return;
        }
        if (cleanPackages.length === 0) {
            setError('At least 1 Package is required.');
            return;
        }
        if (cleanFeatures.length === 0) {
            setError('At least 1 Feature is required.');
            return;
        }

        setSubmitting(true);

        try {
            let finalImage = image;
            const pendingFile = UploadService.getPendingFile('project_image');
            if (pendingFile) {
                setStatusText('Uploading cover image...');
                finalImage = await UploadService.uploadPendingFile('project_image', 'portfolio');
            }

            const finalScreenshots = [];
            for (let i = 0; i < screenshots.length; i++) {
                const shot = screenshots[i];
                if (shot.pending && shot.uploadId && UploadService.getPendingFile(shot.uploadId)) {
                    try {
                        setStatusText(`Uploading screenshot ${i + 1} of ${screenshots.length}...`);
                        const uploadedUrl = await UploadService.uploadPendingFile(shot.uploadId, 'portfolio');
                        if (uploadedUrl) finalScreenshots.push(uploadedUrl);
                    } catch (shotErr) {
                        console.warn('Screenshot upload ignored/failed', shotErr);
                    }
                } else if (shot.value && shot.value.trim().length > 0) {
                    finalScreenshots.push(shot.value.trim());
                }
            }

            setStatusText('Saving project...');
            await onSave({
                title,
                description,
                image: finalImage,
                technologies: cleanTechnologies,
                tags: cleanTechnologies,
                packages: cleanPackages,
                features: cleanFeatures,
                screenshots: finalScreenshots,
                github,
                store,
            });
            onClose();
        } catch (err) {
            setError(`Upload failed: ${err.message}`);
        } finally {
            setSubmitting(false);
            setStatusText('');
        }
    };

    return (
        <BaseDialog
            open={open}
            onClose={onClose}
            busy={submitting}
            title={isEdit ? 'Edit Project' : 'Add Project'}
            subtitle="Manage project overview, stack, features, screenshots, and links."
            icon="fas fa-folder-open"
            size="lg"
            footer={
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div className="text-xs text-brand-light font-medium min-h-[18px] flex items-center gap-2">
                        {statusText && (
                            <>
                                <i className="fas fa-spinner fa-spin" aria-hidden="true" />
                                <span>{statusText}</span>
                            </>
                        )}
                    </div>
                    <div className="flex flex-col-reverse sm:flex-row gap-2.5">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={submitting}
                            className="w-full sm:w-auto min-h-[44px] sm:min-h-[40px] px-5 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-white text-sm font-medium transition-all duration-150 disabled:opacity-50"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            form="project-dialog-form"
                            disabled={submitting}
                            className="w-full sm:w-auto min-h-[44px] sm:min-h-[40px] px-6 py-2.5 rounded-xl bg-gradient-to-r from-brand-light to-brand-dark hover:brightness-110 text-white text-sm font-medium shadow-[0_6px_20px_-4px_rgba(33,150,243,0.45)] transition-all duration-150 flex items-center justify-center gap-2 disabled:opacity-60"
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
                </div>
            }
        >
            <form id="project-dialog-form" onSubmit={handleSubmit} className="flex flex-col gap-7">
                <ValidationBanner message={error} />

                <div>
                    <FieldLabel htmlFor="project-title" required>
                        Project Title
                    </FieldLabel>
                    <TextInput
                        id="project-title"
                        type="text"
                        required
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="e.g., E-commerce App"
                        disabled={submitting}
                    />
                </div>

                <div>
                    <FieldLabel htmlFor="project-desc" required>
                        Description
                    </FieldLabel>
                    <TextArea
                        id="project-desc"
                        required
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        placeholder="Describe what this project does..."
                        className="min-h-[110px]"
                        disabled={submitting}
                    />
                </div>

                <ImagePickerField
                    id="project-image"
                    label="Image File"
                    required
                    value={image}
                    previewUrl={imagePreview}
                    isPending={isPendingImage}
                    placeholder="Click to select image..."
                    onPick={handlePickMainImage}
                    disabled={submitting}
                    aspect="wide"
                />

                {/* Links */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-5 border-t border-white/[0.08]">
                    <div>
                        <FieldLabel htmlFor="project-github">GitHub URL</FieldLabel>
                        <TextInput
                            id="project-github"
                            type="url"
                            value={github}
                            onChange={(e) => setGithub(e.target.value)}
                            placeholder="https://github.com/username/repo"
                            className="font-mono"
                            disabled={submitting}
                        />
                    </div>
                    <div>
                        <FieldLabel htmlFor="project-store" hint="Optional">
                            Store URL
                        </FieldLabel>
                        <TextInput
                            id="project-store"
                            type="url"
                            value={store}
                            onChange={(e) => setStore(e.target.value)}
                            placeholder="https://play.google.com/store/apps/..."
                            className="font-mono"
                            disabled={submitting}
                        />
                    </div>
                </div>

                {/* Technologies & Packages (drag to reorder) */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-5 border-t border-white/[0.08]">
                    <SortableDynamicTextList
                        label="Technologies"
                        hint="Drag ⠿ to reorder • ≥1 required"
                        required
                        items={technologies}
                        onChange={setTechnologies}
                        placeholder="e.g., Flutter"
                        addLabel="Add Technology"
                        disabled={submitting}
                    />
                    <SortableDynamicTextList
                        label="Packages"
                        hint="Drag ⠿ to reorder • ≥1 required"
                        required
                        items={packages}
                        onChange={setPackages}
                        placeholder="e.g., flutter_bloc"
                        addLabel="Add Package"
                        disabled={submitting}
                    />
                </div>

                {/* Key Features (drag to reorder) */}
                <div className="pt-5 border-t border-white/[0.08]">
                    <SortableDynamicTextList
                        label="Key Features"
                        hint="Drag ⠿ to reorder • ≥1 required"
                        required
                        items={features}
                        onChange={setFeatures}
                        placeholder="e.g., User authentication"
                        addLabel="Add Feature"
                        disabled={submitting}
                    />
                </div>

                {/* Screenshots */}
                <div className="pt-5 border-t border-white/[0.08]">
                    <FieldLabel hint="Optional • Multi-select supported">Screenshots</FieldLabel>
                    {screenshots.length > 0 && (
                        <div className="flex flex-col gap-2 mb-2.5">
                            {screenshots.map((shot, idx) => (
                                <div key={shot.id} className="flex items-center gap-2.5">
                                    <div className="w-12 h-10 rounded-lg bg-black/50 border border-white/10 overflow-hidden flex items-center justify-center shrink-0">
                                        {shot.previewUrl ? (
                                            <img
                                                src={shot.previewUrl}
                                                alt={`Screenshot ${idx + 1}`}
                                                className="w-full h-full object-cover"
                                            />
                                        ) : (
                                            <i className="fas fa-image text-white/25 text-xs" aria-hidden="true" />
                                        )}
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => handleReplaceScreenshot(shot.id)}
                                        disabled={submitting}
                                        className="flex-1 min-w-0 min-h-[42px] px-3.5 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/12 hover:border-brand-light/60 text-left flex items-center justify-between gap-2 transition-all duration-150 disabled:opacity-50"
                                    >
                                        <span
                                            className={`text-sm truncate ${
                                                shot.pending ? 'text-brand-light font-medium' : 'text-white/90'
                                            }`}
                                        >
                                            {shot.value || 'Click to select screenshot...'}
                                        </span>
                                        <span className="text-[11px] text-text-muted shrink-0">Replace</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handleRemoveScreenshot(shot.id)}
                                        disabled={submitting}
                                        aria-label={`Remove screenshot ${idx + 1}`}
                                        className="w-10 h-[42px] shrink-0 rounded-xl bg-red-500/10 hover:bg-red-500 border border-red-500/20 text-red-400 hover:text-white flex items-center justify-center transition-all duration-150 disabled:opacity-50"
                                    >
                                        <i className="fas fa-times text-xs" aria-hidden="true" />
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                    <button
                        type="button"
                        onClick={handleAddScreenshots}
                        disabled={submitting}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.1] border border-white/12 text-xs font-medium text-white/85 hover:text-white transition-all duration-150 disabled:opacity-50"
                    >
                        <i className="fas fa-images text-[11px]" aria-hidden="true" />
                        Add Screenshot
                    </button>
                </div>
            </form>
        </BaseDialog>
    );
}
