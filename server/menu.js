// Sample café menu for Sheger Café (Addis Ababa). All prices are in Ethiopian Birr (ETB).
export const CAFE_INFO = {
  name: 'Sheger Café',
  tagline: 'Slow-brewed Ethiopian coffee & fresh kitchen plates',
  currency: 'ETB',
  address: 'Bole Road, Addis Ababa',
};

export const CATEGORIES = [
  { id: 'coffee', name: 'Coffee', blurb: 'Single-origin beans, roasted in-house' },
  { id: 'tea', name: 'Tea & Infusions', blurb: 'Black, herbal & spiced' },
  { id: 'cold', name: 'Cold Drinks', blurb: 'Fresh juices & iced classics' },
  { id: 'breakfast', name: 'Breakfast', blurb: 'Served all day' },
  { id: 'kitchen', name: 'Sandwiches & Grill', blurb: 'Made to order' },
  { id: 'pastry', name: 'Pastries & Desserts', blurb: 'Baked each morning' },
];

const img = (id) => `https://images.unsplash.com/photo-${id}?w=800&q=80&auto=format&fit=crop`;

export const PRODUCTS = [
  // Coffee
  {
    id: 'bunna-traditional',
    name: 'Bunna — Ethiopian Coffee',
    description: 'Traditional dark roast brewed in a clay jebena, served in small cups with a hint of rue leaf.',
    price: 70,
    categoryId: 'coffee',
    image: img('1509042239860-f550ce710b93'),
    tags: ['Signature'],
  },
  {
    id: 'macchiato',
    name: 'Macchiato',
    description: 'Espresso with a thick crown of steamed milk foam — the Addis classic.',
    price: 85,
    categoryId: 'coffee',
    image: img('1495474472287-4d71bcdd2085'),
  },
  {
    id: 'cappuccino',
    name: 'Cappuccino',
    description: 'Double shot of house espresso, textured milk and a dusting of cocoa.',
    price: 105,
    categoryId: 'coffee',
    image: img('1442512595331-e89e73853f31'),
  },
  {
    id: 'cafe-latte',
    name: 'Café Latte',
    description: 'Velvety steamed milk poured over a single-origin Yirgacheffe shot.',
    price: 110,
    categoryId: 'coffee',
    image: img('1541167760496-1628856ab772'),
  },
  {
    id: 'americano',
    name: 'Americano',
    description: 'Long black made with freshly ground house blend. Hot or iced.',
    price: 80,
    categoryId: 'coffee',
    image: img('1511920170033-f8396924c348'),
  },

  // Tea
  {
    id: 'spiced-tea',
    name: 'Spiced Black Tea',
    description: 'Kenyan black tea steeped with cinnamon, clove, cardamom and a slice of orange.',
    price: 60,
    categoryId: 'tea',
    image: img('1544787219-7f47ccb76574'),
  },
  {
    id: 'mint-tea',
    name: 'Fresh Mint & Ginger Tea',
    description: 'Garden mint and crushed ginger in boiling water. Light and restorative.',
    price: 65,
    categoryId: 'tea',
    image: img('1576092768241-dec231879fc3'),
  },
  {
    id: 'macchiato-green',
    name: 'Green Tea Latte',
    description: 'Stone-ground matcha whisked with warm milk and a touch of honey.',
    price: 120,
    categoryId: 'tea',
    image: img('1576092768241-dec231879fc3'),
  },

  // Cold drinks
  {
    id: 'avocado-juice',
    name: 'Avocado Juice',
    description: 'Ripe avocado blended with milk, lime and honey. Thick and silky.',
    price: 130,
    categoryId: 'cold',
    image: img('1572442388796-11668a67e53d'),
  },
  {
    id: 'spris',
    name: 'Spris — Avocado & Mango',
    description: 'Layered avocado and mango juice, the house favourite on warm afternoons.',
    price: 145,
    categoryId: 'cold',
    image: img('1613478223719-2ab802602423'),
  },
  {
    id: 'iced-latte',
    name: 'Iced Latte',
    description: 'Cold-poured espresso over milk and ice, finished with a vanilla note.',
    price: 120,
    categoryId: 'cold',
    image: img('1513558161293-cdaf765ed2fd'),
  },

  // Breakfast
  {
    id: 'firfir',
    name: 'Enkulal Firfir',
    description: 'Torn injera and scrambled eggs simmered in berbere and spiced butter.',
    price: 170,
    categoryId: 'breakfast',
    image: img('1525351484163-7529414344d8'),
    tags: ['Popular'],
  },
  {
    id: 'chechebsa',
    name: 'Chechebsa',
    description: 'Shredded flatbread tossed in spiced butter and berbere, served with honey.',
    price: 160,
    categoryId: 'breakfast',
    image: img('1482049016688-2d3e1b311543'),
  },
  {
    id: 'ful-medames',
    name: 'Ful Medames',
    description: 'Slow-cooked fava beans with olive oil, tomato, onion and fresh bread.',
    price: 150,
    categoryId: 'breakfast',
    image: img('1509440159596-0249088772ff'),
  },
  {
    id: 'avocado-toast',
    name: 'Avocado Toast',
    description: 'Sourdough toast, smashed avocado, chilli flakes and a soft-poached egg.',
    price: 185,
    categoryId: 'breakfast',
    image: img('1482049016688-2d3e1b311543'),
  },

  // Sandwiches & grill
  {
    id: 'enkulal-sandwich',
    name: 'Egg & Cheese Sandwich',
    description: 'Fluffy omelette with cheddar in a toasted roll. A breakfast ritual.',
    price: 145,
    categoryId: 'kitchen',
    image: img('1528735602780-2552fd46c7af'),
  },
  {
    id: 'sheger-burger',
    name: 'Sheger Beef Burger',
    description: 'Char-grilled beef patty, aged cheese, lettuce and house sauce with fries.',
    price: 260,
    categoryId: 'kitchen',
    image: img('1568901346375-23c9450c58cd'),
  },
  {
    id: 'club-sandwich',
    name: 'Club Sandwich',
    description: 'Triple-decker chicken, bacon, tomato and mayo with a side of greens.',
    price: 240,
    categoryId: 'kitchen',
    image: img('1550547660-d9450f859349'),
  },
  {
    id: 'tibs',
    name: 'Beef Tibs',
    description: 'Pan-seared beef with onion, rosemary and awaze sauce, served with injera.',
    price: 340,
    categoryId: 'kitchen',
    image: img('1544025162-d76694265947'),
  },

  // Pastries
  {
    id: 'butter-croissant',
    name: 'Butter Croissant',
    description: 'Hand-laminated, sugar-glazed and baked fresh every morning.',
    price: 90,
    categoryId: 'pastry',
    image: img('1509440159596-0249088772ff'),
  },
  {
    id: 'honey-cake',
    name: 'Honey Cake',
    description: 'Moist spiced cake layered with wild honey and toasted nuts.',
    price: 140,
    categoryId: 'pastry',
    image: img('1551024506-0bccd828d307'),
  },
  {
    id: 'cheesecake',
    name: 'Classic Cheesecake',
    description: 'Baked vanilla cheesecake on a butter biscuit base with berry compote.',
    price: 190,
    categoryId: 'pastry',
    image: img('1551024506-0bccd828d307'),
  },
];

export const ORDER_STATUSES = ['new', 'accepted', 'preparing', 'ready', 'completed'];

export const STATUS_LABELS = {
  new: 'New',
  accepted: 'Accepted',
  preparing: 'Preparing',
  ready: 'Ready',
  completed: 'Completed',
};

export function findProduct(productId) {
  return PRODUCTS.find((p) => p.id === productId) || null;
}
