const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

class ApiClient {
  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const headers: Record<string, string> = {};

    // Only set Content-Type: application/json for non-FormData requests
    // For FormData (file uploads), browser sets Content-Type with boundary automatically
    if (!(options.body instanceof FormData)) {
      headers["Content-Type"] = "application/json";
    }

    const token = typeof localStorage !== "undefined" ? localStorage.getItem("token") : null;
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers,
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.detail || `API error: ${response.status}`);
    }

    return response.json();
  }

  // Auth
  async register(data: { email: string; name: string; password: string }) {
    return this.request("/api/auth/register", {
      method: "POST",
      body: JSON.stringify(data),
    });
  }

  async login(data: { email: string; password: string }) {
    return this.request("/api/auth/login", {
      method: "POST",
      body: JSON.stringify(data),
    });
  }

  async getProfile() {
    return this.request("/api/auth/me");
  }

  async logout() {
    return this.request("/api/auth/logout", { method: "POST" });
  }

  async forgotPassword(data: { email: string }) {
    return this.request("/api/auth/forgot-password", {
      method: "POST",
      body: JSON.stringify(data),
    });
  }

  async resetPassword(data: { token: string; new_password: string }) {
    return this.request("/api/auth/reset-password", {
      method: "POST",
      body: JSON.stringify(data),
    });
  }

  // Projects
  async listProjects() {
    return this.request("/api/projects");
  }

  async createProject(data: { name: string; framework: string; file: File }) {
    const formData = new FormData();
    formData.append("name", data.name);
    formData.append("framework", data.framework);
    formData.append("file", data.file);
    const token = typeof localStorage !== "undefined" ? localStorage.getItem("token") : null;
    const headers: Record<string, string> = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    return this.request("/api/projects", {
      method: "POST",
      body: formData,
      headers,
    });
  }

  async getProject(id: number) {
    return this.request(`/api/projects/${id}`);
  }

  // Builds
  async listBuilds() {
    return this.request("/api/builds");
  }

  async createBuild(projectId: number, buildType: string = "apk") {
    return this.request("/api/builds", {
      method: "POST",
      body: JSON.stringify({ project_id: projectId, build_type: buildType }),
    });
  }

  async getBuild(buildId: string) {
    return this.request(`/api/builds/${buildId}`);
  }

  async diagnoseBuild(buildId: string) {
    return this.request(`/api/builds/${buildId}/diagnose`, {
      method: "POST",
    });
  }

  // AI
  async listAIProviders() {
    return this.request("/api/ai/providers");
  }

  async connectAI(data: {
    provider: string;
    api_key: string;
    model?: string;
    endpoint?: string;
    is_default?: boolean;
  }) {
    return this.request("/api/ai/connect", {
      method: "POST",
      body: JSON.stringify(data),
    });
  }

  async testAIConnection(data: {
    provider: string;
    api_key: string;
    model?: string;
    endpoint?: string;
  }) {
    return this.request("/api/ai/test", {
      method: "POST",
      body: JSON.stringify(data),
    });
  }

  async getAIStatus() {
    return this.request("/api/ai/status");
  }

  // Reports
  async listReports() {
    return this.request("/api/reports");
  }

  async getReport(reportId: string) {
    return this.request(`/api/reports/${reportId}`);
  }

  // Downloads
  async listDownloads() {
    return this.request("/api/downloads");
  }

  async downloadFile(buildId: string) {
    return `${API_BASE}/api/downloads/${buildId}/file`;
  }

  // AI Fix
  async analyzeBuild(buildId: string) {
    return this.request(`/api/ai-fix/${buildId}/analyze`, {
      method: "POST",
    });
  }

  async applyPatches(buildId: string, patches: any[]) {
    return this.request(`/api/ai-fix/${buildId}/apply`, {
      method: "POST",
      body: JSON.stringify(patches),
    });
  }

  async rollbackPatches(buildId: string, snapshotDir: string) {
    return this.request(`/api/ai-fix/${buildId}/rollback`, {
      method: "POST",
      body: JSON.stringify({ snapshot_dir: snapshotDir }),
    });
  }

  async rebuildAfterFix(buildId: string, buildType: string = "apk") {
    return this.request(`/api/ai-fix/${buildId}/rebuild`, {
      method: "POST",
      body: JSON.stringify({ build_type: buildType }),
    });
  }

  // QA Testing
  async runQATests(buildId: string) {
    return this.request(`/api/qa/${buildId}/run`, {
      method: "POST",
    });
  }

  async getQAReport(reportId: string) {
    return this.request(`/api/qa/${reportId}`);
  }
}

export const api = new ApiClient();
