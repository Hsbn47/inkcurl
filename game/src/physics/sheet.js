// The sheet, in metres. The target button is (0, 0) and every stone travels towards +x.
export const STONE_RADIUS = 0.24;
export const RINGS = [1.83, 1.22, 0.61, 0.24];
export const HOUSE_RADIUS = RINGS[0];
export const HALF_WIDTH = 2.5;
export const HOG_X = -6.4;
export const BACK_X = HOUSE_RADIUS;
export const TEE_TO_TEE = 24;
export const RELEASE = { x: -22, y: 0 };
export const STEP = 1 / 120;

export const distanceToButton = (stone) => Math.hypot(stone.x, stone.y);
export const touchesHouse = (stone) => distanceToButton(stone) <= HOUSE_RADIUS + STONE_RADIUS;
export const isGuard = (stone) => stone.x > HOG_X && stone.x < 0 && !touchesHouse(stone);
