import { Mesh, MeshBasicMaterial, PlaneGeometry, type Object3D } from 'three';
import { canvasTexture } from '../../kit/assets';

// The top face follows the same socket and the same advancing edge as the
// solid. Coordinates are in the exported ice mesh, before its X reflection.
export function iceSheet(ice: Object3D) {
  function surface(paint: (c: CanvasRenderingContext2D) => void, order: number) {
    const material = new MeshBasicMaterial({
      map: canvasTexture(512, 512, paint),
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    });
    const face = new Mesh(new PlaneGeometry(11.391, 12.206), material);
    face.position.set(5.6955, 2.77, 0);
    face.rotation.x = -Math.PI / 2;
    face.renderOrder = order;
    ice.add(face);
    return material;
  }
  surface((c) => {
    const frost = c.createLinearGradient(0, 0, 512, 0);
    frost.addColorStop(0, '#f3ffff88');
    frost.addColorStop(0.76, '#a4e1f3ae');
    frost.addColorStop(1, '#faffffed');
    c.fillStyle = frost;
    c.fillRect(0, 0, 512, 512);
    c.lineCap = 'round';
    for (let i = 0; i < 72; i++) {
      const x = (i * 93.8) % 512,
        y = (i * 291.7) % 512;
      c.strokeStyle = i % 3 ? '#fff9' : '#509cbe62';
      c.lineWidth = 3 + (i % 7);
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x - 12 - (i % 32), y + 23 + (i % 26));
      c.stroke();
    }
    c.strokeStyle = 'white';
    c.lineWidth = 10;
    c.strokeRect(3, 4, 506, 502);
  }, 5);
  const cracks = surface((c) => {
    c.lineCap = 'round';
    c.lineJoin = 'round';
    for (const [width, colour] of [
      [28, '#f6ffff'],
      [16, '#186590'],
      [9, '#082e51'],
    ] as const) {
      c.lineWidth = width;
      c.strokeStyle = colour;
      for (const points of [
        [512, 286, 423, 269, 385, 309, 278, 238, 241, 282, 134, 162, 28, 158],
        [423, 269, 359, 153, 295, 168, 281, 75, 178, 0],
        [385, 309, 374, 363, 294, 378, 278, 512],
        [241, 282, 147, 368, 87, 321, 0, 414],
        [359, 153, 406, 83, 387, 16],
        [134, 162, 99, 100, 35, 66],
      ]) {
        c.beginPath();
        c.moveTo(points[0], points[1]);
        for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
        c.stroke();
      }
    }
  }, 6);
  return (amount: number) => {
    cracks.visible = amount > 0;
    cracks.opacity = amount;
  };
}
