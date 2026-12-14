import { createClient } from '@supabase/supabase-js';
import type { PortfolioData } from '@/types/portfolio';

const SUPABASE_URL =
    process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://jjsrjotgxhuzzhwjrspc.supabase.co';
const SUPABASE_PUBLISHABLE_KEY =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_PyFJ9vthvGm52ROz6ImoYg_FDO_Uc6r';

const DEFAULT_PORTFOLIO_DATA: PortfolioData = {
    social: {
        linkedin: 'https://www.linkedin.com/in/ahmed-abo-el-naga-b200892a5/',
        github: 'https://github.com/AhmedAbdElrahman117',
        facebook: 'https://www.facebook.com/lorr.ahmed.37/',
        email: '',
        whatsapp: 'https://wa.me/201000512414',
        instagram: '#',
        upwork: 'https://www.upwork.com/freelancers/~0128038751f7bbffdf',
    },
    about: {
        fullName: 'Ahmed Abdelrahman',
        title: 'Ahmed Abdelrahman',
        profileImage: '',
        image: 'data:image/gif;base64,R0lGODlhAQABAIAAAP///wAAACH5BAEAAAAALAAAAAABAAEAAAICRAEAOw==',
        paragraphs: [
            "Hello! I'm Ahmed Abdelrahman, a passionate Flutter developer with a strong foundation in building scalable, user-friendly, and high-performance cross-platform mobile applications. I hold a Bachelor's degree in Computer Science, where I gained a deep understanding of software engineering principles, data structures, and algorithms.",
            "My journey in mobile development has been driven by a constant desire to learn and innovate. With Flutter, I enjoy crafting beautiful UIs and seamless user experiences that work flawlessly on both iOS and Android. I'm always eager to explore new technologies, tackle challenging problems, and contribute to meaningful projects.",
            "Whether working independently or collaborating with a team, I bring dedication, creativity, and a problem-solving mindset to every project. When I'm not coding, you can find me exploring the latest tech trends, participating in hackathons, or sharing my knowledge with the developer community.",
        ],
        description: '',
        typewriterTexts: ['Ahmed Abdelrahman', 'Flutter Developer', 'Mobile Engineer'],
    },
    cv: { path: 'assets/CV.pdf', filename: 'Ahmed_Abdelrahman_CV.pdf' },
    contact: { address: 'Egypt, Cairo', phone: '+20 100 051 2414', email: 'ahmedaboelnaga713@gmail.com' },
    techSkills: [],
    softSkills: [
        { id: '1', name: 'Teamwork', percentage: 96, color: '#FFC107' },
        { id: '2', name: 'Leadership', percentage: 98, color: '#2196F3' },
        { id: '3', name: 'Problem Solving', percentage: 95, color: '#795548' },
        { id: '4', name: 'Mentoring', percentage: 90, color: '#FF9800' },
        { id: '5', name: 'Communication', percentage: 94, color: '#4CAF50' },
    ],
    langSkills: [
        { id: '1', name: 'Arabic', level: 'Native', percentage: 100, color: '#3F51B5' },
        { id: '2', name: 'English', level: 'Fluent', percentage: 95, color: '#9C27B0' },
    ],
    services: [],
    projects: [],
    certificates: [],
};

DEFAULT_PORTFOLIO_DATA.about.description = DEFAULT_PORTFOLIO_DATA.about.paragraphs.join('\n\n');

export async function fetchPortfolioData(): Promise<PortfolioData> {
    const data: PortfolioData = structuredClone(DEFAULT_PORTFOLIO_DATA);

    try {
        // Stateless public client (no cookies needed -> enables Next.js ISR static caching!)
        const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
            auth: { persistSession: false, autoRefreshToken: false },
        });

        const [
            socialRes,
            aboutRes,
            cvRes,
            contactRes,
            techRes,
            softRes,
            langRes,
            servicesRes,
            projectsRes,
            certsRes,
        ] = await Promise.all([
            supabase.from('social_links').select('*').eq('id', 1).maybeSingle(),
            supabase.from('about_profile').select('*').eq('id', 1).maybeSingle(),
            supabase.from('cv_settings').select('*').eq('id', 1).maybeSingle(),
            supabase.from('contact_info').select('*').eq('id', 1).maybeSingle(),
            supabase.from('tech_skills').select('*').order('sort_order', { ascending: true }),
            supabase.from('soft_skills').select('*').order('sort_order', { ascending: true }),
            supabase.from('lang_skills').select('*').order('sort_order', { ascending: true }),
            supabase.from('services').select('*').order('sort_order', { ascending: true }),
            supabase.from('projects').select('*').order('sort_order', { ascending: true }),
            supabase.from('certificates').select('*').order('sort_order', { ascending: true }),
        ]);

        if (socialRes.data) {
            data.social = {
                ...data.social,
                linkedin: socialRes.data.linkedin || data.social.linkedin,
                github: socialRes.data.github || data.social.github,
                facebook: socialRes.data.facebook || data.social.facebook,
                email: socialRes.data.email || '',
                whatsapp: socialRes.data.whatsapp || data.social.whatsapp,
                instagram: socialRes.data.instagram || data.social.instagram,
                upwork: socialRes.data.upwork || data.social.upwork,
            };
        }

        if (aboutRes.data) {
            const a = aboutRes.data;
            const paragraphs = Array.isArray(a.paragraphs) && a.paragraphs.length > 0
                ? a.paragraphs
                : data.about.paragraphs;
            data.about = {
                ...data.about,
                fullName: a.full_name || data.about.fullName,
                title: a.full_name || data.about.title,
                profileImage: a.profile_image || '',
                image: a.profile_image || data.about.image,
                paragraphs,
                description: paragraphs.join('\n\n'),
                typewriterTexts:
                    Array.isArray(a.typewriter_texts) && a.typewriter_texts.length > 0
                        ? a.typewriter_texts
                        : data.about.typewriterTexts,
            };
        }

        if (cvRes.data) {
            data.cv = {
                path: cvRes.data.path || data.cv.path,
                filename: cvRes.data.filename || data.cv.filename,
            };
        }

        if (contactRes.data) {
            data.contact = {
                address: contactRes.data.address || data.contact.address,
                phone: contactRes.data.phone || data.contact.phone,
                email: contactRes.data.email || data.contact.email,
            };
        }

        if (Array.isArray(techRes.data) && techRes.data.length > 0) {
            data.techSkills = techRes.data;
        }
        if (Array.isArray(softRes.data) && softRes.data.length > 0) {
            data.softSkills = softRes.data;
        }
        if (Array.isArray(langRes.data) && langRes.data.length > 0) {
            data.langSkills = langRes.data;
        }
        if (Array.isArray(servicesRes.data) && servicesRes.data.length > 0) {
            data.services = servicesRes.data;
        }
        if (Array.isArray(projectsRes.data) && projectsRes.data.length > 0) {
            data.projects = projectsRes.data.map((p) => ({
                ...p,
                id: String(p.id),
                title: p.title || '',
                description: p.description || '',
                details: p.details || p.description || '',
                image: p.image || '',
                technologies: Array.isArray(p.technologies) ? p.technologies : [],
                tags: Array.isArray(p.technologies) ? p.technologies : [],
                packages: Array.isArray(p.packages) ? p.packages : [],
                features: Array.isArray(p.features) ? p.features : [],
                screenshots: Array.isArray(p.screenshots) ? p.screenshots : [],
                github: p.github || '',
                store: p.store || '',
            }));
        }
        if (Array.isArray(certsRes.data) && certsRes.data.length > 0) {
            data.certificates = certsRes.data;
        }
    } catch (error) {
        if (process.env.NODE_ENV === 'development') {
            console.error('Server portfolio fetch failed, using fallback defaults:', error);
        }
    }

    return data;
}
