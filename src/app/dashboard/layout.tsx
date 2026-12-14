import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = {
    title: 'Dashboard - Ahmed Abdelrahman',
    description: 'Admin Dashboard for Portfolio',
    robots: {
        index: false,
        follow: false,
        nocache: true,
    },
};

export default function DashboardLayout({ children }: { children: ReactNode }) {
    return <div className="h-dvh w-full overflow-hidden">{children}</div>;
}
