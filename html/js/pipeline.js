function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v
}

function normSteer(v, c) {
  const d = v - c.center
  const r = c.right - c.center
  return clamp(d * r >= 0 ? d / r : d / (c.center - c.left), -1, 1)
}

function normPedal(v, c) {
  return clamp((v - c.rest) / (c.full - c.rest), 0, 1)
}

function deadzone(n, dz) {
  const a = Math.abs(n)
  if (a <= dz) return 0
  return Math.sign(n) * (a - dz) / (1 - dz)
}

function curve(n, gamma) {
  return Math.sign(n) * Math.pow(Math.abs(n), gamma)
}

function shape(n, dz, sens) {
  return curve(deadzone(n, dz), 1 / sens)
}

function smooth(prev, n, tau, dt) {
  if (tau <= 0) return n
  return prev + (n - prev) * (1 - Math.exp(-dt / tau))
}
