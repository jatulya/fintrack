import type { Request, Response, NextFunction } from 'express';
import { dashboardService } from './dashboard.service.js';

export class DashboardController {
  getSummary = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const months = Number(req.query.months) === 12 ? 12 : 6;
      const summary = await dashboardService.getSummary(req.user!.sub, months);
      res.json({ success: true, data: { summary } });
    } catch (err) {
      next(err);
    }
  };
}

export const dashboardController = new DashboardController();
