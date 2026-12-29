import { Icon } from './controls';
import { switchTheme, theme } from './theme';

/** Dark or light, for the designer itself. The book's pages are the same in both. */
export function ThemeButton() {
  const to = theme.value === 'dark' ? 'light' : 'dark';
  return (
    <button type="button" class="ghost theme" title={`Switch to the ${to} look`} aria-label={`Switch to the ${to} look`} onClick={switchTheme}>
      <Icon name={to === 'light' ? 'sun' : 'moon'} />
    </button>
  );
}
