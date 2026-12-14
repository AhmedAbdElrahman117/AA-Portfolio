'use client';

import { useState, useEffect, useRef } from 'react';
import { fetchOrderedList, syncOrderedList, deleteListItem } from '@/lib/supabase/client';
import { optimizeImageUrl } from '../../../lib/imageOptimizer';
import { sanitizeSafeUrl } from '../../../lib/security';
import DraggableList from '../DraggableList';
import { useDialog } from '../dialogs/DialogContext';
import CertificateFormDialog from '../dialogs/CertificateFormDialog';

export default function CertificatesManager() {
    const { confirm, alert, notify } = useDialog();
    const [certificates, setCertificates] = useState([]);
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
        loadCertificates();
    }, []);

    const loadCertificates = async () => {
        try {
            const rows = await fetchOrderedList('certificates');
            setCertificates(rows);
            savedOrderRef.current = getOrderIds(rows);
            setOrderChanged(false);
        } catch (error) {
            console.error("Error loading certificates:", error);
            alert({ variant: 'error', title: 'Load Failed', description: error.message });
        } finally {
            setLoading(false);
        }
    };

    const saveCertificates = async (updatedCertificates) => {
        try {
            const rows = updatedCertificates.map((c) => ({
                id: String(c.id),
                title: c.title || '',
                image: c.image || '',
                url: c.url || '',
            }));
            await syncOrderedList('certificates', rows);
        } catch (error) {
            console.error("Error saving certificates:", error);
            alert({ variant: 'error', title: 'Save Failed', description: error.message });
        }
    };

    const handleReorder = (newItems) => {
        setCertificates(newItems);
        setOrderChanged(isOrderDifferent(newItems));
    };

    const saveOrder = async () => {
        setSaving(true);
        await saveCertificates(certificates);
        savedOrderRef.current = getOrderIds(certificates);
        setOrderChanged(false);
        setSaving(false);
        notify({ variant: 'success', title: 'Order Saved', description: 'Certificate order updated.' });
    };

    const deleteCertificate = async (index) => {
        const confirmed = await confirm({
            title: 'Delete Certificate?',
            description: 'This cannot be undone.',
            confirmLabel: 'Delete',
            cancelLabel: 'Cancel',
            variant: 'danger',
        });

        if (confirmed) {
            const target = certificates[index];
            const updated = [...certificates];
            updated.splice(index, 1);
            setCertificates(updated);
            try {
                if (target?.id != null) await deleteListItem('certificates', target.id);
                await saveCertificates(updated);
                savedOrderRef.current = getOrderIds(updated);
                setOrderChanged(false);
                notify({ variant: 'success', title: 'Deleted', description: 'Certificate removed successfully.' });
            } catch (error) {
                alert({ variant: 'error', title: 'Delete Failed', description: error.message });
            }
        }
    };

    const openCertModal = (index = -1) => {
        setModalState({ open: true, index });
    };

    const handleSaveCertificate = async (formData) => {
        const isEdit = modalState.index >= 0;
        const existing = isEdit ? certificates[modalState.index] : {};
        const updated = [...certificates];
        const updatedCert = {
            ...existing,
            ...formData,
            id: isEdit ? String(existing.id) : String(Date.now()),
        };

        if (isEdit) {
            updated[modalState.index] = updatedCert;
        } else {
            updated.unshift(updatedCert);
        }
        setCertificates(updated);
        await saveCertificates(updated);
        savedOrderRef.current = getOrderIds(updated);
        setOrderChanged(false);
        notify({ variant: 'success', title: 'Saved', description: 'Certificate saved successfully.' });
    };

    if (loading) return <div className="p-8 text-center text-text-muted"><i className="fas fa-spinner fa-spin text-2xl"></i> Loading...</div>;

    return (
        <div className="flex flex-col">
            <div className="flex flex-col justify-between items-start gap-4 mb-5 border-b border-white/10 pb-4 sm:flex-row sm:items-center">
                <h3 className="text-xl font-bold text-white tracking-wide">Manage Certificates</h3>
                <div className="flex gap-3">
                    {orderChanged && (
                        <button onClick={saveOrder} disabled={saving} className="bg-emerald-600 text-white px-4 py-2 rounded-lg font-medium transition-all duration-300 text-sm flex items-center gap-2 shadow-[0_4px_15px_rgba(16,185,129,0.3)] hover:bg-emerald-500 disabled:opacity-50">
                            <i className={saving ? 'fas fa-spinner fa-spin' : 'fas fa-save'}></i> {saving ? 'Saving...' : 'Save Order'}
                        </button>
                    )}
                    <button onClick={() => openCertModal(-1)} className="bg-linear-to-r from-brand-light to-brand-dark text-white px-4 py-2 rounded-lg font-medium transition-all duration-300 shadow-[0_4px_15px_rgba(33,150,243,0.3)] text-sm flex items-center gap-2 hover:brightness-110">
                        <i className="fas fa-plus"></i> Add Certificate
                    </button>
                </div>
            </div>

            <DraggableList
                items={certificates}
                onReorder={handleReorder}
                getItemId={(item, i) => item.id ?? i}
                renderItem={(cert, idx) => (
                    <div className="dashboard-item-card bg-white/5 border border-white/10 rounded-xl p-4 flex items-center gap-4 transition-all duration-300 hover:border-brand-light/50">
                        <div className="dashboard-media-slot w-20 h-15 shrink-0 bg-black/40 rounded overflow-hidden">
                            {cert.image ? (
                                <img
                                    src={optimizeImageUrl(cert.image, { width: 200, height: 150, crop: 'fill', gravity: 'auto' })}
                                    alt={cert.title || 'Certificate'}
                                    width="80"
                                    height="60"
                                    loading="lazy"
                                    decoding="async"
                                    className="object-cover size-full"
                                />
                            ) : (
                                <div className="flex flex-col items-center justify-center text-white/20 size-full">
                                    <i className="fas fa-certificate text-2xl"></i>
                                </div>
                            )}
                        </div>
                        <div className="flex-1 min-w-0">
                            <h4 className="text-sm font-semibold text-white truncate">{cert.title || 'Untitled Certificate'}</h4>
                            {cert.url && sanitizeSafeUrl(cert.url, { allowRelative: false, autoHttps: true }) && (
                                <a href={sanitizeSafeUrl(cert.url, { allowRelative: false, autoHttps: true })} target="_blank" rel="noopener noreferrer" className="text-xs text-brand-light mt-1 truncate block hover:underline">
                                    <i className="fas fa-link mr-1"></i> {cert.url}
                                </a>
                            )}
                        </div>
                        <div className="flex gap-2 shrink-0">
                            <button onClick={() => openCertModal(idx)} className="dashboard-edit-btn py-2 px-3 text-xs font-medium border border-white/20 rounded-lg text-white transition-all duration-200 flex items-center gap-1.5 hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-brand-light">
                                <i className="fas fa-edit"></i> Edit
                            </button>
                            <button onClick={() => deleteCertificate(idx)} className="py-2 px-3 text-xs font-medium bg-red-500/10 border border-red-500/30 rounded-lg text-red-500 transition-colors flex items-center gap-1.5 hover:bg-red-500 hover:text-white focus:outline-none focus:ring-2 focus:ring-red-500">
                                <i className="fas fa-trash"></i>
                            </button>
                        </div>
                    </div>
                )}
            />

            {certificates.length === 0 && (
                <div className="py-8 text-center text-text-muted italic bg-white/5 border border-dashed border-white/10 rounded-lg">
                    <p className="text-sm">No certificates added yet.</p>
                </div>
            )}

            <CertificateFormDialog
                open={modalState.open}
                onClose={() => setModalState((prev) => ({ ...prev, open: false }))}
                isEdit={modalState.index >= 0}
                initialCert={modalState.index >= 0 ? certificates[modalState.index] : null}
                onSave={handleSaveCertificate}
            />
        </div>
    );
}
