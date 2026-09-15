// A completed sample may cross the stop time; it never starts another sample.
export async function sampleUntil(sample, duration, period, now, pause) {
  const deadline = now() + duration;
  let index = 0;
  while (now() < deadline) {
    const started = now();
    await sample(index++);
    if (now() >= deadline) break;
    await pause(Math.max(0, Math.min(started + period, deadline) - now()));
  }
  return index;
}
