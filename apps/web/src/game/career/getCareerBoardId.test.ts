import { careerAreas } from "@aegis/shared/career/careerAreas";
import { expect, it } from "vitest";
import { BATTLEFIELDS } from "@/design/battlefield";
import { getCareerBoardId } from "@/game/career/getCareerBoardId";

it.each(careerAreas.map(({ id, foes }) => [id, foes[0]!.id]))("gives %s a board that exists", (_, foeId) => {
  expect(BATTLEFIELDS.map(({ id }) => id)).toContain(getCareerBoardId({ foeId }));
});

it("leaves every other match on the default board", () => {
  expect(getCareerBoardId({ foeId: undefined })).toBeUndefined();
});
