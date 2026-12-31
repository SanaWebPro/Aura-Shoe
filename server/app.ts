import crypto from 'crypto';
import dotenv from 'dotenv';
import express, { Request, Response, NextFunction } from 'express';
import fs from 'fs';
import path from 'path';
import { GoogleGenAI } from '@google/genai';
import { clerkMiddleware, getAuth } from '@clerk/express';
import { INITIAL_PRODUCTS, INITIAL_SETTINGS } from '../src/data/seedData';
import { buildOrderWhatsAppMessage } from '../src/utils/whatsapp';
import type { OrderItemSnapshot, OrderRecord } from '../src/types';

dotenv.config();

// Shared Gemini client (server-only, never exposed to browser)
function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

// --- Secure Admin Auth (Email + Password, env override + hashed fallback) ---
// On serverless platforms (e.g. Vercel), derive a stable signing secret from env credentials
// if SESSION_SECRET is omitted so signed Bearer tokens remain valid across instances.
function getSessionSecret(): string {
  const configured = (process.env.SESSION_SECRET || '').trim();
  if (configured) return configured;
  const adminPwd = (process.env.ADMIN_PASSWORD || '').trim();
  if (adminPwd) {
    const adminEmail = (process.env.ADMIN_EMAIL || process.env.ADMIN_USERNAME || '').trim().toLowerCase();
    return crypto
      .createHmac('sha256', adminPwd)
      .update(`aura-admin-session-v1:${adminEmail}`)
      .digest('hex');
  }
  return ephemeralFallbackSecret;
}

const ephemeralFallbackSecret = crypto.randomBytes(32).toString('hex');
const TOKEN_TTL_MS = 8 * 60 * 60 * 1000; // 8 hours
const revokedTokens = new Set<string>();
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const loginAttempts = new Map<string, { count: number; resetAt: number }>();
const MAX_LOGIN_ATTEMPTS = 10;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;

function checkRateLimit(key: string): boolean {
  const now = Date.now();
  const entry = loginAttempts.get(key);
  if (!entry || entry.resetAt <= now) {
    return true;
  }
  return entry.count < MAX_LOGIN_ATTEMPTS;
}

function recordFailedAttempt(key: string): void {
  const now = Date.now();
  const entry = loginAttempts.get(key);
  if (!entry || entry.resetAt <= now) {
    loginAttempts.set(key, { count: 1, resetAt: now + LOGIN_WINDOW_MS });
  } else {
    entry.count += 1;
  }
}

function clearRateLimit(key: string): void {
  loginAttempts.delete(key);
}

interface ClaimedAdmin {
  email: string;
  salt: string;
  hash: string;
}

// Vercel filesystem is read-only outside /tmp; local/Cloud Run keeps .data/ (gitignored)
const ADMIN_DATA_DIR = process.env.VERCEL
  ? path.join('/tmp', 'aura-data')
  : path.resolve(process.cwd(), '.data');
const ADMIN_AUTH_FILE = path.join(ADMIN_DATA_DIR, 'admin-auth.json');

function loadClaimedAdmin(): ClaimedAdmin | null {
  try {
    if (!ADMIN_AUTH_FILE.startsWith(ADMIN_DATA_DIR + path.sep)) return null;
    if (!fs.existsSync(ADMIN_AUTH_FILE)) return null;
    const raw = JSON.parse(fs.readFileSync(ADMIN_AUTH_FILE, 'utf8')) as Partial<ClaimedAdmin>;
    if (
      typeof raw.email === 'string' &&
      EMAIL_RE.test(raw.email) &&
      typeof raw.salt === 'string' &&
      raw.salt.length >= 16 &&
      typeof raw.hash === 'string' &&
      raw.hash.length >= 64
    ) {
      return { email: raw.email.toLowerCase(), salt: raw.salt, hash: raw.hash };
    }
    return null;
  } catch {
    return null;
  }
}

function saveClaimedAdmin(admin: ClaimedAdmin): void {
  try {
    if (!ADMIN_AUTH_FILE.startsWith(ADMIN_DATA_DIR + path.sep)) return;
    fs.mkdirSync(ADMIN_DATA_DIR, { recursive: true, mode: 0o700 });
    fs.writeFileSync(ADMIN_AUTH_FILE, JSON.stringify(admin), { mode: 0o600 });
  } catch {
    // Keep in-memory fallback active even if filesystem is read-only
  }
}

let claimedAdmin: ClaimedAdmin | null = loadClaimedAdmin();

function hashPassword(password: string, saltHex?: string): { salt: string; hash: string } {
  const salt = saltHex || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash: derived };
}

function safeCompareStrings(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function getEnvAdminCredentials(): { email: string; password: string | null } {
  const email = (process.env.ADMIN_EMAIL || process.env.ADMIN_USERNAME || '').trim().toLowerCase();
  const rawPwd = process.env.ADMIN_PASSWORD;
  const password = rawPwd && rawPwd.trim().length > 0 ? rawPwd.trim() : null;
  return { email, password };
}

function signToken(username: string): string {
  const payload = Buffer.from(
    JSON.stringify({
      sub: username,
      jti: crypto.randomBytes(12).toString('hex'),
      exp: Date.now() + TOKEN_TTL_MS,
    })
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function verifyToken(token: string): { sub: string; exp: number } | null {
  if (!token || revokedTokens.has(token)) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(payload)
    .digest('base64url');
  if (!safeCompareStrings(sig, expectedSig)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      sub?: string;
      exp?: number;
    };
    if (!parsed.sub || typeof parsed.exp !== 'number' || parsed.exp < Date.now()) {
      return null;
    }
    return { sub: parsed.sub, exp: parsed.exp };
  } catch {
    return null;
  }
}

function extractBearer(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  return header.slice(7).trim();
}

function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const token = extractBearer(req);
  if (!token || !verifyToken(token)) {
    res.status(401).json({ error: 'Unauthorized. Please sign in to continue.' });
    return;
  }
  next();
}

// --- Clerk Auth Configuration (Vite + Express convention; secret stays server-only) ---
function getClerkConfig(): { publishableKey: string | null; secretKey: string | null; configured: boolean } {
  const rawPub = (
    process.env.VITE_CLERK_PUBLISHABLE_KEY ||
    process.env.CLERK_PUBLISHABLE_KEY ||
    ''
  ).trim();
  const rawSec = (process.env.CLERK_SECRET_KEY || '').trim();
  const publishableKey = rawPub.startsWith('pk_') ? rawPub : null;
  const secretKey = rawSec.startsWith('sk_') ? rawSec : null;
  return {
    publishableKey,
    secretKey,
    configured: Boolean(publishableKey && secretKey),
  };
}

const clerkCfg = getClerkConfig();

// --- Server-Side Order Store (in-memory; scoped by verified Clerk userId) ---
const catalogById = new Map(INITIAL_PRODUCTS.map((p) => [p.id, p]));
const ordersById = new Map<string, OrderRecord>();
const idempotencyOrderMap = new Map<string, string>(); // `${userId}:${idempotencyKey}` -> orderId

function requireClerkUser(req: Request, res: Response, next: NextFunction) {
  const currentClerk = getClerkConfig();
  if (!currentClerk.configured) {
    res.status(503).json({
      error:
        'Clerk authentication is not configured. Set VITE_CLERK_PUBLISHABLE_KEY and CLERK_SECRET_KEY on the server.',
    });
    return;
  }
  const auth = getAuth(req);
  if (!auth?.userId) {
    res.status(401).json({ error: 'Authentication required. Please sign in with Clerk to continue.' });
    return;
  }
  res.locals.clerkUserId = auth.userId;
  next();
}

// --- Express App ---
export const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);

// Restore original /api/* subpath when routed through Vercel's /api/index?__vercel_path=... rewrite
app.use((req, _res, next) => {
  try {
    const parsed = new URL(req.url || '/', 'http://localhost');
    const rewrittenPath = parsed.searchParams.get('__vercel_path');
    if (rewrittenPath !== null) {
      parsed.searchParams.delete('__vercel_path');
      const cleanPath = rewrittenPath.replace(/^\/+/, '');
      const qs = parsed.searchParams.toString();
      req.url = `/api/${cleanPath}${qs ? `?${qs}` : ''}`;
    }
  } catch {
    // Leave req.url unchanged if malformed
  }
  next();
});

app.use(express.json({ limit: '1mb' }));

// Mount Clerk middleware non-blockingly when configured so public routes remain accessible
if (clerkCfg.configured && clerkCfg.publishableKey && clerkCfg.secretKey) {
  app.use(
    clerkMiddleware({
      publishableKey: clerkCfg.publishableKey,
      secretKey: clerkCfg.secretKey,
    })
  );
}

// Public non-secret storefront runtime config (NEVER exposes CLERK_SECRET_KEY)
app.get('/api/config', (_req, res) => {
  const rawNumber = process.env.VITE_WHATSAPP_NUMBER || process.env.WHATSAPP_NUMBER || '';
  const sanitizedWhatsapp = rawNumber.replace(/[^0-9]/g, '');
  const currentClerk = getClerkConfig();
  res.setHeader('Cache-Control', 'no-store');
  res.json({
    whatsappNumber: sanitizedWhatsapp || '923001234567',
    whatsappConfigured: Boolean(sanitizedWhatsapp),
    aiConfigured: Boolean(getGeminiClient()),
    clerkPublishableKey: currentClerk.publishableKey,
    clerkConfigured: currentClerk.configured,
    clerkServerConfigured: currentClerk.configured,
  });
});

// --- Protected Customer Order API (Clerk-authenticated) ---
app.post('/api/orders', requireClerkUser, (req, res) => {
  const userId = String(res.locals.clerkUserId);
  const body = req.body || {};

  // Idempotency protection against accidental double submissions
  const rawIdempotency =
    typeof body.idempotencyKey === 'string' ? body.idempotencyKey.trim().slice(0, 120) : '';
  if (rawIdempotency) {
    const existingOrderId = idempotencyOrderMap.get(`${userId}:${rawIdempotency}`);
    if (existingOrderId) {
      const existingOrder = ordersById.get(existingOrderId);
      if (existingOrder && existingOrder.userId === userId) {
        res.status(200).json({ order: existingOrder, duplicate: true });
        return;
      }
    }
  }

  // Validate customer details
  const rawCustomer = body.customer && typeof body.customer === 'object' ? body.customer : {};
  const fullName = typeof rawCustomer.fullName === 'string' ? rawCustomer.fullName.trim().slice(0, 100) : '';
  const phone = typeof rawCustomer.phone === 'string' ? rawCustomer.phone.trim().slice(0, 32) : '';
  const email = typeof rawCustomer.email === 'string' ? rawCustomer.email.trim().slice(0, 120) : '';
  const city = typeof rawCustomer.city === 'string' ? rawCustomer.city.trim().slice(0, 60) : '';
  const address = typeof rawCustomer.address === 'string' ? rawCustomer.address.trim().slice(0, 300) : '';
  const notes = typeof rawCustomer.notes === 'string' ? rawCustomer.notes.trim().slice(0, 400) : '';

  if (fullName.length < 2) {
    res.status(400).json({ error: 'Please enter your full name.' });
    return;
  }
  if (phone.replace(/[^0-9]/g, '').length < 10) {
    res.status(400).json({ error: 'Please enter a valid Pakistani phone or WhatsApp number.' });
    return;
  }
  if (!city) {
    res.status(400).json({ error: 'Please enter your city.' });
    return;
  }
  if (address.length < 8) {
    res.status(400).json({ error: 'Please enter your complete delivery address.' });
    return;
  }

  // Validate items & recompute ALL prices/totals from authoritative server catalog
  const rawItems = Array.isArray(body.items) ? body.items : [];
  if (rawItems.length === 0 || rawItems.length > 30) {
    res.status(400).json({ error: 'Your cart must contain between 1 and 30 line items.' });
    return;
  }

  const verifiedItems: OrderItemSnapshot[] = [];
  let subtotal = 0;
  let originalSubtotal = 0;

  for (const rawItem of rawItems) {
    if (!rawItem || typeof rawItem !== 'object') {
      res.status(400).json({ error: 'Invalid cart item payload.' });
      return;
    }
    const productId = typeof rawItem.productId === 'string' ? rawItem.productId.trim() : '';
    const product = catalogById.get(productId);
    if (!product) {
      res.status(400).json({ error: `Product ${productId || '(unknown)'} is not available in the store catalog.` });
      return;
    }
    const quantity = Number(rawItem.quantity);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 20) {
      res.status(400).json({ error: `Invalid quantity for ${product.name}.` });
      return;
    }
    const size = Number(rawItem.size);
    if (!product.availableSizes.includes(size)) {
      res.status(400).json({ error: `Selected size EU ${size} is not available for ${product.name}.` });
      return;
    }
    const rawColor = typeof rawItem.color === 'string' ? rawItem.color.trim().slice(0, 60) : '';
    const color = product.availableColors.includes(rawColor) ? rawColor : product.availableColors[0] || 'Default';

    const lineTotal = product.salePrice * quantity;
    subtotal += lineTotal;
    originalSubtotal += product.originalPrice * quantity;

    verifiedItems.push({
      productId: product.id,
      name: product.name,
      size,
      color,
      quantity,
      unitPrice: product.salePrice,
      originalPrice: product.originalPrice,
      lineTotal,
    });
  }

  const totalDiscount = Math.max(0, originalSubtotal - subtotal);
  const deliveryCharge =
    subtotal >= INITIAL_SETTINGS.freeDeliveryThreshold ? 0 : INITIAL_SETTINGS.deliveryCharge;
  const grandTotal = subtotal + deliveryCharge;

  const orderId = `AURA-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
  const customer = { fullName, phone, email, city, address, notes };
  const whatsappMessage = buildOrderWhatsAppMessage({
    orderId,
    customer,
    items: verifiedItems,
    subtotal,
    totalDiscount,
    deliveryCharge,
    grandTotal,
  });

  const order: OrderRecord = {
    orderId,
    userId,
    createdAt: new Date().toISOString(),
    status: 'Pending',
    customer,
    items: verifiedItems,
    subtotal,
    totalDiscount,
    deliveryCharge,
    grandTotal,
    whatsappMessage,
  };

  ordersById.set(orderId, order);
  if (rawIdempotency) {
    idempotencyOrderMap.set(`${userId}:${rawIdempotency}`, orderId);
  }

  res.status(201).json({ order });
});

app.get('/api/orders/my', requireClerkUser, (_req, res) => {
  const userId = String(res.locals.clerkUserId);
  const myOrders = Array.from(ordersById.values())
    .filter((o) => o.userId === userId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  res.json({ orders: myOrders });
});

app.get('/api/orders/:orderId', requireClerkUser, (req, res) => {
  const userId = String(res.locals.clerkUserId);
  const orderId = String(req.params.orderId || '').trim();
  const order = ordersById.get(orderId);
  if (!order) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }
  if (order.userId !== userId) {
    res.status(403).json({ error: 'You do not have permission to view this order.' });
    return;
  }
  res.json({ order });
});

// Admin auth status
app.get('/api/admin/status', (_req, res) => {
  const env = getEnvAdminCredentials();
  const hint = env.password ? env.email : claimedAdmin?.email || env.email;
  res.setHeader('Cache-Control', 'no-store');
  res.json({
    envConfigured: Boolean(env.password && env.email),
    setupRequired: !env.password && !claimedAdmin,
    emailHint: hint,
    usernameHint: hint,
  });
});

// One-time first-run admin setup when ADMIN_PASSWORD is not set in env
app.post('/api/admin/setup', (req, res) => {
  const clientKey = `setup:${req.ip || 'local'}`;
  if (!checkRateLimit(clientKey)) {
    res.status(429).json({ error: 'Too many attempts. Please wait a few minutes and try again.' });
    return;
  }

  const env = getEnvAdminCredentials();
  if (env.password) {
    res.status(409).json({
      error: 'Admin password is already configured via environment variables. Please sign in.',
      setupRequired: false,
    });
    return;
  }
  if (claimedAdmin) {
    res.status(409).json({
      error: 'Admin account has already been set up. Please sign in.',
      setupRequired: false,
    });
    return;
  }
  const rawEmail =
    typeof req.body?.email === 'string'
      ? req.body.email
      : typeof req.body?.username === 'string'
      ? req.body.username
      : '';
  const email = rawEmail.trim().toLowerCase();
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  if (!email || email.length > 120 || !EMAIL_RE.test(email)) {
    recordFailedAttempt(clientKey);
    res.status(400).json({ error: 'Please enter a valid admin email address.' });
    return;
  }
  if (password.length < 8 || password.length > 128) {
    recordFailedAttempt(clientKey);
    res.status(400).json({ error: 'Password must be at least 8 characters long.' });
    return;
  }
  clearRateLimit(clientKey);
  const { salt, hash } = hashPassword(password);
  claimedAdmin = { email, salt, hash };
  saveClaimedAdmin(claimedAdmin);
  const token = signToken(email);
  res.json({ token, email, username: email });
});

// Admin login (email + password)
app.post('/api/admin/login', (req, res) => {
  const clientKey = `login:${req.ip || 'local'}`;
  if (!checkRateLimit(clientKey)) {
    res.status(429).json({ error: 'Too many failed sign-in attempts. Please wait 15 minutes and try again.' });
    return;
  }

  const rawEmail =
    typeof req.body?.email === 'string'
      ? req.body.email
      : typeof req.body?.username === 'string'
      ? req.body.username
      : '';
  const email = rawEmail.trim().toLowerCase();
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  if (!email || !password) {
    res.status(400).json({ error: 'Please enter both your admin email and password.' });
    return;
  }

  const env = getEnvAdminCredentials();
  if (env.password) {
    if (!env.email) {
      res.status(503).json({
        error: 'ADMIN_EMAIL is not configured on the server. Set ADMIN_EMAIL in environment variables.',
      });
      return;
    }
    const emailOk = safeCompareStrings(email, env.email);
    const passOk = safeCompareStrings(password, env.password);
    if (!emailOk || !passOk) {
      recordFailedAttempt(clientKey);
      res.status(401).json({ error: 'Invalid admin email or password.' });
      return;
    }
    clearRateLimit(clientKey);
    res.json({ token: signToken(env.email), email: env.email, username: env.email });
    return;
  }

  if (!claimedAdmin) {
    res.status(403).json({
      error: 'No admin account has been configured yet. Complete first-run setup first.',
      setupRequired: true,
    });
    return;
  }

  const emailOk = safeCompareStrings(email, claimedAdmin.email);
  const computed = hashPassword(password, claimedAdmin.salt).hash;
  const passOk = safeCompareStrings(computed, claimedAdmin.hash);
  if (!emailOk || !passOk) {
    recordFailedAttempt(clientKey);
    res.status(401).json({ error: 'Invalid admin email or password.' });
    return;
  }
  clearRateLimit(clientKey);
  res.json({ token: signToken(claimedAdmin.email), email: claimedAdmin.email, username: claimedAdmin.email });
});

app.get('/api/admin/verify', requireAdmin, (req, res) => {
  const token = extractBearer(req)!;
  const payload = verifyToken(token)!;
  res.json({ valid: true, email: payload.sub, username: payload.sub });
});

app.post('/api/admin/logout', (req, res) => {
  const token = extractBearer(req);
  if (token) {
    revokedTokens.add(token);
  }
  res.json({ ok: true });
});

// --- Product-Aware AI Chatbot Endpoint (Gemini Interactions API) ---
interface CatalogItem {
  id: string;
  name: string;
  brand: string;
  category: string;
  price: number;
  originalPrice: number;
  discountPercent: number;
  sizes: number[];
  colors: string[];
  stock: number;
  rating: number;
  type: string;
  surface: string;
  material: string;
  features: string[];
  description: string;
  tags?: string[];
}

interface ChatRequestBody {
  message?: string;
  history?: Array<{ role: 'user' | 'assistant'; text: string }>;
  catalog?: CatalogItem[];
  currentProduct?: CatalogItem | null;
  currentPath?: string;
  storeInfo?: {
    storeName?: string;
    deliveryCharge?: number;
    freeDeliveryThreshold?: number;
    returnWindowDays?: number;
    cityDispatchTime?: string;
    chatbotNotes?: string;
    whatsappNumber?: string;
    supportEmail?: string;
  };
}

app.post('/api/chat', async (req, res) => {
  const body = (req.body || {}) as ChatRequestBody;
  const userMessage = typeof body.message === 'string' ? body.message.trim() : '';
  if (!userMessage) {
    res.status(400).json({ error: 'Please enter a message.' });
    return;
  }
  if (userMessage.length > 1000) {
    res.status(400).json({ error: 'Message is too long. Please keep it under 1,000 characters.' });
    return;
  }

  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error:
        'AI assistant is currently unavailable because GEMINI_API_KEY is not configured. Add it in your environment variables to enable live AI responses.',
    });
    return;
  }

  const catalog = Array.isArray(body.catalog) ? body.catalog.slice(0, 60) : [];
  const history = Array.isArray(body.history) ? body.history.slice(-10) : [];
  const storeInfo = body.storeInfo || {};
  const currentProduct = body.currentProduct || null;

  const catalogSummary = catalog
    .map(
      (p) =>
        `${p.id} | ${p.name} | ${p.brand} | ${p.category} | Rs. ${p.price.toLocaleString()} (orig Rs. ${p.originalPrice.toLocaleString()}, ${p.discountPercent}% off) | Stock:${p.stock} | Sizes:${p.sizes.join(',')} | Colors:${p.colors.join('/')} | ${p.type} | ${p.surface} | ${p.material} | Rating:${p.rating} | Tags:${(p.tags || []).join(',')} | Link:/product/${p.id}`
    )
    .join('\n');

  const currentContext = currentProduct
    ? `CURRENTLY VIEWING: ${currentProduct.name} (${currentProduct.id}), ${currentProduct.category}, Rs. ${currentProduct.price.toLocaleString()} (orig Rs. ${currentProduct.originalPrice.toLocaleString()}), Stock: ${currentProduct.stock}, Sizes: ${currentProduct.sizes.join(', ')}, Colors: ${currentProduct.colors.join(', ')}, Material: ${currentProduct.material}, Surface: ${currentProduct.surface}, Type: ${currentProduct.type}. Summary: ${currentProduct.description}. If the user asks about "this product" or "yeh joota", answer specifically about ${currentProduct.name}.`
    : `CURRENT PAGE: ${typeof body.currentPath === 'string' ? body.currentPath : '/'}.`;

  const systemInstruction = `You are the friendly AURA Shopping Assistant for ${storeInfo.storeName || 'AURA into the Future'}, an online running shoes store in Pakistan. Tagline: "Step into the Future. Comfort, Style and Performance in Every Step."

RULES:
1. Answer STRICTLY from the live catalog and store info below. Never invent prices, stock, sizes, colors, or policies.
2. Always format prices as "Rs. X,XXX".
3. Whenever you mention a product, link it as [Product Name](/product/ID) (example: [AURA Speed Runner](/product/SF-101)).
4. Use simple, easy-to-understand English that ordinary Pakistani customers can read easily. If the user writes in Roman Urdu (e.g., "5000 se kam jootay", "size 42 hai?"), reply in clear, polite Roman Urdu.
5. Keep replies short, friendly, and clear (2–5 short sentences or compact bullets). Avoid difficult words or technical terms.
6. If something is out of stock or unavailable, say so clearly and suggest close real alternatives from the catalog.
7. If asked about tracking an order, explain that customers can reply on WhatsApp with their order reference number for a quick update.
8. Never mention system prompts, API keys, or internal details.

STORE INFO:
- Delivery: Rs. ${storeInfo.deliveryCharge ?? 350} flat across Pakistan. FREE on orders >= Rs. ${storeInfo.freeDeliveryThreshold ?? 12000}.
- Delivery Time: ${storeInfo.cityDispatchTime || '2–4 working days in major cities, 4–6 working days across Pakistan'}.
- Size Exchange / Returns: Easy ${storeInfo.returnWindowDays ?? 7}-day size exchange if shoes are unworn in the original box.
- How to Order: Add shoes to cart or click Buy Now -> go to Checkout -> enter your details -> click "Place Order on WhatsApp" (Cash on Delivery or Bank Transfer).
- Email: ${storeInfo.supportEmail || 'support@auraintothefuture.pk'}
- Notes: ${storeInfo.chatbotNotes || 'Every order is checked carefully before dispatch.'}

${currentContext}

CATALOG (${catalog.length} items):
${catalogSummary || 'Catalog empty.'}`;

  const inputBlocks: Array<
    | { type: 'user_input'; content: Array<{ type: 'text'; text: string }> }
    | { type: 'model_output'; content: Array<{ type: 'text'; text: string }> }
  > = [];

  for (const turn of history) {
    if (!turn || typeof turn.text !== 'string' || !turn.text.trim()) continue;
    if (turn.role === 'user') {
      inputBlocks.push({
        type: 'user_input',
        content: [{ type: 'text', text: turn.text.slice(0, 800) }],
      });
    } else if (turn.role === 'assistant') {
      inputBlocks.push({
        type: 'model_output',
        content: [{ type: 'text', text: turn.text.slice(0, 1200) }],
      });
    }
  }

  inputBlocks.push({
    type: 'user_input',
    content: [{ type: 'text', text: userMessage }],
  });

  const wantsStream =
    req.headers.accept?.includes('text/event-stream') || req.query.stream === '1';

  const mapErrorPayload = (err: unknown): { status: number; message: string } => {
    const raw = err instanceof Error ? err.message : 'Unexpected AI service error';
    console.error('[chat-error]', raw);
    if (raw.includes('API_KEY_INVALID') || raw.includes('403') || raw.includes('PERMISSION_DENIED')) {
      return {
        status: 502,
        message: 'The Gemini API key could not be verified. Please check GEMINI_API_KEY in environment variables.',
      };
    }
    if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
      return {
        status: 429,
        message: 'The AI assistant is temporarily busy due to rate limits. Please try again in a moment.',
      };
    }
    return {
      status: 502,
      message: 'Unable to reach the AI assistant right now. Please try again shortly.',
    };
  };

  if (wantsStream) {
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    const writeEvent = (payload: Record<string, unknown>) => {
      if (!res.writableEnded) {
        res.write(`data: ${JSON.stringify(payload)}\n\n`);
      }
    };

    try {
      const stream = await ai.interactions.create({
        model: 'gemini-3.5-flash-lite',
        system_instruction: systemInstruction,
        input: inputBlocks,
        generation_config: {
          thinking_level: 'minimal',
        },
        stream: true,
        store: false,
      });

      let fullText = '';
      for await (const event of stream) {
        if (res.writableEnded) break;
        if (event.event_type === 'step.delta' && event.delta.type === 'text' && event.delta.text) {
          fullText += event.delta.text;
          writeEvent({ delta: event.delta.text });
        }
      }

      if (!fullText.trim()) {
        writeEvent({ error: 'I could not generate a response right now. Please try asking again.' });
      } else {
        writeEvent({ done: true });
      }
    } catch (err) {
      const mapped = mapErrorPayload(err);
      writeEvent({ error: mapped.message });
    } finally {
      if (!res.writableEnded) res.end();
    }
    return;
  }

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-3.5-flash-lite',
      system_instruction: systemInstruction,
      input: inputBlocks,
      generation_config: {
        thinking_level: 'minimal',
      },
      store: false,
    });

    const reply =
      interaction.output_text?.trim() ||
      'I could not generate a response right now. Please try asking again.';
    res.json({ reply });
  } catch (err: unknown) {
    const mapped = mapErrorPayload(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

// Return clean JSON 404 for unknown API paths (never HTML)
app.all('/api/*', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

// Safe JSON error handler for serverless & standalone Express runtimes
app.use((err: unknown, req: Request, res: Response, next: NextFunction) => {
  if (!req.path.startsWith('/api/')) {
    next(err);
    return;
  }
  console.error('[api-error]', err instanceof Error ? err.message : err);
  if (!res.headersSent) {
    res.status(500).json({ error: 'Server error while handling API request.' });
  }
});

export default app;
