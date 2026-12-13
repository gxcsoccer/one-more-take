// Watch the actual cue every frame. Only the deadline is sampled, using
// the scene's clamped clock through cuts and inserts. Wall time is a
// watchdog for a frozen page, never a budget for a moving scene.
export function gameWait(page) {
  return async function until(condition, arg, seconds = 20) {
    const cue = page.waitForFunction(condition, arg, { timeout: 0 });
    let timer;
    const guard = new Promise((_, reject) => {
      let start, last, moved = Date.now(), reading = false;
      const fail = reason => reject(new Error(`${reason} waiting for ${condition}`));
      function sample() {
        if (Date.now() - moved >= 60000) return fail('Game clock stopped for a minute');
        if (reading) return;
        reading = true;
        page.evaluate(() => window.__omt.seconds).then(now => {
          reading = false;
          if (!Number.isFinite(now)) return fail('Missing game clock');
          if (start === undefined) start = last = now;
          if (now > last) { last = now; moved = Date.now(); }
          if (now - start >= seconds) fail(`Spent ${seconds} game seconds`);
        }, reject);
      }
      sample();
      timer = setInterval(sample, 1000);
    });
    try {
      return await Promise.race([cue, guard]);
    } finally {
      clearInterval(timer);
    }
  };
}
