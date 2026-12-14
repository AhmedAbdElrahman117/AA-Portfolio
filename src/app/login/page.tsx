import { redirect } from 'next/navigation';

export default function LegacyLoginRedirect() {
    redirect('/dashboard/login');
}
