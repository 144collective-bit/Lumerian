// Development harness for the Examine page (not part of the build): examine-mock.html#mars
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/cinzel/latin-400.css';
import '../astro.css';
import { applyStyle } from '../../library/style';
import { load } from '../data';
import { Examine } from './examine';

applyStyle();
const theme = new URLSearchParams(location.search).get('theme');
if (theme) document.documentElement.dataset.theme = theme;
await load();
const ex = new Examine(document.body, { fly: (id) => `astronomy.html#/fly/${id}`, guide: (p) => `./#p=astrology&g=${p}`, onShow: (id) => history.replaceState(null, '', `#${id}`) });
ex.show(location.hash.slice(1) || 'earth');
