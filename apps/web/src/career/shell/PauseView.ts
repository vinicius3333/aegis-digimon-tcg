export const PauseView = {
  MENU: { name: "MENU", value: "menu" },
  MUSIC: { name: "MUSIC", value: "music" },
  COLORS: { name: "COLORS", value: "colors" },
  NOTIFICATIONS: { name: "NOTIFICATIONS", value: "notifications" },
} as const;

export type PauseView = (typeof PauseView)[keyof typeof PauseView]["value"];
