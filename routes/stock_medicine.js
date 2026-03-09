const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();

const isLogin = require('./middleware');
const Medicine = require('../models/medicines');
const StockMedcine = require('../models/stock_medcine');

router.use(isLogin);

const formatThaiTime = (value) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  return `${date.toLocaleTimeString('th-TH', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  })} \u0E19.`;
};

const formatStockLot = (lot) => {
  const safeItems = Array.isArray(lot.items) ? lot.items : [];
  const itemCount = safeItems.reduce((sum, item) => sum + Number(item.quantity || 0), 0);
  const totalPrice = safeItems.reduce(
    (sum, item) => sum + Number(item.quantity || 0) * Number(item.unitCost || 0),
    0
  );

  return {
    _id: String(lot._id),
    lotNo: lot.lotNo,
    supplier: lot.supplier || '',
    receivedAt: lot.receivedAt || lot.createdAt,
    receivedDate: new Date(lot.receivedAt || lot.createdAt).toLocaleDateString('th-TH'),
    receivedTime: formatThaiTime(lot.receivedAt || lot.createdAt),
    totalPrice,
    itemCount,
    items: safeItems.map((item) => ({
      medicineId: item.medicine?._id ? String(item.medicine._id) : String(item.medicine || ''),
      medicineName: item.medicine?.genericNameTh || item.medicine?.genericNameEn || '-',
      medicineType: item.medicine?.medicineType || '-',
      medicineImage: item.medicine?.image || '',
      quantity: Number(item.quantity || 0),
      unitCost: Number(item.unitCost || 0),
      expiryDate: item.expiryDate || null,
      note: item.note || ''
    }))
  };
};

const generateLotNo = async () => {
  const lots = await StockMedcine.find({}, { lotNo: 1 }).lean();
  const latestNumber = lots
    .map((lot) => Number(String(lot.lotNo || '').replace(/[^\d]/g, '')))
    .filter((n) => !Number.isNaN(n))
    .sort((a, b) => b - a)[0] || 0;

  return `L${String(latestNumber + 1).padStart(5, '0')}`;
};

const normalizeStockItems = (items) => (Array.isArray(items) ? items : [])
  .map((item) => ({
    medicineId: String(item.medicineId || '').trim(),
    quantity: Number(item.quantity || 0),
    unitCost: Number(item.unitCost || 0),
    expiryDate: item.expiryDate || null,
    note: String(item.note || '').trim()
  }))
  .filter((item) => mongoose.Types.ObjectId.isValid(item.medicineId) && item.quantity > 0);

const normalizeDispenseItems = (items) => {
  const byMedicine = new Map();

  (Array.isArray(items) ? items : []).forEach((item) => {
    const medicineId = String(item?.medicineId || '').trim();
    const quantity = Number(item?.quantity || 0);
    if (!mongoose.Types.ObjectId.isValid(medicineId) || quantity <= 0) return;

    if (!byMedicine.has(medicineId)) {
      byMedicine.set(medicineId, 0);
    }
    byMedicine.set(medicineId, byMedicine.get(medicineId) + quantity);
  });

  return Array.from(byMedicine.entries()).map(([medicineId, quantity]) => ({
    medicineId,
    quantity
  }));
};

router.get('/addstock', async (req, res) => {
  return res.redirect('/medicines/stock');
});

router.get('/lots', async (req, res) => {
  try {
    const lots = await StockMedcine.find({ isActive: true })
      .sort({ receivedAt: -1, createdAt: -1 })
      .populate('items.medicine', 'genericNameTh genericNameEn medicineType image')
      .lean();

    return res.json({ lots: lots.map(formatStockLot) });
  } catch (err) {
    console.error('GET STOCK LOTS ERROR:', err);
    return res.status(500).json({ message: 'Unable to load stock lots' });
  }
});

router.post('/', async (req, res) => {
  try {
    const cleanedItems = normalizeStockItems(req.body.items);

    if (!cleanedItems.length) {
      return res.status(400).json({ message: 'items must include at least one valid medicine with quantity > 0' });
    }

    const medicineIds = [...new Set(cleanedItems.map((item) => item.medicineId))];
    const existingMedicines = await Medicine.find({
      _id: { $in: medicineIds },
      isActive: true
    })
      .select('_id')
      .lean();

    if (existingMedicines.length !== medicineIds.length) {
      return res.status(400).json({ message: 'Some medicines are invalid or inactive' });
    }

    const requestedLotNo = String(req.body.lotNo || '').trim();
    const lotNo = requestedLotNo || await generateLotNo();
    const existingLot = await StockMedcine.findOne({ lotNo }).lean();
    if (existingLot) {
      return res.status(409).json({ message: 'lotNo already exists' });
    }

    const lot = await StockMedcine.create({
      lotNo,
      supplier: String(req.body.supplier || '').trim(),
      receivedAt: req.body.receivedAt ? new Date(req.body.receivedAt) : new Date(),
      items: cleanedItems.map((item) => ({
        medicine: item.medicineId,
        quantity: item.quantity,
        unitCost: item.unitCost,
        expiryDate: item.expiryDate ? new Date(item.expiryDate) : null,
        note: item.note
      }))
    });

    const populatedLot = await StockMedcine.findById(lot._id)
      .populate('items.medicine', 'genericNameTh genericNameEn medicineType image')
      .lean();

    return res.status(201).json({ lot: formatStockLot(populatedLot) });
  } catch (err) {
    console.error('CREATE STOCK LOT ERROR:', err);
    return res.status(500).json({ message: 'Unable to create stock lot' });
  }
});

router.post('/:id/update', async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid stock lot id' });
    }

    const cleanedItems = normalizeStockItems(req.body.items);
    if (!cleanedItems.length) {
      return res.status(400).json({ message: 'items must include at least one valid medicine with quantity > 0' });
    }

    const medicineIds = [...new Set(cleanedItems.map((item) => item.medicineId))];
    const existingMedicines = await Medicine.find({
      _id: { $in: medicineIds },
      isActive: true
    })
      .select('_id')
      .lean();

    if (existingMedicines.length !== medicineIds.length) {
      return res.status(400).json({ message: 'Some medicines are invalid or inactive' });
    }

    const lot = await StockMedcine.findOne({ _id: req.params.id, isActive: true });
    if (!lot) {
      return res.status(404).json({ message: 'stock lot not found' });
    }

    const requestedLotNo = String(req.body.lotNo || '').trim();
    const lotNo = requestedLotNo || lot.lotNo;
    const duplicateLot = await StockMedcine.findOne({
      _id: { $ne: lot._id },
      lotNo,
      isActive: true
    }).lean();
    if (duplicateLot) {
      return res.status(409).json({ message: 'lotNo already exists' });
    }

    lot.lotNo = lotNo;
    if (Object.prototype.hasOwnProperty.call(req.body, 'supplier')) {
      lot.supplier = String(req.body.supplier || '').trim();
    }
    if (req.body.receivedAt) {
      lot.receivedAt = new Date(req.body.receivedAt);
    }
    lot.items = cleanedItems.map((item) => ({
      medicine: item.medicineId,
      quantity: item.quantity,
      unitCost: item.unitCost,
      expiryDate: item.expiryDate ? new Date(item.expiryDate) : null,
      note: item.note
    }));

    await lot.save();

    const populatedLot = await StockMedcine.findById(lot._id)
      .populate('items.medicine', 'genericNameTh genericNameEn medicineType image')
      .lean();

    return res.json({ lot: formatStockLot(populatedLot) });
  } catch (err) {
    console.error('UPDATE STOCK LOT ERROR:', err);
    return res.status(500).json({ message: 'Unable to update stock lot' });
  }
});

router.post('/delete', async (req, res) => {
  try {
    const ids = Array.isArray(req.body.ids) ? req.body.ids : [];
    const validIds = [...new Set(
      ids
        .map((id) => String(id || '').trim())
        .filter((id) => mongoose.Types.ObjectId.isValid(id))
    )];

    if (!validIds.length) {
      return res.status(400).json({ message: 'ids must include at least one valid stock lot id' });
    }

    const result = await StockMedcine.updateMany(
      { _id: { $in: validIds } },
      { $set: { isActive: false } }
    );

    return res.json({
      deletedCount: Number(result.modifiedCount || 0),
      ids: validIds
    });
  } catch (err) {
    console.error('DELETE STOCK LOTS ERROR:', err);
    return res.status(500).json({ message: 'Unable to delete stock lots' });
  }
});

router.post('/delete-all', async (req, res) => {
  try {
    const result = await StockMedcine.updateMany(
      { isActive: true },
      { $set: { isActive: false } }
    );

    return res.json({
      deletedCount: Number(result.modifiedCount || 0)
    });
  } catch (err) {
    console.error('DELETE ALL STOCK LOTS ERROR:', err);
    return res.status(500).json({ message: 'Unable to delete all stock lots' });
  }
});

router.post('/dispense', async (req, res) => {
  try {
    const requestedItems = normalizeDispenseItems(req.body?.items);
    if (!requestedItems.length) {
      return res.status(400).json({ message: 'items must include at least one valid medicine with quantity > 0' });
    }

    const requestedMap = new Map(
      requestedItems.map((item) => [item.medicineId, Number(item.quantity || 0)])
    );
    const medicineIds = requestedItems.map((item) => item.medicineId);

    const existingMedicines = await Medicine.find({
      _id: { $in: medicineIds },
      isActive: true
    })
      .select('_id')
      .lean();
    if (existingMedicines.length !== medicineIds.length) {
      return res.status(400).json({ message: 'Some medicines are invalid or inactive' });
    }

    const lots = await StockMedcine.find({
      isActive: true,
      'items.medicine': { $in: medicineIds }
    })
      .sort({ receivedAt: 1, createdAt: 1 })
      .select('lotNo receivedAt createdAt items')
      .lean();

    const availableByMedicine = new Map(medicineIds.map((id) => [id, 0]));
    lots.forEach((lot) => {
      (Array.isArray(lot.items) ? lot.items : []).forEach((item) => {
        const medicineId = String(item?.medicine || '').trim();
        if (!requestedMap.has(medicineId)) return;
        availableByMedicine.set(
          medicineId,
          Number(availableByMedicine.get(medicineId) || 0) + Number(item?.quantity || 0)
        );
      });
    });

    const shortages = requestedItems
      .map((item) => {
        const available = Number(availableByMedicine.get(item.medicineId) || 0);
        return {
          medicineId: item.medicineId,
          requested: Number(item.quantity || 0),
          available
        };
      })
      .filter((row) => row.available < row.requested);

    if (shortages.length) {
      return res.status(409).json({
        message: 'insufficient stock',
        shortages
      });
    }

    const lotsToUpdate = await StockMedcine.find({
      isActive: true,
      'items.medicine': { $in: medicineIds }
    })
      .sort({ receivedAt: 1, createdAt: 1 });

    const remainingByMedicine = new Map(requestedMap);
    const deductions = [];
    const touchedLots = new Set();

    lotsToUpdate.forEach((lot) => {
      const items = Array.isArray(lot.items) ? lot.items : [];
      items.forEach((item) => {
        const medicineId = String(item?.medicine || '').trim();
        const remaining = Number(remainingByMedicine.get(medicineId) || 0);
        if (!remaining || remaining <= 0) return;

        const currentQty = Number(item.quantity || 0);
        if (currentQty <= 0) return;

        const deductedQty = Math.min(currentQty, remaining);
        if (deductedQty <= 0) return;

        item.quantity = currentQty - deductedQty;
        remainingByMedicine.set(medicineId, remaining - deductedQty);
        touchedLots.add(String(lot._id));
        deductions.push({
          lotId: String(lot._id),
          lotNo: lot.lotNo,
          medicineId,
          quantity: deductedQty
        });
      });
    });

    await Promise.all(
      lotsToUpdate
        .filter((lot) => touchedLots.has(String(lot._id)))
        .map((lot) => lot.save())
    );

    return res.json({
      message: 'dispensed',
      requestedItems,
      deductions
    });
  } catch (err) {
    console.error('DISPENSE STOCK ERROR:', err);
    return res.status(500).json({ message: 'Unable to dispense stock' });
  }
});

module.exports = router;

