export function f(x: number) {
  let y = 0;
  if (x > 10) y++;
  if (x > 20) y++;
  if (x > 30) y++;
  if (x > 40) y++;
  if (x > 50) y++;
  if (x > 60) y++;
  if (x > 70) y++;
  if (x > 80) y++;
  if (x > 90) y++;
  if (x > 100) y++;
  if (x % 2 === 0 && x % 3 === 0) y++;
  if (x % 5 === 0 || x % 7 === 0) y++;
  return y;
}
