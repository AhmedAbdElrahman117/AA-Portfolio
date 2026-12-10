import React, { useState, useEffect, useRef } from 'react';
import { fetchOrderedList, syncOrderedList, deleteListItem } from '../../../lib/supabase';
import { optimizeImageUrl } from '../../../lib/imageOptimizer';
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
    const savedOrdersRef = useRef({ tech: [], soft: [], lang: [] });

    const getOrderIds = (list) => list.map((item, i) => String(item.id ?? i));
    const isOrderDifferent = (tab, list) => {
        const current = getOrderIds(list);
        const saved = savedOrdersRef.current[tab] || [];
        if (current.length !== saved.length) return true;
        return current.some((id, idx) => id !== saved[idx]);
    };

    // Recompute orderChanged accurately when switching tabs
    useEffect(() => {
        const list = activeTab === 'tech' ? techSkills : activeTab === 'soft' ? softSkills : langSkills;
        setOrderChanged(isOrderDifferent(activeTab, list));
    }, [activeTab]);

    useEffect(() => {
        loadSkills();
    }, []);

    const loadSkills = async () => {
        try {
            const [techRows, softRows, langRows] = await Promise.all([
                fetchOrderedList('tech_skills'),
                fetchOrderedList('soft_skills'),
                fetchOrderedList('lang_skills'),
            ]);

            setTechSkills(techRows);
            setSoftSkills(softRows);
            setLangSkills(langRows);
            savedOrdersRef.current = {
                tech: getOrderIds(techRows),
                soft: getOrderIds(softRows),
                lang: getOrderIds(langRows),
            };
            setOrderChanged(false);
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
        setOrderChanged(isOrderDifferent(activeTab, newItems));
    };

    const saveOrder = async () => {
        setSaving(true);
        const currentList = activeTab === 'tech' ? techSkills : (activeTab === 'soft' ? softSkills : langSkills);
        await saveSkills(activeTab, currentList);
        savedOrdersRef.current[activeTab] = getOrderIds(currentList);
        setOrderChanged(false);
        setSaving(false);
        notify({ variant: 'success', title: 'Order Saved', description: 'Skill order updated.' });
    };

    const getTableForTab = (tab) => (tab === 'tech' ? 'tech_skills' : tab === 'soft' ? 'soft_skills' : 'lang_skills');

    const mapSkillRow = (tab, item) => {
        if (tab === 'tech') {
            return { id: String(item.id), name: item.name || '', image: item.image || '' };
        }
        if (tab === 'soft') {
            return { id: String(item.id), name: item.name || '', percentage: Number(item.percentage) || 0, color: item.color || '#2196F3' };
        }
        return { id: String(item.id), name: item.name || '', level: item.level || '', percentage: Number(item.percentage) || 0, color: item.color || '#9C27B0' };
    };

    const saveSkills = async (tab, list) => {
        try {
            const rows = list.map((item) => mapSkillRow(tab, item));
            await syncOrderedList(getTableForTab(tab), rows);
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
            const currentList = activeTab === 'tech' ? techSkills : activeTab === 'soft' ? softSkills : langSkills;
            const target = currentList[index];
            const updated = [...currentList];
            updated.splice(index, 1);

            if (activeTab === 'tech') setTechSkills(updated);
            if (activeTab === 'soft') setSoftSkills(updated);
            if (activeTab === 'lang') setLangSkills(updated);

            try {
                if (target?.id != null) await deleteListItem(getTableForTab(activeTab), target.id);
                await saveSkills(activeTab, updated);
                savedOrdersRef.current[activeTab] = getOrderIds(updated);
                setOrderChanged(false);
                notify({ variant: 'success', title: 'Deleted', description: 'Skill removed successfully.' });
            } catch (error) {
                alert({ variant: 'error', title: 'Delete Failed', description: error.message });
            }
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
            id: isEdit ? String(existing.id) : String(Date.now()),
        };

        const updateList = async (list, setter, tabName) => {
            const updated = [...list];
            if (isEdit) updated[modalState.index] = updatedSkill;
            else updated.unshift(updatedSkill);
            setter(updated);
            await saveSkills(tabName, updated);
            savedOrdersRef.current[tabName] = getOrderIds(updated);
            setOrderChanged(false);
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
                                        <img
                                            src={optimizeImageUrl(skill.image, { width: 120 })}
                                            alt={skill.name}
                                            width="50"
                                            height="50"
                                            loading="lazy"
                                            decoding="async"
                                            className="w-full h-full object-contain drop-shadow-lg"
                                        />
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
