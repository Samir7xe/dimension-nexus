
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import IntroAnimation from "@/components/IntroAnimation";
import BrandLogo from "@/components/BrandLogo";
import BrandWordmark from "@/components/BrandWordmark";
import FashionEntryCard from "@/components/FashionEntryCard";
import SiteHeader from "@/components/SiteHeader";
import {
  useLanguage,
  type SiteLanguage,
} from "@/components/LanguageProvider";
import { useProductData } from "@/components/ProductDataProvider";
import WeeklyDealActions from "@/components/WeeklyDealActions";

type Language = SiteLanguage;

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

const APPLICATION_PRODUCT_TYPES = new Set([
  "ANDROID_APK",
  "PLAY_STORE_APP",
  "WEBSITE",
  "WEB_APP",
  "ONLINE_TOOL",
  "DIGITAL_PRODUCT",
]);

const translations: Record<Language, Record<string, string>> = {
  EN: {
    tagline: "Innovating Beyond Dimensions.",
    intro: "Independent technology. Connected possibilities.",
    description: "Discover digital products, applications, and emerging technology experiences — brought together in one connected ecosystem.",
    explore: "Explore Products",
    products: "Products & Apps",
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
    footer: "Innovating Beyond Dimensions.",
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
    products: "প্রোডাক্ট ও অ্যাপ",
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
    footer: "Innovating Beyond Dimensions.",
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
    products: "उत्पाद और ऐप्स",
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
    footer: "आयामों से आगे नवाचार।",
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
    products: "Productos y aplicaciones",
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
    footer: "Innovando más allá de las dimensiones.",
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
    products: "Produits et applications",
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
    footer: "Innover au-delà des dimensions.",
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
    products: "المنتجات",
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
    footer: "ابتكار يتجاوز الأبعاد.",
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
    products: "产品与应用",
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
    footer: "创新，超越维度。",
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

function HomeProductSkeleton() {
  return (
    <div className="home-product-skeleton" aria-hidden="true">
      <div className="home-skeleton-icon home-skeleton-shimmer" />
      <div className="home-skeleton-copy">
        <div className="home-skeleton-category home-skeleton-shimmer" />
        <div className="home-skeleton-title home-skeleton-shimmer" />
        <div className="home-skeleton-description home-skeleton-shimmer" />
      </div>
    </div>
  );
}

export default function Home() {
  const { language } = useLanguage();
  const [introVisible, setIntroVisible] = useState(false);

  const {
    products: cachedProducts,
    productsReady,
    productsError,
  } = useProductData();

  const products = (cachedProducts as unknown as Product[]).filter(
    (product) => APPLICATION_PRODUCT_TYPES.has(product.type)
  );

  const productsLoading = !productsReady;

  useEffect(() => {
    const root = document.documentElement;

    if (root.dataset.introState !== "pending") {
      return;
    }

    try {
      if (
        window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ) {
        root.dataset.introState = "skip";
        return;
      }

      setIntroVisible(true);
    } catch {
      root.dataset.introState = "skip";
      setIntroVisible(false);
    }
  }, []);

  const t = translations[language];
  const isRTL = language === "AR";

  function handleIntroComplete() {
    document.documentElement.dataset.introState = "complete";
    setIntroVisible(false);
  }

  return (
    <main className={isRTL ? "site-shell rtl-site" : "site-shell"}>
      {introVisible && <IntroAnimation onComplete={handleIntroComplete} />}

      <SiteHeader variant="menu" />

      <section
        className="hero-section"
        id="home"
        style={{
          minHeight: "auto",
          paddingTop: 12,
          paddingBottom: 22,
        }}
      >
        <div className="hero-background-glow" />

        <div
          className="hero-brand-stage"
          style={{
            gridTemplateColumns: "minmax(0, 1fr)",
            gap: 15,
          }}
        >
          <div
            className="hero-brand-copy"
            style={{
              maxWidth: 850,
              width: "100%",
              margin: "0 auto",
              textAlign: "center",
            }}
          >
            <span className="hero-overline">{t.intro}</span>

            <div
              className="hero-brand-lockup"
              style={{
                justifyContent: "center",
                margin: "20px 0 8px",
              }}
            >
              <BrandMark large />
              <BrandWordmark />
            </div>

            <p className="hero-tagline">{t.tagline}</p>

            <div
              className="hero-actions"
              style={{
                width: "100%",
                maxWidth: 720,
                margin: "25px auto 0",
                display: "flex",
                flexDirection: "column",
                gap: 0,
              }}
            >
              <a
                href="/products"
                className="button-primary"
                style={{
                  width: "100%",
                  minHeight: 52,
                  borderRadius: 14,
                }}
              >
                {t.explore}
                <span aria-hidden="true"> ↗</span>
              </a>
             <WeeklyDealActions />
            </div>
          </div>
        </div>
      </section>

      <FashionEntryCard />

      <section
        className="products-section"
        id="products"
        style={{
          paddingTop: 12,
          paddingBottom: 35,
        }}
      >
        <div
          className="section-heading"
          style={{
            marginBottom: 16,
            justifyContent: "center",
            textAlign: "center",
          }}
        >
          <h2
            style={{
              margin: 0,
              fontSize: "clamp(20px, 3vw, 26px)",
            }}
          >
            {t.products}
          </h2>
        </div>

        {productsLoading ? (
          <div
            className="product-grid home-product-skeleton-list"
            aria-live="polite"
            aria-busy="true"
            aria-label={t.loading}
          >
            {Array.from({ length: 5 }).map((_, index) => (
              <HomeProductSkeleton key={index} />
            ))}
          </div>
        ) : productsError ? (
          <div
            className="product-grid"
            role="status"
            style={{
              display: "flex",
              justifyContent: "center",
              padding: 25,
            }}
          >
            <p>
              {language === "বাংলা"
                ? "এই মুহূর্তে প্রোডাক্ট লোড করা যাচ্ছে না। পরে আবার চেষ্টা করুন।"
                : "Products could not be loaded right now. Please try again later."}
            </p>
          </div>
        ) : products.length === 0 ? (
          <div
            className="product-grid"
            aria-live="polite"
            style={{
              display: "flex",
              justifyContent: "center",
            }}
          >
            <div
              className="product-card"
              style={{
                width: "100%",
                maxWidth: 720,
                minHeight: 130,
                textAlign: "center",
              }}
            >
              <h3>{t.empty}</h3>
              <p>{t.emptyDescription}</p>
            </div>
          </div>
        ) : (
          <div
            className="product-grid"
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 12,
            }}
          >
            {products.map((product) => {
              const productDescription =
                product.shortDescription || product.description || "";

              return (
                <Link
                  key={product.id}
                  href={`/products/${encodeURIComponent(product.slug)}`}
                  className="home-product-link"
                  aria-label={`Open ${product.name} details`}
                  style={{
                    display: "block",
                    width: "100%",
                    maxWidth: 720,
                    textDecoration: "none",
                  }}
                >
                  <article
                    className="product-card home-product-card"
                    style={{
                      width: "100%",
                      minHeight: 112,
                      padding: "13px 15px",
                      borderRadius: 17,
                      display: "grid",
                      gridTemplateColumns: "58px minmax(0, 1fr)",
                      alignItems: "center",
                      gap: 13,
                    }}
                  >
                    <div
                      className="product-icon"
                      style={{
                        width: 54,
                        height: 54,
                        borderRadius: 15,
                        flexShrink: 0,
                      }}
                    >
                      {product.logo?.fileUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={product.logo.fileUrl}
                          alt={
                            product.logo.altText || `${product.name} logo`
                          }
                          loading={products.indexOf(product) < 6 ? "eager" : "lazy"}
                          fetchPriority={products.indexOf(product) < 2 ? "high" : "auto"}
                          decoding="async"
                          style={{
                            width: "100%",
                            height: "100%",
                            objectFit: "cover",
                          }}
                        />
                      ) : (
                        <BrandLogo
                          size={42}
                          title={`${product.name} icon`}
                        />
                      )}
                    </div>

                    <div
                      style={{
                        minWidth: 0,
                        display: "flex",
                        flexDirection: "column",
                        gap: 4,
                      }}
                    >
                      <span
                        className="product-category"
                        style={{
                          fontSize: 8,
                          lineHeight: 1.4,
                        }}
                      >
                        {product.category?.name ||
                          getProductTypeLabel(product.type)}
                      </span>

                      <h3
                        style={{
                          margin: 0,
                          fontSize: 16,
                          lineHeight: 1.35,
                          overflowWrap: "anywhere",
                        }}
                      >
                        {product.name}
                      </h3>

                      {productDescription && (
                        <p
                          style={{
                            minHeight: 0,
                            margin: 0,
                            fontSize: 10,
                            lineHeight: 1.5,
                            display: "-webkit-box",
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: "vertical",
                            overflow: "hidden",
                          }}
                        >
                          {productDescription}
                        </p>
                      )}
                    </div>
                  </article>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      <section
        className="home-brand-loop"
        aria-label="Dimension Nexus brand animation"
      >
        <div className="home-brand-loop-glow" />

        <div className="home-brand-loop-unit">
          <BrandLogo
            size={82}
            className="home-brand-loop-logo"
          />
          <BrandWordmark />
        </div>

        <p>INNOVATING BEYOND DIMENSIONS</p>

        <style>{`
          .home-product-skeleton-list {
            width: 100%;
            max-width: 720px;
            margin: 0 auto;
            display: flex;
            flex-direction: column;
            gap: 12px;
          }

          .home-product-skeleton {
            width: 100%;
            min-height: 112px;
            padding: 13px 15px;
            border: 1px solid rgba(130, 190, 205, .12);
            border-radius: 17px;
            background: rgba(12, 25, 39, .72);
            display: grid;
            grid-template-columns: 58px minmax(0, 1fr);
            align-items: center;
            gap: 13px;
            overflow: hidden;
          }

          .home-skeleton-shimmer {
            position: relative;
            overflow: hidden;
            background: rgba(125, 165, 180, .13);
          }

          .home-skeleton-shimmer::after {
            content: "";
            position: absolute;
            inset: 0;
            transform: translateX(-100%);
            background: linear-gradient(
              90deg,
              transparent,
              rgba(150, 220, 230, .13),
              transparent
            );
            animation: homeSkeletonShimmer 1.5s ease-in-out infinite;
          }

          .home-skeleton-icon {
            width: 54px;
            height: 54px;
            border-radius: 15px;
          }

          .home-skeleton-copy {
            min-width: 0;
            display: flex;
            flex-direction: column;
            align-items: flex-start;
            gap: 8px;
          }

          .home-skeleton-category {
            width: 27%;
            height: 7px;
            border-radius: 5px;
          }

          .home-skeleton-title {
            width: 58%;
            height: 13px;
            border-radius: 6px;
          }

          .home-skeleton-description {
            width: 88%;
            height: 8px;
            border-radius: 5px;
          }

          @keyframes homeSkeletonShimmer {
            100% {
              transform: translateX(100%);
            }
          }

          @media (prefers-reduced-motion: reduce) {
            .home-skeleton-shimmer::after {
              animation: none;
              display: none;
            }
          }

          @media (max-width: 420px) {
            .home-product-skeleton {
              grid-template-columns: 48px minmax(0, 1fr);
              gap: 9px;
              padding: 11px;
            }

            .home-skeleton-icon {
              width: 46px;
              height: 46px;
            }
          }

          .home-brand-loop {
            position: relative;
            min-height: 205px;
            margin: 0 auto;
            padding: 35px 20px 40px;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            gap: 15px;
            overflow: hidden;
            isolation: isolate;
            border-top: 1px solid rgba(169,220,220,.08);
          }

          .home-brand-loop-glow {
            position: absolute;
            z-index: -1;
            width: 260px;
            height: 150px;
            border-radius: 50%;
            background: rgba(0,190,205,.13);
            filter: blur(55px);
            animation: homeBrandGlow 4s ease-in-out infinite alternate;
          }

          .home-brand-loop-unit {
            width: min(390px, 85vw);
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 12px;
            animation: homeBrandFloat 4s ease-in-out infinite;
          }

          .home-brand-loop-logo {
            flex: 0 0 58px;
            width: 58px;
            height: 58px;
            filter: drop-shadow(0 0 13px rgba(0,210,220,.28));
          }

          .home-brand-loop-unit .brand-wordmark {
            width: min(270px, calc(100% - 70px));
          }

          .home-brand-loop > p {
            margin: 0;
            color: #78aeb2;
            font-size: 8px;
            font-weight: 750;
            letter-spacing: .24em;
            text-align: center;
          }

          @keyframes homeBrandFloat {
            0%, 100% {
              transform: translateY(0) scale(1);
              filter: brightness(1);
            }
            50% {
              transform: translateY(-5px) scale(1.025);
              filter: brightness(1.13);
            }
          }

          @keyframes homeBrandGlow {
            from {
              opacity: .45;
              transform: scale(.85);
            }
            to {
              opacity: 1;
              transform: scale(1.15);
            }
          }

          @media (prefers-reduced-motion: reduce) {
            .home-brand-loop-unit,
            .home-brand-loop-glow {
              animation: none !important;
            }
          }

          @media (max-width: 420px) {
            .home-product-card {
              grid-template-columns: 48px minmax(0, 1fr) !important;
              gap: 9px !important;
              padding: 11px !important;
            }

            .home-product-card .product-icon {
              width: 46px !important;
              height: 46px !important;
            }

            .home-product-card h3 {
              font-size: 13px !important;
            }
          }
        `}</style>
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
            <a href="/updates">What's New</a>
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
