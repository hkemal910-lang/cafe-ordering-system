import { useMemo, useState } from 'react';
import type { CartState, Menu, Product } from '../types';
import { SiteHeader } from '../components/SiteHeader';
import { ProductImage } from '../components/ProductImage';
import { formatBirr, priceCart } from '../lib/cart';

type Props = {
  menu: Menu;
  cart: CartState;
  itemCount: number;
  subtotal: number;
  onAdd: (productId: string) => void;
  onSetQuantity: (productId: string, quantity: number) => void;
  onOpenCart: () => void;
  onStaff: () => void;
};

const HERO_IMAGE =
  'https://images.unsplash.com/photo-1554118811-1e0d58224f24?w=1600&q=80&auto=format&fit=crop';

export function MenuPage({
  menu,
  cart,
  itemCount,
  subtotal,
  onAdd,
  onSetQuantity,
  onOpenCart,
  onStaff,
}: Props) {
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const { cafe, categories, products } = menu;

  const quantityFor = (productId: string) =>
    cart.lines.find((l) => l.productId === productId)?.quantity || 0;

  const visibleCategories = useMemo(
    () => (activeCategory === 'all' ? categories : categories.filter((c) => c.id === activeCategory)),
    [activeCategory, categories],
  );

  const productsByCategory = useMemo(() => {
    const map: Record<string, Product[]> = {};
    for (const p of products) {
      (map[p.categoryId] ||= []).push(p);
    }
    return map;
  }, [products]);

  return (
    <div className="page">
      <SiteHeader
        cafeName={cafe.name}
        itemCount={itemCount}
        onOpenCart={onOpenCart}
        onHome={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        onStaff={onStaff}
      />

      <section className="hero">
        <img className="hero-bg" src={HERO_IMAGE} alt="" aria-hidden="true" />
        <div className="hero-veil" aria-hidden="true" />
        <div className="hero-content">
          <p className="eyebrow eyebrow-light">
            {cafe.name} · {cafe.address}
          </p>
          <h1>
            Good coffee,
            <br />
            brought to your table.
          </h1>
          <p className="hero-sub">
            {cafe.tagline}. Browse the menu, tell us what you'd like, and our baristas take it from there.
          </p>
          <div className="hero-actions">
            <a href="#menu" className="btn btn-light">
              Browse the menu
            </a>
            <button className="btn btn-ghost" onClick={onOpenCart}>
              View your order{itemCount > 0 ? ` (${itemCount})` : ''}
            </button>
          </div>
          <dl className="hero-meta">
            <div>
              <dt>Hours</dt>
              <dd>Daily 7:00 – 21:00</dd>
            </div>
            <div>
              <dt>Service</dt>
              <dd>Table ordering</dd>
            </div>
            <div>
              <dt>Kitchen</dt>
              <dd>Made to order</dd>
            </div>
          </dl>
        </div>
      </section>

      <section className="menu-section" id="menu">
        <div className="category-bar">
          <div className="category-chips" role="tablist" aria-label="Menu categories">
            <button
              role="tab"
              aria-selected={activeCategory === 'all'}
              className={`chip ${activeCategory === 'all' ? 'is-active' : ''}`}
              onClick={() => setActiveCategory('all')}
            >
              All
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                role="tab"
                aria-selected={activeCategory === cat.id}
                className={`chip ${activeCategory === cat.id ? 'is-active' : ''}`}
                onClick={() => setActiveCategory(cat.id)}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>

        <div className="menu-list">
          {visibleCategories.map((cat) => (
            <section key={cat.id} className="category-block" id={`cat-${cat.id}`}>
              <header className="category-head">
                <div>
                  <h2>{cat.name}</h2>
                  <p>{cat.blurb}</p>
                </div>
                <span className="category-rule" aria-hidden="true" />
                <span className="category-count">{(productsByCategory[cat.id] || []).length} items</span>
              </header>

              <div className="product-grid">
                {(productsByCategory[cat.id] || []).map((product) => {
                  const qty = quantityFor(product.id);
                  return (
                    <article key={product.id} className="product-card">
                      <div className="product-media">
                        <ProductImage
                          className="product-photo"
                          src={product.image}
                          alt={product.name}
                          monogram={product.name}
                        />
                        {product.tags?.length > 0 && (
                          <span className="product-tag">{product.tags[0]}</span>
                        )}
                      </div>
                      <div className="product-body">
                        <h3>{product.name}</h3>
                        <p className="product-desc">{product.description}</p>
                        <div className="product-foot">
                          <span className="product-price">{formatBirr(product.price)}</span>
                          {qty === 0 ? (
                            <button
                              className="btn btn-dark btn-small"
                              onClick={() => onAdd(product.id)}
                              aria-label={`Add ${product.name} to cart`}
                            >
                              Add
                            </button>
                          ) : (
                            <div
                              className="stepper stepper-dark"
                              role="group"
                              aria-label={`Quantity for ${product.name}`}
                            >
                              <button
                                onClick={() => onSetQuantity(product.id, qty - 1)}
                                aria-label={`Decrease ${product.name}`}
                              >
                                −
                              </button>
                              <span>{qty}</span>
                              <button
                                onClick={() => onSetQuantity(product.id, qty + 1)}
                                aria-label={`Increase ${product.name}`}
                              >
                                +
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      </section>

      <footer className="site-footer">
        <div>
          <span className="brand-mark brand-mark-dark">S</span>
          <div>
            <strong>{cafe.name}</strong>
            <p>{cafe.address} · Prices in Ethiopian Birr (ETB)</p>
          </div>
        </div>
        <button className="link-btn" onClick={onStaff}>
          Staff dashboard →
        </button>
      </footer>

      {itemCount > 0 && (
        <button className="cart-bar" onClick={onOpenCart} aria-label="View cart and checkout">
          <span className="cart-bar-left">
            <span className="cart-bar-count">{itemCount}</span>
            <span>View order</span>
          </span>
          <span className="cart-bar-total">{formatBirr(subtotal)}</span>
        </button>
      )}
    </div>
  );
}

export function useCartSummary(cart: CartState, products: Product[]) {
  return priceCart(cart.lines, products);
}
