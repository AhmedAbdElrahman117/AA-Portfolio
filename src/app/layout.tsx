import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import Script from 'next/script';
import { Poppins } from 'next/font/google';
import './globals.css';

const poppins = Poppins({
    subsets: ['latin'],
    weight: ['300', '400', '500', '600', '700'],
    display: 'swap',
    variable: '--font-poppins',
});

export const metadata: Metadata = {
    metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'),
    title: 'Ahmed Abdelrahman - Flutter Developer Portfolio',
    description:
        'Ahmed Abdelrahman — Flutter & Mobile Developer. Building high-performance, cross-platform mobile applications with elegant UIs.',
    authors: [{ name: 'Ahmed Abdelrahman' }],
    keywords: [
        'Flutter Developer',
        'Mobile App Developer',
        'Ahmed Abdelrahman',
        'Portfolio',
        'Cross-Platform',
        'Dart',
        'Supabase',
        'Firebase',
        'iOS',
        'Android',
    ],
    icons: {
        icon: '/icons/portfolio.png',
        apple: '/icons/portfolio.png',
    },
    manifest: '/manifest.json',
};

export const viewport: Viewport = {
    width: 'device-width',
    initialScale: 1,
    themeColor: '#000000',
};

const themeInitScript = `(function(){try{var t=localStorage.getItem('aa-theme');if(t!=='light'&&t!=='dark'){t=window.matchMedia&&window.matchMedia('(prefers-color-scheme: light)').matches?'light':'dark';localStorage.setItem('aa-theme',t);}document.documentElement.dataset.theme=t;document.documentElement.style.colorScheme=t;var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute('content',t==='light'?'#f8fafc':'#000000');}catch(e){}})();`;

export default function RootLayout({ children }: { children: ReactNode }) {
    return (
        <html lang="en" className={poppins.variable} suppressHydrationWarning>
            <head>
                <link rel="preconnect" href="https://res.cloudinary.com" crossOrigin="anonymous" />
                <link rel="dns-prefetch" href="https://cdnjs.cloudflare.com" />
                <link
                    rel="stylesheet"
                    href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css"
                    integrity="sha512-DTOQO9RWCH3ppGqcWaEA1BIZOC6xxalwEsw9c2QQeAIftl+Vegovlnee1c9QX4TctnWMn13TZye+giMm8e2LwA=="
                    crossOrigin="anonymous"
                    referrerPolicy="no-referrer"
                />
            </head>
            <body className="bg-primary text-text-primary antialiased overflow-x-hidden min-h-screen m-0">
                <Script id="aa-theme-init" strategy="beforeInteractive">
                    {themeInitScript}
                </Script>
                {children}
            </body>
        </html>
    );
}
