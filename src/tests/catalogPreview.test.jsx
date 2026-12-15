import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import { createRequire } from 'node:module';
import path from 'node:path';
import { hasPreview, ItemArt } from '../components/store/cosmeticArt';

const req = createRequire(import.meta.url);
const catalog = req(path.resolve(process.cwd(), '../backend/src/modules/store/catalog.js'));

describe('store catalog previews (admin app)', () => {
  it('has unique item ids', () => {
    expect(new Set(catalog.STORE_ITEMS.map((i) => i.key)).size).toBe(catalog.STORE_ITEMS.length);
  });

  it('every catalog item has a preview definition', () => {
    expect(catalog.STORE_ITEMS.filter((i) => !hasPreview(i)).map((i) => i.key)).toEqual([]);
  });

  it('every new item renders an SVG with content', () => {
    for (const item of catalog.STORE_ITEMS.filter((i) => catalog.NEW_KEYS.includes(i.key))) {
      const { container, unmount } = render(<ItemArt item={item} />);
      const svg = container.querySelector('svg');
      expect(svg, item.key).toBeTruthy();
      expect(svg.innerHTML.length, item.key).toBeGreaterThan(200);
      unmount();
    }
  });
});
