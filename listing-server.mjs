import http from 'node:http';
import { readFile } from 'node:fs/promises';

const page = await readFile(new URL('./avito-test.html', import.meta.url));
const port = Number(process.env.PORT || 8080);
const price = /₽|рубл|\d\s*руб|цен[ауы]|стоимость|\d\s*(тыс|млн)|\$|€/iu;
function clean(value) {
  return typeof value === 'string' ? value.split(/\r?\n/).filter(line => !price.test(line)).join('\n').trim() : '';
}

const specNames = new Set(['Год', 'Год выпуска', 'Пробег', 'Кузов', 'Тип кузова', 'Цвет', 'Объём двигателя', 'Тип двигателя', 'Мощность', 'Коробка передач', 'Привод', 'Комплектация', 'Состояние', 'Руль', 'ПТС', 'Владельцев по ПТС']);
async function lookup(id) {
  if (!process.env.LISTING_API_BASE) return [503, {error:'Источник объявлений пока не подключён.'}];
  const base = new URL(process.env.LISTING_API_BASE);
  if (base.protocol !== 'https:') throw Error('Invalid source configuration');
  base.pathname = base.pathname.replace(/\/$/, '') + '/' + id;
  const headers = { Accept:'application/json' };
  if (process.env.LISTING_API_TOKEN) headers.Authorization = 'Bearer ' + process.env.LISTING_API_TOKEN;
  const response = await fetch(base, {headers, redirect:'error', signal:AbortSignal.timeout(20000)});
  if (response.status === 404) return [404, {error:'Объявление отсутствует в источнике.'}];
  if (!response.ok) throw Error('Source unavailable');
  const data = await response.json();
  if (String(data.id) !== id || !clean(data.title)) throw Error('Invalid listing');
  return [200, {
    id, title:clean(data.title), description:clean(data.description),
    specs:Object.fromEntries(Object.entries(data.specs || {}).filter(([key,value]) => specNames.has(key) && clean(String(value)))),
    photos:(Array.isArray(data.photos) ? [...new Set(data.photos)] : []).filter(url => typeof url === 'string' && URL.canParse(url) && new URL(url).protocol === 'https:').slice(0,4)
  }];
}
http.createServer(async (req,res) => {
  res.setHeader('Cache-Control','no-store');
  const path = req.url.split('?')[0];
  if (req.method === 'GET' && ['/', '/avito-test.html'].includes(path)) {
    res.writeHead(200, {'Content-Type':'text/html; charset=utf-8'});res.end(page);return;
  }
  const id = /^\/api\/listings\/(\d{1,20})$/.exec(path)?.[1];
  let result = [404, {error:'Страница не найдена.'}];
  if (req.method === 'GET' && id) {
    try { result = await lookup(id); } catch { result = [502, {error:'Источник не вернул карточку. Попробуйте позже.'}]; }
  }
  res.writeHead(result[0], {'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(result[1]));
}).listen(port);
