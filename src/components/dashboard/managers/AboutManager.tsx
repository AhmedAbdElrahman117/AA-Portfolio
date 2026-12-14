'use client';

import { useState, useEffect, useRef } from 'react';
import { fetchSingleton, saveSingleton } from '@/lib/supabase/client';
import { UploadService } from '../../../lib/uploadService';
import { optimizeImageUrl } from '../../../lib/imageOptimizer';
import { useDialog } from '../dialogs/DialogContext';
import DashboardTabs, { useTabTransition } from '../DashboardTabs';

const ABOUT_TABS = [
    { id: 'profile', label: 'Profile', icon: 'fas fa-user-circle text-[16px]' },
    { id: 'paragraphs', label: 'Paragraphs', icon: 'fas fa-paragraph text-[16px]' },
];

export default function AboutManager() {
    const { confirm, alert, notify, showLoading, hideLoading } = useDialog();
    const [profile, setProfile] = useState({ profileImage: '', fullName: '', paragraphs: [] });
    const [initialProfile, setInitialProfile] = useState({ profileImage: '', fullName: '', paragraphs: [] });
    const [hasPendingImage, setHasPendingImage] = useState(false);
    const [previewImage, setPreviewImage] = useState(''); // local object URL for instant preview
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [activeTab, setActiveTab] = useState('profile');
    const tabAnimationClass = useTabTransition(ABOUT_TABS, activeTab);
    // Tracks the Cloudinary URL currently saved in Firebase so we can delete it when a new image is uploaded
    const savedProfileImage = useRef('');
    const previewObjectUrl = useRef(''); // keeps track of the revocable object URL

    useEffect(() => {
        UploadService.clearPendingFile('about_profile');
        loadAbout();
        return () => {
            UploadService.clearPendingFile('about_profile');
            if (previewObjectUrl.current) {
                URL.revokeObjectURL(previewObjectUrl.current);
                previewObjectUrl.current = '';
            }
        };
    }, []);

    const loadAbout = async () => {
        try {
            const data = await fetchSingleton('about_profile');
            if (data) {
                const loadedImage = data.profile_image || '';
                const loadedParagraphs = Array.isArray(data.paragraphs) ? [...data.paragraphs] : [];
                const loadedProfile = {
                    profileImage: loadedImage,
                    fullName: data.full_name || '',
                    paragraphs: loadedParagraphs
                };
                setProfile(loadedProfile);
                setInitialProfile({
                    ...loadedProfile,
                    paragraphs: [...loadedParagraphs]
                });
                setHasPendingImage(false);
                savedProfileImage.current = loadedImage;
                setPreviewImage(loadedImage);
            }
        } catch (error) {
            alert({ variant: 'error', title: 'Load Failed', description: error.message });
        } finally {
            setLoading(false);
        }
    };

    const hasParagraphChanges =
        profile.paragraphs.length !== initialProfile.paragraphs.length ||
        profile.paragraphs.some((paragraph, index) => paragraph !== initialProfile.paragraphs[index]);

    const hasChanges =
        hasPendingImage ||
        profile.profileImage !== initialProfile.profileImage ||
        profile.fullName !== initialProfile.fullName ||
        hasParagraphChanges;

    const handleImageClick = async () => {
        const file = await UploadService.openFilePicker('about_profile', 'image/*');
        if (file) {
            // Revoke old object URL to free memory
            if (previewObjectUrl.current) URL.revokeObjectURL(previewObjectUrl.current);
            const localUrl = URL.createObjectURL(file);
            previewObjectUrl.current = localUrl;
            setPreviewImage(localUrl);
            setProfile(prev => ({ ...prev, profileImage: file.name }));
            setHasPendingImage(true);
        }
    };

    const handleSave = async () => {
        if (!hasChanges || saving) return;
        setSaving(true);

        try {
            let finalImage = profile.profileImage;
            const pendingFile = UploadService.getPendingFile('about_profile');

            if (pendingFile) {
                showLoading({
                    title: 'Uploading...',
                    description: 'Uploading profile image to Cloudinary...',
                });

                // Delete the old image from Cloudinary before uploading the new one
                if (savedProfileImage.current) {
                    await UploadService.deleteFromCloudinary(savedProfileImage.current);
                }

                finalImage = await UploadService.uploadPendingFile('about_profile', 'portfolio');
                setHasPendingImage(false);
                setProfile(prev => ({ ...prev, profileImage: finalImage }));
            }

            await saveSingleton('about_profile', {
                full_name: profile.fullName,
                profile_image: finalImage,
                paragraphs: profile.paragraphs,
            });

            const savedProfile = {
                profileImage: finalImage,
                fullName: profile.fullName,
                paragraphs: [...profile.paragraphs],
            };
            setProfile(savedProfile);
            setInitialProfile({
                ...savedProfile,
                paragraphs: [...savedProfile.paragraphs],
            });
            setHasPendingImage(false);

            // Update the tracked URL to the newly saved one
            savedProfileImage.current = finalImage;
            // Revoke local object URL now that the real Cloudinary URL is available
            if (previewObjectUrl.current) {
                URL.revokeObjectURL(previewObjectUrl.current);
                previewObjectUrl.current = '';
            }
            setPreviewImage(finalImage);

            hideLoading();
            notify({ variant: 'success', title: 'Saved!', description: 'About section updated.' });
        } catch (error) {
            hideLoading();
            alert({ variant: 'error', title: 'Save Failed', description: error.message });
        } finally {
            setSaving(false);
        }
    };

    const updateParagraph = (index, value) => {
        const updated = [...profile.paragraphs];
        updated[index] = value;
        setProfile({ ...profile, paragraphs: updated });
    };

    const addParagraph = () => {
        setProfile({ ...profile, paragraphs: [...profile.paragraphs, ''] });
    };

    const removeParagraph = async (index: number) => {
        const confirmed = await confirm({
            title: 'Delete Paragraph?',
            description: 'Are you sure you want to remove this paragraph?',
            confirmLabel: 'Delete',
            cancelLabel: 'Cancel',
            variant: 'danger',
        });
        if (!confirmed) return;

        const updated = [...profile.paragraphs];
        updated.splice(index, 1);
        setProfile({ ...profile, paragraphs: updated });
    };

    if (loading) return <div className="p-8 text-center text-text-muted"><i className="fas fa-spinner fa-spin text-2xl"></i> Loading...</div>;

    return (
        <div className="flex flex-col">
            <div className="flex flex-col justify-between items-start gap-4 mb-5 border-b border-white/10 pb-4 sm:flex-row sm:items-center">
                <h3 className="text-xl font-bold text-white tracking-wide">Edit About Section</h3>
                <button onClick={handleSave} disabled={saving || !hasChanges} className="dashboard-secondary-btn bg-white/5 border border-white/10 text-white px-4 py-2 rounded-lg font-medium transition-all duration-300 text-sm flex items-center gap-2 enabled:hover:bg-white/10 disabled:opacity-50 disabled:cursor-not-allowed">
                    {saving ? <i className="fas fa-spinner fa-spin"></i> : <i className="fas fa-save"></i>} Save Changes
                </button>
            </div>

            {/* Tabs */}
            <DashboardTabs
                tabs={ABOUT_TABS}
                activeTab={activeTab}
                onChange={setActiveTab}
                className="mb-6"
            />

            <div className="bg-transparent mt-2 overflow-x-hidden">
                <div key={activeTab} className={tabAnimationClass}>
                {activeTab === 'profile' && (
                    <div className="flex flex-col gap-6 items-start md:flex-row">
                        <div className="dashboard-media-slot w-30 h-30 rounded-lg bg-black/20 border border-white/10 flex items-center justify-center overflow-hidden shrink-0 mt-7">
                            {previewImage ? (
                                <img
                                    src={optimizeImageUrl(previewImage, { width: 240, height: 240, crop: 'fill', gravity: 'face' })}
                                    alt="Preview"
                                    width="120"
                                    height="120"
                                    loading="lazy"
                                    decoding="async"
                                    className="object-cover size-full"
                                />
                            ) : (
                                <i className="fas fa-user text-4xl text-white/20"></i>
                            )}
                        </div>
                        <div className="flex-1 w-full flex flex-col gap-5">
                            <div className="mb-4">
                                <label className="block text-[14px] font-medium text-text-secondary mb-2">Profile Image</label>
                                <input type="text" readOnly onClick={handleImageClick} value={profile.profileImage} className="cursor-pointer w-full px-4 py-3 bg-white/5 border border-white/20 rounded-xl text-brand-light transition-all duration-300 focus:outline-none focus:border-brand-light focus:bg-white/10" placeholder="Click to select file..." />
                            </div>
                            <div className="mb-4">
                                <label className="block text-[14px] font-medium text-text-secondary mb-2">Full Name</label>
                                <input type="text" value={profile.fullName} onChange={(e) => setProfile({ ...profile, fullName: e.target.value })} className="w-full px-4 py-3 bg-white/5 border border-white/20 rounded-xl text-white transition-all duration-300 focus:outline-none focus:border-brand-light focus:bg-white/10" placeholder="e.g., John Doe" />
                            </div>
                        </div>
                    </div>
                )}

                {activeTab === 'paragraphs' && (
                    <div className="flex flex-col gap-5">
                        <div className="flex flex-col gap-4">
                            {profile.paragraphs.map((p, idx) => (
                                <div key={idx} className="flex gap-4 items-start w-full group">
                                    <div className="flex-1">
                                        <textarea value={p} onChange={(e) => updateParagraph(idx, e.target.value)} className="w-full px-4 py-3 bg-white/5 border border-white/20 rounded-xl text-white transition-all duration-300 min-h-30 resize-y focus:outline-none focus:border-brand-light focus:bg-white/10" placeholder="Enter paragraph text..."></textarea>
                                    </div>
                                    <button onClick={() => removeParagraph(idx)} className="py-3 px-4 text-[14px] font-medium bg-red-500/10 border border-red-500/30 rounded-xl text-red-500 transition-colors flex items-center justify-center shrink-0 mt-0 hover:bg-red-500 hover:text-white focus:outline-none">
                                        <i className="fas fa-trash"></i>
                                    </button>
                                </div>
                            ))}
                        </div>

                        <button onClick={addParagraph} className="dashboard-dashed-btn mt-2 py-3 px-4 text-[14px] font-medium bg-white/5 border border-white/20 border-dashed rounded-xl text-text-secondary transition-all duration-200 flex items-center justify-center gap-2 hover:text-brand-light hover:border-brand-light">
                            <i className="fas fa-plus"></i> Add Paragraph
                        </button>
                    </div>
                )}
                </div>
            </div>
        </div>
    );
}
