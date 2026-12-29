// Nobody lets go perfectly. Speed strays by a share, the line by radians, small slips more often than big ones.
const SPEED = 0.014, ANGLE = 0.011;

export function slipped({ speed, angle, handle }, random, amount = 1) {
  const slip = () => (random() + random() - 1) * amount;
  return { speed: speed * (1 + slip() * SPEED), angle: angle + slip() * ANGLE, handle };
}
