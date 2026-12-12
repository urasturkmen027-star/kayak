// Web: rozetin kendi önerdiği iframe yerleştirmesi.
import React from 'react';
import { widgetUrl } from '../data/liveSources';

export function OfficialWidgetFrame({ slug, height, title }: { slug: string; height: number; title: string }) {
  return React.createElement('iframe', {
    src: widgetUrl(slug),
    title,
    loading: 'lazy',
    scrolling: 'no',
    style: { border: 0, width: '100%', height, display: 'block' },
  });
}
