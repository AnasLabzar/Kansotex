export type Count = { name: string; value: number; secondary?: number };

export type Lead = {
  id: string;
  reference: string;
  type: string;
  status: string;
  name: string;
  phone: string | null;
  email: string | null;
  city: string | null;
  summary: string;
  details: Record<string, unknown>;
  message: string | null;
  notes: string | null;
  source: string | null;
  medium: string | null;
  campaign: string | null;
  adContent: string | null;
  landingPage: string | null;
  visitorId: string | null;
  createdAt: string;
  updatedAt: string;
};

export type Overview = {
  range: { days: number; from: string; to: string };
  kpis: {
    visitors: number;
    prevVisitors: number;
    sessions: number;
    pageViews: number;
    prevPageViews: number;
    leads: number;
    prevLeads: number;
    newLeads: number;
    won: number;
    conversion: number;
    prevConversion: number;
    whatsapp: number;
    calls: number;
    pagesPerVisitor: number;
  };
  series: { date: string; visitors: number; leads: number; pageViews: number }[];
  sources: Count[];
  campaigns: Count[];
  pages: Count[];
  devices: Count[];
  countries: Count[];
  cities: Count[];
  sizes: Count[];
  funnel: Count[];
  leadsByType: Count[];
  leadsByStatus: Count[];
  latestLeads: Lead[];
  truncated: boolean;
  browsers: Count[];
  systems: Count[];
  models: Count[];
  orders: { count: number; revenue: number; pending: number; latest: Order[] };
};

export type OrderItem = { id?: string; name?: string; quantity?: number; price?: number; color?: string; isFabric?: boolean };

export type Order = {
  id: string;
  reference: string;
  status: string;
  customerType: string;
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string | null;
  company: string | null;
  iceNumber: string | null;
  address: string | null;
  apartment: string | null;
  city: string | null;
  country: string | null;
  shippingMethod: string | null;
  notes: string | null;
  paymentMethod: string;
  items: OrderItem[];
  itemsCount: number;
  subtotal: number;
  discount: number;
  shippingCost: number;
  total: number;
  currency: string;
  adminNotes: string | null;
  visitorId: string | null;
  source: string | null;
  campaign: string | null;
  createdAt: string;
  updatedAt: string;
};

export type Visitor = {
  id: string;
  lastSeenAt: string;
  sessions: number;
  pageViews: number;
  device: string | null;
  browser: string | null;
  os: string | null;
  country: string | null;
  city: string | null;
  language: string | null;
  firstSource: string | null;
  firstMedium: string | null;
  firstCampaign: string | null;
  firstContent: string | null;
  firstReferrer: string | null;
  landingPage: string | null;
  lastSource: string | null;
  lastCampaign: string | null;
  name: string | null;
  email: string | null;
  phone: string | null;
  leadCount: number;
  createdAt: string;
  userAgent: string | null;
  browserVersion: string | null;
  osVersion: string | null;
  deviceModel: string | null;
  screen: string | null;
  connection: string | null;
  timezone: string | null;
  region: string | null;
  postalCode: string | null;
  latitude: number | null;
  longitude: number | null;
  ip: string | null;
};

export type TrackEvent = {
  id: string;
  visitorId: string;
  sessionId: string;
  type: string;
  path: string;
  title: string | null;
  referrer?: string | null;
  data: Record<string, unknown>;
  createdAt: string;
};

export type Live = {
  now: string;
  online: {
    id: string;
    name: string | null;
    city: string | null;
    country: string | null;
    device: string | null;
    source: string | null;
    campaign: string | null;
    lastSeenAt: string;
    current: { path: string; at: string; type: string } | null;
    leadCount: number;
    model: string | null;
    os: string;
    browser: string;
    timezone: string | null;
  }[];
  recent: TrackEvent[];
  newLeads: Lead[];
  newLeadCount: number;
  newOrders: Order[];
  newOrderCount: number;
};

export type AdminFlags = {
  trackingReady: boolean;
  sessionSecretSet: boolean;
  googleConfigured: { ga4: boolean; gsc: boolean; serviceAccountEmail: string | null };
  adminName: string;
  adminEmail: string | null;
  smtp?: { configured: boolean; host: string; user: string | null };
};

export type Section =
  | "overview"
  | "stats"
  | "live"
  | "visitors"
  | "google"
  | "leads"
  | "orders"
  | "customers"
  | "promos"
  | "catalog"
  | "stock"
  | "packaging"
  | "workshop"
  | "collections"
  | "finance-revenue"
  | "finance-invoices"
  | "finance-payments"
  | "finance-expenses"
  | "content"
  | "seo"
  | "agency"
  | "users"
  | "account"
  | "settings";

export type AdminUser = {
  id: string;
  email: string;
  name: string;
  firstName: string;
  lastName: string;
  role: "ADMIN" | "ARCHITECT" | "DECORATOR" | "HOTEL" | "CUSTOMER" | string;
  companyName: string | null;
  siret: string | null;
  isVerifiedPro: boolean;
  tradeDiscount: number;
  login: "password" | "otp";
  hasPassword: boolean;
  isMe: boolean;
  createdAt: string | null;
  updatedAt: string | null;
};
