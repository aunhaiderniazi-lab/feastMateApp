/**
 * API integration tests. Each run boots a real in-memory MongoDB, so the
 * whole surface (auth, menu, orders, group orders, chatbot) is exercised
 * against actual database queries.
 */
const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { MongoMemoryServer } = require('mongodb-memory-server');
const mongoose = require('mongoose');
const request = require('supertest');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret';
process.env.CHATBOT_ML_URL = 'http://127.0.0.1:1';

const app = require('../app');
const User = require('../models/User');
const Food = require('../models/Food');
const Order = require('../models/Order');
const GroupOrder = require('../models/GroupOrder');

let mongo;

before(async () => {
    mongo = await MongoMemoryServer.create();
    await mongoose.connect(mongo.getUri(), { dbName: 'feastmate-test' });
});

after(async () => {
    await mongoose.disconnect();
    await mongo.stop();
});

beforeEach(async () => {
    await Promise.all([
        User.deleteMany({}),
        Food.deleteMany({}),
        Order.deleteMany({}),
        GroupOrder.deleteMany({})
    ]);
});

/* ------------------------------------------------------------------ */
/* helpers                                                             */
/* ------------------------------------------------------------------ */

const makeUser = async (overrides = {}) => {
    const payload = {
        name: 'Test User',
        email: `user${Date.now()}${Math.random()}@test.dev`,
        password: 'password123',
        ...overrides
    };
    const response = await request(app).post('/api/auth/register').send(payload);
    assert.equal(response.status, 201, JSON.stringify(response.body));
    return { ...response.body, password: payload.password, token: response.body.token };
};

const makeAdmin = async () => {
    const admin = await makeUser({ email: `admin${Date.now()}@test.dev`, name: 'Admin' });
    await User.updateOne({ _id: admin._id }, { role: 'admin' });
    const login = await request(app)
        .post('/api/auth/login')
        .send({ email: admin.email, password: admin.password });
    assert.equal(login.status, 200);
    return { ...login.body, token: login.body.token };
};

const makeFood = async (overrides = {}) => {
    return Food.create({
        name: 'Zinger Burger',
        description: 'Crispy chicken',
        price: 650,
        image: 'https://example.com/burger.jpg',
        category: 'Burger',
        ...overrides
    });
};

/* ------------------------------------------------------------------ */
/* health + basics                                                     */
/* ------------------------------------------------------------------ */

test('health reports the database as connected', async () => {
    const response = await request(app).get('/health');
    assert.equal(response.status, 200);
    assert.equal(response.body.status, 'ok');
    assert.equal(response.body.db, 'connected');
});

test('unknown routes return 404 JSON instead of HTML', async () => {
    const response = await request(app).get('/api/nope');
    assert.equal(response.status, 404);
    assert.match(response.body.message, /not found/i);
});

test('responses do not advertise Express', async () => {
    const response = await request(app).get('/');
    assert.equal(response.headers['x-powered-by'], undefined);
});

/* ------------------------------------------------------------------ */
/* auth                                                                */
/* ------------------------------------------------------------------ */

test('register hashes the password and never returns it', async () => {
    const email = `hash${Date.now()}@test.dev`;
    const response = await request(app)
        .post('/api/auth/register')
        .send({ name: 'Hasher', email, password: 'supersecret1' });

    assert.equal(response.status, 201);
    assert.ok(response.body.token);
    assert.equal(response.body.password, undefined, 'response must not echo the password');

    const stored = await User.findOne({ email });
    assert.notEqual(stored.password, 'supersecret1');
    assert.match(stored.password, /^\$2[aby]\$/);
});

test('duplicate email registration returns 409', async () => {
    const user = await makeUser();
    const again = await request(app)
        .post('/api/auth/register')
        .send({ name: 'Copy', email: user.email, password: 'password123' });
    assert.equal(again.status, 409);
});

test('short passwords are rejected', async () => {
    const response = await request(app)
        .post('/api/auth/register')
        .send({ name: 'Short', email: 'short@test.dev', password: 'abc' });
    assert.equal(response.status, 400);
});

test('login rejects a wrong password', async () => {
    const user = await makeUser();
    const response = await request(app)
        .post('/api/auth/login')
        .send({ email: user.email, password: 'wrong-password' });
    assert.equal(response.status, 401);
});

test('protected routes reject a missing token', async () => {
    const response = await request(app).post('/api/orders/place').send({});
    assert.equal(response.status, 401);
});

/* ------------------------------------------------------------------ */
/* menu                                                                */
/* ------------------------------------------------------------------ */

test('menu is public but writes require an admin', async () => {
    const food = await makeFood();

    const list = await request(app).get('/api/foods');
    assert.equal(list.status, 200);
    assert.equal(list.body.length, 1);

    const user = await makeUser();
    const denied = await request(app)
        .post('/api/foods/add')
        .set('Authorization', `Bearer ${user.token}`)
        .send({ name: 'Fries', price: 300, category: 'Sides' });
    assert.equal(denied.status, 403);

    const admin = await makeAdmin();
    const created = await request(app)
        .post('/api/foods/add')
        .set('Authorization', `Bearer ${admin.token}`)
        .send({ name: 'Fries', price: 300, category: 'Sides' });
    assert.equal(created.status, 201);

    const removed = await request(app)
        .delete(`/api/foods/${food._id}`)
        .set('Authorization', `Bearer ${admin.token}`);
    assert.equal(removed.status, 200);
});

test('prices must be positive numbers', async () => {
    const admin = await makeAdmin();
    const response = await request(app)
        .post('/api/foods/add')
        .set('Authorization', `Bearer ${admin.token}`)
        .send({ name: 'Free Food', price: -5, category: 'Sides' });
    assert.equal(response.status, 400);
});

test('a malformed id returns 400, not 500', async () => {
    const admin = await makeAdmin();
    const response = await request(app)
        .delete('/api/foods/not-an-object-id')
        .set('Authorization', `Bearer ${admin.token}`);
    assert.equal(response.status, 400);
});

/* ------------------------------------------------------------------ */
/* orders                                                              */
/* ------------------------------------------------------------------ */

test('placing an order prices items from the database, not the client', async () => {
    const food = await makeFood({ price: 650 });
    const user = await makeUser();

    const response = await request(app)
        .post('/api/orders/place')
        .set('Authorization', `Bearer ${user.token}`)
        .send({
            items: [{ _id: food._id.toString(), name: 'Hacked', price: 1, qty: 2 }],
            address: '12 Mall Road, Rawalpindi',
            paymentMethod: 'Cash on Delivery'
        });

    assert.equal(response.status, 201);
    // 650 * 2, not 1 * 2
    assert.equal(response.body.order.totalAmount, 1300);
    assert.equal(response.body.order.items[0].name, 'Zinger Burger');
});

test('an order cannot be placed for another user via the body', async () => {
    const food = await makeFood();
    const attacker = await makeUser();
    const victim = await makeUser();

    const response = await request(app)
        .post('/api/orders/place')
        .set('Authorization', `Bearer ${attacker.token}`)
        .send({
            userId: victim._id.toString(),
            items: [{ _id: food._id.toString(), qty: 1 }],
            address: 'Somewhere'
        });

    assert.equal(response.status, 201);
    assert.equal(response.body.order.user, attacker._id.toString());
});

test('users cannot read another user\'s orders', async () => {
    const user = await makeUser();
    const other = await makeUser();

    const response = await request(app)
        .get(`/api/orders/user/${other._id}`)
        .set('Authorization', `Bearer ${user.token}`);

    assert.equal(response.status, 403);
});

test('admins can list every order and change its status', async () => {
    const food = await makeFood();
    const user = await makeUser();
    const admin = await makeAdmin();

    const place = await request(app)
        .post('/api/orders/place')
        .set('Authorization', `Bearer ${user.token}`)
        .send({ items: [{ _id: food._id.toString(), qty: 1 }], address: 'Addr' });
    assert.equal(place.status, 201);

    const all = await request(app)
        .get('/api/orders/all')
        .set('Authorization', `Bearer ${admin.token}`);
    assert.equal(all.status, 200);
    assert.equal(all.body.length, 1);

    const updated = await request(app)
        .put(`/api/orders/${place.body.order._id}/status`)
        .set('Authorization', `Bearer ${admin.token}`)
        .send({ status: 'Preparing' });
    assert.equal(updated.status, 200);
    assert.equal(updated.body.order.status, 'Preparing');

    const invalid = await request(app)
        .put(`/api/orders/${place.body.order._id}/status`)
        .set('Authorization', `Bearer ${admin.token}`)
        .send({ status: 'Teleported' });
    assert.equal(invalid.status, 400);
});

/* ------------------------------------------------------------------ */
/* group orders                                                        */
/* ------------------------------------------------------------------ */

test('group order: create, join, share a cart, split the bill and check out', async () => {
    const food = await makeFood({ price: 500 });
    const host = await makeUser({ name: 'Host' });
    const guest = await makeUser({ name: 'Guest' });

    const created = await request(app)
        .post('/api/group-orders/rooms')
        .set('Authorization', `Bearer ${host.token}`);
    assert.equal(created.status, 201);

    const roomCode = created.body.room.roomCode;
    assert.match(roomCode, /^FEAST-[A-F0-9]{8}$/);

    const joined = await request(app)
        .post(`/api/group-orders/rooms/${roomCode}/join`)
        .set('Authorization', `Bearer ${guest.token}`)
        .send({ memberName: 'Guest' });
    assert.equal(joined.status, 200);
    assert.equal(joined.body.room.members.length, 2);

    for (const user of [host, guest]) {
        const added = await request(app)
            .post(`/api/group-orders/rooms/${roomCode}/items`)
            .set('Authorization', `Bearer ${user.token}`)
            .send({ foodId: food._id.toString(), qty: 2 });
        assert.equal(added.status, 200);
    }

    const details = await request(app)
        .get(`/api/group-orders/rooms/${roomCode}`)
        .set('Authorization', `Bearer ${host.token}`);
    assert.equal(details.status, 200);
    // One line per member keeps the split visible: 2 x 500 each.
    assert.equal(details.body.cartItems.length, 2);
    const total = details.body.cartItems.reduce((sum, item) => sum + item.price * item.qty, 0);
    assert.equal(total, 2000);

    const checkout = await request(app)
        .post(`/api/group-orders/rooms/${roomCode}/checkout`)
        .set('Authorization', `Bearer ${host.token}`)
        .send({ address: 'Blue Area, Islamabad', paymentMethod: 'Card' });
    assert.equal(checkout.status, 201);
    assert.equal(checkout.body.order.totalAmount, 2000);
    assert.equal(checkout.body.order.isGroupOrder, true);

    // The room can only be placed once.
    const second = await request(app)
        .post(`/api/group-orders/rooms/${roomCode}/checkout`)
        .set('Authorization', `Bearer ${host.token}`)
        .send({ address: 'Blue Area, Islamabad' });
    assert.equal(second.status, 404);
});

test('a non-member cannot read a group room', async () => {
    const host = await makeUser({ name: 'Host' });
    const outsider = await makeUser({ name: 'Outsider' });

    const created = await request(app)
        .post('/api/group-orders/rooms')
        .set('Authorization', `Bearer ${host.token}`);

    const response = await request(app)
        .get(`/api/group-orders/rooms/${created.body.room.roomCode}`)
        .set('Authorization', `Bearer ${outsider.token}`);

    assert.equal(response.status, 403);
});

test('an empty group cart cannot be checked out', async () => {
    const host = await makeUser({ name: 'Host' });
    const created = await request(app)
        .post('/api/group-orders/rooms')
        .set('Authorization', `Bearer ${host.token}`);

    const response = await request(app)
        .post(`/api/group-orders/rooms/${created.body.room.roomCode}/checkout`)
        .set('Authorization', `Bearer ${host.token}`)
        .send({ address: 'Anywhere' });

    assert.equal(response.status, 400);
});

/* ------------------------------------------------------------------ */
/* chatbot                                                             */
/* ------------------------------------------------------------------ */

test('chat falls back to the rule engine when the ML service is down', async () => {
    const response = await request(app).post('/api/chat/message').send({ message: 'hello there' });
    assert.equal(response.status, 200);
    assert.equal(response.body.intent, 'greeting');
    assert.match(response.body.reply, /assistant/i);
});

test('chat answers menu questions from the database', async () => {
    await makeFood({ name: 'Pepperoni Feast', price: 1550, category: 'Pizza' });
    const response = await request(app).post('/api/chat/message').send({ message: 'show me the menu' });
    assert.equal(response.status, 200);
    assert.match(response.body.reply, /Pepperoni Feast/);
});

test('chat requires a message', async () => {
    const response = await request(app).post('/api/chat/message').send({ message: '   ' });
    assert.equal(response.status, 400);
});
