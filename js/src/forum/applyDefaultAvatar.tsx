import app from 'flarum/forum/app';
import { override } from 'flarum/common/extend';
import Avatar from 'flarum/common/components/Avatar';
import classList from 'flarum/common/utils/classList';
import type User from 'flarum/common/models/User';
import type Mithril from 'mithril';

import FramedImage from '../common/components/FramedImage';

const setting = (name: string) => app.forum.attribute<string>(`tryhackx-cover-studio.default_avatar_${name}`);

let failed = '';

export default function applyDefaultAvatar() {
  override(Avatar.prototype, 'view', function (original: (vnode: Mithril.Vnode) => Mithril.Children, vnode: Mithril.Vnode<{ user?: User | null }>) {
    const user = vnode.attrs.user;
    const url = user && !user.avatarUrl() ? setting('url') : '';

    if (!url || url === failed) return original(vnode);

    const { user: _user, loading: _loading, alt: _alt, title, ...attrs } = vnode.attrs as Record<string, any>;

    return (
      <span {...attrs} {...(title ? { title } : {})} className={classList('Avatar', 'CoverStudio-frame', 'CoverStudio-defaultAvatar', attrs.className)}>
        <FramedImage
          url={url}
          alt={user!.displayName() || '?'}
          x={Number(setting('focus_x') ?? 50)}
          y={Number(setting('focus_y') ?? 50)}
          zoom={Number(setting('zoom') ?? 1)}
          onfail={() => {
            failed = url;
            m.redraw();
          }}
        />
      </span>
    );
  });
}
