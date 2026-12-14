'use client';

import { useState, useEffect, useRef } from 'react';
import { fetchOrderedList, syncOrderedList, deleteListItem } from '@/lib/supabase/client';
import DraggableList from '../DraggableList';
import { useDialog } from '../dialogs/DialogContext';
import ServiceFormDialog from '../dialogs/ServiceFormDialog';

export default function ServicesManager() {
    const { confirm, alert, notify } = useDialog();
    const [services, setServices] = useState([]);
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
        loadServices();
    }, []);

    const loadServices = async () => {
        try {
            const rows = await fetchOrderedList('services');
            setServices(rows);
            savedOrderRef.current = getOrderIds(rows);
            setOrderChanged(false);
        } catch (error) {
            console.error("Error loading services:", error);
            alert({ variant: 'error', title: 'Load Failed', description: error.message });
        } finally {
            setLoading(false);
        }
    };

    const saveServices = async (updatedServices) => {
        try {
            const rows = updatedServices.map((s) => ({
                id: String(s.id),
                title: s.title || '',
                description: s.description || '',
                icon: s.icon || 'fas fa-star',
            }));
            await syncOrderedList('services', rows);
        } catch (error) {
            console.error("Error saving services:", error);
            alert({ variant: 'error', title: 'Save Failed', description: error.message });
        }
    };

    const handleReorder = (newItems) => {
        setServices(newItems);
        setOrderChanged(isOrderDifferent(newItems));
    };

    const saveOrder = async () => {
        setSaving(true);
        await saveServices(services);
        savedOrderRef.current = getOrderIds(services);
        setOrderChanged(false);
        setSaving(false);
        notify({ variant: 'success', title: 'Order Saved', description: 'Service order updated.' });
    };

    const deleteService = async (index) => {
        const confirmed = await confirm({
            title: 'Delete Service?',
            description: 'This cannot be undone.',
            confirmLabel: 'Delete',
            cancelLabel: 'Cancel',
            variant: 'danger',
        });

        if (confirmed) {
            const target = services[index];
            const updated = [...services];
            updated.splice(index, 1);
            setServices(updated);
            try {
                if (target?.id != null) await deleteListItem('services', target.id);
                await saveServices(updated);
                savedOrderRef.current = getOrderIds(updated);
                setOrderChanged(false);
                notify({ variant: 'success', title: 'Deleted', description: 'Service removed successfully.' });
            } catch (error) {
                alert({ variant: 'error', title: 'Delete Failed', description: error.message });
            }
        }
    };

    const openServiceModal = (index = -1) => {
        setModalState({ open: true, index });
    };

    const handleSaveService = async (formData) => {
        const isEdit = modalState.index >= 0;
        const existing = isEdit ? services[modalState.index] : {};
        const updated = [...services];
        const updatedSvc = {
            ...existing,
            ...formData,
            id: isEdit ? String(existing.id) : String(Date.now()),
        };

        if (isEdit) {
            updated[modalState.index] = updatedSvc;
        } else {
            updated.unshift(updatedSvc);
        }
        setServices(updated);
        await saveServices(updated);
        savedOrderRef.current = getOrderIds(updated);
        setOrderChanged(false);
        notify({ variant: 'success', title: 'Saved', description: 'Service saved successfully.' });
    };

    if (loading) return <div className="p-8 text-center text-text-muted"><i className="fas fa-spinner fa-spin text-2xl"></i> Loading...</div>;

    return (
        <div className="flex flex-col">
            <div className="flex flex-col justify-between items-start gap-4 mb-5 border-b border-white/10 pb-4 sm:flex-row sm:items-center">
                <h3 className="text-xl font-bold text-white tracking-wide">Manage Services</h3>
                <div className="flex gap-3">
                    {orderChanged && (
                        <button onClick={saveOrder} disabled={saving} className="bg-emerald-600 text-white px-4 py-2 rounded-lg font-medium transition-all duration-300 text-sm flex items-center gap-2 shadow-[0_4px_15px_rgba(16,185,129,0.3)] hover:bg-emerald-500 disabled:opacity-50">
                            <i className={saving ? 'fas fa-spinner fa-spin' : 'fas fa-save'}></i> {saving ? 'Saving...' : 'Save Order'}
                        </button>
                    )}
                    <button onClick={() => openServiceModal(-1)} className="bg-linear-to-r from-brand-light to-brand-dark text-white px-4 py-2 rounded-lg font-medium transition-all duration-300 shadow-[0_4px_15px_rgba(33,150,243,0.3)] text-sm flex items-center gap-2 hover:brightness-110">
                        <i className="fas fa-plus"></i> Add Service
                    </button>
                </div>
            </div>

            <DraggableList
                items={services}
                onReorder={handleReorder}
                getItemId={(item, i) => item.id ?? i}
                renderItem={(svc, idx) => (
                    <div className="dashboard-item-card bg-white/5 border border-white/10 rounded-xl p-4 flex items-center gap-4 transition-all duration-300 hover:border-brand-light/50">
                        <div className="w-12.5 h-12.5 rounded-xl bg-linear-to-br from-brand-light to-brand-dark flex items-center justify-center shrink-0 shadow-lg border border-white/10">
                            <i className={`${svc.icon || 'fas fa-cog'} text-xl text-white`}></i>
                        </div>
                        <div className="flex-1 min-w-0">
                            <h4 className="text-sm font-semibold text-white truncate">{svc.title || 'Untitled Service'}</h4>
                            <p className="text-xs text-text-secondary truncate">{svc.description}</p>
                        </div>
                        <div className="flex gap-2 shrink-0">
                            <button onClick={() => openServiceModal(idx)} className="dashboard-edit-btn py-2 px-3 text-xs font-medium border border-white/20 rounded-lg text-white transition-all duration-200 flex items-center gap-1.5 hover:bg-white/10">
                                <i className="fas fa-edit"></i> Edit
                            </button>
                            <button onClick={() => deleteService(idx)} className="py-2 px-3 text-xs font-medium bg-red-500/10 border border-red-500/30 rounded-lg text-red-500 transition-colors flex items-center gap-1.5 hover:bg-red-500 hover:text-white">
                                <i className="fas fa-trash"></i>
                            </button>
                        </div>
                    </div>
                )}
            />

            {services.length === 0 && (
                <div className="py-8 text-center text-text-muted italic bg-white/5 border border-dashed border-white/10 rounded-lg">
                    <p className="text-sm">No services added yet.</p>
                </div>
            )}

            <ServiceFormDialog
                open={modalState.open}
                onClose={() => setModalState((prev) => ({ ...prev, open: false }))}
                isEdit={modalState.index >= 0}
                initialService={modalState.index >= 0 ? services[modalState.index] : null}
                onSave={handleSaveService}
            />
        </div>
    );
}
