// Test Script for Edit Post Feature
// Run with: node test_edit_post.js

const axios = require('axios');

const API_BASE = 'http://127.0.0.1:3000/api';
let authToken = '';
let testPostId = '';

// Test credentials - Make sure you have a user with these credentials or update them
const TEST_USER = {
    emailOrUsername: 'test@example.com', // Update with your test user
    password: 'password123' // Update with your test password
};

async function login() {
    console.log('\n🔐 Logging in...');
    try {
        const response = await axios.post(`${API_BASE}/auth/login`, TEST_USER);
        authToken = response.data.token;
        console.log('✓ Logged in successfully');
        return true;
    } catch (error) {
        console.error('✗ Login failed:', error.response?.data?.message || error.message);
        return false;
    }
}

async function testGetPostForEdit() {
    if (!testPostId) {
        console.log('\n⚠️  Skipping edit test - no post ID available');
        return false;
    }

    console.log(`\n📝 Testing GET /api/posts/${testPostId}/edit`);
    try {
        const response = await axios.get(`${API_BASE}/posts/${testPostId}/edit`, {
            headers: { Authorization: `Bearer ${authToken}` }
        });

        console.log('✓ Successfully fetched post for edit');
        console.log('  Post data:', {
            caption: response.data.post.caption?.substring(0, 50) + '...',
            location: response.data.post.location,
            taggedUsers: response.data.post.taggedUsers?.length || 0,
            images: response.data.post.images?.length || 0
        });
        return true;
    } catch (error) {
        console.error('✗ Failed to fetch post for edit:', error.response?.data?.message || error.message);
        return false;
    }
}

async function testUpdatePost() {
    if (!testPostId) {
        console.log('\n⚠️  Skipping update test - no post ID available');
        return false;
    }

    console.log(`\n✏️  Testing PUT /api/posts/${testPostId}`);
    try {
        const updateData = {
            caption: 'Updated caption - Testing edit feature!',
            location: 'New York, NY',
            taggedUsers: []
        };

        const response = await axios.put(`${API_BASE}/posts/${testPostId}`, updateData, {
            headers: { Authorization: `Bearer ${authToken}` }
        });

        console.log('✓ Successfully updated post');
        console.log('  isEdited:', response.data.post.isEdited);
        console.log('  editedAt:', response.data.post.editedAt);
        console.log('  message:', response.data.message);
        return true;
    } catch (error) {
        console.error('✗ Failed to update post:', error.response?.data?.message || error.message);
        return false;
    }
}

async function testUserSearch() {
    console.log('\n🔍 Testing GET /api/users/search with friend prioritization');
    try {
        const response = await axios.get(`${API_BASE}/users/search?q=test&prioritizeFriends=true`, {
            headers: { Authorization: `Bearer ${authToken}` }
        });

        console.log(`✓ Found ${response.data.users.length} users`);
        if (response.data.users.length > 0) {
            const firstUser = response.data.users[0];
            console.log('  First user:', {
                username: firstUser.username,
                isMutualFriend: firstUser.isMutualFriend,
                isFriend: firstUser.isFriend
            });
        }
        return true;
    } catch (error) {
        console.error('✗ User search failed:', error.response?.data?.message || error.message);
        return false;
    }
}

async function testLocationSuggestions() {
    console.log('\n📍 Testing GET /api/users/locations/suggestions');
    try {
        const response = await axios.get(`${API_BASE}/users/locations/suggestions?q=new`, {
            headers: { Authorization: `Bearer ${authToken}` }
        });

        console.log(`✓ Found ${response.data.locations.length} location suggestions`);
        console.log('  Suggestions:', response.data.locations.slice(0, 3));
        return true;
    } catch (error) {
        console.error('✗ Location suggestions failed:', error.response?.data?.message || error.message);
        return false;
    }
}

async function getUserPosts() {
    console.log('\n📋 Getting user posts to find a test post...');
    try {
        const response = await axios.get(`${API_BASE}/posts/feed?page=1&limit=1`, {
            headers: { Authorization: `Bearer ${authToken}` }
        });

        if (response.data.posts && response.data.posts.length > 0) {
            testPostId = response.data.posts[0]._id;
            console.log(`✓ Found test post: ${testPostId}`);
            return true;
        } else {
            console.log('⚠️  No posts found - create a post first to test edit functionality');
            return false;
        }
    } catch (error) {
        console.error('✗ Failed to get posts:', error.response?.data?.message || error.message);
        return false;
    }
}

async function runTests() {
    console.log('═══════════════════════════════════════');
    console.log('   EDIT POST FEATURE - TEST SUITE');
    console.log('═══════════════════════════════════════');

    // Login first
    const loginSuccess = await login();
    if (!loginSuccess) {
        console.log('\n❌ Tests aborted - login failed');
        return;
    }

    // Get a test post
    await getUserPosts();

    // Run all tests
    const results = {
        getPostForEdit: await testGetPostForEdit(),
        updatePost: await testUpdatePost(),
        userSearch: await testUserSearch(),
        locationSuggestions: await testLocationSuggestions()
    };

    // Summary
    console.log('\n═══════════════════════════════════════');
    console.log('   TEST SUMMARY');
    console.log('═══════════════════════════════════════');

    const passed = Object.values(results).filter(r => r === true).length;
    const total = Object.keys(results).length;

    Object.entries(results).forEach(([test, result]) => {
        console.log(`${result ? '✓' : '✗'} ${test}`);
    });

    console.log(`\n${passed}/${total} tests passed`);
    console.log('═══════════════════════════════════════\n');
}

// Run tests
runTests().catch(error => {
    console.error('Fatal error:', error);
    process.exit(1);
});
