'use strict';
const root=document.querySelector('#app');
let campaigns=[];let current=null;let warning='';
try{campaigns=JSON.parse(localStorage.getItem('starforge-demo-v1')||'[]');if(!Array.isArray(campaigns))campaigns=[]}catch{warning='Локальные данные недоступны.'}
function save(){try{localStorage.setItem('starforge-demo-v1',JSON.stringify(campaigns));return true}catch{warning='Не удалось сохранить данные на устройстве.';return false}}
function el(tag,txt,parent=root){const x=document.createElement(tag);x.textContent=txt;parent.append(x);return x}
function btn(txt,fn,parent=root,secondary=false){const x=el('button',txt,parent);x.type='button';if(secondary)x.className='secondary';x.onclick=fn;return x}
function clear(title){root.replaceChildren();el('h2',title);if(warning)el('p',warning).className='note'}
function home(){clear('Мои кампании');const art=document.createElement('img');art.src='art.webp';art.alt='Концепт персонажа и снаряжения';root.append(art);for(const c of campaigns){const a=el('article','');el('h3',c.name,a);el('p',c.active?'Сессия активна':'Между сессиями',a);btn('Открыть',()=>{current=c;gm()},a)}btn('Создать кампанию',create);btn('Демо игрока',()=>{current=null;player()},root,true);el('p','Пока кампании сохраняются только в этом браузере. Сетевые приглашения и облачное сохранение пока не подключены.').className='note'}
function create(){clear('Новая кампания');const input=el('input','');input.placeholder='Название кампании';input.value='Lost Signal';input.maxLength=80;btn('Создать',()=>{if(!input.value.trim()){input.focus();return}current={id:Date.now(),name:input.value.trim(),active:false};campaigns.push(current);save();gm()});btn('Назад',home,root,true)}
function gm(){clear(current.name);el('p','Гейммастер · '+(current.active?'Сессия активна':'Между сессиями'));btn(current.active?'Завершить сессию':'Начать сессию',()=>{current.active=!current.active;save();gm()});const a=el('article','');el('h3','Управление кампанией',a);el('p','Игроки · Предметы · Контейнеры · Магазины',a);el('p','Эти разделы пока не подключены.',a).className='note';btn('Предпросмотр HUD игрока',player);btn('Главное меню',home,root,true)}
function player(){clear('Оперативник 07');el('p',current?current.name:'Демонстрационный персонаж');const art=document.createElement('img');art.src='art.webp';art.alt='Концепт персонажа и экипировки';root.append(art);const a=el('article','');el('h3','Личное дело',a);el('p','Здоровье 24/24 · Выносливость 18/18',a);el('p','Показатели условные. Графические слои и инвентарь ещё не реализованы.',a).className='note';btn('Назад',()=>current?gm():home(),root,true)}
home();

// Identity check only; no session or database privileges are granted.
const authRoot = document.querySelector('#auth-status');
const endpoint = 'https://nxtkedyejtivdlhufyge.supabase.co/functions/v1/telegram-auth';
const publicKey = 'sb_publishable_cmIQ_Ev-A_JFc9WcUk19Ow_Cl9u-7N1';
function authStatus(title, detail, state = '', retry = false) {
  authRoot.replaceChildren();
  const card = el('article', '', authRoot);
  el('strong', title, card).className = state;
  el('p', detail, card).className = 'note';
  if (retry) btn('Повторить проверку', verifyTelegram, card, true);
}
async function verifyTelegram() {
  const tg = window.Telegram?.WebApp;
  if (!tg?.initData) {
    authStatus('Локальный режим', 'Для проверки личности открой Полевой терминал в Telegram.');
    return;
  }
  tg.ready();
  authStatus('Проверка личности…', 'Связь с сервером STARFORGE.');
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {'Content-Type': 'application/json', apikey: publicKey},
      body: JSON.stringify({initData: tg.initData}),
      signal: controller.signal,
      cache: 'no-store', credentials: 'omit', redirect: 'error'
    });
    const data = await response.json();
    if (!response.ok || data.success !== true || !/^\d+$/.test(data.user?.telegram_id ?? '')) {
      const detail = data.error === 'Authorization expired'
        ? 'Закрой терминал и открой его заново.'
        : `Сервер не подтвердил личность (HTTP ${response.status}).`;
      authStatus('Личность не подтверждена', detail, 'failed', true);
      return;
    }
    authStatus('Личность подтверждена', 'Telegram: ' + String(data.user.first_name || 'Оператор') + '. Игровые данные пока локальные.', 'verified');
  } catch {
    authStatus('Проверка недоступна', 'Не удалось получить ответ сервера. Проверь подключение.', 'failed', true);
  } finally { clearTimeout(timeout); }
}
verifyTelegram();
