const WAIT_LIMIT_MS = 240;

export async function waitForCareerPicture(): Promise<void> {
  const place = document.querySelector(".career-scene, .city-backdrop");
  const url = place && /url\("(.+?)"\)/.exec(getComputedStyle(place).backgroundImage)?.[1];
  if (!url) {
    return;
  }
  const picture = new Image();
  picture.src = url;
  await Promise.race([
    picture.decode().catch(() => undefined),
    new Promise((resolve) => window.setTimeout(resolve, WAIT_LIMIT_MS)),
  ]);
}
