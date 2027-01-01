export function hasSharedCondition(template: string): boolean {
  const last = template.lastIndexOf("if ");
  const condition = template.slice(last);
  const actions = template.slice(0, last).replace(/^then, ?/, "");
  const isAboutNamedCard = condition.startsWith("if it is ");
  return (
    last > 0 && !isAboutNamedCard && !condition.includes(",") && !/\bif /.test(actions) && /,|\band /.test(actions)
  );
}
