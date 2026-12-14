'use client';

import { createBrowserClient } from '@supabase/ssr';

export const SUPABASE_URL =
    process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://jjsrjotgxhuzzhwjrspc.supabase.co';

export const SUPABASE_PUBLISHABLE_KEY =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_PyFJ9vthvGm52ROz6ImoYg_FDO_Uc6r';

let browserClient = null;

export function getSupabaseBrowserClient() {
    if (!browserClient) {
        browserClient = createBrowserClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
    }
    return browserClient;
}

// Preserves exact async helper API used across all 8 CMS managers
export async function initSupabase() {
    return getSupabaseBrowserClient();
}

export async function fetchSingleton(table) {
    const supabase = getSupabaseBrowserClient();
    const { data, error } = await supabase
        .from(table)
        .select('*')
        .eq('id', 1)
        .maybeSingle();

    if (error) throw error;
    return data;
}

function triggerPortfolioRevalidate() {
    if (typeof window !== 'undefined') {
        fetch('/api/revalidate', { method: 'POST', keepalive: true }).catch(() => {});
    }
}

export async function saveSingleton(table: string, fields: Record<string, unknown>) {
    const supabase = getSupabaseBrowserClient();
    const payload = { ...fields, updated_at: new Date().toISOString() };

    const { data: updated, error: updateError } = await supabase
        .from(table)
        .update(payload)
        .eq('id', 1)
        .select('id');

    if (updateError) throw updateError;

    if (!updated || updated.length === 0) {
        const { error: insertError } = await supabase
            .from(table)
            .insert({ id: 1, ...payload });
        if (insertError) throw insertError;
    }

    triggerPortfolioRevalidate();
}

export async function fetchOrderedList(table) {
    const supabase = getSupabaseBrowserClient();
    const { data, error } = await supabase
        .from(table)
        .select('*')
        .order('sort_order', { ascending: true });

    if (error) throw error;
    return Array.isArray(data) ? data : [];
}

export async function syncOrderedList(table, rows) {
    const supabase = getSupabaseBrowserClient();
    const now = new Date().toISOString();
    const normalized = rows.map((row, index) => ({
        ...row,
        id: String(row.id ?? `${Date.now()}_${index}`),
        sort_order: index,
        updated_at: now,
    }));

    if (normalized.length > 0) {
        const { error } = await supabase
            .from(table)
            .upsert(normalized, { onConflict: 'id' });
        if (error) throw error;
    }

    triggerPortfolioRevalidate();
}

export async function deleteListItem(table: string, id: string | number) {
    const supabase = getSupabaseBrowserClient();
    const { error } = await supabase
        .from(table)
        .delete()
        .eq('id', String(id));

    if (error) throw error;
    triggerPortfolioRevalidate();
}
