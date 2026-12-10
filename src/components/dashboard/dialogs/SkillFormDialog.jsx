import React, { useState, useEffect, useRef } from 'react';
import BaseDialog from './BaseDialog';
import { FieldLabel, TextInput, ImagePickerField, ValidationBanner } from './FormFields';
import { UploadService } from '../../../lib/uploadService';

export default function SkillFormDialog({ open, onClose, category, initialSkill, isEdit, onSave }) {
    const [name, setName] = useState('');
    const [image, setImage] = useState('');
    const [previewUrl, setPreviewUrl] = useState('');
    const [isPendingImage, setIsPendingImage] = useState(false);
    const [percentage, setPercentage] = useState(90);
    const [color, setColor] = useState('#2196F3');
    const [level, setLevel] = useState('Fluent');
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');
    const objectUrlRef = useRef('');

    useEffect(() => {
        if (!open) return;

        UploadService.clearPendingFile('skill_image');
        if (objectUrlRef.current) {
            URL.revokeObjectURL(objectUrlRef.current);
            objectUrlRef.current = '';
        }

        const defaults =
            category === 'tech'
                ? { name: '', image: '' }
                : category === 'soft'
                ? { name: '', percentage: 90, color: '#2196F3' }
                : { name: '', level: 'Fluent', percentage: 90, color: '#9C27B0' };

        const skill = isEdit && initialSkill ? initialSkill : defaults;

        setName(skill.name || '');
        setImage(skill.image || '');
        setPreviewUrl('');
        setIsPendingImage(false);
        setPercentage(skill.percentage ?? (category === 'tech' ? 0 : 90));
        setColor(skill.color || (category === 'lang' ? '#9C27B0' : '#2196F3'));
        setLevel(skill.level || '');
        setError('');
        setSubmitting(false);

        return () => {
            if (objectUrlRef.current) {
                URL.revokeObjectURL(objectUrlRef.current);
                objectUrlRef.current = '';
            }
        };
    }, [open, category, initialSkill, isEdit]);

    const handlePickImage = async () => {
        const file = await UploadService.openFilePicker('skill_image', 'image/*');
        if (file) {
            if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
            const url = URL.createObjectURL(file);
            objectUrlRef.current = url;
            setPreviewUrl(url);
            setImage(file.name);
            setIsPendingImage(true);
            setError('');
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setSubmitting(true);

        try {
            const payload = { name };

            if (category === 'tech') {
                let finalImage = image;
                const pendingFile = UploadService.getPendingFile('skill_image');
                if (pendingFile) {
                    finalImage = await UploadService.uploadPendingFile('skill_image', 'portfolio');
                }
                payload.image = finalImage;
            }

            if (category === 'soft' || category === 'lang') {
                const parsed = parseInt(percentage, 10);
                payload.percentage = Number.isNaN(parsed) ? 0 : Math.min(100, Math.max(0, parsed));
                payload.color = color;
            }

            if (category === 'lang') {
                payload.level = level;
            }

            await onSave(payload);
            onClose();
        } catch (err) {
            setError(`Upload failed: ${err.message}`);
        } finally {
            setSubmitting(false);
        }
    };

    const categoryLabel = category === 'tech' ? 'Tech Stack' : category === 'soft' ? 'Soft Skill' : 'Language';
    const clampedPct = Math.min(100, Math.max(0, Number(percentage) || 0));

    return (
        <BaseDialog
            open={open}
            onClose={onClose}
            busy={submitting}
            title={isEdit ? 'Edit Skill' : 'Add Skill'}
            subtitle={`Configure ${categoryLabel.toLowerCase()} details for your portfolio.`}
            icon={category === 'tech' ? 'fas fa-code' : category === 'soft' ? 'fas fa-sparkles' : 'fas fa-language'}
            size="md"
            footer={
                <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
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
                        form="skill-dialog-form"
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
            }
        >
            <form id="skill-dialog-form" onSubmit={handleSubmit} className="flex flex-col gap-5">
                <ValidationBanner message={error} />

                <div>
                    <FieldLabel htmlFor="skill-name">Skill Name</FieldLabel>
                    <TextInput
                        id="skill-name"
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder={
                            category === 'tech'
                                ? 'e.g. React'
                                : category === 'soft'
                                ? 'e.g. Problem Solving'
                                : 'e.g. English'
                        }
                        disabled={submitting}
                    />
                </div>

                {category === 'tech' && (
                    <ImagePickerField
                        id="skill-image"
                        label="Image File"
                        value={image}
                        previewUrl={previewUrl}
                        isPending={isPendingImage}
                        placeholder="Click to select image..."
                        onPick={handlePickImage}
                        disabled={submitting}
                    />
                )}

                {(category === 'soft' || category === 'lang') && (
                    <div className="flex flex-col gap-4">
                        <div className="grid grid-cols-1 sm:grid-cols-[1fr_110px] gap-4">
                            <div>
                                <FieldLabel htmlFor="skill-percentage" hint="0 – 100%">
                                    Proficiency (%)
                                </FieldLabel>
                                <TextInput
                                    id="skill-percentage"
                                    type="number"
                                    min="0"
                                    max="100"
                                    value={percentage}
                                    onChange={(e) => setPercentage(e.target.value)}
                                    disabled={submitting}
                                />
                            </div>
                            <div>
                                <FieldLabel htmlFor="skill-color">Color</FieldLabel>
                                <div className="flex items-center gap-2 min-h-[44px] px-2.5 bg-white/[0.04] border border-white/12 rounded-xl">
                                    <input
                                        id="skill-color"
                                        type="color"
                                        value={color}
                                        onChange={(e) => setColor(e.target.value)}
                                        disabled={submitting}
                                        className="w-8 h-8 rounded-lg bg-transparent border-0 cursor-pointer p-0 shrink-0"
                                    />
                                    <span className="text-xs font-mono text-text-secondary uppercase truncate">
                                        {color}
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* Live Bar Preview */}
                        <div className="px-3.5 py-3 rounded-xl bg-white/[0.03] border border-white/[0.07]">
                            <div className="flex items-center justify-between text-xs mb-2">
                                <span className="text-text-secondary">Preview</span>
                                <span className="font-semibold text-white">{clampedPct}%</span>
                            </div>
                            <div className="w-full h-2 rounded-full bg-black/50 overflow-hidden">
                                <div
                                    className="h-full rounded-full transition-all duration-300"
                                    style={{ width: `${clampedPct}%`, backgroundColor: color }}
                                />
                            </div>
                        </div>
                    </div>
                )}

                {category === 'lang' && (
                    <div>
                        <FieldLabel htmlFor="skill-level">Fluency Level</FieldLabel>
                        <TextInput
                            id="skill-level"
                            type="text"
                            value={level}
                            onChange={(e) => setLevel(e.target.value)}
                            placeholder="e.g. Native / Fluent / B2"
                            disabled={submitting}
                        />
                    </div>
                )}
            </form>
        </BaseDialog>
    );
}
