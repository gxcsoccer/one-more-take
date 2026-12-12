import * as THREE from 'three';

export class Confetti {
  private confetti: { points: THREE.Points; vel: Float32Array; life: number };
  constructor(scene: THREE.Scene) {
    const n = 160, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), palette = [0xffcf6b, 0xff7a59, 0x9fe6c8, 0xf3e7c9, 0xff9db0].map(c => new THREE.Color(c));
    for (let i = 0; i < n; i++) { const c = palette[i % palette.length]; col.set([c.r, c.g, c.b], i * 3); pos[i * 3 + 1] = -99; }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const points = new THREE.Points(g, new THREE.PointsMaterial({ size: 1.5, vertexColors: true, toneMapped: false }));
    points.frustumCulled = false;
    scene.add(points);
    this.confetti = { points, vel: new Float32Array(n * 3), life: 0 };
  }
  celebrate(x: number) {
    const { points, vel } = this.confetti, pos = points.geometry.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      pos.setXYZ(i, x + (Math.random() - 0.5) * 30, 34 + Math.random() * 14, 20 + Math.random() * 30);
      vel.set([(Math.random() - 0.5) * 30, Math.random() * 24, (Math.random() - 0.5) * 30], i * 3);
    }
    pos.needsUpdate = true;
    this.confetti.life = 3.2;
  }

  update(dt: number) {
    this.confetti.points.visible = this.confetti.life > 0;
    if (this.confetti.life > 0) {
      this.confetti.life -= dt;
      const pos = this.confetti.points.geometry.getAttribute('position') as THREE.BufferAttribute, v = this.confetti.vel;
      for (let i = 0; i < pos.count; i++) {
        v[i * 3 + 1] -= 38 * dt;
        pos.setXYZ(i, pos.getX(i) + v[i * 3] * dt, Math.max(0.3, pos.getY(i) + v[i * 3 + 1] * dt), pos.getZ(i) + v[i * 3 + 2] * dt);
      }
      pos.needsUpdate = true;
      (this.confetti.points.material as THREE.PointsMaterial).opacity = Math.min(1, this.confetti.life);
      (this.confetti.points.material as THREE.PointsMaterial).transparent = true;
    }
  }
}
