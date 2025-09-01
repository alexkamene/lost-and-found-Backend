const express = require('express');
const Item = require('../model/Item');
const auth = require('../middleware/auth');
const upload = require('../middleware/upload');
const ClaimRequest = require('../model/ClaimRequest');

const router = express.Router();

// Report item
// Report item
router.post('/', auth, upload.single('image'), async (req, res) => {
  try {
    const { type, title, category, description, location, date } = req.body;

    // Check for duplicates by the same user
    const existingItem = await Item.findOne({
      title,
      category,
      location,
      reporter: req.user.id
    });

    if (existingItem) {
      return res.status(400).json({ message: 'You have already reported this item.' });
    }

    // Build image URL (with backend host)
    const baseUrl = `${req.protocol}://${req.get('host')}`;
    const imageUrl = req.file ? `${baseUrl}/uploads/${req.file.filename}` : null;

    // If not duplicate, create new item
    const item = new Item({
      type,
      title,
      category,
      description,
      image: imageUrl,   // <-- save full URL
      location,
      date,
      reporter: req.user.id,
    });

    await item.save();
    res.status(201).json({ message: 'Item reported successfully', item });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});


// routes/itemRoutes.js
// routes/item.js

// 1️⃣ Submit a claim request

router.post("/claimsitem",auth, async (req, res) => {
  try {
    const { itemId, studentId, admissionNumber, nationalId, contactNumber, message } = req.body;

    const item = await Item.findById(itemId);
    if (!item) {
      return res.status(404).json({ message: "Item not found" });
    }

    const newClaim = {
      user: req.user.id,
      studentId,
      admissionNumber,
      nationalId,
      contactNumber,
      message,
      status: "pending",
      createdAt: new Date(),
    };

    item.claimRequests.push(newClaim);
    await item.save();

    res.status(201).json({ message: "Claim request submitted successfully", claim: newClaim });
  } catch (err) {
    console.error("Error in /claimsitem:", err);
    res.status(500).json({ message: "Server error" });
  }
});





// Get all items with filters
router.get('/', async (req, res) => {
  try {
    const { category, status, search } = req.query;
    const query = {};
    if (category) query.category = category;
    if (status) query.status = status;
    if (search) query.title = { $regex: search, $options: 'i' };
    const items = await Item.find(query).populate('reporter', 'name email phone');
    res.json(items);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});
// Get approved items with filters and pagination
router.get('/approved', auth, async (req, res) => {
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


// Get all items reported by the logged-in user
router.get('/myitems', auth, async (req, res) => {
  try {
    const items = await Item.find({
      reporter: req.user.id,
      status: { $in: ['claimed', 'pending'] },
    }).populate('reporter', 'name email phone');
    res.json(items);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// router.get('/:id', auth, async (req, res) => {
//   try {
//     const claim = await ClaimRequest.findById(req.params.id)
//       .populate('item')
//       .populate('user', 'name email');

//     if (!claim) return res.status(404).json({ message: 'Claim not found' });

//     // Ensure only claimant or admin can view
//     if (claim.user._id.toString() !== req.user.id && !req.user.isAdmin) {
//       return res.status(403).json({ message: 'Unauthorized' });
//     }

//     res.json(claim);
//   } catch (err) {
//     res.status(500).json({ message: 'Failed to fetch claim', error: err.message });
//   }
// });

// Get item by ID
router.get('/:id',auth, async (req, res) => {
  try {
    const item = await Item.findById(req.params.id).populate('reporter', 'name email phone');
    if (!item) {
      return res.status(404).json({ message: 'Item not found' });
    }
    res.json(item);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Mark item as claimed
router.put('/:id/claim', auth, async (req, res) => {
  try {
    const item = await Item.findById(req.params.id);
    if (!item) {
      return res.status(404).json({ message: 'Item not found' });
    }
    if (item.status === 'claimed') {
      return res.status(400).json({ message: 'Item already claimed' });
    }
    item.status = 'claimed';
    await item.save();
    res.json({ message: 'Item marked as claimed', item });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});


module.exports = router;