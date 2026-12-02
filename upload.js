import supabase from './db-client.js';
import { verifyAdminRole } from './_admin-guard.js';

export const config = {
  api: {
    bodyParser: {
      sizeLimit: '8mb',
    },
  },
};

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const guard = await verifyAdminRole(req);
    if (!guard.ok) return res.status(guard.status).json({ error: guard.error });

    const { fileName, fileBase64, contentType, folder } = req.body;
    if (!fileBase64) {
      return res.status(400).json({ error: 'بيانات الصورة مطلوبة' });
    }

    const extMatch = String(fileName || 'image.jpg').match(/\.([a-zA-Z0-9]+)$/);
    const ext = extMatch ? extMatch[1].toLowerCase() : 'jpg';
    const safeFolder = folder ? String(folder).replace(/[^a-zA-Z0-9_-]/g, '') : 'uploads';
    const storagePath = `${safeFolder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

    const buffer = Buffer.from(fileBase64, 'base64');
    const { error: uploadError } = await supabase.storage
      .from('jewelry-media')
      .upload(storagePath, buffer, {
        contentType: contentType || 'image/jpeg',
        upsert: true,
      });

    if (uploadError) throw uploadError;

    const { data: urlData } = supabase.storage
      .from('jewelry-media')
      .getPublicUrl(storagePath);

    return res.status(200).json({ url: urlData.publicUrl, path: storagePath });
  } catch (err) {
    console.error('Upload API error:', err);
    return res.status(500).json({ error: err.message || 'تعذر رفع الصورة' });
  }
}
