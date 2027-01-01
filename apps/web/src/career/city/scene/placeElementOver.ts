import { Vector3, type PerspectiveCamera } from "three";

type Params = {
  element: HTMLElement;
  corners: readonly Vector3[];
  camera: PerspectiveCamera;
  width: number;
  height: number;
};

const point = new Vector3();

export function placeElementOver({ element, corners, camera, width, height }: Params): void {
  const spots = corners.map((corner) => {
    point.copy(corner).project(camera);
    return { x: (point.x * 0.5 + 0.5) * width, y: (0.5 - point.y * 0.5) * height };
  });
  const left = Math.round(Math.min(...spots.map(({ x }) => x)));
  const top = Math.round(Math.min(...spots.map(({ y }) => y)));
  const right = Math.round(Math.max(...spots.map(({ x }) => x)));
  element.style.transform = `translate3d(${left}px, ${top}px, 0)`;
  element.style.width = `${right - left}px`;
  element.style.height = `${Math.round(Math.max(...spots.map(({ y }) => y))) - top}px`;
  element.style.setProperty("--left-gap", `${left}px`);
  element.style.setProperty("--right-gap", `${width - right}px`);
}
