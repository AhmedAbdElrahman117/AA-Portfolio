'use client';

import { useState, useEffect } from 'react';
import { fetchSingleton, saveSingleton } from '@/lib/supabase/client';
import { UploadService } from '../../../lib/uploadService';
import { useDialog } from '../dialogs/DialogContext';
import DashboardTabs, { useTabTransition } from '../DashboardTabs';

const HOME_TABS = [
    { id: 'typewriter', label: 'Typewriter', icon: 'fas fa-keyboard' },
    { id: 'social', label: 'Social Links', icon: 'fas fa-share-alt' },
    { id: 'cv', label: 'CV / Resume', icon: 'fas fa-file-pdf' },
];

export default function HomeManager() {
    const { confirm, alert, notify, showLoading, hideLoading } = useDialog();
    const [activeTab, setActiveTab] = useState('typewriter');
    const tabAnimationClass = useTabTransition(HOME_TABS, activeTab);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    // Form states
    const [typewriterTexts, setTypewriterTexts] = useState([]);
    const [initialTypewriterTexts, setInitialTypewriterTexts] = useState([]);
    const [social, setSocial] = useState({ linkedin: '', github: '', facebook: '', email: '' });
    const [initialSocial, setInitialSocial] = useState({ linkedin: '', github: '', facebook: '', email: '' });
    const [cv, setCv] = useState({ path: '', filename: '' });
    const [initialCv, setInitialCv] = useState({ path: '', filename: '' });
    const [hasPendingCvFile, setHasPendingCvFile] = useState(false);

    useEffect(() => {
        UploadService.clearPendingFile('cv_upload');
        loadHomeData();
        return () => UploadService.clearPendingFile('cv_upload');
    }, []);

    const loadHomeData = async () => {
        try {
            const [aboutData, socialData, cvData] = await Promise.all([
                fetchSingleton('about_profile'),
                fetchSingleton('social_links'),
                fetchSingleton('cv_settings'),
            ]);

            if (aboutData) {
                if (Array.isArray(aboutData.typewriter_texts)) {
                    const loadedTexts = [...aboutData.typewriter_texts];
                    setTypewriterTexts(loadedTexts);
                    setInitialTypewriterTexts(loadedTexts);
                }
            }

            if (socialData) {
                const loadedSocial = {
                    linkedin: socialData.linkedin || '',
                    github: socialData.github || '',
                    facebook: socialData.facebook || '',
                    email: socialData.email || ''
                };
                setSocial(loadedSocial);
                setInitialSocial(loadedSocial);
            }

            if (cvData) {
                const loadedCv = {
                    path: cvData.path || '',
                    filename: cvData.filename || ''
                };
                setCv(loadedCv);
                setInitialCv(loadedCv);
            }
            setHasPendingCvFile(false);
        } catch (error) {
            alert({ variant: 'error', title: 'Load Failed', description: error.message });
        } finally {
            setLoading(false);
        }
    };

    const hasTypewriterChanges =
        typewriterTexts.length !== initialTypewriterTexts.length ||
        typewriterTexts.some((text, index) => text !== initialTypewriterTexts[index]);

    const hasSocialChanges =
        social.linkedin !== initialSocial.linkedin ||
        social.github !== initialSocial.github ||
        social.facebook !== initialSocial.facebook ||
        social.email !== initialSocial.email;

    const hasCvChanges =
        hasPendingCvFile ||
        cv.path !== initialCv.path ||
        cv.filename !== initialCv.filename;

    const handleSaveTypewriter = async () => {
        if (!hasTypewriterChanges || saving) return;
        setSaving(true);
        try {
            await saveSingleton('about_profile', { typewriter_texts: typewriterTexts });
            setInitialTypewriterTexts([...typewriterTexts]);
            notify({ variant: 'success', title: 'Saved!', description: 'Typewriter texts updated.' });
        } catch (error) {
            alert({ variant: 'error', title: 'Save Failed', description: error.message });
        } finally {
            setSaving(false);
        }
    };

    const handleSaveSocial = async () => {
        if (!hasSocialChanges || saving) return;
        setSaving(true);
        try {
            await saveSingleton('social_links', {
                linkedin: social.linkedin,
                github: social.github,
                facebook: social.facebook,
                email: social.email,
            });
            setInitialSocial({ ...social });
            notify({ variant: 'success', title: 'Saved!', description: 'Social links updated.' });
        } catch (error) {
            alert({ variant: 'error', title: 'Save Failed', description: error.message });
        } finally {
            setSaving(false);
        }
    };

    const handleCvFileClick = async () => {
        const file = await UploadService.openFilePicker('cv_upload', '.pdf,application/pdf');
        if (file) {
            setCv(prev => ({ ...prev, path: file.name }));
            setHasPendingCvFile(true);
        }
    };

    const handleSaveCv = async () => {
        if (!hasCvChanges || saving) return;
        setSaving(true);
        try {
            let finalPath = cv.path;
            const pendingFile = UploadService.getPendingFile('cv_upload');
            if (pendingFile) {
                showLoading({
                    title: 'Uploading...',
                    description: 'Uploading CV to Cloudinary...',
                });
                finalPath = await UploadService.uploadPendingFile('cv_upload', 'portfolio');
                setHasPendingCvFile(false);
                setCv(prev => ({ ...prev, path: finalPath }));
            }

            await saveSingleton('cv_settings', { path: finalPath, filename: cv.filename });
            const savedCv = { path: finalPath, filename: cv.filename };
            setCv(savedCv);
            setInitialCv(savedCv);
            setHasPendingCvFile(false);
            hideLoading();
            notify({ variant: 'success', title: 'Saved!', description: 'CV settings updated.' });
        } catch (error) {
            hideLoading();
            alert({ variant: 'error', title: 'Save Failed', description: error.message });
        } finally {
            setSaving(false);
        }
    };

    const updateTypewriter = (index, value) => {
        const updated = [...typewriterTexts];
        updated[index] = value;
        setTypewriterTexts(updated);
    };

    const addTypewriter = () => setTypewriterTexts([...typewriterTexts, '']);

    const removeTypewriter = async (index: number) => {
        const confirmed = await confirm({
            title: 'Delete Typewriter Text?',
            description: 'Are you sure you want to remove this typewriter text?',
            confirmLabel: 'Delete',
            cancelLabel: 'Cancel',
            variant: 'danger',
        });
        if (!confirmed) return;

        const updated = [...typewriterTexts];
        updated.splice(index, 1);
        setTypewriterTexts(updated);
    };

    const testCvDownload = () => {
        if (!cv.path) {
            alert({ variant: 'error', title: 'Missing Path', description: 'Please enter a CV path first.' });
            return;
        }
        const link = document.createElement('a');
        link.href = cv.path.startsWith('http') ? cv.path : `/${cv.path}`;
        link.download = cv.filename || 'CV.pdf';
        link.click();
        notify({ variant: 'success', title: 'Download Triggered', description: 'Your file download started.' });
    };

    if (loading) return <div className="p-8 text-center text-text-muted"><i className="fas fa-spinner fa-spin text-2xl"></i> Loading...</div>;

    return (
        <div className="flex flex-col">
            <div className="flex flex-col justify-between items-start gap-4 mb-5 border-b border-white/10 pb-4 sm:flex-row sm:items-center">
                <h3 className="text-xl font-bold text-white tracking-wide">Edit Home Section</h3>
                {/* Save button handled per-tab in original design but we can keep a global feeling if we want, or just leave it to the tabs as it is. */}
            </div>

            {/* Tabs */}
            <DashboardTabs
                tabs={HOME_TABS}
                activeTab={activeTab}
                onChange={setActiveTab}
                className="mb-6 flex-wrap sm:flex-nowrap"
            />

            <div className="bg-transparent mt-2 overflow-x-hidden">
                <div key={activeTab} className={tabAnimationClass}>
                {activeTab === 'typewriter' && (
                    <div className="flex flex-col gap-5">
                        <div className="flex justify-between items-center mb-2">
                            <label className="text-[14px] font-medium text-text-secondary mb-2"><i className="fas fa-keyboard mr-2 text-brand-light"></i> Typewriter Texts</label>
                            <button onClick={handleSaveTypewriter} disabled={saving || !hasTypewriterChanges} className="dashboard-secondary-btn bg-white/5 border border-white/10 text-white px-4 py-2 rounded-lg font-medium transition-all duration-300 text-sm flex items-center gap-2 enabled:hover:bg-white/10 disabled:opacity-50 disabled:cursor-not-allowed">
                                {saving ? <i className="fas fa-spinner fa-spin"></i> : <i className="fas fa-save"></i>} Save Tab
                            </button>
                        </div>

                        <div className="flex flex-col gap-4">
                            {typewriterTexts.map((text, idx) => (
                                <div key={idx} className="flex gap-4 items-center group">
                                    <input type="text" value={text} onChange={(e) => updateTypewriter(idx, e.target.value)} className="w-full px-4 py-3 bg-white/5 border border-white/20 rounded-xl text-white transition-all duration-300 focus:outline-none focus:border-brand-light focus:bg-white/10" placeholder="e.g., Flutter Developer..." />
                                    <button onClick={() => removeTypewriter(idx)} className="w-12 h-11.5 flex items-center justify-center bg-red-500/10 border border-red-500/30 text-red-500 rounded-xl transition-all duration-300 shadow-sm shrink-0 hover:bg-red-500 hover:text-white">
                                        <i className="fas fa-trash"></i>
                                    </button>
                                </div>
                            ))}
                        </div>

                        <button onClick={addTypewriter} className="dashboard-dashed-btn mt-2 py-3 px-4 text-[14px] font-medium bg-white/5 border border-white/20 border-dashed rounded-xl text-text-secondary transition-all duration-200 flex items-center justify-center gap-2 w-full text-center hover:text-brand-light hover:border-brand-light">
                            <i className="fas fa-plus"></i> Add Typewriter Text
                        </button>
                    </div>
                )}

                {activeTab === 'social' && (
                    <div className="flex flex-col gap-6">
                        <div className="flex justify-between items-center mb-2">
                            <label className="text-[14px] font-medium text-text-secondary mb-2"><i className="fas fa-share-alt mr-2 text-brand-light"></i> Social Platforms</label>
                            <button onClick={handleSaveSocial} disabled={saving || !hasSocialChanges} className="dashboard-secondary-btn bg-white/5 border border-white/10 text-white px-4 py-2 rounded-lg font-medium transition-all duration-300 text-sm flex items-center gap-2 enabled:hover:bg-white/10 disabled:opacity-50 disabled:cursor-not-allowed">
                                {saving ? <i className="fas fa-spinner fa-spin"></i> : <i className="fas fa-save"></i>} Save Tab
                            </button>
                        </div>
                        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                            <div>
                                <label className="block text-[14px] font-medium text-text-secondary mb-2"><i className="fab fa-linkedin-in text-blue-500 mr-2"></i> LinkedIn URL</label>
                                <input type="url" value={social.linkedin} onChange={(e) => setSocial({ ...social, linkedin: e.target.value })} className="w-full px-4 py-3 bg-white/5 border border-white/20 rounded-xl text-white transition-all duration-300 focus:outline-none focus:border-brand-light focus:bg-white/10" placeholder="https://linkedin.com/in/..." />
                            </div>
                            <div>
                                <label className="block text-[14px] font-medium text-text-secondary mb-2"><i className="fab fa-github text-white mr-2"></i> GitHub URL</label>
                                <input type="url" value={social.github} onChange={(e) => setSocial({ ...social, github: e.target.value })} className="w-full px-4 py-3 bg-white/5 border border-white/20 rounded-xl text-white transition-all duration-300 focus:outline-none focus:border-brand-light focus:bg-white/10" placeholder="https://github.com/..." />
                            </div>
                            <div>
                                <label className="block text-[14px] font-medium text-text-secondary mb-2"><i className="fab fa-facebook-f text-blue-600 mr-2"></i> Facebook URL</label>
                                <input type="url" value={social.facebook} onChange={(e) => setSocial({ ...social, facebook: e.target.value })} className="w-full px-4 py-3 bg-white/5 border border-white/20 rounded-xl text-white transition-all duration-300 focus:outline-none focus:border-brand-light focus:bg-white/10" placeholder="https://facebook.com/..." />
                            </div>
                            <div>
                                <label className="block text-[14px] font-medium text-text-secondary mb-2"><i className="fas fa-envelope text-red-500 mr-2"></i> Hero Email</label>
                                <input type="email" value={social.email} onChange={(e) => setSocial({ ...social, email: e.target.value })} className="w-full px-4 py-3 bg-white/5 border border-white/20 rounded-xl text-white transition-all duration-300 focus:outline-none focus:border-brand-light focus:bg-white/10" placeholder="your@email.com" />
                            </div>
                        </div>
                    </div>
                )}

                {activeTab === 'cv' && (
                    <div className="flex flex-col gap-6">
                        <div className="flex justify-between items-center mb-2">
                            <label className="text-[14px] font-medium text-text-secondary mb-2"><i className="fas fa-file-pdf mr-2 text-brand-light"></i> CV File Configuration</label>
                            <button onClick={handleSaveCv} disabled={saving || !hasCvChanges} className="dashboard-secondary-btn bg-white/5 border border-white/10 text-white px-4 py-2 rounded-lg font-medium transition-all duration-300 text-sm flex items-center gap-2 enabled:hover:bg-white/10 disabled:opacity-50 disabled:cursor-not-allowed">
                                {saving ? <i className="fas fa-spinner fa-spin"></i> : <i className="fas fa-save"></i>} Save Tab
                            </button>
                        </div>
                        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                            <div>
                                <label className="block text-[14px] font-medium text-text-secondary mb-2">CV File</label>
                                <input type="text" readOnly onClick={handleCvFileClick} value={cv.path} className="cursor-pointer w-full px-4 py-3 bg-white/5 border border-white/20 rounded-xl text-brand-light transition-all duration-300 focus:outline-none focus:border-brand-light focus:bg-white/10" placeholder="Click to select PDF..." />
                            </div>
                            <div>
                                <label className="block text-[14px] font-medium text-text-secondary mb-2">Download Filename</label>
                                <input type="text" value={cv.filename} onChange={(e) => setCv({ ...cv, filename: e.target.value })} className="w-full px-4 py-3 bg-white/5 border border-white/20 rounded-xl text-white transition-all duration-300 focus:outline-none focus:border-brand-light focus:bg-white/10" placeholder="Ahmed_Abdelrahman_CV.pdf" />
                            </div>
                        </div>

                        <div className="bg-black/20 border border-white/10 rounded-xl p-6 mt-4 flex items-center justify-between">
                            <div className="flex items-center gap-4">
                                <i className="fas fa-file-pdf text-4xl text-red-500 opacity-80"></i>
                                <div>
                                    <div className="text-[14px] font-medium text-white mb-1">Current Focus Track: <span className="text-text-secondary font-normal ml-2 break-all">{cv.path || 'Not set'}</span></div>
                                    <div className="text-[14px] font-medium text-white">Downloads As: <span className="text-text-secondary font-normal ml-2 break-all">{cv.filename || 'Not set'}</span></div>
                                </div>
                            </div>
                            <button onClick={testCvDownload} className="dashboard-secondary-btn py-2.5 px-5 bg-white/5 border border-white/10 rounded-xl text-[14px] text-white flex items-center gap-2 transition-all duration-200 hover:bg-white/10">
                                <i className="fas fa-download"></i> Test
                            </button>
                        </div>
                    </div>
                )}
                </div>
            </div>
        </div>
    );
}
