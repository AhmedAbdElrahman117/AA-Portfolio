'use client';

import { useState, useEffect, useRef } from 'react';
import { fetchOrderedList, syncOrderedList, deleteListItem } from '@/lib/supabase/client';
import { optimizeImageUrl } from '../../../lib/imageOptimizer';
import DraggableList from '../DraggableList';
import { useDialog } from '../dialogs/DialogContext';
import ProjectFormDialog from '../dialogs/ProjectFormDialog';

export default function ProjectsManager() {
    const { confirm, alert, notify } = useDialog();
    const [projects, setProjects] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [orderChanged, setOrderChanged] = useState(false);
    const [modalState, setModalState] = useState({ open: false, index: -1 });
    const savedOrderRef = useRef([]);

    const getOrderIds = (list) => list.map((item, i) => String(item.id ?? i));
    const isOrderDifferent = (list) => {
        const current = getOrderIds(list);
        const saved = savedOrderRef.current;
        if (current.length !== saved.length) return true;
        return current.some((id, idx) => id !== saved[idx]);
    };

    useEffect(() => {
        loadProjects();
    }, []);

    const loadProjects = async () => {
        setLoading(true);
        try {
            const rows = await fetchOrderedList('projects');
            const mapped = rows.map(p => ({
                ...p,
                technologies: p.technologies || [],
                tags: p.technologies || [],
                packages: p.packages || [],
                features: p.features || [],
                screenshots: p.screenshots || [],
                details: p.details || p.description
            }));
            setProjects(mapped);
            savedOrderRef.current = getOrderIds(mapped);
            setOrderChanged(false);
        } catch (error) {
            console.error("Error loading projects", error);
            alert({ variant: 'error', title: 'Error', description: 'Failed to load projects.' });
        } finally {
            setLoading(false);
        }
    };

    const saveProjects = async (updatedProjects) => {
        try {
            const rows = updatedProjects.map(p => ({
                id: String(p.id),
                title: p.title || '',
                description: p.description || '',
                details: p.details || p.description || '',
                image: p.image || '',
                technologies: p.technologies || p.tags || [],
                packages: p.packages || [],
                features: p.features || [],
                screenshots: p.screenshots || [],
                github: p.github || '',
                store: p.store || '',
            }));
            await syncOrderedList('projects', rows);
        } catch (error) {
            console.error("Error saving projects", error);
            alert({ variant: 'error', title: 'Error', description: 'Failed to save projects.' });
        }
    };

    const handleReorder = (newItems) => {
        setProjects(newItems);
        setOrderChanged(isOrderDifferent(newItems));
    };

    const saveOrder = async () => {
        setSaving(true);
        await saveProjects(projects);
        savedOrderRef.current = getOrderIds(projects);
        setOrderChanged(false);
        setSaving(false);
        notify({ variant: 'success', title: 'Order Saved', description: 'Project order updated.' });
    };

    const deleteProject = async (index) => {
        const confirmed = await confirm({
            title: 'Delete Project?',
            description: 'This action cannot be undone!',
            confirmLabel: 'Delete',
            cancelLabel: 'Cancel',
            variant: 'danger',
        });

        if (confirmed) {
            const target = projects[index];
            const newProjects = [...projects];
            newProjects.splice(index, 1);
            setProjects(newProjects);
            try {
                if (target?.id != null) await deleteListItem('projects', target.id);
                await saveProjects(newProjects);
                savedOrderRef.current = getOrderIds(newProjects);
                setOrderChanged(false);
                notify({ variant: 'success', title: 'Deleted', description: 'Project deleted successfully.' });
            } catch (error) {
                alert({ variant: 'error', title: 'Delete Failed', description: error.message });
            }
        }
    };

    const openProjectModal = (index = -1) => {
        setModalState({ open: true, index });
    };

    const handleSaveProject = async (formData) => {
        const isEdit = modalState.index >= 0;
        const existing = isEdit ? projects[modalState.index] : {};
        const newProjects = [...projects];
        const updatedProj = {
            ...existing,
            ...formData,
            id: isEdit ? String(existing.id) : String(Date.now()),
        };

        if (isEdit) {
            newProjects[modalState.index] = updatedProj;
        } else {
            newProjects.unshift(updatedProj);
        }
        setProjects(newProjects);
        await saveProjects(newProjects);
        savedOrderRef.current = getOrderIds(newProjects);
        setOrderChanged(false);
        notify({ variant: 'success', title: 'Saved', description: 'Project saved successfully.' });
    };

    if (loading) return <div className="p-xl text-center text-text-muted"><i className="fas fa-spinner fa-spin text-2xl"></i> Loading...</div>;

    return (
        <div className="flex flex-col">
            <div className="flex flex-col justify-between items-start gap-4 mb-5 border-b border-white/10 pb-4 sm:flex-row sm:items-center">
                <h3 className="text-xl font-bold text-white tracking-wide">Manage Projects</h3>
                <div className="flex gap-3">
                    {orderChanged && (
                        <button onClick={saveOrder} disabled={saving} className="bg-emerald-600 text-white px-4 py-2 rounded-lg font-medium transition-all duration-300 text-sm flex items-center gap-2 shadow-[0_4px_15px_rgba(16,185,129,0.3)] hover:bg-emerald-500 disabled:opacity-50">
                            <i className={saving ? 'fas fa-spinner fa-spin' : 'fas fa-save'}></i> {saving ? 'Saving...' : 'Save Order'}
                        </button>
                    )}
                    <button onClick={() => openProjectModal(-1)} className="bg-linear-to-r from-brand-light to-brand-dark text-white px-4 py-2 rounded-lg font-medium transition-all duration-300 shadow-[0_4px_15px_rgba(33,150,243,0.3)] text-sm flex items-center gap-2 hover:brightness-110">
                        <i className="fas fa-plus"></i> Add Project
                    </button>
                </div>
            </div>

            <DraggableList
                items={projects}
                onReorder={handleReorder}
                getItemId={(item, i) => item.id ?? i}
                renderItem={(project, idx) => (
                    <div className="dashboard-item-card bg-white/5 border border-white/10 rounded-xl p-4 flex items-center gap-4 transition-all duration-300 hover:border-brand-light/50">
                        <div className="dashboard-media-slot w-20 h-15 shrink-0 bg-black/40 rounded overflow-hidden">
                            {project.image ? (
                                <img
                                    src={optimizeImageUrl(project.image, { width: 200, height: 150, crop: 'fill', gravity: 'auto' })}
                                    alt={project.title}
                                    width="80"
                                    height="60"
                                    loading="lazy"
                                    decoding="async"
                                    className="object-cover size-full"
                                />
                            ) : (
                                <div className="flex items-center justify-center text-white/20 size-full">
                                    <i className="fas fa-image text-2xl"></i>
                                </div>
                            )}
                        </div>
                        <div className="flex-1 min-w-0">
                            <h4 className="text-sm font-semibold text-white truncate">{project.title || 'Untitled Project'}</h4>
                            <p className="text-xs text-text-secondary truncate">{project.description}</p>
                        </div>
                        <div className="flex gap-2 shrink-0">
                            <button onClick={() => openProjectModal(idx)} className="dashboard-edit-btn py-2 px-3 text-xs font-medium border border-white/20 rounded-lg text-white transition-all duration-200 flex items-center gap-1.5 hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-brand-light">
                                <i className="fas fa-edit"></i> Edit
                            </button>
                            <button onClick={() => deleteProject(idx)} className="py-2 px-3 text-xs font-medium bg-red-500/10 border border-red-500/30 rounded-lg text-red-500 transition-colors flex items-center gap-1.5 hover:bg-red-500 hover:text-white focus:outline-none focus:ring-2 focus:ring-red-500">
                                <i className="fas fa-trash"></i>
                            </button>
                        </div>
                    </div>
                )}
            />

            {projects.length === 0 && (
                <div className="py-8 text-center text-text-muted italic bg-white/5 border border-dashed border-white/10 rounded-lg">
                    <p className="text-sm">No projects added yet.</p>
                </div>
            )}

            <ProjectFormDialog
                open={modalState.open}
                onClose={() => setModalState((prev) => ({ ...prev, open: false }))}
                isEdit={modalState.index >= 0}
                initialProject={modalState.index >= 0 ? projects[modalState.index] : null}
                onSave={handleSaveProject}
            />
        </div>
    );
}
