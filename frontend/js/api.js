// API Client

const API_BASE_URL = 'http://127.0.0.1:3000/api';

class APIClient {
    constructor() {
        this.token = localStorage.getItem('token');
    }

    setToken(token) {
        this.token = token;
        if (token) {
            localStorage.setItem('token', token);
        } else {
            localStorage.removeItem('token');
        }
    }

    getHeaders(isFormData = false) {
        const headers = {};
        if (!isFormData) {
            headers['Content-Type'] = 'application/json';
        }
        if (this.token) {
            headers['Authorization'] = `Bearer ${this.token}`;
        }
        return headers;
    }

    async request(endpoint, options = {}) {
        try {
            const config = {
                ...options,
                headers: this.getHeaders(options.isFormData),
                credentials: 'include'
            };

            if (options.isFormData) {
                delete config.isFormData;
            }

            const response = await fetch(`${API_BASE_URL}${endpoint}`, config);
            const data = await response.json();

            if (!response.ok) {
                if (response.status === 401) {
                    this.setToken(null);
                    window.location.hash = '#/login';
                    throw new Error('Session expired. Please login again.');
                }
                throw new Error(data.message || 'Request failed');
            }

            return data;
        } catch (error) {
            console.error('API Error:', error);
            throw error;
        }
    }

    // Auth
    async register(userData) {
        const data = await this.request('/auth/register', {
            method: 'POST',
            body: JSON.stringify(userData)
        });
        this.setToken(data.token);
        return data;
    }

    async login(credentials) {
        const data = await this.request('/auth/login', {
            method: 'POST',
            body: JSON.stringify({
                emailOrUsername: credentials.emailOrUsername,
                password: credentials.password
            })
        });
        this.setToken(data.token);
        return data;
    }

    async logout() {
        try {
            await this.request('/auth/logout', { method: 'POST' });
        } finally {
            this.setToken(null);
        }
    }

    async getCurrentUser() {
        return await this.request('/auth/me');
    }

    // Users
    async searchUsers(query, prioritizeFriends = false) {
        const params = new URLSearchParams({ q: query });
        if (prioritizeFriends) {
            params.append('prioritizeFriends', 'true');
        }
        return await this.request(`/users/search?${params.toString()}`);
    }

    async getLocationSuggestions(query = '') {
        return await this.request(`/users/locations/suggestions?q=${encodeURIComponent(query)}`);
    }

    async getUserProfile(username) {
        return await this.request(`/users/${username}`);
    }

    async updateProfile(profileData) {
        return await this.request('/users/profile', {
            method: 'PUT',
            body: JSON.stringify(profileData)
        });
    }

    async updateProfilePicture(file) {
        const formData = new FormData();
        formData.append('image', file);

        return await this.request('/users/profile-picture', {
            method: 'PUT',
            body: formData,
            isFormData: true
        });
    }

    async followUser(userId) {
        return await this.request(`/users/${userId}/follow`, { method: 'POST' });
    }

    async unfollowUser(userId) {
        return await this.request(`/users/${userId}/follow`, { method: 'DELETE' });
    }

    async getFollowers(userId) {
        return await this.request(`/users/${userId}/followers`);
    }

    async getFollowing(userId) {
        return await this.request(`/users/${userId}/following`);
    }

    async blockUser(userId) {
        return await this.request(`/users/${userId}/block`, { method: 'POST' });
    }

    async unblockUser(userId) {
        return await this.request(`/users/${userId}/block`, { method: 'DELETE' });
    }

    // Notifications & Requests
    async getNotifications() {
        return await this.request('/users/notifications/all');
    }

    async confirmFollowRequest(userId) {
        return await this.request(`/users/requests/${userId}/confirm`, { method: 'POST' });
    }

    async deleteFollowRequest(userId) {
        return await this.request(`/users/requests/${userId}/delete`, { method: 'DELETE' });
    }

    async markNotificationsRead() {
        return await this.request('/users/notifications/mark-read', { method: 'POST' });
    }

    async getSuggestions() {
        return await this.request('/users/suggestions/mutuals');
    }

    // Posts
    async createPost(postData) {
        const formData = new FormData();
        if (postData.images) {
            postData.images.forEach(image => formData.append('images', image));
        }
        if (postData.caption) formData.append('caption', postData.caption);
        if (postData.location) formData.append('location', postData.location);
        if (postData.taggedUsers && postData.taggedUsers.length > 0) {
            formData.append('taggedUsers', JSON.stringify(postData.taggedUsers));
        }

        return await this.request('/posts', {
            method: 'POST',
            body: formData,
            isFormData: true
        });
    }

    async getFeed(page = 1, limit = 10) {
        return await this.request(`/posts/feed?page=${page}&limit=${limit}`);
    }

    async getPost(postId) {
        return await this.request(`/posts/${postId}`);
    }

    async getUserPosts(userId) {
        return await this.request(`/posts/user/${userId}`);
    }

    async deletePost(postId) {
        return await this.request(`/posts/${postId}`, { method: 'DELETE' });
    }

    async getPostForEdit(postId) {
        return await this.request(`/posts/${postId}/edit`);
    }

    async updatePost(postId, postData) {
        return await this.request(`/posts/${postId}`, {
            method: 'PUT',
            body: JSON.stringify(postData)
        });
    }

    async likePost(postId) {
        return await this.request(`/posts/${postId}/like`, { method: 'POST' });
    }

    async unlikePost(postId) {
        return await this.request(`/posts/${postId}/like`, { method: 'DELETE' });
    }

    async addComment(postId, text) {
        return await this.request(`/posts/${postId}/comment`, {
            method: 'POST',
            body: JSON.stringify({ text })
        });
    }

    async deleteComment(postId, commentId) {
        return await this.request(`/posts/${postId}/comment/${commentId}`, { method: 'DELETE' });
    }

    async savePost(postId) {
        return await this.request(`/posts/${postId}/save`, { method: 'POST' });
    }

    async unsavePost(postId) {
        return await this.request(`/posts/${postId}/save`, { method: 'DELETE' });
    }

    async getSavedPosts() {
        return await this.request('/posts/saved/all');
    }

    // Forgot Password
    async forgotPassword(email) {
        return await this.request('/auth/forgot-password', {
            method: 'POST',
            body: JSON.stringify({ email })
        });
    }

    async verifyOTP(email, otp) {
        return await this.request('/auth/verify-otp', {
            method: 'POST',
            body: JSON.stringify({ email, otp })
        });
    }

    async resetPassword(email, otp, newPassword) {
        return await this.request('/auth/reset-password', {
            method: 'POST',
            body: JSON.stringify({ email, otp, newPassword })
        });
    }

    async verifySignupEmail(email) {
        return await this.request('/auth/verify-signup-email', {
            method: 'POST',
            body: JSON.stringify({ email })
        });
    }
}

const api = new APIClient();
