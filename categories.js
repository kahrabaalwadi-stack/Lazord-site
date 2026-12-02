import supabase from './db-client.js';
import { verifyAdminRole } from './_admin-guard.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    if (req.method === 'GET') {
      const { data, error } = await supabase
        .from('categories')
        .select('*')
        .order('sort_order', { ascending: true })
        .order('id', { ascending: true });
      if (error) throw error;
      return res.status(200).json(data || []);
    }

    const guard = await verifyAdminRole(req);
    if (!guard.ok) return res.status(guard.status).json({ error: guard.error });

    if (req.method === 'POST') {
      const { name, slug, description, image_url, sort_order, is_active } = req.body;
      if (!name || !String(name).trim()) {
        return res.status(400).json({ error: 'اسم التصنيف مطلوب' });
      }
      const cleanSlug =
        (slug && String(slug).trim()) ||
        `cat-${Date.now().toString(36)}`;

      const { data, error } = await supabase
        .from('categories')
        .insert({
          name: String(name).trim(),
          slug: cleanSlug,
          description: description || '',
          image_url: image_url || '/images/cat-rings.jpg',
          sort_order: Number(sort_order) || 0,
          is_active: is_active !== undefined ? Boolean(is_active) : true,
          created_at: new Date().toISOString(),
        })
        .select('*')
        .single();

      if (error) throw error;
      return res.status(201).json(data);
    }

    if (req.method === 'PUT') {
      const { id, name, slug, description, image_url, sort_order, is_active } = req.body;
      if (!id) return res.status(400).json({ error: 'معرف التصنيف مطلوب' });

      const updates = {};
      if (name !== undefined) updates.name = String(name).trim();
      if (slug !== undefined) updates.slug = String(slug).trim();
      if (description !== undefined) updates.description = description;
      if (image_url !== undefined) updates.image_url = image_url;
      if (sort_order !== undefined) updates.sort_order = Number(sort_order) || 0;
      if (is_active !== undefined) updates.is_active = Boolean(is_active);

      const { data, error } = await supabase
        .from('categories')
        .update(updates)
        .eq('id', id)
        .select('*')
        .single();

      if (error) throw error;
      return res.status(200).json(data);
    }

    if (req.method === 'DELETE') {
      const id = req.body?.id || req.query?.id;
      if (!id) return res.status(400).json({ error: 'معرف التصنيف مطلوب' });

      const { error } = await supabase
        .from('categories')
        .delete()
        .eq('id', id);

      if (error) throw error;
      return res.status(200).json({ ok: true });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('Categories API error:', err);
    return res.status(500).json({ error: err.message || 'خطأ في الخادم' });
  }
}
