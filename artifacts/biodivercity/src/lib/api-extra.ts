// Direct fetch helpers for endpoints not covered by the generated client.
const BASE = (import.meta.env.VITE_API_BASE_URL ?? "/api").replace(/\/$/, "");

async function jsonReq(path: string, init?: RequestInit) {
  const res = await fetch(`${BASE}${path}`, {
    credentials: "include",
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
    ...init,
  });
  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`${res.status}: ${txt}`);
  }
  if (res.status === 204) return null;
  return res.json();
}

export const apiExtra = {
  // chat
  listChat: (projectId: number) => jsonReq(`/projects/${projectId}/chat`),
  postChat: (projectId: number, content: string) =>
    jsonReq(`/projects/${projectId}/chat`, { method: "POST", body: JSON.stringify({ content }) }),
  // billing
  getBilling: (projectId: number) => jsonReq(`/projects/${projectId}/billing`),
  registerOfficially: (projectId: number) =>
    jsonReq(`/projects/${projectId}/register-officially`, { method: "POST" }),
  markPaid: (projectId: number, paymentId: number, bankReference?: string) =>
    jsonReq(`/projects/${projectId}/payments/${paymentId}/mark-paid`, {
      method: "POST",
      body: JSON.stringify({ bankReference }),
    }),
  // email templates
  listEmailTemplates: () => jsonReq(`/email-templates`),
  updateEmailTemplate: (id: number, data: { subject?: string; body?: string; name?: string; description?: string }) =>
    jsonReq(`/email-templates/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
  listEmailLog: () => jsonReq(`/email-log`),
  // storage
  requestUploadUrl: () =>
    jsonReq(`/storage/uploads/request-url`, { method: "POST" }),
  confirmUpload: (
    projectId: number,
    payload: { uploadURL: string; fileName: string; fileType: string; fileSize: number; category: string; criterionId?: number | null },
  ) =>
    jsonReq(`/projects/${projectId}/documents/confirm-upload`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  // urls (open in new tab)
  contractUrl: (projectId: number) => `${BASE}/projects/${projectId}/contract.pdf`,
  invoiceUrl: (projectId: number) => `${BASE}/projects/${projectId}/invoice.pdf`,
  cgvUrl: (projectId: number) => `${BASE}/projects/${projectId}/cgv.pdf`,
  certificateUrl: (projectId: number) => `${BASE}/projects/${projectId}/certificate.pdf`,
  exportCsvUrl: () => `${BASE}/exports/projects.csv`,
  exportXlsxUrl: () => `${BASE}/exports/projects.xlsx`,
  documentDownloadUrl: (id: number) => `${BASE}/documents/${id}/download`,
};

export async function uploadFileToStorage(file: File): Promise<{ uploadURL: string }> {
  const { uploadURL } = await apiExtra.requestUploadUrl();
  const res = await fetch(uploadURL, {
    method: "PUT",
    body: file,
    headers: { "Content-Type": file.type || "application/octet-stream" },
  });
  if (!res.ok) throw new Error(`Upload failed: ${res.status}`);
  return { uploadURL };
}
