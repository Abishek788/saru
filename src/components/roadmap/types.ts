export type RoadmapMilestoneStatus = "completed" | "current" | "locked";

export type RoadmapMilestoneView = {
  id: string;
  title: string;
  description: string;
  status: RoadmapMilestoneStatus;
  progress?: number;
  progressLabel?: string;
};

export type MissionSnapshot = {
  mission: string;
  houseBalance: number;
  houseTarget: number;
  debtRemaining: number;
  targetDate: string;
  estimatedDate: string | null;
  scheduleDays: number | null;
  scheduleStatus: "ahead" | "on-track" | "behind" | "needs-plan" | "complete";
  currentPaycheck: number;
  remainingPaychecks: number;
  scheduleMessage: string;
  phase: "debt-attack" | "house-build" | "ready-to-buy";
  debtPaychecksRemaining: number;
  debtFreeDate: string | null;
  houseRequiredPerPaycheck: number;
  shortfallByTarget: number;
  additionalPerPaycheck: number;
  adjustableCategories: string[];
};
