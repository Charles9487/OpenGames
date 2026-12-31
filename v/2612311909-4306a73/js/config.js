// 連線方式
// 'relay'  房主模式：房主的手機跑整個房間，大家透過公共 MQTT 轉接站互傳加密訊息。不需要帳號或自己的伺服器。
// 'server' 自己的房間伺服器（worker/），比較穩，房主切走也不會停。要填 ROOM_SERVER。
export const NET = 'relay';
export const ROOM_SERVER = '';

// 同時連好幾個公共轉接站，任何一個通就能玩。
export const BROKERS = [
  'wss://broker.emqx.io:8084/mqtt',
  'wss://broker.hivemq.com:8884/mqtt',
  'wss://test.mosquitto.org:8081/',
];

// 這份程式的版本，就是上線網址 v/<版本>/ 那一段；本機開發是 dev。房間裡每支手機都要同一版，不同就自動換到房主那一版。
export const VER = /\/v\/([\w-]+)\/js\//.exec(import.meta.url)?.[1] || 'dev';
export const ROOT = new URL(VER === 'dev' ? '../' : '../../../', import.meta.url);
export const OLD = '12310936-374e8ee'; // 還不會報版本的最後一版
