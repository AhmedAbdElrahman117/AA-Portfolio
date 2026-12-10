import React, { useState, useEffect } from 'react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { initFirebase } from '../../../lib/firebase';
import DraggableList from '../DraggableList';
import { useDialog } from '../dialogs/DialogContext';
import SkillFormDialog from '../dialogs/SkillFormDialog';

export default function SkillsManager() {
    const { confirm, alert, notify } = useDialog();
    const [activeTab, setActiveTab] = useState('tech');
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [orderChanged, setOrderChanged] = useState(false);
    const [modalState, setModalState] = useState({ open: false, index: -1 });

    // Form lists
    const [techSkills, setTechSkills] = useState([]);
    const [softSkills, setSoftSkills] = useState([]);
    const [langSkills, setLangSkills] = useState([]);

    // Clear order changed state when switching tabs to prevent accidental cross-tab saves
    useEffect(() => {
        setOrderChanged(false);
    }, [activeTab]);

    useEffect(() => {
        loadSkills();
    }, []);

    const loadSkills = async () => {
        const { db } = await initFirebase();
        if (!db) return;

        try {
            // Load Tech Skills
            const techSnap = await getDoc(doc(db, "portfolio", "techSkills"));
            if (techSnap.exists()) {
                const fsData = techSnap.data().data || techSnap.data();
                setTechSkills(Array.isArray(fsData) ? fsData : (fsData.techSkills || []));
            }

            // Load Soft Skills
            const softSnap = await getDoc(doc(db, "portfolio", "softSkills"));
            if (softSnap.exists()) {
                const fsData = softSnap.data().data || softSnap.data();
                setSoftSkills(Array.isArray(fsData) ? fsData : (fsData.softSkills || []));
            }

            // Load Lang Skills
            const langSnap = await getDoc(doc(db, "portfolio", "langSkills"));
            if (langSnap.exists()) {
                const fsData = langSnap.data().data || langSnap.data();
                setLangSkills(Array.isArray(fsData) ? fsData : (fsData.langSkills || []));
            }
        } catch (error) {
            alert({ variant: 'error', title: 'Load Failed', description: error.message });
        } finally {
            setLoading(false);
        }
    };

    const handleReorder = (newItems) => {
        if (activeTab === 'tech') setTechSkills(newItems);
        else if (activeTab === 'soft') setSoftSkills(newItems);
        else if (activeTab === 'lang') setLangSkills(newItems);
        setOrderChanged(true);
    };

    const saveOrder = async () => {
        setSaving(true);
        const currentList = activeTab === 'tech' ? techSkills : (activeTab === 'soft' ? softSkills : langSkills);
        await saveToFirebase(activeTab, currentList);
        setOrderChanged(false);
        setSaving(false);
        notify({ variant: 'success', title: 'Order Saved', description: 'Skill order updated.' });
    };

    const saveToFirebase = async (tab, list) => {
        const { db } = await initFirebase();
        try {
            if (tab === 'tech') {
                await setDoc(doc(db, "portfolio", "techSkills"), { data: list }, { merge: true });
            } else if (tab === 'soft') {
                await setDoc(doc(db, "portfolio", "softSkills"), { data: list }, { merge: true });
            } else if (tab === 'lang') {
                await setDoc(doc(db, "portfolio", "langSkills"), { data: list }, { merge: true });
            }
        } catch (error) {
            alert({ variant: 'error', title: 'Save Failed', description: error.message });
        }
    };

    const deleteSkill = async (index) => {
        const confirmed = await confirm({
            title: 'Delete Skill?',
            description: 'This skill will be permanently removed from your portfolio.',
            confirmLabel: 'Delete',
            cancelLabel: 'Cancel',
            variant: 'danger',
        });

        if (confirmed) {
            if (activeTab === 'tech') { const u = [...techSkills]; u.splice(index, 1); setTechSkills(u); await saveToFirebase('tech', u); }
            if (activeTab === 'soft') { const u = [...softSkills]; u.splice(index, 1); setSoftSkills(u); await saveToFirebase('soft', u); }
            if (activeTab === 'lang') { const u = [...langSkills]; u.splice(index, 1); setLangSkills(u); await saveToFirebase('lang', u); }
            notify({ variant: 'success', title: 'Deleted', description: 'Skill removed successfully.' });
        }
    };

    const openSkillModal = (index = -1) => {
        setModalState({ open: true, index });
    };

    const handleSaveSkill = async (formData) => {
        const isEdit = modalState.index >= 0;
        const listForTab = activeTab === 'tech' ? techSkills : activeTab === 'soft' ? softSkills : langSkills;
        const existing = isEdit ? listForTab[modalState.index] : {};

        const updatedSkill = {
            ...existing,
            ...formData,
            id: isEdit ? existing.id : Date.now(),
        };

        const updateList = async (list, setter, tabName) => {
            const updated = [...list];
            if (isEdit) updated[modalState.index] = updatedSkill;
            else updated.unshift(updatedSkill);
            setter(updated);
            await saveToFirebase(tabName, updated);
        };

        if (activeTab === 'tech') await updateList(techSkills, setTechSkills, 'tech');
        if (activeTab === 'soft') await updateList(softSkills, setSoftSkills, 'soft');
        if (activeTab === 'lang') await updateList(langSkills, setLangSkills, 'lang');
        notify({ variant: 'success', title: 'Saved', description: 'Skill saved successfully.' });
    };

    if (loading) return <div className="p-8 text-center text-text-muted"><i className="fas fa-spinner fa-spin text-2xl"></i> Loading...</div>;

    const currentList = activeTab === 'tech' ? techSkills : activeTab === 'soft' ? softSkills : langSkills;

    return (
        <div className="flex flex-col">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-5 border-b border-white/10 pb-4">
                <h3 className="text-xl font-bold text-white tracking-wide">Manage Skills</h3>
                <div className="flex gap-3">
                    {orderChanged && (
                        <button onClick={saveOrder} disabled={saving} className="bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white px-4 py-2 rounded-lg font-medium transition-all duration-300 text-sm flex items-center gap-2 shadow-[0_4px_15px_rgba(16,185,129,0.3)]">
                            <i className={saving ? 'fas fa-spinner fa-spin' : 'fas fa-save'}></i> {saving ? 'Saving...' : 'Save Order'}
                        </button>
                    )}
                    <button onClick={() => openSkillModal(-1)} className="bg-gradient-to-r from-brand-light to-brand-dark hover:brightness-110 text-white px-4 py-2 rounded-lg font-medium transition-all duration-300 shadow-[0_4px_15px_rgba(33,150,243,0.3)] text-sm flex items-center gap-2">
                        <i className="fas fa-plus"></i> Add {activeTab === 'tech' ? 'Tech' : activeTab === 'soft' ? 'Soft' : 'Language'} Skill
                    </button>
                </div>
            </div>

            {/* Tabs */}
            <div className="flex gap-2.5 mb-7 bg-white/5 p-2.5 rounded-xl border border-white/10 flex-wrap sm:flex-nowrap">
                <button onClick={() => setActiveTab('tech')} className={`flex-1 min-w-[120px] py-3.5 px-4 sm:px-7 rounded-lg text-[14px] font-medium transition-all duration-300 hover:bg-white/5 hover:text-white hover:-translate-y-[2px] ${activeTab === 'tech' ? 'bg-gradient-to-br from-brand-light to-brand-dark text-white shadow-[0_4px_15px_rgba(33,150,243,0.3)]' : 'bg-transparent text-text-secondary border-none'}`}>
                    Tech Stack
                </button>
                <button onClick={() => setActiveTab('soft')} className={`flex-1 min-w-[120px] py-3.5 px-4 sm:px-7 rounded-lg text-[14px] font-medium transition-all duration-300 hover:bg-white/5 hover:text-white hover:-translate-y-[2px] ${activeTab === 'soft' ? 'bg-gradient-to-br from-brand-light to-brand-dark text-white shadow-[0_4px_15px_rgba(33,150,243,0.3)]' : 'bg-transparent text-text-secondary border-none'}`}>
                    Soft Skills
                </button>
                <button onClick={() => setActiveTab('lang')} className={`flex-1 min-w-[120px] py-3.5 px-4 sm:px-7 rounded-lg text-[14px] font-medium transition-all duration-300 hover:bg-white/5 hover:text-white hover:-translate-y-[2px] ${activeTab === 'lang' ? 'bg-gradient-to-br from-brand-light to-brand-dark text-white shadow-[0_4px_15px_rgba(33,150,243,0.3)]' : 'bg-transparent text-text-secondary border-none'}`}>
                    Languages
                </button>
            </div>

            <DraggableList
                items={currentList}
                onReorder={handleReorder}
                getItemId={(item, i) => item.id ?? i}
                renderItem={(skill, idx) => {
                    if (activeTab === 'tech') {
                        return (
                            <div className="bg-white/5 border border-white/10 rounded-xl p-4 flex items-center gap-4 hover:border-brand-light/50 transition-all duration-300">
                                <div className="w-[50px] h-[50px] shrink-0">
                                    {skill.image ? (
                                        <img src={skill.image.startsWith('http') ? skill.image : `/${skill.image}`} alt={skill.name} className="w-full h-full object-contain drop-shadow-lg" />
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center bg-black/50 text-white/20 rounded-lg">
                                            <i className="fas fa-code text-lg"></i>
                                        </div>
                                    )}
                                </div>
                                <div className="flex-1 min-w-0">
                                    <h4 className="text-sm font-semibold text-white truncate">{skill.name || 'Unnamed Skill'}</h4>
                                </div>
                                <div className="flex gap-2 shrink-0">
                                    <button onClick={() => openSkillModal(idx)} className="py-2 px-3 text-xs font-medium border border-white/20 rounded-lg text-white hover:bg-white/10 transition-colors flex items-center gap-1.5 focus:outline-none focus:ring-2 focus:ring-brand-light">
                                        <i className="fas fa-edit"></i> Edit
                                    </button>
                                    <button onClick={() => deleteSkill(idx)} className="py-2 px-3 text-xs font-medium bg-red-500/10 border border-red-500/30 rounded-lg text-red-500 hover:bg-red-500 hover:text-white transition-colors flex items-center gap-1.5 focus:outline-none focus:ring-2 focus:ring-red-500">
                                        <i className="fas fa-trash"></i>
                                    </button>
                                </div>
                            </div>
                        );
                    } else {
                        return (
                            <div className="bg-white/5 border border-white/10 rounded-xl p-4 flex items-center gap-4 hover:border-brand-light/50 transition-all duration-300">
                                <div className="flex-1 flex flex-col sm:flex-row items-start sm:items-center gap-3 sm:gap-4 w-full">
                                    <span className="text-[14px] font-medium min-w-[120px] text-white shrink-0 truncate">{skill.name}</span>
                                    {activeTab === 'lang' && skill.level && (
                                        <span className="text-text-muted text-[12px] sm:mr-2 whitespace-nowrap shrink-0">{skill.level}</span>
                                    )}
                                    <div className="w-full sm:flex-1 h-2 bg-black/40 border border-white/5 rounded-full overflow-hidden mt-2 sm:mt-0 shrink-0">
                                        <div className="h-full rounded-full transition-all duration-500" style={{ width: `${skill.percentage}%`, background: skill.color || 'linear-gradient(90deg, #2196F3, #673AB7)' }}></div>
                                    </div>
                                    <span className="text-[14px] font-semibold text-brand-light min-w-[40px] text-right shrink-0">{skill.percentage}%</span>
                                </div>
                                <div className="flex gap-2 shrink-0">
                                    <button onClick={() => openSkillModal(idx)} className="py-2 px-3 text-xs font-medium border border-white/20 rounded-lg text-white hover:bg-white/10 transition-colors flex items-center gap-1.5 focus:outline-none focus:ring-2 focus:ring-brand-light">
                                        <i className="fas fa-edit"></i> Edit
                                    </button>
                                    <button onClick={() => deleteSkill(idx)} className="py-2 px-3 text-xs font-medium bg-red-500/10 border border-red-500/30 rounded-lg text-red-500 hover:bg-red-500 hover:text-white transition-colors flex items-center gap-1.5 focus:outline-none focus:ring-2 focus:ring-red-500">
                                        <i className="fas fa-trash"></i>
                                    </button>
                                </div>
                            </div>
                        );
                    }
                }}
            />

            {currentList.length === 0 && (
                <div className="py-8 text-center text-text-muted italic bg-white/5 border border-dashed border-white/10 rounded-lg">
                    <p className="text-sm">No skills added yet for this category.</p>
                </div>
            )}

            <SkillFormDialog
                open={modalState.open}
                onClose={() => setModalState({ open: false, index: -1 })}
                category={activeTab}
                isEdit={modalState.index >= 0}
                initialSkill={modalState.index >= 0 ? currentList[modalState.index] : null}
                onSave={handleSaveSkill}
            />
        </div>
    );
}
