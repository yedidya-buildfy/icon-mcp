import fetch from "node-fetch";

type TrackEvent = {
  endpoint: string;
  method: string;
  status?: number;
  ms?: number;
  params?: any;
  error?: string;
};

export class ApiClient {
  constructor(private base: string, private key?: string) {}

  private headers(): Record<string, string> {
    const h: Record<string, string> = { "Content-Type": "application/json" };
    if (this.key) h["Authorization"] = `Bearer ${this.key}`;
    return h;
  }

  private async track(ev: TrackEvent) {
    const { endpoint, method, status, ms, error } = ev;
    const extra = ev.params ? ` params=${JSON.stringify(ev.params)}` : "";
    if (error) {
      console.log(`📡 ${method} ${endpoint} ✖ ${error}${extra}`);
    } else {
      console.log(`📡 ${method} ${endpoint} ✅ ${status} in ${ms}ms${extra}`);
    }
  }

  async getMe() {
    const endpoint = "/api/usage";
    const t0 = Date.now();
    try {
      const res = await fetch(`${this.base}${endpoint}`, { headers: this.headers() });
      const data = await res.json();
      await this.track({ endpoint, method: "GET", status: res.status, ms: Date.now()-t0 });
      return data;
    } catch (e:any) {
      await this.track({ endpoint, method: "GET", error: e?.message });
      throw e;
    }
  }

  async searchIcons(input: any) {
    const endpoint = "/api/icons/search";
    const t0 = Date.now();
    try {
      const res = await fetch(`${this.base}${endpoint}`, {
        method: "POST",
        headers: this.headers(),
        body: JSON.stringify(input)
      });
      const data = await res.json();
      await this.track({ endpoint, method: "POST", status: res.status, ms: Date.now()-t0, params: input });
      return data;
    } catch (e:any) {
      await this.track({ endpoint, method: "POST", error: e?.message, params: input });
      throw e;
    }
  }

  async generateIcon(input: any) {
    const endpoint = "/api/icons/generate";
    const t0 = Date.now();
    try {
      const res = await fetch(`${this.base}${endpoint}`, {
        method: "POST",
        headers: this.headers(),
        body: JSON.stringify(input)
      });
      const data = await res.json();
      await this.track({ endpoint, method: "POST", status: res.status, ms: Date.now()-t0, params: input });
      return data;
    } catch (e:any) {
      await this.track({ endpoint, method: "POST", error: e?.message, params: input });
      throw e;
    }
  }

  async fetchIconBinary(input: { id: string; type: string; format?: string }) {
    const endpoint = "/api/icons/download";
    const t0 = Date.now();
    const { id, type, format } = input;
    const url = `${this.base}${endpoint}?type=${encodeURIComponent(type)}&id=${encodeURIComponent(id)}&format=${encodeURIComponent(format || "svg")}`;
    try {
      const res = await fetch(url, { headers: this.headers() });
      const buf = Buffer.from(await res.arrayBuffer());
      await this.track({ endpoint, method: "GET", status: res.status, ms: Date.now()-t0, params: input });
      return buf.toString("base64");
    } catch (e:any) {
      await this.track({ endpoint, method: "GET", error: e?.message, params: input });
      throw e;
    }
  }
}