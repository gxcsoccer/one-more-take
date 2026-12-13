import * as T from 'three';
import { Art } from '../../kit/assets';
import { AdaptiveResolution } from '../../kit/quality';
import { photograph } from '../../kit/album';
import { reporters } from '../../kit/props/reporters';
import { height, p, width, type Point } from './model';
import { body } from './body';
import { stunt } from './actor';
import { joints } from './joints';
import { limbs } from './limbs';

/** All modelling and hit targets share a front view of the same hinged toy. */
export function theatre(canvas: HTMLCanvasElement) {
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
  const stage = new T.Scene();
  const art = new Art();
  const requested = Number(new URLSearchParams(location.search).get('pr'));
  const quality = new AdaptiveResolution(requested > 0 ? Math.min(2, requested) : Math.min(1.75, window.devicePixelRatio));
  const reporterFeet = new T.Vector3(725, -549, 115);
  const press = reporters({ scene: stage, art, reporterFeet }, 202);
  const camera = new T.OrthographicCamera(0, width, 0, -height, 1, 1100);
  camera.position.z = 720;
  const set = new T.Group();
  stage.add(set, new T.HemisphereLight(0xfff9ed, 0xb0cdf6, 1.83));
  const key = new T.DirectionalLight(0xfff1d6, 2);
  key.position.set(-320, 590, 520);
  const edge = new T.DirectionalLight(0x8bfffb, 1.9);
  edge.position.set(500, 290, -170);
  stage.add(key, edge);
  const rig = new T.Group();
  set.add(rig);
  const playBody = body(rig);
  const playLimbs = limbs(rig);
  const playStunt = stunt(rig, set);
  const playJoints = joints(rig);

  art.ready = true;
  let left = 0, top = 0, scale = 1;
  function resize() {
    const bounds = canvas.getBoundingClientRect();
    scale = bounds.width / width;
    left = bounds.x;
    top = bounds.y;
    renderer.setPixelRatio(quality.ratio);
    renderer.setSize(Math.round(bounds.width), Math.round(bounds.height), false);
  }
  function interview(active: boolean) {
    set.scale.setScalar(active ? 0.61 : 1);
    set.position.set(active ? -48 : 0, active ? -102 : 0, 0);
    if (!active) press.hide();
  }

  /** Keep photos independent of the HUD and the current interview zoom.
   * Render and copy in the same task (no preserved WebGL buffer). */
  function print(asking = false, focus = p(512, 384), zoom = 1) {
    press.hide();
    set.scale.setScalar(zoom);
    set.position.set(512 - focus.x * zoom, -384 + focus.y * zoom, 0);
    stage.background = new T.Color(0x18475e);
    try {
      renderer.render(stage, camera);
      return photograph(canvas, 0.5, 0.5, 1);
    } catch { return ''; }
    finally {
      stage.background = null;
      interview(asking);
      if (asking) renderer.render(stage, camera);
    }
  }
  resize();
  return {
    canvas, set, resize, art, press, print, interview, reporterFeet, quality,
    adapt(dt: number) { if (quality.step(dt) !== null) resize(); },
    slump: (fraction: number) => { rig.position.y = -65 * fraction; },
    body: playBody, limbs: playLimbs, stunt: playStunt, joints: playJoints,
    screen: (a: Point) => p(left + a.x * scale, top + a.y * scale),
    model: (a: Point) => p((a.x - left) / scale, (a.y - top) / scale),
    hitSize: () => Math.max(39, 25 / scale),
    draw: () => renderer.render(stage, camera),
  };
}
