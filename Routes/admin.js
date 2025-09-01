const express = require('express');
const Item = require('../model/Item');
const User = require('../model/User');
const auth = require('../middleware/auth');
// const ClaimRequest = require('../models/ClaimRequest');

const router = express.Router();

// Middleware to check admin role
const isAdmin = (req, res, next) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Admin access required' });
  }
  next();
};

// Get pending items
router.get('/pending', auth, isAdmin, async (req, res) => {
  try {
    const items = await Item.find({ status: 'pending' }).populate('reporter', 'name email phone');
    res.json(items);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Get all items with filters and pagination
router.get('/items', auth, isAdmin, async (req, res) => {
  try {
    const { category, status, search, location, tag, page = 1, limit = 10 } = req.query;
    const query = {};
    if (category) query.category = category;
    if (status) query.status = status;
    if (search) query.title = { $regex: search, $options: 'i' };
    if (location) query.location = { $regex: location, $options: 'i' };
    if (tag) query.tags = { $in: [tag] };
    const items = await Item.find(query)
      .populate('reporter', 'name email phone')
      .skip((page - 1) * limit)
      .limit(parseInt(limit));
    const total = await Item.countDocuments(query);
    res.json({ items, total, page: parseInt(page), pages: Math.ceil(total / limit) });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.get('/approved', auth, isAdmin, async (req, res) => {
  try {
    const { category, search, location, tag, page = 1, limit = 10 } = req.query;
    const query = { status: 'approved' };
    if (category) query.category = category;
    if (search) query.title = { $regex: search, $options: 'i' };
    if (location) query.location = { $regex: location, $options: 'i' };
    if (tag) query.tags = { $in: [tag] };
    const items = await Item.find(query)
      .populate('reporter', 'name email phone')
      .skip((page - 1) * limit)
      .limit(parseInt(limit));
    const total = await Item.countDocuments(query);
    res.json({ items, total, page: parseInt(page), pages: Math.ceil(total / limit) });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});


// 3️⃣ Admin gets all claim requests
// 3️⃣ Admin gets all claim requests
router.get('/claimrequest', auth, isAdmin, async (req, res) => {
  try {
    const itemsWithClaims = await Item.find({ "claimRequests.0": { $exists: true } })
      .populate("claimRequests.user", "name email");

    res.json(itemsWithClaims);
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch claims", error: err.message });
  }
});


router.put('/:id/approve', auth, isAdmin, async (req, res) => {
  try {
    const claim = await ClaimRequest.findById(req.params.id).populate('item');
    if (!claim) return res.status(404).json({ message: 'Claim not found' });

    claim.status = 'approved';
    claim.reviewedBy = req.user.id;
    claim.reviewedAt = new Date();
    await claim.save();

    // Update the item to claimed
    claim.item.status = 'claimed';
    await claim.item.save();

    res.json({ message: 'Claim approved and item marked as claimed', claim });
  } catch (err) {
    res.status(500).json({ message: 'Failed to approve claim', error: err.message });
  }
});
router.put('/:id/reject', auth, isAdmin, async (req, res) => {
  try {
    const claim = await ClaimRequest.findById(req.params.id);
    if (!claim) return res.status(404).json({ message: 'Claim not found' });

    claim.status = 'rejected';
    claim.reviewedBy = req.user.id;
    claim.reviewedAt = new Date();
    await claim.save();

    res.json({ message: 'Claim rejected', claim });
  } catch (err) {
    res.status(500).json({ message: 'Failed to reject claim', error: err.message });
  }
});

// Delete item
router.delete('/items/:id', auth, isAdmin, async (req, res) => {
  try {
    const item = await Item.findById(req.params.id);
    if (!item) {
      return res.status(404).json({ message: 'Item not found' });
    }
    if (item.status === 'claimed') {
      return res.status(400).json({ message: 'Cannot delete claimed item' });
    }
    await item.remove();
    res.json({ message: 'Item deleted successfully' });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});
// Approve item
router.put('/items/:id/approve', auth, isAdmin, async (req, res) => {
  try {
    const item = await Item.findById(req.params.id);
    if (!item) {
      return res.status(404).json({ message: 'Item not found' });
    }
    item.status = 'approved';
    item.statusHistory.push({ status: 'approved', changedBy: req.user.id });
    await item.save();
    res.json({ message: 'Item approved', item });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});
// Approve or reject a claim request
// Approve claim
router.patch('/claims/:itemId/:claimId/approve', auth, isAdmin, async (req, res) => {
  try {
    const item = await Item.findById(req.params.itemId);
    if (!item) return res.status(404).json({ message: "Item not found" });

    const claim = item.claimRequests.id(req.params.claimId);
    if (!claim) return res.status(404).json({ message: "Claim not found" });

    claim.status = "approved";
    await item.save();

    res.json({ message: "Claim approved", claim });
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

// Reject claim
router.patch('/claims/:itemId/:claimId/reject', auth, isAdmin, async (req, res) => {
  try {
    const item = await Item.findById(req.params.itemId);
    if (!item) return res.status(404).json({ message: "Item not found" });

    const claim = item.claimRequests.id(req.params.claimId);
    if (!claim) return res.status(404).json({ message: "Claim not found" });

    claim.status = "rejected";
    await item.save();

    res.json({ message: "Claim rejected", claim });
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
});


// Delete item
router.delete('/items/:id', auth, isAdmin, async (req, res) => {
  try {
    const item = await Item.findById(req.params.id);
    if (!item) {
      return res.status(404).json({ message: 'Item not found' });
    }
    if (item.status === 'claimed') {
      return res.status(400).json({ message: 'Cannot delete claimed item' });
    }
    await item.remove();
    res.json({ message: 'Item deleted successfully' });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Get all users
router.get('/users', auth, isAdmin, async (req, res) => {
  try {
    const { search } = req.query;
    const query = search ? { name: { $regex: search, $options: 'i' } } : {};
    const users = await User.find(query).select('-password');
    res.json(users);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

module.exports = router;