import { httpClient } from '../../modules/auth/api/httpClient';
import type { ApiResult } from '../../modules/auth/types/authTypes';
import type { DashboardSummary } from '../models/dashboard/types/dashboardTypes';

export const dashboardApi = {
  getSummary(months: 6 | 12 = 6) {
    return httpClient<ApiResult<{ summary: DashboardSummary }>>(
      `/dashboard/summary?months=${months}`,
    );
  },
};
