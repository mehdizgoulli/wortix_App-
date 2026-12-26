'use client';

import { de } from '../../messages/de';
import { applyTheme, THEMES, type Theme } from './theme';

export function ThemeSwitch({ initialTheme }: { initialTheme: Theme }) {
  return (
    <fieldset className="flex rounded-lg border border-line bg-surface p-1">
      <legend className="sr-only">{de.theme.label}</legend>
      {THEMES.map((theme) => (
        <label
          key={theme}
          className="cursor-pointer rounded-md px-3 py-1 text-sm has-checked:bg-accent has-checked:text-on-accent has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent"
        >
          <input
            type="radio"
            name="theme"
            value={theme}
            defaultChecked={theme === initialTheme}
            onChange={() => {
              applyTheme(theme);
            }}
            className="sr-only"
          />
          {de.theme.options[theme]}
        </label>
      ))}
    </fieldset>
  );
}
