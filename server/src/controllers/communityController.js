import crypto from 'crypto';
import Community from '../models/Community.js';
import Ride from '../models/Ride.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { createNotification } from '../services/notificationService.js';

function slugify(name) {
  return String(name)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 60) + '-' + crypto.randomBytes(2).toString('hex');
}

export const listCommunities = asyncHandler(async (req, res) => {
  const { category = '', city = '', q = '', womenOnly = '', mine = '' } = req.query;
  const query = { isActive: true };
  if (category) query.category = category;
  if (city) query.city = new RegExp(city, 'i');
  if (womenOnly === 'true') query.womenOnly = true;
  if (q) {
    query.$or = [
      { name: new RegExp(q, 'i') },
      { description: new RegExp(q, 'i') },
      { primaryRoute: new RegExp(q, 'i') },
    ];
  }
  if (mine === 'true' && req.user) {
    query['members.user'] = req.user._id;
  }

  const communities = await Community.find(query)
    .populate('creator', 'fullName avatar isVerifiedDriver')
    .sort({ createdAt: -1 });

  const userId = req.user?._id?.toString();
  const data = communities.map((c) => {
    const isMember = Boolean(userId && c.members.some((m) => m.user.toString() === userId));
    const isPending = Boolean(userId && c.pendingRequests.some((p) => p.user.toString() === userId));
    const isAdmin = Boolean(
      userId && (c.admins.some((a) => a.toString() === userId) || c.creator?._id?.toString() === userId || req.user?.role === 'admin')
    );
    return {
      _id: c._id,
      name: c.name,
      slug: c.slug,
      description: c.description,
      category: c.category,
      city: c.city,
      primaryRoute: c.primaryRoute,
      coverImage: c.coverImage,
      visibility: c.visibility,
      womenOnly: c.womenOnly,
      memberCount: c.members.length,
      ridesCount: c.ridesCount,
      creator: c.creator,
      isMember,
      isPending,
      isAdmin,
      inviteCode: isAdmin ? c.inviteCode : undefined,
      createdAt: c.createdAt,
    };
  });

  res.json({ success: true, communities: data });
});

export const createCommunity = asyncHandler(async (req, res) => {
  const {
    name,
    description,
    category = 'office_commuters',
    city = 'Hyderabad',
    primaryRoute = '',
    visibility = 'public',
    womenOnly = false,
    verificationDomain = '',
    rules = [],
  } = req.body;

  if (!name || !description) {
    throw new AppError('Community name and description are required.', 400);
  }
  if (womenOnly && req.user.role !== 'admin' && (req.user.gender !== 'female' || !req.user.isGenderVerified)) {
    throw new AppError('Only verified female members can create a women-only community circle.', 403);
  }

  const community = await Community.create({
    name: String(name).trim(),
    slug: slugify(name),
    description: String(description).trim(),
    category,
    city,
    primaryRoute,
    visibility,
    womenOnly: Boolean(womenOnly),
    inviteCode: crypto.randomBytes(4).toString('hex').toUpperCase(),
    creator: req.user._id,
    admins: [req.user._id],
    members: [{ user: req.user._id, role: 'admin', joinedAt: new Date() }],
    verificationDomain,
    rules: Array.isArray(rules) ? rules : [],
  });

  res.status(201).json({ success: true, message: 'Community created!', community });
});

export const getCommunityDetail = asyncHandler(async (req, res) => {
  const param = req.params.idOrSlug;
  const isObjectId = /^[0-9a-fA-F]{24}$/.test(param);
  const community = await Community.findOne(isObjectId ? { _id: param } : { slug: param })
    .populate('creator', 'fullName avatar isVerifiedDriver reliabilityScore')
    .populate('members.user', 'fullName avatar city occupation organization isVerifiedDriver isGenderVerified reliabilityScore stats')
    .populate('pendingRequests.user', 'fullName avatar city occupation isGenderVerified reliabilityScore');

  if (!community) throw new AppError('Community not found.', 404);

  const userId = req.user?._id?.toString();
  const isMember = Boolean(userId && community.members.some((m) => m.user._id.toString() === userId));
  const isPending = Boolean(userId && community.pendingRequests.some((p) => p.user._id.toString() === userId));
  const isAdmin = Boolean(
    userId &&
      (community.admins.some((a) => a.toString() === userId) ||
        community.creator._id.toString() === userId ||
        req.user?.role === 'admin')
  );

  // Only authorized members can view private community rides & member list
  const canViewPrivate = community.visibility === 'public' || isMember || isAdmin;
  const rides = canViewPrivate
    ? await Ride.find({ community: community._id, status: { $in: ['scheduled', 'in_progress'] } })
        .populate('driver', 'fullName avatar isVerifiedDriver reliabilityScore stats')
        .sort({ departureDate: 1 })
        .limit(20)
    : [];

  res.json({
    success: true,
    community: {
      _id: community._id,
      name: community.name,
      slug: community.slug,
      description: community.description,
      category: community.category,
      city: community.city,
      primaryRoute: community.primaryRoute,
      visibility: community.visibility,
      womenOnly: community.womenOnly,
      rules: community.rules,
      ridesCount: community.ridesCount,
      creator: community.creator,
      memberCount: community.members.length,
      members: canViewPrivate ? community.members : [],
      pendingRequests: isAdmin ? community.pendingRequests : [],
      inviteCode: isAdmin ? community.inviteCode : undefined,
      isMember,
      isPending,
      isAdmin,
      canViewPrivate,
    },
    rides,
  });
});

export const joinCommunity = asyncHandler(async (req, res) => {
  const { inviteCode = '', note = '' } = req.body;
  const community = await Community.findById(req.params.id);
  if (!community) throw new AppError('Community not found.', 404);

  if (community.womenOnly && req.user.role !== 'admin') {
    if (req.user.gender !== 'female' || !req.user.isGenderVerified) {
      throw new AppError('This women-only circle is strictly for verified female members.', 403);
    }
  }

  const userId = req.user._id.toString();
  if (community.members.some((m) => m.user.toString() === userId)) {
    return res.json({ success: true, message: 'You are already a member of this community.', status: 'member' });
  }

  const validInvite =
    inviteCode && community.inviteCode && inviteCode.trim().toUpperCase() === community.inviteCode.toUpperCase();

  if (community.visibility === 'public' || validInvite) {
    community.members.push({ user: req.user._id, role: 'member', joinedAt: new Date() });
    community.pendingRequests = community.pendingRequests.filter((p) => p.user.toString() !== userId);
    await community.save();
    return res.json({
      success: true,
      message: `Joined ${community.name}!`,
      status: 'member',
    });
  }

  // Private community without invite code -> pending membership request
  if (!community.pendingRequests.some((p) => p.user.toString() === userId)) {
    community.pendingRequests.push({ user: req.user._id, note: note || '', requestedAt: new Date() });
    await community.save();
    for (const adminId of community.admins) {
      await createNotification({
        user: adminId,
        type: 'community_request',
        title: `New request to join ${community.name}`,
        message: `${req.user.fullName} requested membership.`,
        link: `/communities/${community.slug}`,
      });
    }
  }

  res.json({
    success: true,
    message: 'Membership request sent to the community admins.',
    status: 'pending',
  });
});

export const respondMembershipRequest = asyncHandler(async (req, res) => {
  const { userId, action } = req.body; // 'approve' | 'reject'
  const community = await Community.findById(req.params.id);
  if (!community) throw new AppError('Community not found.', 404);

  const isAdmin =
    community.admins.some((a) => a.toString() === req.user._id.toString()) ||
    community.creator.toString() === req.user._id.toString() ||
    req.user.role === 'admin';
  if (!isAdmin) throw new AppError('Community admin privileges required.', 403);

  community.pendingRequests = community.pendingRequests.filter((p) => p.user.toString() !== userId);

  if (action === 'approve') {
    if (!community.members.some((m) => m.user.toString() === userId)) {
      community.members.push({ user: userId, role: 'member', joinedAt: new Date() });
    }
    await createNotification({
      user: userId,
      type: 'community_approved',
      title: `Welcome to ${community.name}!`,
      message: 'Your membership request has been approved.',
      link: `/communities/${community.slug}`,
    });
  }

  await community.save();
  res.json({
    success: true,
    message: action === 'approve' ? 'Member approved!' : 'Request declined.',
  });
});

export const leaveCommunity = asyncHandler(async (req, res) => {
  const community = await Community.findById(req.params.id);
  if (!community) throw new AppError('Community not found.', 404);
  community.members = community.members.filter((m) => m.user.toString() !== req.user._id.toString());
  community.admins = community.admins.filter((a) => a.toString() !== req.user._id.toString());
  await community.save();
  res.json({ success: true, message: 'You have left the community.' });
});
