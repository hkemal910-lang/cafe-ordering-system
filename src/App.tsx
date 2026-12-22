import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Menu, Order } from './types';
import { api } from './lib/api';
import { useCart, priceCart } from './lib/cart';
import { MenuPage } from './pages/MenuPage';
import { TrackPage } from './pages/TrackPage';
import { StaffPage } from './pages/StaffPage';
import { CartDrawer } from './components/CartDrawer';

type Route = { name: 'menu' } | { name: 'track'; id: string } | { name: 'staff' };

function parseRoute(pathname: string): Route {
  if (pathname.startsWith('/order/')) {
    const id = decodeURIComponent(pathname.slice('/order/'.length).split('/')[0] || '');
    return id ? { name: 'track', id } : { name: 'menu' };
  }
  if (pathname.startsWith('/staff')) return { name: 'staff' };
  return { name: 'menu' };
}

export default function App() {
  const [route, setRoute] = useState<Route>(() => parseRoute(window.location.pathname));
  const [menu, setMenu] = useState<Menu | null>(null);
  const [menuError, setMenuError] = useState<string | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const cartApi = useCart();

  useEffect(() => {
    const onPop = () => setRoute(parseRoute(window.location.pathname));
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => {
    let alive = true;
    api
      .menu()
      .then((data) => alive && setMenu(data))
      .catch((err) => alive && setMenuError(err instanceof Error ? err.message : 'Menu unavailable'));
    return () => {
      alive = false;
    };
  }, [route.name === 'menu']);

  const navigate = useCallback((path: string) => {
    if (window.location.pathname !== path) {
      window.history.pushState({}, '', path);
    }
    setRoute(parseRoute(path));
    window.scrollTo({ top: 0 });
  }, []);

  const summary = useMemo(
    () => priceCart(cartApi.cart.lines, menu?.products || []),
    [cartApi.cart.lines, menu],
  );

  const onPlaced = useCallback(
    (order: Order) => {
      setCartOpen(false);
      navigate(`/order/${order.id}`);
    },
    [navigate],
  );

  if (route.name === 'staff') {
    return <StaffPage onHome={() => navigate('/')} />;
  }

  if (route.name === 'track') {
    return (
      <>
        <TrackPage
          orderId={route.id}
          itemCount={summary.itemCount}
          cafeName={menu?.cafe.name || 'Sheger Café'}
          onHome={() => navigate('/')}
          onOpenCart={() => setCartOpen(true)}
          onStaff={() => navigate('/staff')}
        />
        <CartDrawer
          open={cartOpen}
          onClose={() => setCartOpen(false)}
          menu={menu}
          cart={cartApi.cart}
          onSetQuantity={cartApi.setQuantity}
          onSetInstructions={cartApi.setInstructions}
          onRemove={cartApi.remove}
          onSetTable={cartApi.setTableNumber}
          onSetNote={cartApi.setNote}
          onClear={cartApi.clear}
          onPlaced={onPlaced}
        />
      </>
    );
  }

  if (menuError) {
    return (
      <div className="center-state">
        <p className="eyebrow">Sheger Café</p>
        <h1>We couldn't load the menu.</h1>
        <p>{menuError}</p>
        <button className="btn btn-dark" onClick={() => window.location.reload()}>
          Try again
        </button>
      </div>
    );
  }

  if (!menu) {
    return (
      <div className="center-state">
        <p className="eyebrow">Sheger Café</p>
        <h1>Brewing the menu…</h1>
        <div className="loader-bar" aria-hidden="true" />
      </div>
    );
  }

  return (
    <>
      <MenuPage
        menu={menu}
        cart={cartApi.cart}
        itemCount={summary.itemCount}
        subtotal={summary.subtotal}
        onAdd={cartApi.add}
        onSetQuantity={cartApi.setQuantity}
        onOpenCart={() => setCartOpen(true)}
        onStaff={() => navigate('/staff')}
      />
      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        menu={menu}
        cart={cartApi.cart}
        onSetQuantity={cartApi.setQuantity}
        onSetInstructions={cartApi.setInstructions}
        onRemove={cartApi.remove}
        onSetTable={cartApi.setTableNumber}
        onSetNote={cartApi.setNote}
        onClear={cartApi.clear}
        onPlaced={onPlaced}
      />
    </>
  );
}
