import type {
  AdvisorChatRequest,
  AdvisorChatResponse,
  ApiResponse,
  HealthData,
  LocalConfigData,
  LocalConfigUpdateRequest,
  SaveAnalysisPayload,
} from '@shared/contract';
import type { JournalCatalog } from '@shared/journal';
import { hosted } from './runtime';
export function fetchJournal() { return hosted ? import('./hostedApi').then(api=>api.journal()) : requestJson<JournalCatalog>('/api/journal'); }

async function requestJson<T>(url: string, init?: RequestInit): Promise<ApiResponse<T>> {
  try {
    const res = await fetch(url, init);
    const body = (await res.json()) as ApiResponse<T>;
    return body;
  } catch (err) {
    return {
      ok: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: err instanceof Error ? err.message : '无法连接本地分析服务',
      },
    };
  }
}

export function fetchHealth(): Promise<ApiResponse<HealthData>> {
  return requestJson<HealthData>('/api/health');
}

export function fetchLocalConfig(): Promise<ApiResponse<LocalConfigData>> {
  return requestJson<LocalConfigData>('/api/config');
}

export function updateLocalConfig(payload: LocalConfigUpdateRequest): Promise<ApiResponse<LocalConfigData>> {
  return requestJson<LocalConfigData>('/api/config', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export function fetchAutoSave(options?: {
  slotIndex?: number;
  force?: boolean;
  sessionId?: string | null;
  savePath?: string | null;
}): Promise<ApiResponse<SaveAnalysisPayload>> {
  if(hosted)return import('./hostedApi').then(api=>api.select(options));
  const params = new URLSearchParams();
  if (options?.slotIndex !== undefined) params.set('slotIndex', String(options.slotIndex));
  if (options?.force) params.set('force', 'true');
  if (options?.sessionId) params.set('sessionId', options.sessionId);
  if (options?.savePath) params.set('savePath', options.savePath);
  const query = params.toString();
  return requestJson<SaveAnalysisPayload>(`/api/save/auto${query ? `?${query}` : ''}`);
}

export function fetchStaticAtlas(): Promise<ApiResponse<SaveAnalysisPayload>> {
  return hosted ? import('./hostedApi').then(api=>api.select()) : requestJson<SaveAnalysisPayload>('/api/atlas/static');
}

export function uploadSaveFile(file: File): Promise<ApiResponse<SaveAnalysisPayload>> {
  if(hosted)return import('./hostedApi').then(api=>api.openFile(file));
  const form = new FormData();
  form.append('file', file);
  return requestJson<SaveAnalysisPayload>('/api/save/upload', {
    method: 'POST',
    body: form,
  });
}

export function sendAdvisorChat(
  payload: AdvisorChatRequest,
  signal?: AbortSignal,
): Promise<ApiResponse<AdvisorChatResponse>> {
  return requestJson<AdvisorChatResponse>('/api/advisor/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal,
  });
}
