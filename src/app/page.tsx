import type { Metadata } from 'next';
import './portfolio.css';
import { fetchPortfolioData } from '@/lib/supabase/portfolioServer';
import SplashScreen from '@/components/portfolio/SplashScreen';
import AnimatedBackground from '@/components/portfolio/AnimatedBackground';
import Navbar from '@/components/portfolio/Navbar';
import HomeSection from '@/components/portfolio/HomeSection';
import AboutSection from '@/components/portfolio/AboutSection';
import SkillsSection from '@/components/portfolio/SkillsSection';
import ServicesSection from '@/components/portfolio/ServicesSection';
import PortfolioSection from '@/components/portfolio/PortfolioSection';
import ContactSection from '@/components/portfolio/ContactSection';
import VisitorTracker from '@/components/portfolio/VisitorTracker';

// Edge-cached ISR (revalidates every 60s + instantly on Dashboard edits via /api/revalidate)
export const revalidate = 60;

export const metadata: Metadata = {
    title: 'Ahmed Abdelrahman - Flutter Developer Portfolio',
    description:
        'Ahmed Abdelrahman — Flutter & Mobile Developer. Building high-performance, cross-platform mobile applications with elegant UIs.',
    robots: {
        index: true,
        follow: true,
        googleBot: {
            index: true,
            follow: true,
            'max-image-preview': 'large',
        },
    },
    verification: {
        google: '8wZ2qjI_b8d3H6D2_F6I8p2_Z1E91_T1M0m1-U1W6J8',
    },
    openGraph: {
        type: 'website',
        title: 'Ahmed Abdelrahman - Flutter Developer Portfolio',
        description:
            'Ahmed Abdelrahman — Flutter & Mobile Developer. Building high-performance, cross-platform mobile applications with elegant UIs.',
        siteName: 'AA Portfolio',
        locale: 'en_US',
        images: ['/icons/portfolio.png'],
    },
    twitter: {
        card: 'summary_large_image',
        title: 'Ahmed Abdelrahman - Flutter Developer Portfolio',
        description:
            'Ahmed Abdelrahman — Flutter & Mobile Developer. Building high-performance, cross-platform mobile applications with elegant UIs.',
        images: ['/icons/portfolio.png'],
    },
};

export default async function HomePage() {
    const data = await fetchPortfolioData();

    const jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'Person',
        name: data.about.fullName || 'Ahmed Abdelrahman',
        jobTitle: 'Flutter Developer',
        description:
            'Ahmed Abdelrahman — Flutter & Mobile Developer. Building high-performance, cross-platform mobile applications with elegant UIs.',
        image: data.about.image || '/icons/portfolio.png',
        sameAs: [
            data.social.linkedin,
            data.social.github,
            data.social.facebook,
            data.social.upwork,
        ].filter((u) => Boolean(u && u !== '#')),
    };

    return (
        <>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
            />
            <a
                href="#home"
                className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-99999 focus:bg-brand-light focus:text-white focus:px-4 focus:py-2 focus:rounded-lg focus:text-sm focus:font-medium focus:shadow-lg"
            >
                Skip to content
            </a>

            <SplashScreen />
            <AnimatedBackground />
            <Navbar />

            <main className="relative z-10 block">
                <HomeSection typewriterTexts={data.about.typewriterTexts} cv={data.cv} />
                <AboutSection about={data.about} />
                <SkillsSection
                    techSkills={data.techSkills}
                    softSkills={data.softSkills}
                    langSkills={data.langSkills}
                />
                <ServicesSection services={data.services} />
                <PortfolioSection projects={data.projects} certificates={data.certificates} />
                <ContactSection contact={data.contact} social={data.social} />
            </main>

            <VisitorTracker />
        </>
    );
}
