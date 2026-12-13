
"use client";

import { useEffect, useRef, useState } from "react";
import IntroAnimation from "@/components/IntroAnimation";
import BrandLogo from "@/components/BrandLogo";
import BrandWordmark from "@/components/BrandWordmark";
import FashionEntryCard from "@/components/FashionEntryCard";

type Language = "EN" | "বাংলা" | "हिन्दी" | "ES" | "FR" | "AR" | "中文";

type Product = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  shortDescription: string | null;
  type: string;
  isFeatured: boolean;
  displayOrder: number;
  priority: number;
  category: { id: string; name: string; slug: string } | null;
  subcategory: { id: string; name: string; slug: string } | null;
  logo: {
    id: string;
    name: string;
    fileUrl: string;
    mimeType: string | null;
    mediaType: string;
    altText: string | null;
  } | null;
  downloadConfig: {
    mode: "APK" | "PLAY_STORE" | "COMING_SOON";
    apkUrl: string | null;
    playStoreUrl: string | null;
    comingSoonMessage: string | null;
    isEnabled: boolean;
  } | null;
};

const languages: { code: Language; label: string }[] = [
  { code: "EN", label: "English" },
  { code: "বাংলা", label: "বাংলা" },
  { code: "हिन्दी", label: "हिन्दी" },
  { code: "ES", label: "Español" },
  { code: "FR", label: "Français" },
  { code: "AR", label: "العربية" },
  { code: "中文", label: "中文" },
];

const translations: Record<Language, Record<string, string>> = {
  EN: {
    tagline: "Innovating Beyond Dimensions.",
    intro: "Independent technology. Connected possibilities.",
    description: "Discover digital products, applications, and emerging technology experiences — brought together in one connected ecosystem.",
    explore: "Explore Products",
    vision: "Discover Our Vision",
    products: "Products & Apps",
    updates: "What's New",
    about: "About Us",
    help: "Help Center",
    contact: "Contact & Support",
    privacy: "Privacy Policy",
    terms: "Terms & Conditions",
    cookie: "Cookie Policy",
    security: "Security & Privacy",
    available: "Available",
    development: "In Development",
    planned: "Planned",
    play: "Play Now",
    coming: "Coming Soon",
    view: "View Product",
    aboutTitle: "One Vision. Multiple Dimensions.",
    aboutText: "DIMENSION NEXUS is an independent technology initiative focused on creating useful digital products, applications, and thoughtful technology experiences.",
    updatesText: "Product announcements, release notes, and important platform updates will appear here.",
    footer: "Innovating Beyond Dimensions.",
    menu: "Explore DIMENSION NEXUS",
    close: "Close menu",
    loading: "Loading products...",
    empty: "No products are published yet.",
    emptyDescription: "New products will appear here when they are published.",
    learnMore: "See More",
  },
  "বাংলা": {
    tagline: "Innovating Beyond Dimensions.",
    intro: "স্বাধীন প্রযুক্তি। সংযুক্ত সম্ভাবনা।",
    description: "ডিজিটাল প্রোডাক্ট, অ্যাপ্লিকেশন এবং নতুন প্রযুক্তির অভিজ্ঞতা—সবকিছু একটি সংযুক্ত ইকোসিস্টেমে।",
    explore: "প্রোডাক্ট দেখুন",
    vision: "আমাদের লক্ষ্য জানুন",
    products: "প্রোডাক্ট ও অ্যাপ",
    updates: "নতুন আপডেট",
    about: "আমাদের সম্পর্কে",
    help: "সহায়তা কেন্দ্র",
    contact: "যোগাযোগ ও সহায়তা",
    privacy: "গোপনীয়তা নীতি",
    terms: "শর্তাবলি",
    cookie: "কুকি নীতি",
    security: "নিরাপত্তা ও গোপনীয়তা",
    available: "উপলভ্য",
    development: "তৈরি হচ্ছে",
    planned: "পরিকল্পিত",
    play: "এখনই ব্যবহার করুন",
    coming: "শীঘ্রই আসছে",
    view: "প্রোডাক্ট দেখুন",
    aboutTitle: "একটি লক্ষ্য। অসংখ্য সম্ভাবনা।",
    aboutText: "DIMENSION NEXUS একটি স্বাধীন প্রযুক্তি উদ্যোগ। আমাদের লক্ষ্য উপকারী ডিজিটাল প্রোডাক্ট, অ্যাপ্লিকেশন ও অর্থবহ প্রযুক্তির অভিজ্ঞতা তৈরি করা।",
    updatesText: "নতুন প্রোডাক্ট, রিলিজ নোট এবং গুরুত্বপূর্ণ আপডেট এখানে প্রকাশ করা হবে।",
    footer: "Innovating Beyond Dimensions.",
    menu: "DIMENSION NEXUS ঘুরে দেখুন",
    close: "মেনু বন্ধ করুন",
    loading: "প্রোডাক্ট লোড হচ্ছে...",
    empty: "এখনও কোনো প্রোডাক্ট প্রকাশ করা হয়নি।",
    emptyDescription: "Admin Panel থেকে নতুন প্রোডাক্ট প্রকাশ করলে এখানে দেখা যাবে।",
    learnMore: "বিস্তারিত দেখুন",
  },
  "हिन्दी": {
    tagline: "आयामों से आगे नवाचार।",
    intro: "स्वतंत्र तकनीक। जुड़ी हुई संभावनाएँ।",
    description: "डिजिटल उत्पादों, एप्लिकेशन और नई तकनीकी अनुभवों को एक ही इकोसिस्टम में खोजें।",
    explore: "उत्पाद देखें",
    vision: "हमारा दृष्टिकोण",
    products: "उत्पाद और ऐप्स",
    updates: "नया क्या है",
    about: "हमारे बारे में",
    help: "सहायता केंद्र",
    contact: "संपर्क और सहायता",
    privacy: "गोपनीयता नीति",
    terms: "नियम और शर्तें",
    cookie: "कुकी नीति",
    security: "सुरक्षा और गोपनीयता",
    available: "उपलब्ध",
    development: "विकास में",
    planned: "योजनाबद्ध",
    play: "अभी उपयोग करें",
    coming: "जल्द आ रहा है",
    view: "उत्पाद देखें",
    aboutTitle: "एक दृष्टि। अनेक संभावनाएँ।",
    aboutText: "DIMENSION NEXUS एक स्वतंत्र तकनीकी पहल है, जिसका उद्देश्य उपयोगी डिजिटल उत्पाद और तकनीकी अनुभव बनाना है।",
    updatesText: "नई घोषणाएँ और अपडेट यहाँ प्रकाशित किए जाएँगे।",
    footer: "आयामों से आगे नवाचार।",
    menu: "DIMENSION NEXUS देखें",
    close: "मेनु बंद करें",
    loading: "उत्पाद लोड हो रहे हैं...",
    empty: "अभी तक कोई उत्पाद प्रकाशित नहीं हुआ है।",
    emptyDescription: "प्रकाशित उत्पाद यहाँ दिखाई देंगे।",
    learnMore: "और देखें",
  },
  ES: {
    tagline: "Innovando más allá de las dimensiones.",
    intro: "Tecnología independiente. Posibilidades conectadas.",
    description: "Descubre productos digitales, aplicaciones y nuevas experiencias tecnológicas en un ecosistema conectado.",
    explore: "Explorar productos",
    vision: "Descubre nuestra visión",
    products: "Productos y aplicaciones",
    updates: "Novedades",
    about: "Sobre nosotros",
    help: "Centro de ayuda",
    contact: "Contacto y soporte",
    privacy: "Política de privacidad",
    terms: "Términos y condiciones",
    cookie: "Política de cookies",
    security: "Seguridad y privacidad",
    available: "Disponible",
    development: "En desarrollo",
    planned: "Planificado",
    play: "Abrir ahora",
    coming: "Próximamente",
    view: "Ver producto",
    aboutTitle: "Una visión. Múltiples dimensiones.",
    aboutText: "DIMENSION NEXUS es una iniciativa tecnológica independiente centrada en crear productos digitales útiles.",
    updatesText: "Aquí aparecerán anuncios y actualizaciones.",
    footer: "Innovando más allá de las dimensiones.",
    menu: "Explorar DIMENSION NEXUS",
    close: "Cerrar menú",
    loading: "Cargando productos...",
    empty: "Todavía no hay productos publicados.",
    emptyDescription: "Los nuevos productos aparecerán aquí cuando se publiquen.",
    learnMore: "Ver más",
  },
  FR: {
    tagline: "Innover au-delà des dimensions.",
    intro: "Technologie indépendante. Possibilités connectées.",
    description: "Découvrez des produits numériques, des applications et de nouvelles expériences technologiques.",
    explore: "Explorer les produits",
    vision: "Découvrir notre vision",
    products: "Produits et applications",
    updates: "Actualités",
    about: "À propos",
    help: "Centre d'aide",
    contact: "Contact et assistance",
    privacy: "Politique de confidentialité",
    terms: "Conditions générales",
    cookie: "Politique des cookies",
    security: "Sécurité et confidentialité",
    available: "Disponible",
    development: "En développement",
    planned: "Planifié",
    play: "Ouvrir",
    coming: "Bientôt disponible",
    view: "Voir le produit",
    aboutTitle: "Une vision. Plusieurs dimensions.",
    aboutText: "DIMENSION NEXUS est une initiative technologique indépendante qui crée des produits numériques utiles.",
    updatesText: "Les annonces et mises à jour seront publiées ici.",
    footer: "Innover au-delà des dimensions.",
    menu: "Explorer DIMENSION NEXUS",
    close: "Fermer le menu",
    loading: "Chargement des produits...",
    empty: "Aucun produit n'est publié pour le moment.",
    emptyDescription: "Les produits publiés apparaîtront ici.",
    learnMore: "En savoir plus",
  },
  AR: {
    tagline: "ابتكار يتجاوز الأبعاد.",
    intro: "تقنية مستقلة. إمكانيات مترابطة.",
    description: "اكتشف المنتجات الرقمية والتطبيقات والتجارب التقنية الجديدة ضمن نظام متكامل.",
    explore: "استكشف المنتجات",
    vision: "اكتشف رؤيتنا",
    products: "المنتجات",
    updates: "آخر الأخبار",
    about: "من نحن",
    help: "مركز المساعدة",
    contact: "الاتصال والدعم",
    privacy: "سياسة الخصوصية",
    terms: "الشروط والأحكام",
    cookie: "سياسة ملفات تعريف الارتباط",
    security: "الأمان والخصوصية",
    available: "متاح",
    development: "قيد التطوير",
    planned: "مخطط له",
    play: "افتح الآن",
    coming: "قريباً",
    view: "عرض المنتج",
    aboutTitle: "رؤية واحدة. أبعاد متعددة.",
    aboutText: "DIMENSION NEXUS مبادرة تقنية مستقلة تهدف إلى إنشاء منتجات رقمية وتجارب تقنية مفيدة.",
    updatesText: "ستظهر هنا الإعلانات والتحديثات الجديدة.",
    footer: "ابتكار يتجاوز الأبعاد.",
    menu: "استكشف DIMENSION NEXUS",
    close: "إغلاق القائمة",
    loading: "جارٍ تحميل المنتجات...",
    empty: "لا توجد منتجات منشورة حتى الآن.",
    emptyDescription: "ستظهر المنتجات المنشورة هنا.",
    learnMore: "عرض المزيد",
  },
  "中文": {
    tagline: "创新，超越维度。",
    intro: "独立科技，连接无限可能。",
    description: "探索数字产品、应用程序和新兴科技体验，汇聚于一个互联生态系统。",
    explore: "探索产品",
    vision: "了解我们的愿景",
    products: "产品与应用",
    updates: "最新动态",
    about: "关于我们",
    help: "帮助中心",
    contact: "联系与支持",
    privacy: "隐私政策",
    terms: "条款与条件",
    cookie: "Cookie 政策",
    security: "安全与隐私",
    available: "已上线",
    development: "开发中",
    planned: "计划中",
    play: "立即体验",
    coming: "即将推出",
    view: "查看产品",
    aboutTitle: "一个愿景，多重维度。",
    aboutText: "DIMENSION NEXUS 是一个独立科技项目，专注于打造实用的数字产品与技术体验。",
    updatesText: "产品公告和重要更新将在这里发布。",
    footer: "创新，超越维度。",
    menu: "探索 DIMENSION NEXUS",
    close: "关闭菜单",
    loading: "正在加载产品...",
    empty: "目前还没有已发布的产品。",
    emptyDescription: "发布后的产品将在这里显示。",
    learnMore: "了解更多",
  },
};

function BrandMark({ large = false }: { large?: boolean }) {
  return (
    <span className={`brand-mark ${large ? "brand-mark-large" : ""}`}>
      <BrandLogo size={120} title="DIMENSION NEXUS emblem" />
    </span>
  );
}

const navigation = [
  { key: "products", href: "/products" },
  { key: "updates", href: "/updates" },
  { key: "about", href: "/about" },
  { key: "help", href: "/help" },
  { key: "contact", href: "/contact" },
  { key: "privacy", href: "/privacy" },
  { key: "terms", href: "/terms" },
  { key: "cookie", href: "/cookies" },
  { key: "security", href: "/security" },
  { label: "Downloads", href: "/downloads" },
  { label: "Support", href: "/support" },
];

function safeExternalUrl(value: string | null | undefined) {
  if (!value) return null;

  try {
    const url = new URL(value);
    if (url.protocol === "https:" || url.protocol === "http:") {
      return url.toString();
    }
  } catch {
    return null;
  }

  return null;
}

function getProductTypeLabel(type: string) {
  const labels: Record<string, string> = {
    ANDROID_APK: "ANDROID APPLICATION",
    PLAY_STORE_APP: "PLAY STORE APP",
    WEBSITE: "WEBSITE",
    WEB_APP: "WEB APPLICATION",
    ONLINE_TOOL: "ONLINE TOOL",
    DIGITAL_PRODUCT: "DIGITAL PRODUCT",
  };

  return labels[type] || "DIGITAL PRODUCT";
}

export default function Home() {
  const [language, setLanguage] = useState<Language>("EN");
  const [menuOpen, setMenuOpen] = useState(false);
  const [languageOpen, setLanguageOpen] = useState(false);
  const [introVisible, setIntroVisible] = useState(true);
  const [showScrollCue, setShowScrollCue] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [productsError, setProductsError] = useState(false);

  const menuRef = useRef<HTMLDivElement>(null);
  const languageRef = useRef<HTMLDivElement>(null);

  const t = translations[language];
  const isRTL = language === "AR";

  useEffect(() => {
    let active = true;

    async function loadProducts() {
      try {
        setProductsLoading(true);
        setProductsError(false);

        const response = await fetch("/api/products", {
          method: "GET",
          cache: "no-store",
        });

        if (!response.ok) {
          throw new Error("Could not load products");
        }

        const data = await response.json();

        if (!active) return;

        if (data.success && Array.isArray(data.products)) {
          setProducts(data.products);
        } else {
          setProducts([]);
          setProductsError(true);
        }
      } catch {
        if (active) {
          setProducts([]);
          setProductsError(true);
        }
      } finally {
        if (active) setProductsLoading(false);
      }
    }

    loadProducts();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    function handlePointerDown(event: PointerEvent) {
      const target = event.target as Node;

      if (menuRef.current && !menuRef.current.contains(target)) {
        setMenuOpen(false);
      }

      if (languageRef.current && !languageRef.current.contains(target)) {
        setLanguageOpen(false);
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenuOpen(false);
        setLanguageOpen(false);
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  useEffect(() => {
    if (introVisible) return;

    let dismissed = false;

    const hideCue = () => {
      dismissed = true;
      setShowScrollCue(false);
    };

    window.addEventListener("scroll", hideCue, {
      once: true,
      passive: true,
    });

    const timer = window.setTimeout(() => {
      if (!dismissed) {
        setShowScrollCue(true);
      }
    }, 500);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("scroll", hideCue);
    };
  }, [introVisible]);

  function closeMenu() {
    setMenuOpen(false);
  }

  function getProductAction(product: Product) {
    const config = product.downloadConfig;

    if (!config || !config.isEnabled) {
      return {
        label: t.view,
        href: `/products/${encodeURIComponent(product.slug)}`,
        disabled: false,
      };
    }

    if (config.mode === "APK") {
      const url = safeExternalUrl(config.apkUrl);

      return url
        ? { label: t.play, href: url, disabled: false }
        : {
            label: t.coming,
            href: "",
            disabled: true,
          };
    }

    if (config.mode === "PLAY_STORE") {
      const url = safeExternalUrl(config.playStoreUrl);

      return url
        ? { label: t.play, href: url, disabled: false }
        : {
            label: t.coming,
            href: "",
            disabled: true,
          };
    }

    return {
      label: config.comingSoonMessage || t.coming,
      href: "",
      disabled: true,
    };
  }

  return (
    <main className={isRTL ? "site-shell rtl-site" : "site-shell"}>
      {introVisible && (
        <IntroAnimation onComplete={() => setIntroVisible(false)} />
      )}

      <header className="site-header">
        <div className="header-left" ref={menuRef}>
          <button
            className={`menu-toggle ${menuOpen ? "menu-toggle-active" : ""}`}
            aria-label={menuOpen ? t.close : "Open navigation"}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(value => !value)}
          >
            <span />
            <span />
            <span />
          </button>

          {menuOpen && (
            <div className="menu-backdrop" onClick={closeMenu}>
              <nav
                className="menu-panel"
                aria-label="Main navigation"
                onClick={event => event.stopPropagation()}
              >
                <div className="menu-heading">
                  <BrandMark />
                  <span>{t.menu}</span>
                </div>

                <a
                  href="/seller/dashboard"
                  className="seller-entry-link"
                  onClick={closeMenu}
                >
                  <span>Sell on Dimension Nexus</span>
                  <span>↗</span>
                </a>

                {navigation.map(item => (
                  <a
                    key={item.href}
                    href={item.href}
                    onClick={closeMenu}
                  >
                    {"label" in item ? item.label : t[item.key]}
                    <span>↗</span>
                  </a>
                ))}
              </nav>
            </div>
          )}
        </div>

        <a
          className="header-brand"
          href="/"
          aria-label="DIMENSION NEXUS Home"
        >
          <BrandMark />
          <BrandWordmark compact />
        </a>

        <div className="header-right" ref={languageRef}>
          <button
            className="language-button"
            onClick={() => setLanguageOpen(value => !value)}
            aria-expanded={languageOpen}
          >
            {language}
            <span className="language-chevron">⌄</span>
          </button>

          {languageOpen && (
            <div className="language-menu">
              {languages.map(item => (
                <button
                  key={item.code}
                  className={language === item.code ? "language-selected" : ""}
                  onClick={() => {
                    setLanguage(item.code);
                    setLanguageOpen(false);
                  }}
                >
                  {item.label}
                  {language === item.code && <span>✓</span>}
                </button>
              ))}
            </div>
          )}
        </div>
      </header>

      <section className="hero-section" id="home">
        <div className="hero-background-glow" />

        <div className="hero-brand-stage">
          <div className="hero-brand-copy">
            <span className="hero-overline">{t.intro}</span>

            <div className="hero-brand-lockup">
              <BrandMark large />
              <BrandWordmark />
            </div>

            <p className="hero-tagline">{t.tagline}</p>
            <p className="hero-description">{t.description}</p>

            <div className="hero-actions">
              <a href="/products" className="button-primary">
                {t.explore}
              </a>

              <a href="/about" className="button-secondary">
                {t.vision}
              </a>
            </div>
          </div>
        </div>
      </section>

      {showScrollCue && (
        <button
          className="scroll-cue"
          type="button"
          aria-label="Scroll to Products and Apps"
          onClick={() =>
            document.getElementById("products")?.scrollIntoView({
              behavior: "smooth",
            })
          }
        >
          <span>↓</span>
        </button>
      )}

      <section className="products-section" id="products">
        <div className="section-heading">
          <div>
            <span className="section-eyebrow">01 / THE ECOSYSTEM</span>
            <h2>{t.products}</h2>
          </div>

          <p className="section-description">
            {language === "বাংলা"
              ? "আমাদের প্রকাশিত ডিজিটাল প্রোডাক্ট ও অ্যাপ্লিকেশনগুলো এক জায়গায়।"
              : "Explore our published digital products and applications in one place."}
          </p>
        </div>

        {productsLoading ? (
          <div className="product-grid" aria-live="polite">
            <p>{t.loading}</p>
          </div>
        ) : productsError ? (
          <div className="product-grid" role="status">
            <p>
              {language === "বাংলা"
                ? "এই মুহূর্তে প্রোডাক্ট লোড করা যাচ্ছে না। পরে আবার চেষ্টা করুন।"
                : "Products could not be loaded right now. Please try again later."}
            </p>
          </div>
        ) : products.length === 0 ? (
          <div className="product-grid" aria-live="polite">
            <div className="product-card">
              <div className="product-card-top">
                <div className="product-icon">
                  <BrandLogo size={52} title="DIMENSION NEXUS" />
                </div>
              </div>

              <h3>{t.empty}</h3>
              <p>{t.emptyDescription}</p>
            </div>
          </div>
        ) : (
          <div className="product-grid">
            {products.map(product => {
              const action = getProductAction(product);
              const productDescription =
                product.shortDescription || product.description || "";

              return (
                <article className="product-card" key={product.id}>
                  <div className="product-card-top">
                    <div className="product-icon">
                      {product.logo?.fileUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={product.logo.fileUrl}
                          alt={
                            product.logo.altText ||
                            `${product.name} logo`
                          }
                          loading="lazy"
                        />
                      ) : (
                        <BrandLogo
                          size={52}
                          title={`${product.name} icon`}
                        />
                      )}
                    </div>

                    <span className="product-badge badge-available">
                      {t.available}
                    </span>
                  </div>

                  <span className="product-category">
                    {product.category?.name ||
                      getProductTypeLabel(product.type)}
                  </span>

                  <h3>{product.name}</h3>

                  {productDescription && (
                    <p>{productDescription}</p>
                  )}

                  {action.disabled ? (
                    <span className="product-action product-action-disabled">
                      {action.label}
                    </span>
                  ) : (
                    <a
                      href={action.href}
                      className="product-action"
                      target={
                        action.href.startsWith("http") ? "_blank" : undefined
                      }
                      rel={
                        action.href.startsWith("http")
                          ? "noopener noreferrer"
                          : undefined
                      }
                    >
                      {action.label}
                    </a>
                  )}

                  <a
                    href={`/products/${encodeURIComponent(product.slug)}`}
                    className="product-see-more"
                  >
                    {t.learnMore}
                  </a>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <FashionEntryCard />

      <section className="about-section" id="about">
        <div className="about-emblem">
          <div className="about-emblem-ring" />
          <BrandMark large />
        </div>

        <div className="about-copy">
          <span className="section-eyebrow">02 / OUR PHILOSOPHY</span>
          <h2>{t.aboutTitle}</h2>
          <p>{t.aboutText}</p>
          <a href="/about" className="text-link">
            {t.about}
          </a>
        </div>
      </section>

      <section className="updates-section" id="updates">
        <div>
          <span className="section-eyebrow">03 / LATEST UPDATES</span>
          <h2>{t.updates}</h2>
          <p>{t.updatesText}</p>
          <a href="/updates" className="text-link">
            {t.view}
          </a>
        </div>

        <div className="updates-symbol">✦</div>
      </section>

      <footer className="site-footer" id="help">
        <div className="footer-main">
          <a href="/" className="footer-brand">
            <BrandMark />
            <BrandWordmark compact />
          </a>

          <p>{t.footer}</p>

          <div className="footer-navigation">
            <a href="/products">{t.products}</a>
            <a href="/updates">{t.updates}</a>
            <a href="/about">{t.about}</a>
            <a href="/help">{t.help}</a>
            <a href="/contact">{t.contact}</a>
            <a href="/privacy">{t.privacy}</a>
            <a href="/terms">{t.terms}</a>
            <a href="/cookies">{t.cookie}</a>
            <a href="/security">{t.security}</a>
            <a href="/downloads">Downloads</a>
            <a href="/support">Support</a>
          </div>
        </div>

        <div className="footer-bottom">
          <span>© 2026 DIMENSION NEXUS. All rights reserved.</span>
          <span>INNOVATING BEYOND DIMENSIONS ✦</span>
        </div>
      </footer>
    </main>
  );
}
