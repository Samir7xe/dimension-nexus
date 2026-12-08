 "use client";

import { useState } from "react";

const products = [
  {
    name: "Real Friend Finder",
    type: "WEB APP",
    status: "Available",
    description:
      "A friendship quiz experience that helps friends discover how well they know each other.",
    action: "Play now",
    href: "https://real-friend-finder-samir.onrender.com",
    mark: "RF"
  },
  {
    name: "Dimensions AI",
    type: "AI PLATFORM",
    status: "In development",
    description:
      "An ambitious AI platform being developed as part of the DIMENSION NEXUS ecosystem.",
    action: "Coming soon",
    href: "#",
    mark: "DX"
  },
  {
    name: "NEXORA",
    type: "AI ECOSYSTEM",
    status: "Planned",
    description:
      "A planned multi-tool AI ecosystem designed to bring powerful workflows together.",
    action: "Explore later",
    href: "#",
    mark: "NX"
  }
];

function BrandMark() {
  return (
    <span className="brand-mark" aria-label="DIMENSION NEXUS logo">
      <svg viewBox="0 0 64 64" role="img" aria-hidden="true">
        <defs>
          <linearGradient id="brandGradient" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#35d9f2" />
            <stop offset="55%" stopColor="#16b9b0" />
            <stop offset="100%" stopColor="#55e39a" />
          </linearGradient>
          <mask id="sparkCutout">
            <rect width="64" height="64" fill="white" />
            <path
              d="M32 17 L35.8 28.2 L47 32 L35.8 35.8 L32 47 L28.2 35.8 L17 32 L28.2 28.2 Z"
              fill="black"
            />
          </mask>
        </defs>
        <path
          d="M11 7 H31 C47 7 57 17 57 32 S47 57 31 57 H11 Z M23 18 V46 H31 C40 46 45 41 45 32 S40 18 31 18 Z"
          fill="url(#brandGradient)"
          fillRule="evenodd"
          mask="url(#sparkCutout)"
        />
      </svg>
    </span>
  );
}

export default function Home() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [language, setLanguage] = useState<"EN" | "বাংলা">("EN");
  const bn = language === "বাংলা";

  const copy = {
    home: bn ? "হোম" : "Home",
    products: bn ? "প্রোডাক্টস" : "Products",
    updates: bn ? "নতুন আপডেট" : "What's New",
    about: bn ? "আমাদের সম্পর্কে" : "About",
    help: bn ? "সহায়তা" : "Help",
    eyebrow: bn ? "প্রযুক্তির নতুন দিগন্ত" : "A new perspective on technology",
    headline: bn ? "উদ্ভাবনের সীমানা পেরিয়ে।" : "Innovating beyond dimensions.",
    intro: bn
      ? "ডিজিটাল প্রোডাক্ট, অ্যাপ্লিকেশন এবং নতুন প্রযুক্তির অভিজ্ঞতা—একটি সংযুক্ত ইকোসিস্টেমে।"
      : "Discover digital products, applications, and emerging technology experiences — brought together in one connected ecosystem.",
    explore: bn ? "প্রোডাক্ট দেখুন" : "Explore products",
    learn: bn ? "আমাদের সম্পর্কে" : "Discover our vision",
    featured: bn ? "আমাদের প্রোডাক্টস" : "Our products",
    featuredIntro: bn
      ? "এখন উপলভ্য, তৈরি হচ্ছে এবং ভবিষ্যতের জন্য পরিকল্পিত প্রোডাক্টগুলো দেখুন।"
      : "Explore what is available today, what we are building, and what is coming next.",
    aboutTitle: bn ? "একটি ধারণা। বহু সম্ভাবনা।" : "One vision. Multiple dimensions.",
    aboutText: bn
      ? "DIMENSION NEXUS হলো ডিজিটাল প্রোডাক্ট ও প্রযুক্তিনির্ভর অভিজ্ঞতা তৈরির একটি উদ্যোগ। আমাদের লক্ষ্য হলো উপকারী, সহজলভ্য ও অর্থবহ প্রযুক্তি তৈরি করা।"
      : "DIMENSION NEXUS is a technology initiative focused on building useful digital products and thoughtful experiences. Our goal is to make technology more accessible, meaningful, and connected.",
    footer: bn ? "উদ্ভাবনের পথে, একসাথে।" : "Moving ideas forward."
  };

  return (
    <main>
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />

      <header className="site-header">
        <button
          className="menu-toggle"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen(!menuOpen)}
        >
          <span /><span /><span />
        </button>
        <a className="brand" href="#home" onClick={() => setMenuOpen(false)}>
          <BrandMark />
          <span>DIMENSION <b>NEXUS</b></span>
        </a>
        <nav className="desktop-nav" aria-label="Main navigation">
          <a href="#home">{copy.home}</a>
          <a href="#products">{copy.products}</a>
          <a href="#updates">{copy.updates}</a>
          <a href="#about">{copy.about}</a>
        </nav>
        <div className="header-actions">
          <button className="language-button" onClick={() => setLanguage(bn ? "EN" : "বাংলা")}>
            {bn ? "EN" : "বাংলা"}
          </button>
          <a className="header-contact" href="#help">{copy.help}</a>
        </div>
      </header>

      {menuOpen && (
        <div className="menu-panel">
          {[
            [copy.home, "#home"],
            [copy.products, "#products"],
            [copy.updates, "#updates"],
            [copy.about, "#about"],
            [copy.help, "#help"],
            [bn ? "Privacy Policy" : "Privacy Policy", "/privacy"],
            [bn ? "Terms & Conditions" : "Terms & Conditions", "/terms"]
          ].map(([label, href]) => (
            <a key={href} href={href} onClick={() => setMenuOpen(false)}>{label}</a>
          ))}
        </div>
      )}

      <section className="hero section-wrap" id="home">
        <div className="hero-copy">
          <div className="eyebrow"><span className="status-dot" /> {copy.eyebrow}</div>
          <h1>{copy.headline.split(" ").slice(0, -1).join(" ")} <span>{copy.headline.split(" ").slice(-1)}</span></h1>
          <p>{copy.intro}</p>
          <div className="hero-actions">
            <a className="button button-primary" href="#products">{copy.explore}<span>↗</span></a>
            <a className="button button-quiet" href="#about">{copy.learn}</a>
          </div>
          <div className="hero-note"><span className="note-line" /> INDEPENDENT TECHNOLOGY & DIGITAL PRODUCTS</div>
        </div>
        <div className="hero-art" aria-label="Abstract animated DIMENSION NEXUS symbol">
          <div className="orbit orbit-a" />
          <div className="orbit orbit-b" />
          <div className="orbit orbit-c" />
          <div className="hero-core"><BrandMark /></div>
          <span className="orbit-star star-one">✦</span>
          <span className="orbit-star star-two">✧</span>
          <span className="orbit-label label-one">CREATE</span>
          <span className="orbit-label label-two">CONNECT</span>
        </div>
        <div className="hero-bottom"><span>01 / 04</span><span>SCROLL TO EXPLORE ↓</span><span>EST. 2026</span></div>
      </section>

      <section className="products-section section-wrap" id="products">
        <div className="section-heading">
          <div><span className="section-kicker">THE ECOSYSTEM / 01</span><h2>{copy.featured}</h2></div>
          <p>{copy.featuredIntro}</p>
        </div>
        <div className="product-grid">
          {products.map((product, index) => (
            <article className={`product-card product-card-${index + 1}`} key={product.name}>
              <div className="product-card-top">
                <div className="product-monogram">{product.mark}</div>
                <span className={`product-status status-${index + 1}`}>{product.status}</span>
              </div>
              <div className="product-type">{product.type}</div>
              <h3>{product.name}</h3>
              <p>{product.description}</p>
              <a className="product-link" href={product.href} target={index === 0 ? "_blank" : undefined} rel={index === 0 ? "noreferrer" : undefined}>
                {product.action} <span>↗</span>
              </a>
            </article>
          ))}
        </div>
      </section>

      <section className="manifesto section-wrap" id="about">
        <div className="manifesto-symbol"><BrandMark /></div>
        <div className="manifesto-copy">
          <span className="section-kicker">OUR PHILOSOPHY / 02</span>
          <h2>{copy.aboutTitle}</h2>
          <p>{copy.aboutText}</p>
        </div>
      </section>

      <section className="updates-section section-wrap" id="updates">
        <div>
          <span className="section-kicker">STAY IN THE LOOP / 03</span>
          <h2>{bn ? "পরবর্তী অধ্যায় আসছে।" : "The next chapter is taking shape."}</h2>
          <p>{bn ? "নতুন প্রোডাক্ট ও আপডেটের খবর এখানে প্রকাশ করা হবে।" : "Product announcements, release notes, and important platform updates will appear here."}</p>
        </div>
        <span className="updates-arrow">↗</span>
      </section>

      <footer className="site-footer" id="help">
        <div className="footer-main">
          <a className="brand footer-brand" href="#home"><BrandMark /><span>DIMENSION <b>NEXUS</b></span></a>
          <p>{copy.footer}<br /><span>Innovating Beyond Dimensions.</span></p>
          <div className="footer-links">
            <a href="#products">Products</a><a href="#about">About</a><a href="/privacy">Privacy</a><a href="/terms">Terms</a><a href="mailto:support@dimension-nexus.example">Contact</a>
          </div>
        </div>
        <div className="footer-bottom"><span>© 2026 DIMENSION NEXUS. All rights reserved.</span><span>BUILT FOR WHAT&apos;S NEXT ✦</span></div>
      </footer>
    </main>
  );
            }
