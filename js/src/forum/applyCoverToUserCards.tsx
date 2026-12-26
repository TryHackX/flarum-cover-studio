import app from 'flarum/forum/app';
import { extend } from 'flarum/common/extend';
import UserCard from 'flarum/forum/components/UserCard';
import type User from 'flarum/common/models/User';
import type Mithril from 'mithril';

import FramedImage from '../common/components/FramedImage';

interface Cover {
  url: string;
  thumb: string | null;
  x: number;
  y: number;
  zoom: number;
}

const setting = <T,>(name: string) => app.forum.attribute<T>(`tryhackx-cover-studio.${name}`);

function coverOf(user: User): Cover | null {
  const url = user.coverUrl?.();

  if (url) {
    return {
      url,
      thumb: user.coverThumbUrl() || null,
      x: Number(user.coverFocusX() ?? 50),
      y: Number(user.coverFocusY() ?? 50),
      zoom: Number(user.coverZoom() ?? 1),
    };
  }

  const fallback = setting<string>('default_cover_url');

  if (!fallback) return null;

  return {
    url: fallback,
    thumb: null,
    x: Number(setting('default_cover_focus_x') ?? 50),
    y: Number(setting('default_cover_focus_y') ?? 50),
    zoom: Number(setting('default_cover_zoom') ?? 1),
  };
}

export default function applyCoverToUserCards() {
  extend(UserCard.prototype, 'view', function (this: UserCard, vnode: Mithril.Vnode<{ className?: string }>) {
    const { user, className } = this.attrs;

    if (!user || !vnode?.attrs || !Array.isArray(vnode.children)) return;

    const popover = !!className?.includes('UserCard--popover');
    const directory = !!className?.includes('UserCard--directory');

    if (popover && !setting('show_on_popover')) return;
    if (directory && !setting('show_on_directory')) return;

    const cover = coverOf(user);

    if (!cover) return;

    vnode.attrs.className = `${vnode.attrs.className || ''} CoverStudio-hasCover`;
    vnode.children.unshift(
      <div className="CoverStudio-cover CoverStudio-frame" aria-hidden="true">
        <FramedImage url={(popover || directory) && cover.thumb ? cover.thumb : cover.url} x={cover.x} y={cover.y} zoom={cover.zoom} lazy={directory} />
        <div className="CoverStudio-cover-overlay" />
      </div>
    );
  });
}
