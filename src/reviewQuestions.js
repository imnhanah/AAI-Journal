// The review's default questions. Kept apart from ReviewPage.jsx so the app can know them
// without downloading the whole Review page before it is opened.
export const DEFAULT_QUESTIONS = {
  glance: [
    { key: "glance0", label: "My performance" },
    { key: "glance1", label: "Invalid" },
    { key: "glance2", label: "Missed trades" },
    { key: "glance3", label: "Strategy performance" },
  ],
  technical: [
    { key: "technical0", label: "Winning trades", prompt: "Technical: What commonalities were present in my winning trades?" },
    { key: "technical1", label: "Losing trades", prompt: "Technical: What commonalities were present in my losing trades?" },
    { key: "technical2", label: "Rules to change", prompt: "Technical: Are there any strategy rules I need to tweak, add, or remove?" },
  ],
  sections: [
    { key: "mistakes", label: "Mistakes", prompt: "Mistakes: write your reflection…" },
    { key: "habits", label: "Habits", prompt: "Habits: write your reflection…" },
    { key: "markups", label: "Trade plans", prompt: "Trade Plans: write your reflection…" },
    { key: "goals", label: "Goals", prompt: "Goals: write your reflection…" },
    { key: "overall", label: "Overall performance", prompt: "Overall performance: write your reflection…" },
  ],
};
