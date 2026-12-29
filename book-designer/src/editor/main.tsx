import { render } from 'preact';
import '../render/base.css';
import './editor.css';
import { App } from './App';

render(<App />, document.getElementById('app')!);
