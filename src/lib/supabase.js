// src/lib/supabase.js
// PERF: @supabase/supabase-js is lazy-loaded via dynamic import()
// to keep it out of the critical rendering path.

export const SUPABASE_URL =
    import.meta.env.PUBLIC_SUPABASE_URL || 'https://jjsrjotgxhuzzhwjrspc.supabase.co';

export const SUPABASE_PUBLISHABLE_KEY =
    import.meta.env.PUBLIC_SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_PyFJ9vthvGm52ROz6ImoYg_FDO_Uc6r';

const defaultData = {
    social: {
        linkedin: 'https://www.linkedin.com/in/ahmed-abo-el-naga-b200892a5/',
        github: 'https://github.com/AhmedAbdElrahman117',
        facebook: 'https://www.facebook.com/lorr.ahmed.37/',
        whatsapp: 'https://wa.me/201000512414',
        instagram: '#',
        upwork: 'https://www.upwork.com/freelancers/~0128038751f7bbffdf'
    },
    about: {
        title: 'Ahmed Abdelrahman',
        subtitle: 'Flutter Developer',
        description: `Hello! I'm Ahmed Abdelrahman, a passionate Flutter developer with a strong foundation in building scalable, user-friendly, and high-performance cross-platform mobile applications. I hold a Bachelor's degree in Computer Science, where I gained a deep understanding of software engineering principles, data structures, and algorithms.

My journey in mobile development has been driven by a constant desire to learn and innovate. With Flutter, I enjoy crafting beautiful UIs and seamless user experiences that work flawlessly on both iOS and Android. I'm always eager to explore new technologies, tackle challenging problems, and contribute to meaningful projects.

Whether working independently or collaborating with a team, I bring dedication, creativity, and a problem-solving mindset to every project. When I'm not coding, you can find me exploring the latest tech trends, participating in hackathons, or sharing my knowledge with the developer community.`,
        image: 'data:image/gif;base64,R0lGODlhAQABAIAAAP///wAAACH5BAEAAAAALAAAAAABAAEAAAICRAEAOw==',
        stats: [
            { number: '1+', label: 'Years Experience' },
            { number: '10+', label: 'Projects Completed' },
            { number: '5+', label: 'Happy Clients' }
        ]
    },
    cv: { path: 'assets/CV.pdf', filename: 'Ahmed_Abdelrahman_CV.pdf' },
    contact: { address: 'Egypt, Cairo', phone: '+20 100 051 2414', email: 'ahmedaboelnaga713@gmail.com' },
    techSkills: [
        { name: 'Dart', image: 'assets/TechStack/dart.png' },
        { name: 'Flutter', image: 'assets/TechStack/Flutter.png' },
        { name: 'Firebase', image: 'assets/TechStack/firebase.png' },
        { name: 'Git', image: 'assets/TechStack/git.png' },
        { name: 'GitHub', image: 'assets/TechStack/github.png' },
        { name: 'Postman', image: 'assets/TechStack/postman.png' },
        { name: 'OOP', image: 'assets/TechStack/oop.png' },
        { name: 'SOLID', image: 'assets/TechStack/solid.png' },
        { name: 'Design Patterns', image: 'assets/TechStack/design.png' },
        { name: 'Clean Architecture', image: 'assets/TechStack/clean_architecture.png' },
        { name: 'States Management', image: 'assets/TechStack/states.png' },
        { name: 'Bloc / Cubit', image: 'assets/TechStack/bloc.png' },
        { name: 'Provider', image: 'assets/TechStack/provider.png' },
        { name: 'GetX', image: 'assets/TechStack/getx.png' },
        { name: 'GitHub Actions', image: 'assets/TechStack/githubActions.png' },
        { name: 'Google Maps', image: 'assets/TechStack/google_maps.png' }
    ],
    softSkills: [
        { id: 1, name: 'Teamwork', percentage: 96, color: '#FFC107' },
        { id: 2, name: 'Leadership', percentage: 98, color: '#2196F3' },
        { id: 3, name: 'Problem Solving', percentage: 95, color: '#795548' },
        { id: 4, name: 'Mentoring', percentage: 90, color: '#FF9800' },
        { id: 5, name: 'Communication', percentage: 94, color: '#4CAF50' }
    ],
    langSkills: [
        { id: 1, name: 'Arabic', level: 'Native', percentage: 100, color: '#3F51B5' },
        { id: 2, name: 'English', level: 'Fluent', percentage: 95, color: '#9C27B0' }
    ],
    projects: [
        { id: 1, title: 'Store App', description: 'A comprehensive e-commerce application built with Flutter.', image: 'assets/projects/store.jpeg', tags: ['Flutter', 'Firebase', 'E-commerce'], github: '#', details: 'Full description of the Store App.' },
        { id: 2, title: 'Chat App', description: 'Real-time messaging application.', image: 'assets/projects/chat.jpeg', tags: ['Flutter', 'Firebase', 'Real-time'], github: '#', details: 'Full description of the Chat App.' },
        { id: 3, title: 'Weather App', description: 'Check the weather forecast for any location.', image: 'assets/projects/weather.jpeg', tags: ['Flutter', 'REST API'], github: '#', details: 'Full description of the Weather App.' }
    ],
    certificates: [
        { id: 'beginner', title: 'Dart & Flutter Beginner', image: 'assets/Certificates/beginner.jpg', url: '#' },
        { id: 'bloc_mvvm', title: 'Bloc & MVVM', image: 'assets/Certificates/BlocAndMVVM.jpg', url: '#' },
        { id: 'responsive_ui', title: 'Responsive UI', image: 'assets/Certificates/responsiveUI.jpg', url: '#' },
        { id: 'clean_architecture', title: 'Clean Architecture', image: 'assets/Certificates/CleanArchitecture.jpg', url: '#' }
    ],
    services: [
        { id: 1, title: 'Cross-Platform Mobile App Development', description: 'Building beautiful, high-performance mobile applications for both iOS and Android using Flutter framework.', icon: 'fas fa-mobile-alt' },
        { id: 2, title: 'UI/UX Implementation', description: 'Translating complex design requirements into pixel-perfect, responsive, and intuitive user interfaces.', icon: 'fas fa-paint-brush' },
        { id: 3, title: 'Backend Integration', description: 'Connecting robust backend services using Firebase, REST APIs, and third-party SDKs.', icon: 'fas fa-database' },
        { id: 4, title: 'State Management Solutions', description: 'Implementing scalable architectures using Bloc/Cubit, Provider, or GetX for complex app states.', icon: 'fas fa-cubes' },
        { id: 5, title: 'App Maintenance & Optimization', description: 'Refactoring existing codebases, fixing bugs, and improving app performance and load times.', icon: 'fas fa-tools' },
        { id: 6, title: 'Deployment & Localization', description: 'Publishing apps to Google Play Store and App Store with multi-language support.', icon: 'fas fa-globe' }
    ]
};

let supabaseClient = null;
let cachedData = null;
let isLoaded = false;
let _initPromise = null;
let _fetchPromise = null;

export async function initSupabase() {
    if (supabaseClient) return supabaseClient;
    if (!_initPromise) {
        _initPromise = (async () => {
            try {
                const { createClient } = await import('@supabase/supabase-js');
                supabaseClient = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
                    auth: {
                        persistSession: true,
                        autoRefreshToken: true,
                        detectSessionInUrl: false,
                    },
                });
                cachedData = { ...defaultData };
            } catch (error) {
                console.error('Supabase init failed:', error);
            }
        })();
    }
    await _initPromise;
    return supabaseClient;
}

export async function getPortfolioSection(key) {
    const supabase = await initSupabase();
    if (!supabase) return null;

    const { data, error } = await supabase
        .from('portfolio_sections')
        .select('data')
        .eq('key', key)
        .maybeSingle();

    if (error) throw error;
    return data ? data.data : null;
}

export async function upsertPortfolioSection(key, payload, { merge = false } = {}) {
    const supabase = await initSupabase();
    if (!supabase) throw new Error('Supabase client not initialized');

    let finalData = payload;
    if (merge && payload && typeof payload === 'object' && !Array.isArray(payload)) {
        const existing = await getPortfolioSection(key);
        if (existing && typeof existing === 'object' && !Array.isArray(existing)) {
            finalData = { ...existing, ...payload };
        }
    }

    const { error } = await supabase
        .from('portfolio_sections')
        .upsert(
            { key, data: finalData, updated_at: new Date().toISOString() },
            { onConflict: 'key' }
        );

    if (error) throw error;
    return finalData;
}

export async function getPortfolioData() {
    if (isLoaded) return cachedData;
    if (_fetchPromise) return _fetchPromise;

    _fetchPromise = (async () => {
        const supabase = await initSupabase();
        if (!supabase) return defaultData;

        try {
            const { data: rows, error } = await supabase
                .from('portfolio_sections')
                .select('key, data');

            if (error) throw error;

            const remoteData = {};
            if (Array.isArray(rows)) {
                rows.forEach((row) => {
                    if (row && row.key) {
                        remoteData[row.key] = row.data;
                    }
                });
            }

            cachedData = { ...defaultData };

            // Normalize Supabase JSONB data to match the portfolio rendering schema
            for (const [key, value] of Object.entries(remoteData)) {
                if (key === 'about' && value && typeof value === 'object') {
                    cachedData.about = { ...defaultData.about, ...value };
                    if (value.profileImage) cachedData.about.image = value.profileImage;
                    if (value.paragraphs && Array.isArray(value.paragraphs)) {
                        cachedData.about.description = value.paragraphs.join('\n\n');
                    }
                    if (value.fullName) cachedData.about.title = value.fullName;
                } else if (key === 'projects' && Array.isArray(value)) {
                    cachedData.projects = value.map((p) => ({
                        ...p,
                        tags: p.technologies || p.tags || [],
                        details: p.details || p.description,
                    }));
                } else if (Array.isArray(value)) {
                    cachedData[key] = value;
                } else if (typeof value === 'object' && value !== null) {
                    cachedData[key] = { ...defaultData[key], ...value };
                } else {
                    cachedData[key] = value;
                }
            }
        } catch (e) {
            console.error('Error fetching portfolio data from Supabase:', e);
        }

        isLoaded = true;
        window.dispatchEvent(new Event('portfolioDataLoaded'));
        return cachedData;
    })();

    return _fetchPromise;
}
