# Cloudinary Student Photo Setup Guide

ONE DAY INTRACODATHON 2k26 uses Cloudinary for student registration photographs.

## Configuration Parameters
In `.env.local`:
```bash
NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=onjsvmxe
NEXT_PUBLIC_CLOUDINARY_API_KEY=163215499584585
NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET=codathan_uploads
```

## Creating an Unsigned Upload Preset in Cloudinary
1. Sign in to your [Cloudinary Management Console](https://cloudinary.com/console).
2. Navigate to **Settings (Gear Icon) > Upload > Upload presets**.
3. Click **Add upload preset**.
4. Set:
   - **Preset name**: `codathan_uploads`
   - **Signing mode**: `Unsigned`
   - **Folder**: `codathan2k27/students`
   - **Allowed formats**: `jpg, png, webp`
   - **Max file size**: `2MB`
5. Save changes.

## Automatic Resilient Fallback
If Cloudinary network or preset is unreachable during registration, the application automatically preserves student photographs via high-fidelity local Base64 encoding. Registrations will never fail or drop student photos due to third-party image host downtime.
