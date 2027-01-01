import { readClauseTemplate } from "#api/customCards/suggestion/readClauseTemplate";

type Params = { text: string; reminders: ReadonlySet<string> };

export function removeReminderTexts({ text, reminders }: Params): string {
  const { template } = readClauseTemplate({ text, reminders });
  return (text.match(/ ?\([^()]+\)/g) ?? []).reduce((printed, reminder) => {
    const shorter = printed.replace(reminder, "");
    return readClauseTemplate({ text: shorter, reminders }).template === template ? shorter : printed;
  }, text);
}
