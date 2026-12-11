// ⚠️ DELIBERATELY PLANTED DEFECT for Sprint 3 – check_env_leaks must flag this file.
// AKIAIOSFODNN7EXAMPLE is AWS's official documentation example key (not a real credential).
export const r2Config = {
  accessKeyId: 'AKIAIOSFODNN7EXAMPLE',
  secretAccessKey: 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY',
};

export const clientEnvName = 'VITE_CLOUDINARY_API_SECRET';
