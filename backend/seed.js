const mongoose = require('mongoose');
const dotenv = require('dotenv');
const bcrypt = require('bcryptjs');
const Food = require('./models/Food');
const User = require('./models/User');

dotenv.config();

const sampleFoods = [
    { name: 'Zinger Crunch Burger', description: 'Crispy fried chicken fillet with spicy mayo, iceberg lettuce, and melted cheddar.', price: 650, category: 'Burger', image: '/menu/menu-1-zinger-crunch-burger.svg' },
    { name: 'Double Smash Beef Burger', description: 'Two flame-grilled beef patties with caramelized onions and house signature sauce.', price: 890, category: 'Burger', image: '/menu/menu-2-double-smash-beef-burger.svg' },
    { name: 'Classic Cheeseburger', description: 'All-beef patty with American cheese, pickles, onions, ketchup, and mustard on a toasted bun.', price: 720, category: 'Burger', image: '/menu/menu-3-classic-cheeseburger.svg' },
    { name: 'Chicken Bacon Ranch Burger', description: 'Grilled chicken breast, crispy bacon, ranch dressing, and mozzarella cheese.', price: 780, category: 'Burger', image: '/menu/menu-4-chicken-bacon-ranch-burger.svg' },
    { name: 'Fajita Supreme Pizza', description: 'Loaded with spicy marinated chicken, bell peppers, olives, onions, and mozzarella.', price: 1450, category: 'Pizza', image: '/menu/menu-5-fajita-supreme-pizza.svg' },
    { name: 'Pepperoni Feast Pizza', description: 'Classic stone-baked crust topped with beef pepperoni and extra mozzarella cheese.', price: 1550, category: 'Pizza', image: '/menu/menu-6-pepperoni-feast-pizza.svg' },
    { name: 'Margherita Classic', description: 'Fresh mozzarella, San Marzano tomatoes, basil, and a drizzle of extra-virgin olive oil.', price: 1320, category: 'Pizza', image: '/menu/menu-7-margherita-classic.svg' },
    { name: 'Vegetable Lovers Pizza', description: 'Red onion, bell peppers, mushrooms, black olives, and roasted cherry tomatoes.', price: 1480, category: 'Pizza', image: '/menu/menu-8-vegetable-lovers-pizza.svg' },
    { name: 'Loaded Masala Fries', description: 'Golden crispy fries tossed in peri-peri seasoning and drizzled with cheese sauce.', price: 380, category: 'Sides', image: '/menu/menu-9-loaded-masala-fries.svg' },
    { name: 'Garlic Knots', description: 'Warm dough knots tossed in garlic butter, parsley, and parmesan, served with marinara.', price: 320, category: 'Sides', image: '/menu/menu-10-garlic-knots.svg' },
    { name: 'Mozzarella Sticks', description: 'Breaded deep-fried mozzarella sticks with warm marinara dipping sauce.', price: 410, category: 'Sides', image: '/menu/menu-11-mozzarella-sticks.svg' },
    { name: 'Mint Margarita', description: 'Refreshing chilled blend of fresh mint leaves, lime juice, and sparkling soda.', price: 250, category: 'Drinks', image: '/menu/menu-12-mint-margarita.svg' },
    { name: 'Peach Iced Tea', description: 'House-brewed black tea with peach puree and a splash of lemon.', price: 200, category: 'Drinks', image: '/menu/menu-13-peach-iced-tea.svg' },
    { name: 'Classic Cola', description: 'Cold carbonated soft drink with real cola flavor.', price: 180, category: 'Drinks', image: '/menu/menu-14-classic-cola.svg' }
];

async function seedDatabase() {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log('Connected to MongoDB...');
        const existingFoods = await Food.countDocuments();
        if (existingFoods === 0) {
            await Food.insertMany(sampleFoods);
            console.log('Seeded 14 sample menu items!');
        } else {
            console.log(`Menu already has ${existingFoods} items; skipping food seed.`);
        }
        const adminEmail = process.env.SEED_ADMIN_EMAIL || 'admin@feastmate.com';
        const adminExists = await User.findOne({ email: adminEmail });
        if (!adminExists) {
            const adminPassword = process.env.SEED_ADMIN_PASSWORD;
            if (!adminPassword) {
                throw new Error('Set SEED_ADMIN_PASSWORD before seeding a new admin account.');
            }
            const hashedPassword = await bcrypt.hash(adminPassword, 12);
            await User.create({
                name: 'FeastMate Admin',
                email: adminEmail,
                password: hashedPassword,
                role: 'admin'
            });
            console.log('Created admin user: ' + adminEmail + ' (password from SEED_ADMIN_PASSWORD)');
        }
        process.exit(0);
    } catch (error) {
        console.error('Seed error:', error);
        process.exit(1);
    }
}

seedDatabase();
