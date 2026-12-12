// src/lib/uploadService.js
import { initSupabase } from './supabase';

const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
const ALLOWED_DOC_TYPES = new Set(['application/pdf']);
const ALLOWED_FOLDERS = new Set(['portfolio']);
const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_DOC_BYTES = 10 * 1024 * 1024; // 10 MB

async function getAdminAuthHeader() {
    const supabase = await initSupabase();
    if (!supabase) throw new Error('Authentication client unavailable.');
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.access_token) {
        throw new Error('You must be signed in as an administrator to manage media.');
    }
    return { Authorization: `Bearer ${session.access_token}` };
}

async function validateFileForUpload(file) {
    if (!file || typeof file.type !== 'string') {
        throw new Error('Invalid file selected.');
    }

    const isImage = ALLOWED_IMAGE_TYPES.has(file.type);
    const isPdf = ALLOWED_DOC_TYPES.has(file.type);

    if (!isImage && !isPdf) {
        throw new Error('Unsupported file type. Only JPEG, PNG, WebP, GIF, and PDF files are allowed.');
    }

    const maxBytes = isPdf ? MAX_DOC_BYTES : MAX_IMAGE_BYTES;
    if (file.size > maxBytes) {
        throw new Error(`File exceeds the ${isPdf ? '10 MB' : '5 MB'} security limit.`);
    }

    // Verify PDF magic bytes (%PDF-) so renamed executables/HTML cannot bypass accept filters
    if (isPdf && typeof file.slice === 'function') {
        const headerBytes = new Uint8Array(await file.slice(0, 5).arrayBuffer());
        const header = String.fromCharCode(...headerBytes);
        if (header !== '%PDF-') {
            throw new Error('Invalid PDF file header.');
        }
    }
}

export const UploadService = {
    apiEndpoints: {
        upload: 'https://cloudinary-uploader.ahmedaboelnaga713.workers.dev/upload',
        delete: 'https://cloudinary-uploader.ahmedaboelnaga713.workers.dev/delete'
    },
    pendingFiles: new Map(),

    async blobToBase64(blob) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(reader.result);
            reader.onerror = reject;
            reader.readAsDataURL(blob);
        });
    },

    /**
     * Optimizes an image file locally in the browser by compressing it to WebP.
     * Non-image files or GIFs are passed through untouched.
     */
    async optimizeImage(file) {
        if (!file.type.startsWith('image/') || file.type === 'image/gif' || file.type === 'image/webp') {
            return { blob: file, filename: file.name };
        }

        return new Promise((resolve) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                const img = new Image();
                img.onload = () => {
                    // Maximum reasonable dimensions for web portfolio
                    const MAX_WIDTH = 1920;
                    const MAX_HEIGHT = 1920;
                    let width = img.width;
                    let height = img.height;

                    if (width > height) {
                        if (width > MAX_WIDTH) {
                            height = Math.round((height * MAX_WIDTH) / width);
                            width = MAX_WIDTH;
                        }
                    } else {
                        if (height > MAX_HEIGHT) {
                            width = Math.round((width * MAX_HEIGHT) / height);
                            height = MAX_HEIGHT;
                        }
                    }

                    const canvas = document.createElement('canvas');
                    canvas.width = width;
                    canvas.height = height;

                    const ctx = canvas.getContext('2d');
                    ctx.drawImage(img, 0, 0, width, height);

                    // Compress to WebP at 75% quality
                    canvas.toBlob((blob) => {
                        if (blob) {
                            const newFilename = file.name.replace(/\.[^/.]+$/, "") + ".webp";
                            resolve({ blob: blob, filename: newFilename });
                        } else {
                            resolve({ blob: file, filename: file.name });
                        }
                    }, 'image/webp', 0.75);
                };
                img.onerror = () => resolve({ blob: file, filename: file.name });
                img.src = e.target.result;
            };
            reader.onerror = () => resolve({ blob: file, filename: file.name });
            reader.readAsDataURL(file);
        });
    },

    async uploadBlobToCloudinary(blob, folder = 'portfolio') {
        if (!ALLOWED_FOLDERS.has(folder)) {
            throw new Error('Invalid upload destination folder.');
        }
        await validateFileForUpload(blob);

        // Optimize the image before converting to base64
        const { blob: optimizedBlob, filename: finalFilename } = await this.optimizeImage(blob);

        const base64 = await this.blobToBase64(optimizedBlob);
        const authHeader = await getAdminAuthHeader();
        const response = await fetch(this.apiEndpoints.upload, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                ...authHeader,
            },
            body: JSON.stringify({ file: base64, folder, filename: finalFilename })
        });
        if (!response.ok) {
            const errJson = await response.json().catch(() => null);
            throw new Error(errJson?.error || `Upload failed (HTTP ${response.status}).`);
        }
        const data = await response.json();
        if (!data.secure_url || !String(data.secure_url).startsWith('https://res.cloudinary.com/')) {
            throw new Error('Upload failed: Invalid asset URL returned.');
        }
        return data.secure_url;
    },

    async deleteFromCloudinary(url) {
        if (!url || typeof url !== 'string' || !url.startsWith('https://res.cloudinary.com/')) return false;
        try {
            const authHeader = await getAdminAuthHeader();
            const response = await fetch(this.apiEndpoints.delete, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    ...authHeader,
                },
                body: JSON.stringify({ link: url })
            });
            return response.ok;
        } catch {
            return false;
        }
    },

    openFilePicker(inputId, accept = 'image/*,.pdf') {
        return new Promise((resolve) => {
            const fileInput = document.createElement('input');
            fileInput.type = 'file';
            fileInput.accept = accept;
            fileInput.style.display = 'none';
            document.body.appendChild(fileInput);

            fileInput.addEventListener('change', (e) => {
                const file = e.target.files[0];
                if (file) {
                    this.pendingFiles.set(inputId, file);
                    resolve(file);
                } else {
                    resolve(null);
                }
                document.body.removeChild(fileInput);
            });

            // Handle cancellation (not perfectly reliable across all browsers, but better than nothing)
            window.addEventListener('focus', () => {
                setTimeout(() => {
                    if (document.body.contains(fileInput)) {
                        document.body.removeChild(fileInput);
                        resolve(null);
                    }
                }, 1000);
            }, { once: true });

            fileInput.click();
        });
    },

    openMultiFilePicker(baseInputId, accept = 'image/*') {
        return new Promise((resolve) => {
            const fileInput = document.createElement('input');
            fileInput.type = 'file';
            fileInput.accept = accept;
            fileInput.multiple = true;
            fileInput.style.display = 'none';
            document.body.appendChild(fileInput);

            fileInput.addEventListener('change', (e) => {
                const files = Array.from(e.target.files || []);
                if (files.length > 0) {
                    const results = files.map((file, i) => {
                        const uniqueId = `${baseInputId}_${Date.now()}_${i}`;
                        this.pendingFiles.set(uniqueId, file);
                        return { file, id: uniqueId };
                    });
                    resolve(results);
                } else {
                    resolve([]);
                }
                document.body.removeChild(fileInput);
            });

            window.addEventListener('focus', () => {
                setTimeout(() => {
                    if (document.body.contains(fileInput)) {
                        document.body.removeChild(fileInput);
                        resolve([]);
                    }
                }, 1000);
            }, { once: true });

            fileInput.click();
        });
    },

    getPendingFile(inputId) {
        return this.pendingFiles.get(inputId);
    },

    clearPendingFile(inputId) {
        this.pendingFiles.delete(inputId);
    },

    async uploadPendingFile(inputId, folder = 'portfolio') {
        const file = this.pendingFiles.get(inputId);
        if (!file) return null;

        try {
            const url = await this.uploadBlobToCloudinary(file, folder);
            this.pendingFiles.delete(inputId);
            return url;
        } catch (error) {
            throw error;
        }
    }
};
