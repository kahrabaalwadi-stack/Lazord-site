import supabase from './db-client.js';
import { verifyAdminRole } from './_admin-guard.js';

function normalizePrice(val) {
  if (val === null || val === undefined || val === '') return null;
  const num = Number(val);
  if (Number.isNaN(num) || num < 0) return null;
  return num;
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    if (req.method === 'GET') {
      const { data, error } = await supabase
        .from('products')
        .select('*, categories(id, name, slug)')
        .order('id', { ascending: false });

      if (error) throw error;
      return res.status(200).json(data || []);
    }

    const guard = await verifyAdminRole(req);
    if (!guard.ok) return res.status(guard.status).json({ error: guard.error });

    if (req.method === 'POST') {
      const {
        name,
        description,
        category_id,
        weight_grams,
        karat,
        price,
        show_product_price,
        images,
        is_best_seller,
        in_stock,
        sku,
      } = req.body;

      if (!name || !String(name).trim()) {
        return res.status(400).json({ error: 'اسم القطعة مطلوب' });
      }
      const parsedWeight = Number(weight_grams);
      if (Number.isNaN(parsedWeight) || parsedWeight <= 0) {
        return res.status(400).json({ error: 'يرجى إدخال وزن صحيح بالجرام' });
      }

      const cleanImages = Array.isArray(images)
        ? images.filter((u) => typeof u === 'string' && u.trim().length > 0)
        : [];

      const { data, error } = await supabase
        .from('products')
        .insert({
          name: String(name).trim(),
          description: description || '',
          category_id: category_id ? Number(category_id) : null,
          weight_grams: parsedWeight,
          karat: karat || 'عيار ٢١',
          price: normalizePrice(price),
          show_product_price: show_product_price !== undefined ? Boolean(show_product_price) : true,
          images: cleanImages.length > 0 ? cleanImages : ['/images/ring-royal-1.jpg'],
          is_best_seller: Boolean(is_best_seller),
          in_stock: in_stock !== undefined ? Boolean(in_stock) : true,
          sku: sku || `GLD-${Math.floor(1000 + Math.random() * 9000)}`,
          created_at: new Date().toISOString(),
        })
        .select('*, categories(id, name, slug)')
        .single();

      if (error) throw error;
      return res.status(201).json(data);
    }

    if (req.method === 'PUT') {
      const { id, ...rest } = req.body;
      if (!id) return res.status(400).json({ error: 'معرف المنتج مطلوب' });

      const updates = {};
      if (rest.name !== undefined) updates.name = String(rest.name).trim();
      if (rest.description !== undefined) updates.description = rest.description;
      if (rest.category_id !== undefined) {
        updates.category_id = rest.category_id ? Number(rest.category_id) : null;
      }
      if (rest.weight_grams !== undefined) {
        const w = Number(rest.weight_grams);
        if (!Number.isNaN(w) && w > 0) updates.weight_grams = w;
      }
      if (rest.karat !== undefined) updates.karat = rest.karat;
      if (rest.price !== undefined) updates.price = normalizePrice(rest.price);
      if (rest.show_product_price !== undefined) {
        updates.show_product_price = Boolean(rest.show_product_price);
      }
      if (rest.images !== undefined && Array.isArray(rest.images)) {
        const filtered = rest.images.filter((u) => typeof u === 'string' && u.trim().length > 0);
        updates.images = filtered;
      }
      if (rest.is_best_seller !== undefined) updates.is_best_seller = Boolean(rest.is_best_seller);
      if (rest.in_stock !== undefined) updates.in_stock = Boolean(rest.in_stock);
      if (rest.sku !== undefined) updates.sku = rest.sku;

      const { data, error } = await supabase
        .from('products')
        .update(updates)
        .eq('id', id)
        .select('*, categories(id, name, slug)')
        .single();

      if (error) throw error;
      return res.status(200).json(data);
    }

    if (req.method === 'DELETE') {
      const id = req.body?.id || req.query?.id;
      if (!id) return res.status(400).json({ error: 'معرف المنتج مطلوب' });

      const { error } = await supabase
        .from('products')
        .delete()
        .eq('id', id);

      if (error) throw error;
      return res.status(200).json({ ok: true });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('Products API error:', err);
    return res.status(500).json({ error: err.message || 'خطأ في الخادم' });
  }
}
