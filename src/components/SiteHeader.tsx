type Props = {
  cafeName: string;
  itemCount: number;
  onOpenCart: () => void;
  onHome: () => void;
  onStaff: () => void;
  showCart?: boolean;
  active?: 'menu' | 'track';
};

export function SiteHeader({
  cafeName,
  itemCount,
  onOpenCart,
  onHome,
  onStaff,
  showCart = true,
  active = 'menu',
}: Props) {
  return (
    <header className="site-header">
      <button className="brand" onClick={onHome} aria-label={`${cafeName} — back to menu`}>
        <span className="brand-mark" aria-hidden="true">
          S
        </span>
        <span className="brand-text">
          <strong>{cafeName}</strong>
          <small>Coffee · Addis Ababa</small>
        </span>
      </button>
      <nav className="site-nav" aria-label="Primary">
        <button
          className={`nav-link ${active === 'menu' || active === 'track' ? 'is-active' : ''}`}
          onClick={onHome}
        >
          Menu
        </button>
        <button className="nav-link" onClick={onStaff}>
          Staff
        </button>
        {showCart && (
          <button className="cart-btn" onClick={onOpenCart} aria-label={`Open cart, ${itemCount} items`}>
            <span>Cart</span>
            <span className="cart-count">{itemCount}</span>
          </button>
        )}
      </nav>
    </header>
  );
}
