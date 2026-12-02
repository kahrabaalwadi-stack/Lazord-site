import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ShoppingBag, Menu, X, Phone, ShieldCheck, Sparkles } from 'lucide-react';
import { useStore } from '../contexts/StoreContext';
import BrandLogo from './BrandLogo';

export default function Navbar() {
  const { settings, categories, cartCount, setIsCartOpen, setActiveCategorySlug } = useStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const activeCategories = categories.filter((c) => c.is_active);

  const handleCategoryJump = (slug: string) => {
    setActiveCategorySlug(slug);
    setMobileMenuOpen(false);
    const el = document.getElementById('catalog-section');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <header className="sticky top-0 z-40 w-full">
      {/* Luxury Gold Announcement Bar */}
      {settings.announcement_text && (
        <div className="bg-gradient-to-l from-[#17130A] via-[#241D0E] to-[#17130A] border-b border-[#D4AF37]/30 text-[#F3E5AB] text-xs py-2 px-4">
          <div className="max-w-7xl mx-auto flex items-center justify-center gap-2 text-center">
            <Sparkles className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
            <p className="font-medium tracking-wide">{settings.announcement_text}</p>
          </div>
        </div>
      )}

      {/* Main Navigation */}
      <div className="bg-[#0A0A0C]/95 backdrop-blur-md border-b border-[#D4AF37]/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-4">
          {/* Right (RTL Start): Mobile Menu Trigger + Brand Identity */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 rounded-lg border border-[#D4AF37]/30 text-[#FAF7F0] hover:border-[#D4AF37] transition"
              aria-label="القائمة"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            <a
              href="#top"
              onClick={() => setActiveCategorySlug('all')}
              className="focus:outline-none"
            >
              <BrandLogo settings={settings} />
            </a>
          </div>

          {/* Center: Desktop Navigation Links */}
          <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-[#E5DEC9]">
            <a
              href="#top"
              onClick={() => setActiveCategorySlug('all')}
              className="hover:text-[#D4AF37] transition"
            >
              الرئيسية
            </a>
            <a href="#bestsellers-section" className="hover:text-[#D4AF37] transition">
              الأكثر مبيعاً
            </a>
            {activeCategories.slice(0, 5).map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleCategoryJump(cat.slug)}
                className="hover:text-[#D4AF37] transition cursor-pointer"
              >
                {cat.name}
              </button>
            ))}
            <a href="#about-section" className="hover:text-[#D4AF37] transition">
              هويتنا وتواصل معنا
            </a>
          </nav>

          {/* Left (RTL End): Contact, Admin Link & Shopping Cart */}
          <div className="flex items-center gap-2.5 sm:gap-3">
            {settings.phone_primary && (
              <a
                href={`tel:${settings.phone_primary.replace(/\s+/g, '')}`}
                className="hidden md:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#D4AF37]/25 text-xs text-[#E5DEC9] hover:border-[#D4AF37] hover:text-[#D4AF37] transition"
              >
                <Phone className="w-3.5 h-3.5 text-[#D4AF37]" />
                <span dir="ltr">{settings.phone_primary}</span>
              </a>
            )}

            <Link
              to="/admin"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#FAF7F0]/15 bg-[#141418] text-xs text-[#C8BFA8] hover:border-[#D4AF37]/60 hover:text-[#FAF7F0] transition"
              title="لوحة تحكم الإدارة"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-[#D4AF37]" />
              <span className="hidden sm:inline">الإدارة</span>
            </Link>

            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              className="relative inline-flex items-center gap-2 px-3.5 sm:px-4 py-2.5 rounded-xl gold-gradient-bg text-[#0A0A0C] font-bold text-xs sm:text-sm shadow-[0_4px_20px_rgba(212,175,55,0.3)] hover:brightness-105 transition cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
              <span className="hidden sm:inline">سلة المشتريات</span>
              <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#0A0A0C] text-[#F3E5AB] text-xs flex items-center justify-center font-bold">
                {cartCount}
              </span>
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-[#101014] border-t border-[#D4AF37]/25 px-4 pt-3 pb-5 space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleCategoryJump('all')}
                className="text-right px-3 py-2.5 rounded-xl bg-[#18181F] text-sm text-[#FAF7F0] hover:text-[#D4AF37] border border-[#D4AF37]/20"
              >
                جميع المجوهرات
              </button>
              <a
                href="#bestsellers-section"
                onClick={() => setMobileMenuOpen(false)}
                className="text-right px-3 py-2.5 rounded-xl bg-[#18181F] text-sm text-[#FAF7F0] hover:text-[#D4AF37] border border-[#D4AF37]/20"
              >
                الأكثر مبيعاً
              </a>
              {activeCategories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleCategoryJump(cat.slug)}
                  className="text-right px-3 py-2.5 rounded-xl bg-[#18181F] text-sm text-[#E5DEC9] hover:text-[#D4AF37] border border-white/5"
                >
                  {cat.name}
                </button>
              ))}
            </div>

            <div className="pt-2 border-t border-white/10 flex items-center justify-between text-xs text-[#C8BFA8]">
              <a
                href="#about-section"
                onClick={() => setMobileMenuOpen(false)}
                className="hover:text-[#D4AF37]"
              >
                معلومات المتجر والتواصل
              </a>
              {settings.phone_primary && (
                <a
                  href={`tel:${settings.phone_primary.replace(/\s+/g, '')}`}
                  dir="ltr"
                  className="text-[#D4AF37] font-semibold"
                >
                  {settings.phone_primary}
                </a>
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
