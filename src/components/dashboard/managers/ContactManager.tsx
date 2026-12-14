'use client';

import { useState, useEffect } from 'react';
import { fetchSingleton, saveSingleton } from '@/lib/supabase/client';
import { useDialog } from '../dialogs/DialogContext';

export default function ContactManager() {
    const { alert, notify } = useDialog();
    const [contact, setContact] = useState({ address: '', phone: '', email: '' });
    const [initialContact, setInitialContact] = useState({ address: '', phone: '', email: '' });
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        loadContact();
    }, []);

    const loadContact = async () => {
        try {
            const data = await fetchSingleton('contact_info');
            if (data) {
                const loadedContact = {
                    address: data.address || '',
                    phone: data.phone || '',
                    email: data.email || ''
                };
                setContact(loadedContact);
                setInitialContact(loadedContact);
            }
        } catch (error) {
            console.error("Error loading contact:", error);
            alert({ variant: 'error', title: 'Load Failed', description: error.message });
        } finally {
            setLoading(false);
        }
    };

    const hasChanges =
        contact.address !== initialContact.address ||
        contact.phone !== initialContact.phone ||
        contact.email !== initialContact.email;

    const handleSave = async () => {
        if (!hasChanges || saving) return;
        setSaving(true);

        try {
            await saveSingleton('contact_info', {
                address: contact.address,
                phone: contact.phone,
                email: contact.email,
            });

            setInitialContact({ ...contact });
            notify({ variant: 'success', title: 'Saved!', description: 'Contact info updated successfully.' });
        } catch (error) {
            console.error("Error saving contact:", error);
            alert({ variant: 'error', title: 'Save Failed', description: error.message });
        } finally {
            setSaving(false);
        }
    };

    if (loading) return <div className="p-8 text-center text-text-muted"><i className="fas fa-spinner fa-spin text-2xl"></i> Loading...</div>;

    return (
        <div className="flex flex-col">
            <div className="flex flex-col justify-between items-start gap-4 mb-5 border-b border-white/10 pb-4 sm:flex-row sm:items-center">
                <h3 className="text-xl font-bold text-white tracking-wide">Contact Information</h3>
                <button onClick={handleSave} disabled={saving || !hasChanges} className="dashboard-secondary-btn bg-white/5 border border-white/10 text-white px-4 py-2 rounded-lg font-medium transition-all duration-300 text-sm flex items-center gap-2 enabled:hover:bg-white/10 disabled:opacity-50 disabled:cursor-not-allowed">
                    {saving ? <i className="fas fa-spinner fa-spin"></i> : <i className="fas fa-save"></i>} Save Changes
                </button>
            </div>

            <div className="bg-transparent mt-2">
                <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); handleSave(); }}>
                    <div className="mb-4">
                        <label className="block text-[14px] font-medium text-text-secondary mb-2">Address</label>
                        <input type="text" value={contact.address} onChange={(e) => setContact({ ...contact, address: e.target.value })} className="w-full px-4 py-3 bg-white/5 border border-white/20 rounded-xl text-white transition-all duration-300 focus:outline-none focus:border-brand-light focus:bg-white/10" placeholder="e.g. Egypt, Cairo" />
                    </div>
                    <div className="mb-4">
                        <label className="block text-[14px] font-medium text-text-secondary mb-2">Phone</label>
                        <input type="tel" value={contact.phone} onChange={(e) => setContact({ ...contact, phone: e.target.value })} className="w-full px-4 py-3 bg-white/5 border border-white/20 rounded-xl text-white transition-all duration-300 focus:outline-none focus:border-brand-light focus:bg-white/10" placeholder="e.g. +20 100 051 ..." />
                    </div>
                    <div className="mb-4">
                        <label className="block text-[14px] font-medium text-text-secondary mb-2">Email</label>
                        <input type="email" value={contact.email} onChange={(e) => setContact({ ...contact, email: e.target.value })} className="w-full px-4 py-3 bg-white/5 border border-white/20 rounded-xl text-white transition-all duration-300 focus:outline-none focus:border-brand-light focus:bg-white/10" placeholder="e.g. your@email.com" />
                    </div>
                </form>
            </div>
        </div>
    );
}
