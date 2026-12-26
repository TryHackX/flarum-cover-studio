<?php

/*
 * This file is part of tryhackx/flarum-cover-studio.
 *
 * Copyright (c) TryHackX.
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

namespace TryHackX\CoverStudio\Listener;

use Flarum\User\Event\AvatarChanged;
use TryHackX\CoverStudio\Support\AvatarApplyGuard;
use TryHackX\CoverStudio\Support\Focus;
use TryHackX\CoverStudio\Upload\UploadedFileCleaner;

/**
 * When the avatar changes OUTSIDE Cover Studio (core upload/removal, OAuth
 * providers, other extensions), the stored original no longer corresponds to
 * the live avatar — drop the reference so stale re-crops are impossible.
 */
class ClearAvatarFocusOnExternalChange
{
    public function __construct(
        protected AvatarApplyGuard $applyGuard,
        protected UploadedFileCleaner $cleaner
    ) {
    }

    public function handle(AvatarChanged $event): void
    {
        if ($this->applyGuard->applying()) {
            return;
        }

        $data = $event->user->coverStudioData;

        if ($data === null || $data->avatar_file_id === null) {
            return;
        }

        $old = $data->avatar_own ? $data->avatar_file_id : null;

        $data->avatar_own = false;
        $data->avatar_file_id = null;
        $data->avatar_original_url = null;
        $data->avatar_focus_x = Focus::DEFAULT;
        $data->avatar_focus_y = Focus::DEFAULT;
        $data->avatar_zoom = Focus::ZOOM_DEFAULT;

        $data->saveOrPurge();
        $this->cleaner->later($old, $event->user->id);
    }
}
