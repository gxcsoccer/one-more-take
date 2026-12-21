import './style.css';
import { route } from './hub/routes';

const url = new URL(location.href);
const target = route(url);
if (url.href !== location.href) history.replaceState(history.state, '', url);
switch (target) {
  case 'grow':
    void import('./games/grow/scene');
    break;
  case 'light':
    void import('./games/light/scene');
    break;
  case 'matter':
  case 'heat':
    void import('./games/elements/scene');
    break;
  case 'body':
    void import('./games/body/scene');
    break;
  case 'parent':
    void import('./hub/parent').then((m) => m.parentPage());
    break;
  case 'hub':
    void import('./hub/home').then((m) => m.home());
    break;
}
