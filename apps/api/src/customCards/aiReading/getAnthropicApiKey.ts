export function getAnthropicApiKey(environment: NodeJS.ProcessEnv = process.env): string | undefined {
  return environment.ANTHROPIC_API_KEY?.trim() || undefined;
}
