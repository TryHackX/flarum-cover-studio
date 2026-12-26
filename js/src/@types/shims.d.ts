import type Mithril from 'mithril';

declare global {
  const m: Mithril.Static;
  const flarum: { extensions: Record<string, unknown> };
}

declare module 'flarum/common/models/User' {
  export default interface User {
    canSetCover(): boolean;
    coverUrl(): string | null;
    coverThumbUrl(): string | null;
    coverFocusX(): number;
    coverFocusY(): number;
    coverZoom(): number;
    canSetAvatarFocus(): boolean;
    avatarOriginalUrl(): string | null;
    avatarFocusX(): number;
    avatarFocusY(): number;
    avatarZoom(): number;
  }
}
