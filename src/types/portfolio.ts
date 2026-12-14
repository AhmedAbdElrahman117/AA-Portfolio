export interface SocialLinks {
    linkedin: string;
    github: string;
    facebook: string;
    email: string;
    whatsapp: string;
    instagram: string;
    upwork: string;
}

export interface AboutProfile {
    fullName: string;
    title: string;
    profileImage: string;
    image: string;
    paragraphs: string[];
    description: string;
    typewriterTexts: string[];
}

export interface CvSettings {
    path: string;
    filename: string;
}

export interface ContactInfo {
    address: string;
    phone: string;
    email: string;
}

export interface TechSkill {
    id?: string;
    name: string;
    image: string;
    sort_order?: number;
}

export interface SoftSkill {
    id?: string;
    name: string;
    percentage: number;
    color: string;
    sort_order?: number;
}

export interface LangSkill {
    id?: string;
    name: string;
    level: string;
    percentage: number;
    color: string;
    sort_order?: number;
}

export interface ServiceItem {
    id?: string;
    title: string;
    description: string;
    icon: string;
    sort_order?: number;
}

export interface ProjectScreenshotObject {
    image?: string;
    url?: string;
}

export interface ProjectItem {
    id: string;
    title: string;
    description: string;
    details: string;
    image: string;
    technologies: string[];
    tags: string[];
    packages: string[];
    features: string[];
    screenshots: Array<string | ProjectScreenshotObject>;
    github: string;
    store: string;
    sort_order?: number;
}

export interface CertificateItem {
    id?: string;
    title: string;
    image: string;
    url?: string;
    link?: string;
    sort_order?: number;
}

export interface PortfolioData {
    social: SocialLinks;
    about: AboutProfile;
    cv: CvSettings;
    contact: ContactInfo;
    techSkills: TechSkill[];
    softSkills: SoftSkill[];
    langSkills: LangSkill[];
    services: ServiceItem[];
    projects: ProjectItem[];
    certificates: CertificateItem[];
}
