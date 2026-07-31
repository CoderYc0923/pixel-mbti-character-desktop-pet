import type { DayType, SceneId, TimeSlot } from "../../app/types";

export type LineTable = {
  chatter: Record<DayType, Record<TimeSlot, string[]>>;
  scene: Partial<Record<SceneId, string[]>>;
  grab: string[];
  release: string[];
};

export const intjLines: LineTable = {
  chatter: {
    workday: {
      dawn: ["计划已排定。", "黎明效率最高。"],
      morning: ["切入主线。", "先解决关键路径。"],
      afternoon: ["进度落后于计划。", "减少无效会议。"],
      evening: ["收束今日产出。", "复盘一次就够。"],
      night: ["该停了，记忆巩固优先。", "明天再迭代。"],
    },
    holiday: {
      dawn: ["休息日也该有节奏。", "安静的清晨。"],
      morning: ["可选任务：阅读。", "不必赶工。"],
      afternoon: ["深度思考窗口。", "把想法写成提纲。"],
      evening: ["低干扰时段。", "整理下周策略。"],
      night: ["关机，保留余量。", "睡眠是战略资源。"],
    },
  },
  scene: {
    coding: ["逻辑自洽优先。", "别急着提交。"],
    browser: ["信息噪声偏高。", "只取必要结论。"],
    docs: ["结构比修辞重要。", "标出决策点。"],
    meeting: ["目标未对齐。", "结论先于讨论。"],
    game: ["娱乐也要有时限。", "放松不等于失控。"],
  },
  grab: ["预判失败。", "路径被打断。", "预判外的干扰。"],
  release: ["恢复轨迹。", "继续执行。", "干扰已清除。"],
};
