// node sobrat.js <bake.bin> [фрагмент.html] — вшивает каталог товаров, сцену, приложение, свет и three.js в ../index.html: один файл, интернет не нужен.
// Фрагмент — для публикации: без шапки, three.js и шрифт с CDN.
const fs = require('fs'), z = require('zlib'), [, , b, frag] = process.argv, rd = f => fs.readFileSync(__dirname + '/' + f, 'utf8');
const app = rd('app.js').replace('/*HEAD*/null', () => fs.readFileSync(b + '.json', 'utf8')).replace('/*LOGO*/', () => fs.readFileSync(__dirname + '/logo.svg').toString('base64')).replace('/*BAKE*/', () => z.deflateRawSync(fs.readFileSync(b), { level: 9 }).toString('base64'));
const html = rd('page.html').replace('/*SCENE*/', () => 'window.TOVARY = ' + JSON.stringify(JSON.parse(rd('tovary.json'))) + ';\n' + rd('scene.js')).replace('/*APP*/', () => app);
const three = /<script src="https:\/\/cdnjs[^"]+three\.min\.js"><\/script>/, font = /<link rel="stylesheet" href="https:\/\/fonts[^>]+>\n/;
if (!three.test(html) || !font.test(html)) throw new Error('в page.html не нашлись three.js или шрифт: файл остался бы с интернетом');
const one = html.replace(font, '').replace(three, () => '<script>' + rd('three.min.js') + '</script>');
fs.writeFileSync(__dirname + '/../index.html', '<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>body{margin:0}[hidden]{display:none!important}</style>\n' + one);
if (frag) fs.writeFileSync(frag, html); console.log((one.length / 1e6).toFixed(2), 'МБ');
