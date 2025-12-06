const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Notification = require('../models/Notification');
const { protect } = require('../middleware/auth');
const upload = require('../middleware/upload');
const { uploadImage, deleteImage } = require('../config/cloudinary');

// @route   GET /api/users/search
router.get('/search', protect, async (req, res) => {
    try {
        const { q, prioritizeFriends } = req.query;
        if (!q || q.trim().length === 0) {
            return res.json({ success: true, users: [] });
        }

        const currentUser = await User.findById(req.user.id);

        // Base query - exclude blocked users
        const baseQuery = {
            $or: [
                { username: { $regex: q, $options: 'i' } },
                { fullName: { $regex: q, $options: 'i' } }
            ],
            _id: { $nin: [...currentUser.blockedUsers, currentUser._id] } // Exclude blocked users and self
        };

        let users = await User.find(baseQuery)
            .select('username fullName profilePicture isVerified followers following')
            .limit(50);

        // If prioritizeFriends flag is set, sort results to show friends first
        if (prioritizeFriends === 'true') {
            users = users.map(user => {
                const isFollowedByMe = currentUser.following.some(id => id.toString() === user._id.toString());
                const followsMe = user.followers.some(id => id.toString() === currentUser._id.toString());
                const isMutualFriend = isFollowedByMe && followsMe;
                const isFriend = isFollowedByMe || followsMe;

                return {
                    ...user.toObject(),
                    isMutualFriend,
                    isFriend,
                    isFollowedByMe,
                    followsMe
                };
            }).sort((a, b) => {
                // Sort: Mutual friends > Friends > Others
                if (a.isMutualFriend && !b.isMutualFriend) return -1;
                if (!a.isMutualFriend && b.isMutualFriend) return 1;
                if (a.isFriend && !b.isFriend) return -1;
                if (!a.isFriend && b.isFriend) return 1;
                return 0;
            }).slice(0, 20);
        } else {
            users = users.slice(0, 20).map(u => u.toObject());
        }

        res.json({ success: true, users });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// @route   GET /api/users/:username
router.get('/:username', protect, async (req, res) => {
    try {
        const user = await User.findOne({ username: req.params.username })
            .populate('followers following', 'username fullName profilePicture')
            .populate('posts');

        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        const currentUser = await User.findById(req.user.id);

        // Check if blocked
        const isBlocked = currentUser.blockedUsers.includes(user._id);
        const hasBlockedMe = user.blockedUsers.includes(currentUser._id);

        if (hasBlockedMe) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        const isFollowing = user.followers.some(f => f._id.toString() === req.user.id);
        const isRequesting = user.followRequests && user.followRequests.includes(req.user.id);
        const isOwnProfile = user._id.toString() === req.user.id;

        // Friendship status for UI
        let friendshipStatus = 'none';
        if (isOwnProfile) friendshipStatus = 'self';
        else if (isBlocked) friendshipStatus = 'blocked';
        else if (isFollowing) friendshipStatus = 'following';
        else if (isRequesting) friendshipStatus = 'requested';

        res.json({
            success: true,
            user,
            isFollowing,
            isOwnProfile,
            isBlocked,
            friendshipStatus
        });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// @route   PUT /api/users/profile
router.put('/profile', protect, async (req, res) => {
    try {
        const { fullName, bio, website, isPrivate, theme } = req.body;
        const user = await User.findById(req.user.id);

        if (fullName !== undefined) user.fullName = fullName;
        if (bio !== undefined) user.bio = bio;
        if (website !== undefined) user.website = website;
        if (isPrivate !== undefined) user.isPrivate = isPrivate;
        if (theme !== undefined) user.theme = theme;

        await user.save();
        res.json({ success: true, user });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// @route   PUT /api/users/profile-picture
router.put('/profile-picture', protect, upload.single('image'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ success: false, message: 'Please upload an image' });
        }

        const user = await User.findById(req.user.id);
        if (user.profilePicture.publicId) {
            await deleteImage(user.profilePicture.publicId);
        }

        const result = await uploadImage(req.file, 'instagram-clone/profile-pictures');
        user.profilePicture = { url: result.url, publicId: result.publicId };
        await user.save();

        res.json({ success: true, user });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Failed to update profile picture' });
    }
});

// @route   POST /api/users/:userId/follow
router.post('/:userId/follow', protect, async (req, res) => {
    try {
        const userToFollow = await User.findById(req.params.userId);
        const currentUser = await User.findById(req.user.id);

        if (!userToFollow) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        if (currentUser.following.includes(userToFollow._id)) {
            return res.status(400).json({ success: false, message: 'Already following this user' });
        }

        if (userToFollow.isPrivate) {
            // Check if already requested
            if (userToFollow.followRequests.includes(currentUser._id)) {
                return res.status(400).json({ success: false, message: 'Follow request already sent' });
            }

            userToFollow.followRequests.push(currentUser._id);
            await userToFollow.save();

            // Create notification
            await Notification.create({
                recipient: userToFollow._id,
                sender: currentUser._id,
                type: 'follow_request'
            });

            return res.json({ success: true, message: 'Follow request sent', status: 'requested' });
        } else {
            // Public account - Follow immediately
            currentUser.following.push(userToFollow._id);
            userToFollow.followers.push(currentUser._id);
            await currentUser.save();
            await userToFollow.save();

            // Create notification
            await Notification.create({
                recipient: userToFollow._id,
                sender: currentUser._id,
                type: 'follow'
            });

            return res.json({ success: true, message: 'Successfully followed user', status: 'following' });
        }
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// @route   POST /api/users/requests/:userId/confirm
router.post('/requests/:userId/confirm', protect, async (req, res) => {
    try {
        const requesterId = req.params.userId;
        const currentUser = await User.findById(req.user.id);
        const requester = await User.findById(requesterId);

        if (!requester) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        // Remove from requests
        if (!currentUser.followRequests.includes(requesterId)) {
            return res.status(400).json({ success: false, message: 'No request found' });
        }

        currentUser.followRequests = currentUser.followRequests.filter(id => id.toString() !== requesterId);

        // Add to followers/following
        currentUser.followers.push(requesterId);
        requester.following.push(currentUser._id);

        await currentUser.save();
        await requester.save();

        // Notification for requester that you accepted
        await Notification.create({
            recipient: requesterId,
            sender: currentUser._id,
            type: 'follow' // Or a new type 'follow_accept' if we want specific UI
        });

        res.json({ success: true, message: 'Follow request confirmed' });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// @route   DELETE /api/users/requests/:userId/delete
router.delete('/requests/:userId/delete', protect, async (req, res) => {
    try {
        const currentUser = await User.findById(req.user.id);
        currentUser.followRequests = currentUser.followRequests.filter(id => id.toString() !== req.params.userId);
        await currentUser.save();
        res.json({ success: true, message: 'Request removed' });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// @route   DELETE /api/users/:userId/follow
router.delete('/:userId/follow', protect, async (req, res) => {
    try {
        const userToUnfollow = await User.findById(req.params.userId);
        const currentUser = await User.findById(req.user.id);

        if (!userToUnfollow) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        // Check if it was just a request
        if (userToUnfollow.followRequests.includes(currentUser._id)) {
            userToUnfollow.followRequests = userToUnfollow.followRequests.filter(id => id.toString() !== currentUser._id.toString());
            await userToUnfollow.save();
            return res.json({ success: true, message: 'Follow request cancelled' });
        }

        currentUser.following = currentUser.following.filter(id => id.toString() !== userToUnfollow._id.toString());
        userToUnfollow.followers = userToUnfollow.followers.filter(id => id.toString() !== currentUser._id.toString());
        await currentUser.save();
        await userToUnfollow.save();

        res.json({ success: true, message: 'Successfully unfollowed user' });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// @route   GET /api/users/notifications/all
router.get('/notifications/all', protect, async (req, res) => {
    try {
        const notifications = await Notification.find({ recipient: req.user.id })
            .sort('-createdAt')
            .limit(20)
            .populate('sender', 'username fullName profilePicture')
            .populate('post', 'images');

        // Get pending requests too
        const currentUser = await User.findById(req.user.id)
            .populate('followRequests', 'username fullName profilePicture');

        // Count unread
        const unreadCount = await Notification.countDocuments({ recipient: req.user.id, read: false });

        res.json({
            success: true,
            notifications,
            requests: currentUser.followRequests,
            unreadCount
        });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// @route   POST /api/users/notifications/mark-read
router.post('/notifications/mark-read', protect, async (req, res) => {
    try {
        await Notification.updateMany(
            { recipient: req.user.id, read: false },
            { read: true }
        );
        res.json({ success: true, message: 'Notifications marked as read' });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// @route   GET /api/users/suggestions/mutuals
router.get('/suggestions/mutuals', protect, async (req, res) => {
    try {
        const currentUser = await User.findById(req.user.id);

        // Find users followed by my following (mock logic - finding random users not followed for now for simplicity, 
        // real graph query is complex in simple mongo setup)
        // Better logic: Users who follow me but I don't follow back OR popular users

        const suggestions = await User.find({
            _id: { $nin: [...currentUser.following, currentUser._id, ...currentUser.blockedUsers] }
        })
            .limit(10)
            .select('username fullName profilePicture isVerified');

        res.json({ success: true, users: suggestions });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// @route   GET /api/users/:userId/followers
router.get('/:userId/followers', protect, async (req, res) => {
    try {
        const user = await User.findById(req.params.userId)
            .populate('followers', 'username fullName profilePicture isVerified');
        if (!user) return res.status(404).json({ success: false, message: 'User not found' });
        res.json({ success: true, followers: user.followers });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// @route   GET /api/users/:userId/following
router.get('/:userId/following', protect, async (req, res) => {
    try {
        const user = await User.findById(req.params.userId)
            .populate('following', 'username fullName profilePicture isVerified');
        if (!user) return res.status(404).json({ success: false, message: 'User not found' });
        res.json({ success: true, following: user.following });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// @route   GET /api/users/locations/suggestions
router.get('/locations/suggestions', protect, async (req, res) => {
    try {
        const { q } = req.query;

        // Popular locations (you can expand this list or integrate with Google Places API)
        const popularLocations = [
            'New York, NY', 'Los Angeles, CA', 'Chicago, IL', 'Houston, TX',
            'Phoenix, AZ', 'San Francisco, CA', 'Miami, FL', 'Seattle, WA',
            'Boston, MA', 'Las Vegas, NV', 'Portland, OR', 'Denver, CO',
            'London, UK', 'Paris, France', 'Tokyo, Japan', 'Mumbai, India',
            'Delhi, India', 'Bangalore, India', 'Dubai, UAE', 'Singapore',
            'Sydney, Australia', 'Toronto, Canada', 'Berlin, Germany', 'Rome, Italy'
        ];

        if (!q || q.trim().length === 0) {
            return res.json({ success: true, locations: popularLocations.slice(0, 10) });
        }

        // Filter locations based on query
        const filtered = popularLocations.filter(loc =>
            loc.toLowerCase().includes(q.toLowerCase())
        );

        res.json({ success: true, locations: filtered });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

module.exports = router;

// @route   POST /api/users/:userId/block
router.post('/:userId/block', protect, async (req, res) => {
    try {
        const userToBlock = await User.findById(req.params.userId);
        const currentUser = await User.findById(req.user.id);

        if (!userToBlock) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        if (currentUser.blockedUsers.includes(userToBlock._id)) {
            return res.status(400).json({ success: false, message: 'User already blocked' });
        }

        // Add to blocked list
        currentUser.blockedUsers.push(userToBlock._id);

        // Unfollow each other
        currentUser.following = currentUser.following.filter(id => id.toString() !== userToBlock._id.toString());
        currentUser.followers = currentUser.followers.filter(id => id.toString() !== userToBlock._id.toString());

        userToBlock.following = userToBlock.following.filter(id => id.toString() !== currentUser._id.toString());
        userToBlock.followers = userToBlock.followers.filter(id => id.toString() !== currentUser._id.toString());

        await currentUser.save();
        await userToBlock.save();

        res.json({ success: true, message: 'User blocked successfully' });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// @route   DELETE /api/users/:userId/block
router.delete('/:userId/block', protect, async (req, res) => {
    try {
        const userToUnblock = await User.findById(req.params.userId);
        const currentUser = await User.findById(req.user.id);

        if (!userToUnblock) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        currentUser.blockedUsers = currentUser.blockedUsers.filter(id => id.toString() !== userToUnblock._id.toString());
        await currentUser.save();

        res.json({ success: true, message: 'User unblocked successfully' });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
});
