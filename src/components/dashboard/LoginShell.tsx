'use client';

import { ErrorBoundary } from './ErrorBoundary';
import { DialogProvider } from './dialogs/DialogContext';
import Login from './Login';

export default function LoginShell() {
    return (
        <ErrorBoundary>
            <DialogProvider>
                <Login />
            </DialogProvider>
        </ErrorBoundary>
    );
}
