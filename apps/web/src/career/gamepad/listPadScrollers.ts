const scrollable = /auto|scroll/;

export function listPadScrollers(element: HTMLElement): HTMLElement[] {
  const scrollers: HTMLElement[] = [];
  for (let parent = element.parentElement; parent; parent = parent.parentElement) {
    const { overflowX, overflowY } = getComputedStyle(parent);
    const scrollsDown = scrollable.test(overflowY) && parent.scrollHeight > parent.clientHeight + 1;
    const scrollsAcross = scrollable.test(overflowX) && parent.scrollWidth > parent.clientWidth + 1;
    if (scrollsDown || scrollsAcross) {
      scrollers.push(parent);
    }
  }
  return scrollers;
}
