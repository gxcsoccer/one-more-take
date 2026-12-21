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

// The built game never exposes this clock. The scene smoke test can
// spend a long wait on simulation ticks, painting only sampled frames.
export function filmWait(page) {
  return async (condition, arg, seconds = 20) => {
    const start = await page.evaluate(() => window.__omt.seconds);
    // The same self-contained predicates used by gameWait. Check each
    // substep so a brief contact or a curtain cue cannot be skipped.
    const check = await page.evaluateHandle('(' + condition.toString() + ')');
    try {
      await page.waitForFunction(
        ({ check, arg, start, seconds }) => {
          const o = window.__omt;
          for (let i = 0; i < 30; i++) {
            if (check(arg)) return true;
            if (o.seconds - start >= seconds) throw Error('Scene cue timed out: ' + check);
            o.stepFilm();
          }
          return check(arg);
        },
        { check, arg, start, seconds },
        { timeout: 90000 }
      );
    } finally {
      await check.dispose();
    }
  };
}
