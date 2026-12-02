import supabase from './db-client.js';
import { verifyAdminRole } from './_admin-guard.js';

const DEFAULT_SETTINGS = {
  store_name: 'دار الذهب الملكي للمجوهرات',
  store_tagline: 'صياغة استثنائية وبريق يخلّد أجمل لحظاتك',
  logo_url: '',
  hero_badge: 'تشكيلة القصر الملكي • ذهب خالص مضمون العيار',
  hero_title: 'حيث يلتقي نقاء الذهب الخالص بفخامة التصميم العربي الأصيل',
  hero_subtitle:
    'نقدّم لكِ نخبة مختارة من الخواتم والعقود والسلاسل والأساور المصاغة بأعلى معايير الدقة، مع توثيق رسمي للوزن بالجرام والعيار مع كل قطعة.',
  hero_image_url: '/images/hero-jewelry.jpg',
  hero_cta_text: 'استكشفي التشكيلة الفاخرة',
  show_prices: true,
  currency: 'ر.س',
  price_placeholder: 'السعر عند الطلب',
  phone_primary: '+966 50 842 9910',
  phone_secondary: '+966 11 488 2200',
  whatsapp_number: '966508429910',
  address: 'طريق الملك فهد، حي العليا، الرياض — المملكة العربية السعودية',
  working_hours: 'يومياً من ٤:٠٠ عصراً حتى ١١:٣٠ مساءً',
  about_title: 'إرث من الثقة والفخامة في عالم الذهب والمجوهرات',
  about_text:
    'في دار الذهب الملكي نؤمن بأن كل قطعة مجوهرات تحمل قصة فريدة. ننتقي أنقى سبائك الذهب عيار ٢١ و١٨ وأجود الأحجار الكريمة لنصوغ تحفاً فنية تجمع بين الأصالة الشرقية والرقي المعاصر، مع ضمان كامل للوزن والعيار وشحن مؤمّن لباب منزلك.',
  announcement_text: 'شهادة ضمان رسمية للوزن والعيار مع كل قطعة • توصيل خاص ومؤمّن لكافة المناطق',
  footer_note: 'جميع الحقوق محفوظة © ٢٠٢٦ دار الذهب الملكي للمجوهرات الفاخرة',
};

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, PUT, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    if (req.method === 'GET') {
      const { data, error } = await supabase
        .from('store_settings')
        .select('*')
        .order('id', { ascending: true })
        .limit(1);

      if (error) throw error;
      if (!data || data.length === 0) {
        return res.status(200).json({ id: 1, ...DEFAULT_SETTINGS });
      }
      return res.status(200).json(data[0]);
    }

    if (req.method === 'PUT') {
      const guard = await verifyAdminRole(req);
      if (!guard.ok) return res.status(guard.status).json({ error: guard.error });

      const payload = {
        store_name: req.body.store_name ?? DEFAULT_SETTINGS.store_name,
        store_tagline: req.body.store_tagline ?? '',
        logo_url: req.body.logo_url ?? '',
        hero_badge: req.body.hero_badge ?? '',
        hero_title: req.body.hero_title ?? '',
        hero_subtitle: req.body.hero_subtitle ?? '',
        hero_image_url: req.body.hero_image_url ?? '',
        hero_cta_text: req.body.hero_cta_text ?? 'تصفح المجوهرات',
        show_prices: Boolean(req.body.show_prices),
        currency: req.body.currency || 'ر.س',
        price_placeholder: req.body.price_placeholder || 'السعر عند الطلب',
        phone_primary: req.body.phone_primary ?? '',
        phone_secondary: req.body.phone_secondary ?? '',
        whatsapp_number: req.body.whatsapp_number ?? '',
        address: req.body.address ?? '',
        working_hours: req.body.working_hours ?? '',
        about_title: req.body.about_title ?? '',
        about_text: req.body.about_text ?? '',
        announcement_text: req.body.announcement_text ?? '',
        footer_note: req.body.footer_note ?? '',
        updated_at: new Date().toISOString(),
      };

      const { data: existing } = await supabase
        .from('store_settings')
        .select('id')
        .order('id', { ascending: true })
        .limit(1);

      if (existing && existing.length > 0) {
        const { data, error } = await supabase
          .from('store_settings')
          .update(payload)
          .eq('id', existing[0].id)
          .select('*')
          .single();
        if (error) throw error;
        return res.status(200).json(data);
      } else {
        const { data, error } = await supabase
          .from('store_settings')
          .insert(payload)
          .select('*')
          .single();
        if (error) throw error;
        return res.status(200).json(data);
      }
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('Settings API error:', err);
    return res.status(500).json({ error: err.message || 'خطأ في الخادم' });
  }
}
