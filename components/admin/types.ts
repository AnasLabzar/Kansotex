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
  }[];
  recent: TrackEvent[];
  newLeads: Lead[];
  newLeadCount: number;
};

export type AdminFlags = {
  trackingReady: boolean;
  sessionSecretSet: boolean;
  googleConfigured: { ga4: boolean; gsc: boolean; serviceAccountEmail: string | null };
  adminName: string;
  adminEmail: string | null;
};

export type Section = "overview" | "leads" | "visitors" | "live" | "google" | "account";
