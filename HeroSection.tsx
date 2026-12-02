import { motion } from 'framer-motion';
import { Award, Scale, Shield, ArrowLeft } from 'lucide-react';
import { useStore } from '../contexts/StoreContext';

export default function HeroSection() {
  const { settings } = useStore();

  return (
    <section id="top" className="relative overflow-hidden bg-[#0A0A0C] border-b border-[#D4AF37]/25">
      {/* Subtle Luxury Radial Ambient Glow */}
      <div
        className="pointer-events-none absolute -top-40 right-1/4 w-[520px] h-[520px] rounded-full opacity-20 blur-3xl"
        style={{
          background: 'radial-gradient(circle, rgba(212,175,55,0.45) 0%, rgba(10,10,12,0) 70%)',
        }}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Right Column (RTL): Store Identity & Editorial Headline */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="lg:col-span-7 space-y-6 text-right"
          >
            {settings.hero_badge && (
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#17140D] border border-[#D4AF37]/45 text-[#F3E5AB] text-xs sm:text-sm">
                <span className="w-2 h-2 rounded-full bg-[#D4AF37] animate-pulse" />
                <span>{settings.hero_badge}</span>
              </div>
            )}

            <h1 className="font-serif-ar text-3xl sm:text-5xl lg:text-[54px] font-bold leading-[1.25] text-[#FAF7F0]">
              {settings.hero_title}
            </h1>

            <p className="text-base sm:text-lg text-[#CFC7B4] leading-relaxed max-w-2xl">
              {settings.hero_subtitle}
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <a
                href="#catalog-section"
                className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-xl gold-gradient-bg text-[#0A0A0C] font-bold text-sm sm:text-base shadow-[0_8px_30px_rgba(212,175,55,0.32)] hover:brightness-105 transition"
              >
                <span>{settings.hero_cta_text || 'استكشفي التشكيلة'}</span>
                <ArrowLeft className="w-4 h-4" />
              </a>

              <a
                href="#bestsellers-section"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#FAF7F0]/5 border border-[#FAF7F0]/25 text-[#FAF7F0] hover:border-[#D4AF37] hover:text-[#F3E5AB] font-medium text-sm sm:text-base transition"
              >
                الأكثر مبيعاً هذا الموسم
              </a>
            </div>

            {/* Luxury Pillars */}
            <div className="pt-6 grid grid-cols-3 gap-3 sm:gap-6 border-t border-[#D4AF37]/20">
              <div className="flex items-start gap-2.5">
                <Scale className="w-5 h-5 text-[#D4AF37] shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs sm:text-sm font-bold text-[#FAF7F0]">وزن دقيق بالجرام</p>
                  <p className="text-[11px] sm:text-xs text-[#A39B8B]">موثق رسمياً لكل قطعة</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Award className="w-5 h-5 text-[#D4AF37] shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs sm:text-sm font-bold text-[#FAF7F0]">نقاء عيار مضمون</p>
                  <p className="text-[11px] sm:text-xs text-[#A39B8B]">ذهب أصلي بختم رسمي</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Shield className="w-5 h-5 text-[#D4AF37] shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs sm:text-sm font-bold text-[#FAF7F0]">طلب سريع وآمن</p>
                  <p className="text-[11px] sm:text-xs text-[#A39B8B]">تأكيد فوري من الإدارة</p>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Left Column (RTL): Framed Luxury Hero Showcase */}
          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.7, delay: 0.1 }}
            className="lg:col-span-5"
          >
            <div className="relative mx-auto max-w-md lg:max-w-none">
              {/* Outer Gold Filigree Frame */}
              <div className="absolute -inset-2.5 rounded-3xl border border-[#D4AF37]/35 pointer-events-none" />
              <div className="relative rounded-2xl overflow-hidden bg-[#141418] border border-[#D4AF37]/50 aspect-[4/5] shadow-2xl">
                <img
                  src={settings.hero_image_url || '/images/hero-jewelry.jpg'}
                  alt={settings.store_name}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0C] via-transparent to-transparent opacity-80" />

                {/* Ivory & Gold Floating Signature Card */}
                <div className="absolute bottom-4 right-4 left-4 rounded-xl bg-[#FAF7F0]/95 text-[#0A0A0C] p-4 border border-[#D4AF37] shadow-lg backdrop-blur-sm">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-bold text-[#9A7418] tracking-wide">
                        هوية الدار الملكية
                      </p>
                      <p className="font-serif-ar text-lg font-bold text-[#0A0A0C]">
                        {settings.store_name}
                      </p>
                    </div>
                    <span className="px-3 py-1 rounded-full bg-[#0A0A0C] text-[#F3E5AB] text-xs font-num font-semibold">
                      21K • 18K
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
