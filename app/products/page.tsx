const products = [
  {
    name: "Real Friend Finder",
    category: "Social · Friendship",
    description:
      "Create your own friendship quiz, share it with friends and discover who knows you best.",
    status: "LIVE",
    href: "https://real-friend-finder-samir.onrender.com",
    mark: "RF",
  },
  {
    name: "Dimensions AI",
    category: "Artificial Intelligence",
    description:
      "An AI platform concept designed to bring intelligent tools and creative possibilities together.",
    status: "IN DEVELOPMENT",
    href: "#",
    mark: "AI",
  },
  {
    name: "NEXORA",
    category: "Technology Platform",
    description:
      "A planned technology ecosystem bringing useful digital tools and services into one place.",
    status: "PLANNED",
    href: "#",
    mark: "NX",
  },
];

export default function ProductsPage() {
  return (
    <main className="inner-page">
      <header className="inner-page-header">
        <a className="back-home" href="/">← Home</a>
        <span className="eyebrow">DIMENSION NEXUS / PRODUCTS</span>
        <h1>Our <span>Products.</span></h1>
        <p>
          Discover the digital experiences and technology platforms
          we are building.
        </p>
      </header>

      <section className="product-list">
        {products.map((product) => (
          <article className="product-detail-card" key={product.name}>
            <div className="product-detail-top">
              <div className="product-detail-mark">{product.mark}</div>
              <span className="product-status">{product.status}</span>
            </div>

            <span className="product-category">{product.category}</span>
            <h2>{product.name}</h2>
            <p>{product.description}</p>

            {product.href !== "#" ? (
              <a
                className="product-action"
                href={product.href}
                target="_blank"
                rel="noopener noreferrer"
              >
                Open Product <span>↗</span>
              </a>
            ) : (
              <span className="product-coming-soon">
                Coming Soon
              </span>
            )}
          </article>
        ))}
      </section>

      <footer className="inner-page-footer">
        <a href="/">DIMENSION NEXUS</a>
        <span>Innovating Beyond Dimensions.</span>
      </footer>
    </main>
  );
}
