'use client';

const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
const ALLOWED_DOC_TYPES = new Set(['application/pdf']);
const ALLOWED_FOLDERS = new Set(['portfolio']);
const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_DOC_BYTES = 10 * 1024 * 1024; // 10 MB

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
        upload: '/api/media/upload',
        delete: '/api/media/delete',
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

    async optimizeImage(file) {
        if (!file.type.startsWith('image/') || file.type === 'image/gif' || file.type === 'image/webp') {
            return { blob: file, filename: file.name };
        }

        return new Promise((resolve) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                const img = new Image();
                img.onload = () => {
                    const MAX_WIDTH = 1920;
                    const MAX_HEIGHT = 1920;
                    let width = img.width;
                    let height = img.height;

                    if (width > height) {
                        if (width > MAX_WIDTH) {
                            height = Math.round((height * MAX_WIDTH) / width);
                            width = MAX_WIDTH;
                        }
                    } else if (height > MAX_HEIGHT) {
                        width = Math.round((width * MAX_HEIGHT) / height);
                        height = MAX_HEIGHT;
                    }

                    const canvas = document.createElement('canvas');
                    canvas.width = width;
                    canvas.height = height;

                    const ctx = canvas.getContext('2d');
                    ctx.drawImage(img, 0, 0, width, height);

                    canvas.toBlob((blob) => {
                        if (blob) {
                            const newFilename = file.name.replace(/\.[^/.]+$/, '') + '.webp';
                            resolve({ blob, filename: newFilename });
                        } else {
                            resolve({ blob: file, filename: file.name });
                        }
                    }, 'image/webp', 0.75);
                };
                img.onerror = () => resolve({ blob: file, filename: file.name });
                img.src = typeof e.target?.result === 'string' ? e.target.result : '';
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

        const { blob: optimizedBlob, filename: finalFilename } = await this.optimizeImage(blob);
        const base64 = await this.blobToBase64(optimizedBlob);

        // Same-origin Next.js Route Handler — httpOnly Supabase auth cookie sent automatically
        const response = await fetch(this.apiEndpoints.upload, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ file: base64, folder, filename: finalFilename }),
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
            const response = await fetch(this.apiEndpoints.delete, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ link: url }),
            });
            return response.ok;
        } catch {
            return false;
        }
    },

    openFilePicker(inputId: string, accept = 'image/*,.pdf'): Promise<File | null> {
        return new Promise<File | null>((resolve) => {
            const fileInput = document.createElement('input');
            fileInput.type = 'file';
            fileInput.accept = accept;
            fileInput.style.display = 'none';
            document.body.appendChild(fileInput);

            fileInput.addEventListener('change', (e) => {
                const target = e.target as HTMLInputElement | null;
                const file = target?.files?.[0] || null;
                if (file) {
                    this.pendingFiles.set(inputId, file);
                    resolve(file);
                } else {
                    resolve(null);
                }
                document.body.removeChild(fileInput);
            });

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

    openMultiFilePicker(baseInputId: string, accept = 'image/*'): Promise<Array<{ file: File; id: string }>> {
        return new Promise<Array<{ file: File; id: string }>>((resolve) => {
            const fileInput = document.createElement('input');
            fileInput.type = 'file';
            fileInput.accept = accept;
            fileInput.multiple = true;
            fileInput.style.display = 'none';
            document.body.appendChild(fileInput);

            fileInput.addEventListener('change', (e) => {
                const target = e.target as HTMLInputElement | null;
                const files = Array.from(target?.files || []);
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

        const url = await this.uploadBlobToCloudinary(file, folder);
        this.pendingFiles.delete(inputId);
        return url;
    },
};
