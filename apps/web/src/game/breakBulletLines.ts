export function breakBulletLines(text: string): string {
  return text.replace(/([.:!?)>＞》。：）])[ \t]*(?=[・·•])/g, "$1\n");
}
