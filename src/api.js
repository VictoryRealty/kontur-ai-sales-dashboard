import { mockData } from "./mock-data.js";

const config = window.PANEL_CONFIG || {};

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

async function request(action, payload = {}, method = "GET") {
  if (!config.apiUrl) throw new Error("API endpoint is not configured");

  const common = { action, clientId: config.clientId, ...payload };
  if (method === "GET") {
    const url = new URL(config.apiUrl);
    Object.entries(common).forEach(([key, value]) => url.searchParams.set(key, String(value)));
    const response = await fetch(url.toString(), { redirect: "follow" });
    if (!response.ok) throw new Error(`API ${response.status}`);
    return response.json();
  }

  const response = await fetch(config.apiUrl, {
    method: "POST",
    redirect: "follow",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify(common)
  });
  if (!response.ok) throw new Error(`API ${response.status}`);
  return response.json();
}

export const DashboardAPI = {
  async load() {
    if (config.demoMode || !config.apiUrl) {
      await new Promise((resolve) => setTimeout(resolve, 320));
      return clone(mockData);
    }

    try {
      const result = await request("dashboard");
      return result.data || result;
    } catch (error) {
      console.warn("Google Sheets is unavailable, showing demo data", error);
      return { ...clone(mockData), connectionError: true };
    }
  },

  async createLead(lead) {
    if (config.demoMode || !config.apiUrl) return { ok: true, data: lead, demo: true };
    return request("createLead", { lead }, "POST");
  },

  async updateLead(id, changes) {
    if (config.demoMode || !config.apiUrl) return { ok: true, data: { id, ...changes }, demo: true };
    return request("updateLead", { id, changes }, "POST");
  },

  async addMessage(leadId, text) {
    if (config.demoMode || !config.apiUrl) return { ok: true, data: { leadId, text }, demo: true };
    return request("addMessage", { leadId, text }, "POST");
  }
};

