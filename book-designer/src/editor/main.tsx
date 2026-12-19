import { render } from 'preact';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '../render/base.css';
import './editor.css';
import { App } from './App';

render(<App />, document.getElementById('app')!);
