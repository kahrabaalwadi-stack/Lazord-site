import supabase from './db-client.js';
import { verifyAdminRole } from './_admin-guard.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    // Public Customer Order Creation
    if (req.method === 'POST') {
      const {
        customer_name,
        customer_phone,
        customer_notes,
        items,
        prices_shown_at_order,
        currency,
      } = req.body;

      if (!customer_name || String(customer_name).trim().length < 2) {
        return res.status(400).json({ error: 'يرجى إدخال الاسم الكامل بشكل صحيح' });
      }
      if (!customer_phone || String(customer_phone).trim().length < 7) {
        return res.status(400).json({ error: 'يرجى إدخال رقم هاتف صحيح للتواصل' });
      }
      if (!Array.isArray(items) || items.length === 0) {
        return res.status(400).json({ error: 'سلة المشتريات فارغة' });
      }

      let totalWeight = 0;
      let totalPrice = 0;
      let hasAllPrices = Boolean(prices_shown_at_order);

      const sanitizedItems = items.map((item) => {
        const qty = Math.max(1, Number(item.quantity) || 1);
        const weight = Number(item.weight_grams) || 0;
        totalWeight += weight * qty;

        const hasPrice =
          Boolean(prices_shown_at_order) &&
          Boolean(item.show_price) &&
          item.price !== null &&
          item.price !== undefined &&
          Number(item.price) > 0;

        if (hasPrice) {
          totalPrice += Number(item.price) * qty;
        } else {
          hasAllPrices = false;
        }

        return {
          product_id: item.product_id,
          name: item.name,
          sku: item.sku || '',
          karat: item.karat || '',
          weight_grams: weight,
          price: hasPrice ? Number(item.price) : null,
          show_price: hasPrice,
          quantity: qty,
          image: item.image || '',
        };
      });

      const orderNumber = `GLD-${Date.now().toString().slice(-6)}`;

      const { data, error } = await supabase
        .from('orders')
        .insert({
          order_number: orderNumber,
          customer_name: String(customer_name).trim(),
          customer_phone: String(customer_phone).trim(),
          customer_notes: customer_notes ? String(customer_notes).trim() : '',
          items: sanitizedItems,
          total_weight_grams: Number(totalWeight.toFixed(2)),
          total_price:
            hasAllPrices && totalPrice > 0
              ? Number(totalPrice.toFixed(2))
              : totalPrice > 0
              ? Number(totalPrice.toFixed(2))
              : null,
          prices_shown_at_order: Boolean(prices_shown_at_order),
          currency: currency || 'ر.س',
          status: 'pending',
          admin_notes: '',
          created_at: new Date().toISOString(),
        })
        .select('*')
        .single();

      if (error) throw error;
      return res.status(201).json(data);
    }

    // Admin Protected Endpoints: GET, PUT, DELETE
    const guard = await verifyAdminRole(req);
    if (!guard.ok) return res.status(guard.status).json({ error: guard.error });

    if (req.method === 'GET') {
      const { data, error } = await supabase
        .from('orders')
        .select('*')
        .order('id', { ascending: false });

      if (error) throw error;
      return res.status(200).json(data || []);
    }

    if (req.method === 'PUT') {
      const { id, status, admin_notes, customer_name, customer_phone, customer_notes } = req.body;
      if (!id) return res.status(400).json({ error: 'معرف الطلب مطلوب' });

      const updates = {};
      if (status !== undefined) updates.status = status;
      if (admin_notes !== undefined) updates.admin_notes = admin_notes;
      if (customer_name !== undefined) updates.customer_name = String(customer_name).trim();
      if (customer_phone !== undefined) updates.customer_phone = String(customer_phone).trim();
      if (customer_notes !== undefined) updates.customer_notes = customer_notes;

      const { data, error } = await supabase
        .from('orders')
        .update(updates)
        .eq('id', id)
        .select('*')
        .single();

      if (error) throw error;
      return res.status(200).json(data);
    }

    if (req.method === 'DELETE') {
      const id = req.body?.id || req.query?.id;
      if (!id) return res.status(400).json({ error: 'معرف الطلب مطلوب' });

      const { error } = await supabase
        .from('orders')
        .delete()
        .eq('id', id);

      if (error) throw error;
      return res.status(200).json({ ok: true });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('Orders API error:', err);
    return res.status(500).json({ error: err.message || 'خطأ في الخادم' });
  }
}
