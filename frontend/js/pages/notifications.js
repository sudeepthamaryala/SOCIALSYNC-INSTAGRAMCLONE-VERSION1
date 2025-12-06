const NotificationsPage = {
    async render() {
        const app = document.getElementById('app');
        app.innerHTML = `
            <div class="container-sm" style="padding-top: 24px;">
                <div id="notifications-content">
                    <div style="text-align: center; padding: 32px;">
                        <div class="spinner" style="margin: 0 auto;"></div>
                    </div>
                </div>
            </div>
        `;

        try {
            const [notificationsData, suggestionsData] = await Promise.all([
                api.getNotifications(),
                api.getSuggestions()
            ]);

            // Mark as read (fire and forget, silence error)
            api.markNotificationsRead().catch(err => console.log('Mark read failed', err));

            this.renderContent(notificationsData.requests, notificationsData.notifications, suggestionsData.users);
        } catch (error) {
            console.error('Notifications error:', error);
            app.innerHTML = `
                <div class="container-sm">
                   <div class="card" style="padding: 32px; text-align: center; margin-top: 24px;">
                        <p class="text-error">Failed to load notifications</p>
                        <p class="text-secondary text-sm">${error.message}</p>
                   </div>
                </div>
            `;
        }
    },

    renderContent(requests, notifications, suggestions) {
        const container = document.getElementById('notifications-content');

        let html = '';

        // Follow Requests Section
        if (requests && requests.length > 0) {
            html += `
                <div class="card mb-md">
                    <div style="padding: 16px; border-bottom: 1px solid var(--border);">
                        <h4>Follow Requests</h4>
                    </div>
                    <div>
                        ${requests.map(user => `
                            <div class="notification-item" id="request-${user._id}" style="padding: 12px 16px; display: flex; align-items: center; justify-content: space-between;">
                                <div style="display: flex; align-items: center; gap: 12px;">
                                    <img src="${escapeHtml(user.profilePicture?.url)}" 
                                         style="width: 44px; height: 44px; border-radius: 50%; object-fit: cover;"
                                         onclick="window.location.hash = '#/profile/${user.username}'"
                                         class="cursor-pointer">
                                    <div onclick="window.location.hash = '#/profile/${user.username}'" class="cursor-pointer">
                                        <div style="font-weight: 600;">${escapeHtml(user.username)}</div>
                                        <div class="text-secondary text-sm">${escapeHtml(user.fullName)}</div>
                                    </div>
                                </div>
                                <div style="display: flex; gap: 8px;">
                                    <button class="btn btn-primary btn-sm" onclick="NotificationsPage.confirmRequest('${user._id}')">Confirm</button>
                                    <button class="btn btn-secondary btn-sm" onclick="NotificationsPage.deleteRequest('${user._id}')">Delete</button>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                </div>
            `;
        }

        // Recent Notifications
        html += `
            <div class="card mb-md">
                <div style="padding: 16px; border-bottom: 1px solid var(--border);">
                    <h4>Recent</h4>
                </div>
                <div>
                    ${notifications.length === 0 ?
                '<p class="text-secondary" style="padding: 24px; text-align: center;">No new notifications</p>' :
                notifications.map(notif => this.renderNotificationItem(notif)).join('')}
                </div>
            </div>
        `;

        // Suggestions (Mutuals)
        if (suggestions && suggestions.length > 0) {
            html += `
                <div style="margin-top: 24px;">
                    <h4 class="mb-md" style="padding-left: 4px;">Suggestions for you</h4>
                    <div class="card">
                         ${suggestions.map(user => `
                            <div style="padding: 12px 16px; display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid var(--border-light);">
                                <div style="display: flex; align-items: center; gap: 12px;">
                                    <img src="${escapeHtml(user.profilePicture?.url)}" 
                                         style="width: 44px; height: 44px; border-radius: 50%; object-fit: cover;"
                                         onclick="window.location.hash = '#/profile/${user.username}'"
                                         class="cursor-pointer">
                                    <div onclick="window.location.hash = '#/profile/${user.username}'" class="cursor-pointer">
                                        <div style="font-weight: 600;">${escapeHtml(user.username)}</div>
                                        <div class="text-secondary text-sm">Suggested for you</div>
                                    </div>
                                </div>
                                <button class="btn btn-primary btn-sm" onclick="window.location.hash = '#/profile/${user.username}'">View</button>
                            </div>
                        `).join('')}
                    </div>
                </div>
            `;
        }

        container.innerHTML = html;
    },

    renderNotificationItem(notif) {
        let actionText = '';
        let postImage = '';

        if (notif.type === 'follow') actionText = 'started following you.';
        else if (notif.type === 'follow_request') actionText = 'requested to follow you.';
        else if (notif.type === 'like') {
            actionText = 'liked your post.';
            if (notif.post?.images?.[0]?.url) {
                postImage = `<img src="${escapeHtml(notif.post.images[0].url)}" style="width: 44px; height: 44px; object-fit: cover;">`;
            }
        }
        else if (notif.type === 'comment') {
            actionText = 'commented on your post.';
            if (notif.post?.images?.[0]?.url) {
                postImage = `<img src="${escapeHtml(notif.post.images[0].url)}" style="width: 44px; height: 44px; object-fit: cover;">`;
            }
        }

        return `
            <div class="notification-item" style="padding: 12px 16px; display: flex; align-items: center; justify-content: space-between;">
                <div style="display: flex; align-items: center; gap: 12px;">
                    <img src="${escapeHtml(notif.sender.profilePicture?.url)}" 
                         style="width: 44px; height: 44px; border-radius: 50%; object-fit: cover;"
                         onclick="window.location.hash = '#/profile/${notif.sender.username}'"
                         class="cursor-pointer">
                    <div>
                        <span style="font-weight: 600; cursor: pointer;" onclick="window.location.hash = '#/profile/${notif.sender.username}'">
                            ${escapeHtml(notif.sender.username)}
                        </span>
                        <span class="text-secondary" style="margin-left: 4px;">${actionText}</span>
                        <div class="text-secondary text-sm" style="margin-top: 2px;">${formatDate(notif.createdAt)}</div>
                    </div>
                </div>
                ${postImage ? `
                    <div style="cursor: pointer;" onclick="PostDetailModal.open('${notif.post._id}')">
                        ${postImage}
                    </div>
                ` : ''}
            </div>
        `;
    },

    async confirmRequest(userId) {
        try {
            await api.confirmFollowRequest(userId);
            const el = document.getElementById(`request-${userId}`);
            if (el) el.remove();
            Toast.success('Request confirmed');

            // Reload if empty to update view
            const remaining = document.querySelectorAll('[id^="request-"]');
            if (remaining.length === 0) this.render();
        } catch (error) {
            Toast.error('Failed to confirm request');
        }
    },

    async deleteRequest(userId) {
        try {
            await api.deleteFollowRequest(userId);
            const el = document.getElementById(`request-${userId}`);
            if (el) el.remove();

            // Reload if empty to update view
            const remaining = document.querySelectorAll('[id^="request-"]');
            if (remaining.length === 0) this.render();
        } catch (error) {
            Toast.error('Failed to delete request');
        }
    }
};
