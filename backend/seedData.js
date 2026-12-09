const Food = require('./models/Food');
const User = require('./models/User');
const bcrypt = require('bcryptjs');

const sampleFoods = [
    { name: 'Zinger Crunch Burger', description: 'Crispy fried chicken fillet with spicy mayo, iceberg lettuce, and melted cheddar.', price: 650, image: '/menu/menu-1-zinger-crunch-burger.jpg', category: 'Burger' },
    { name: 'Double Smash Beef Burger', description: 'Two flame-grilled beef patties with caramelized onions and house signature sauce.', price: 890, image: '/menu/menu-2-double-smash-beef-burger.jpg', category: 'Burger' },
    { name: 'Classic Cheeseburger', description: 'All-beef patty with American cheese, pickles, onions, ketchup, and mustard on a toasted bun.', price: 720, image: '/menu/menu-3-classic-cheeseburger.jpg', category: 'Burger' },
    { name: 'Chicken Bacon Ranch Burger', description: 'Grilled chicken breast, crispy bacon, ranch dressing, and mozzarella cheese.', price: 780, image: '/menu/menu-4-chicken-bacon-ranch-burger.jpg', category: 'Burger' },
    { name: 'Fajita Supreme Pizza', description: 'Loaded with spicy marinated chicken, bell peppers, olives, onions, and mozzarella.', price: 1450, image: '/menu/menu-5-fajita-supreme-pizza.jpg', category: 'Pizza' },
    { name: 'Pepperoni Feast Pizza', description: 'Classic stone-baked crust topped with beef pepperoni and extra mozzarella cheese.', price: 1550, image: '/menu/menu-6-pepperoni-feast-pizza.jpg', category: 'Pizza' },
    { name: 'Margherita Classic', description: 'Fresh mozzarella, San Marzano tomatoes, basil, and a drizzle of extra-virgin olive oil.', price: 1320, image: '/menu/menu-7-margherita-classic.jpg', category: 'Pizza' },
    { name: 'Vegetable Lovers Pizza', description: 'Red onion, bell peppers, mushrooms, black olives, and roasted cherry tomatoes.', price: 1480, image: '/menu/menu-8-vegetable-lovers-pizza.jpg', category: 'Pizza' },
    { name: 'Loaded Masala Fries', description: 'Golden crispy fries tossed in peri-peri seasoning and drizzled with cheese sauce.', price: 380, image: '/menu/menu-9-loaded-masala-fries.jpg', category: 'Sides' },
    { name: 'Garlic Knots', description: 'Warm dough knots tossed in garlic butter, parsley, and parmesan, served with marinara.', price: 320, image: '/menu/menu-10-garlic-knots.jpg', category: 'Sides' },
    { name: 'Mozzarella Sticks', description: 'Breaded deep-fried mozzarella sticks with warm marinara dipping sauce.', price: 410, image: '/menu/menu-11-mozzarella-sticks.jpg', category: 'Sides' },
    { name: 'Mint Margarita', description: 'Refreshing chilled blend of fresh mint leaves, lime juice, and sparkling soda.', price: 250, image: '/menu/menu-12-mint-margarita.jpg', category: 'Drinks' },
    { name: 'Peach Iced Tea', description: 'House-brewed black tea with peach puree and a splash of lemon.', price: 200, image: '/menu/menu-13-peach-iced-tea.jpg', category: 'Drinks' },
    { name: 'Classic Cola', description: 'Cold carbonated soft drink with real cola flavor.', price: 180, image: '/menu/menu-14-classic-cola.jpg', category: 'Drinks' }
];

/**
 * Seed menu items and an admin user if they don't exist yet.
 * Safe to call on every server start (idempotent).
 */
async function seedIfEmpty({ log = console.log } = {}) {
    const existing = await Food.countDocuments();
    if (existing > 0) {
        log(`Menu already has ${existing} items; skipping seed.`);
    } else {
        await Food.insertMany(sampleFoods);
        log(`Seeded ${sampleFoods.length} sample menu items.`);
    }

    const adminEmail = process.env.SEED_ADMIN_EMAIL || 'admin@feastmate.com';
    const adminPassword = process.env.SEED_ADMIN_PASSWORD;
    if (!adminPassword) {
        log('SEED_ADMIN_PASSWORD not set; skipping admin creation.');
        return;
    }
    const adminExists = await User.findOne({ email: adminEmail });
    if (!adminExists) {
        await User.create({
            name: 'FeastMate Admin',
            email: adminEmail,
            password: await bcrypt.hash(adminPassword, 10),
            role: 'admin'
        });
        log(`Created admin user: ${adminEmail}.`);
    } else {
        log(`Admin user already exists: ${adminEmail}.`);
    }
}

module.exports = { seedIfEmpty, sampleFoods };
