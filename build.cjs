const fs = require('fs'),
  read = (n) => fs.readFileSync(n, 'utf8');
const three = 'node_modules/three/';
let js = read(three + 'build/three.min.js').replace(/^console.warn.*\n/, '!');
let geo = read(three + 'examples/jsm/geometries/RoundedBoxGeometry.js')
  .replace(/^import[^;]*;/, 'const {BoxGeometry,Vector3}=THREE;')
  .replace('export { RoundedBoxGeometry };', '');
let html = read('ui.html')
  .replace('/*STYLE*/', () => read('style.css') + '\n' + read('studio.css'))
  .replace(
    '/*APP*/',
    () =>
      js +
      '\n;(()=>{\n' +
      [
        geo,
        read('core.js'),
        read('scene.js'),
        read('lessons.js'),
        read('motion.js'),
        read('panel.js'),
        read('materials.js'),
        read('studio.js'),
        read('inspector.js'),
        read('main.js'),
      ].join('\n') +
      '\n})();',
  )
  .replace('<!--LICENSE-->', () => '<!--\n' + read(three + 'LICENSE') + '\n-->');
fs.writeFileSync('工业机器人实验室.html', html);
