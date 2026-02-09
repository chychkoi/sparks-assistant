export interface AnalyticsQuery {
  startDate?: string;
  endDate?: string;
}

export interface AnalyticsResponse {
  signups: number;
  approvals: number;
  generations: number;
  completedGenerations: number;
  downloads: number;
  sourceBreakdown: {
    indeed: number;
    glassdoor: number;
    manual: number;
  };
  tokenUsage: {
    totalPromptTokens: number;
    totalCompletionTokens: number;
    totalTokens: number;
  };
  dailyStats: DailyStat[];
}

export interface DailyStat {
  date: string;
  signups: number;
  generations: number;
  downloads: number;
}

export interface UpdateUserStatusRequest {
  status: 'APPROVED' | 'REJECTED';
}
