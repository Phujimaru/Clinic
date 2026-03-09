const express = require('express');
const router = express.Router();

const isLogin = require('./middleware');
const upload = require('./uploadmemory');
const Medicine = require('../models/medicines');
const Medicinetype = require('../models/medicinetype');
const MedicineUnit = require('../models/medicineunit');
const MedicineBrandName = require('../models/branname_medicine');
const StockMedcine = require('../models/stock_medcine');
const { uploadBufferToCloudinary } = require('../utils/cloudinaryUpload');

router.use(isLogin);

const DEFAULT_MEDTYPE_COLOR = '#8FB2F1';
const HEX_COLOR_RE = /^#([0-9A-F]{6})$/i;

const normalizeTypeColor = (rawColor) => {
  const color = String(rawColor || '').trim().toUpperCase();
  if (!HEX_COLOR_RE.test(color)) return DEFAULT_MEDTYPE_COLOR;
  return color;
};

const normalizeUnitName = (value) => String(value || '').trim();
const normalizeBrandName = (value) => String(value || '').trim();
const formatThaiTime = (value) => `${new Date(value).toLocaleTimeString('th-TH', {
  hour: '2-digit',
  minute: '2-digit',
  hour12: false
})} \u0E19.`;

const loadActiveMedicineUnits = async () => {
  const units = await MedicineUnit.find({ isActive: true }).sort({ order: 1, createdAt: 1 }).lean();
  return units
    .map((item) => ({
      ...item,
      name: normalizeUnitName(item.name)
    }))
    .filter((item) => item.name);
};

const loadActiveBrannameMedicines = async () => {
  const brandnames = await MedicineBrandName.find({ isActive: true }).sort({ order: 1, createdAt: 1 }).lean();
  return brandnames
    .map((item) => ({
      ...item,
      name: normalizeBrandName(item.name)
    }))
    .filter((item) => item.name);
};

const formatStockLot = (lot) => {
  const safeItems = Array.isArray(lot.items) ? lot.items : [];
  const itemCount = safeItems.reduce((sum, item) => sum + Number(item.quantity || 0), 0);
  const totalPrice = safeItems.reduce(
    (sum, item) => sum + Number(item.quantity || 0) * Number(item.unitCost || 0),
    0
  );

  const receivedAt = new Date(lot.receivedAt || lot.createdAt || Date.now());

  return {
    _id: String(lot._id),
    lotNo: lot.lotNo,
    supplier: lot.supplier || '',
    receivedAt,
    receivedDate: receivedAt.toLocaleDateString('th-TH'),
    receivedTime: formatThaiTime(receivedAt),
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

const loadMedicineMainData = async () => {
  const [medicines, stockLotsRaw, medicinetypes, medicineunits, brandnames] = await Promise.all([
    Medicine.find({}).sort({ isActive: -1, createdAt: -1 }).lean(),
    StockMedcine.find({ isActive: true })
      .sort({ receivedAt: -1, createdAt: -1 })
      .populate('items.medicine', 'genericNameTh genericNameEn medicineType image')
      .lean(),
    Medicinetype.find({ isActive: true }).sort({ createdAt: 1 }).lean(),
    loadActiveMedicineUnits(),
    loadActiveBrannameMedicines()
  ]);

  return {
    medicines,
    stockLots: stockLotsRaw.map(formatStockLot),
    medicinetypes: medicinetypes.map((type) => ({
      ...type,
      color: normalizeTypeColor(type.color)
    })),
    medicineunits,
    brandnames
  };
};

router.patch('/:id/is-active', async (req, res) => {
  try {
    if (typeof req.body?.isActive !== 'boolean') {
      return res.status(400).json({ message: 'isActive boolean required' });
    }

    const medicine = await Medicine.findById(req.params.id);
    if (!medicine) {
      return res.status(404).json({ message: 'medicine not found' });
    }

    medicine.isActive = req.body.isActive;
    await medicine.save();

    return res.json({
      medicine: {
        _id: medicine._id,
        isActive: medicine.isActive,
        updatedAt: medicine.updatedAt
      }
    });
  } catch (err) {
    console.error('UPDATE MEDICINE ACTIVE ERROR:', err);
    return res.status(500).json({ message: err.message });
  }
});

router.get('/', async (req, res) => {
  try {
    const { medicines, stockLots, medicinetypes, medicineunits, brandnames } = await loadMedicineMainData();

    return res.render('medicine_main', {
      admin: req.session?.admin,
      medicines,
      stockLots,
      medicinetypes,
      medicineunits,
      brandnames,
      initialTab: 'service',
    });
  } catch (err) {
    console.error('GET MEDICINES ERROR:', err);
    return res.status(500).render('medicine_main', {
      admin: req.session?.admin,
      medicines: [],
      stockLots: [],
      medicinetypes: [],
      medicineunits: [],
      brandnames: [],
      initialTab: 'service',
    });
  }
});

router.get('/service', async (req, res) => {
  try {
    const { medicines, stockLots, medicinetypes, medicineunits, brandnames } = await loadMedicineMainData();

    return res.render('medicine_main', {
      admin: req.session?.admin,
      medicines,
      stockLots,
      medicinetypes,
      medicineunits,
      brandnames,
      initialTab: 'service',
    });
  } catch (err) {
    console.error('GET MEDICINES SERVICE ERROR:', err);
    return res.status(500).render('medicine_main', {
      admin: req.session?.admin,
      medicines: [],
      stockLots: [],
      medicinetypes: [],
      medicineunits: [],
      brandnames: [],
      initialTab: 'service',
    });
  }
});

router.get('/stock', async (req, res) => {
  try {
    const { medicines, stockLots, medicinetypes, medicineunits, brandnames } = await loadMedicineMainData();

    return res.render('medicine_main', {
      admin: req.session?.admin,
      medicines,
      stockLots,
      medicinetypes,
      medicineunits,
      brandnames,
      initialTab: 'stock',
    });
  } catch (err) {
    console.error('GET MEDICINES STOCK ERROR:', err);
    return res.status(500).render('medicine_main', {
      admin: req.session?.admin,
      medicines: [],
      stockLots: [],
      medicinetypes: [],
      medicineunits: [],
      brandnames: [],
      initialTab: 'stock',
    });
  }
});

router.get('/service/receipt', (req, res) => {
  return res.render('service/receipt', {
    admin: req.session?.admin
  });
});

router.get('/addmedicine', (req, res) => {
  return res.redirect('/medicines?open=add');
});

router.post('/create', upload.single('image'), async (req, res) => {
  try {
    const { genericNameTh, genericNameEn, brandName, description, medicineType, unit } = req.body;
    const normalizedUnit = normalizeUnitName(unit);
    const normalizedBrandName = normalizeBrandName(brandName);

    if (!genericNameTh || !genericNameEn || !normalizedUnit) {
      return res.status(400).json({ message: 'genericNameTh, genericNameEn and unit required' });
    }

    const unitExists = await MedicineUnit.findOne({ name: normalizedUnit, isActive: true }).lean();
    if (!unitExists) {
      return res.status(400).json({ message: 'invalid unit' });
    }

    if (normalizedBrandName) {
      const brandExists = await MedicineBrandName.findOne({
        name: normalizedBrandName,
        isActive: true
      }).lean();
      if (!brandExists) {
        return res.status(400).json({ message: 'invalid brandName' });
      }
    }

    let imageUrl = '';
    if (req.file?.buffer) {
      const result = await uploadBufferToCloudinary(req.file.buffer, { folder: 'medicines' });
      imageUrl = result.secure_url || '';
    }

    await Medicine.create({
      genericNameTh,
      genericNameEn,
      brandName: normalizedBrandName,
      description,
      medicineType,
      unit: normalizedUnit,
      image: imageUrl,
    });

    return res.redirect('/medicines');
  } catch (err) {
    console.error('CREATE MEDICINE ERROR:', err);
    return res.status(500).json({ message: err.message });
  }
});

router.get('/:id/edit', async (req, res) => {
  try {
    const medicine = await Medicine.findById(req.params.id).lean();

    if (!medicine) {
      return res.redirect('/medicines');
    }

    return res.redirect(`/medicines?open=edit&medicineId=${encodeURIComponent(String(medicine._id))}`);
  } catch (err) {
    console.error('GET EDIT MEDICINE ERROR:', err);
    return res.redirect('/medicines');
  }
});

router.post('/:id/edit', upload.single('image'), async (req, res) => {
  try {
    const { genericNameTh, genericNameEn, brandName, description, medicineType, unit } = req.body;
    const normalizedUnit = normalizeUnitName(unit);
    const normalizedBrandName = normalizeBrandName(brandName);

    if (!genericNameTh || !genericNameEn || !normalizedUnit) {
      return res.status(400).json({ message: 'genericNameTh, genericNameEn and unit required' });
    }

    const unitExists = await MedicineUnit.findOne({ name: normalizedUnit, isActive: true }).lean();
    if (!unitExists) {
      return res.status(400).json({ message: 'invalid unit' });
    }

    if (normalizedBrandName) {
      const brandExists = await MedicineBrandName.findOne({
        name: normalizedBrandName,
        isActive: true
      }).lean();
      if (!brandExists) {
        return res.status(400).json({ message: 'invalid brandName' });
      }
    }

    const medicine = await Medicine.findById(req.params.id);
    if (!medicine) {
      return res.status(404).json({ message: 'medicine not found' });
    }

    medicine.genericNameTh = String(genericNameTh || '').trim();
    medicine.genericNameEn = String(genericNameEn || '').trim();
    medicine.brandName = normalizedBrandName;
    medicine.description = String(description || '').trim();
    medicine.medicineType = String(medicineType || '').trim();
    medicine.unit = normalizedUnit;

    if (req.file?.buffer) {
      const result = await uploadBufferToCloudinary(req.file.buffer, { folder: 'medicines' });
      medicine.image = result.secure_url || medicine.image || '';
    }

    await medicine.save();
    return res.redirect(`/medicines?medicineId=${encodeURIComponent(String(medicine._id))}`);
  } catch (err) {
    console.error('UPDATE MEDICINE ERROR:', err);
    return res.status(500).json({ message: err.message });
  }
});

router.post('/delete', async (req, res) => {
  try {
    const ids = Array.isArray(req.body.ids) ? req.body.ids.filter(Boolean) : [];
    if (!ids.length) {
      return res.status(400).json({ message: 'ids required' });
    }

    const result = await Medicine.deleteMany({ _id: { $in: ids } });
    return res.json({ deletedCount: result.deletedCount });
  } catch (err) {
    console.error('DELETE MEDICINES ERROR:', err);
    return res.status(500).json({ message: err.message });
  }
});

router.post('/delete-all', async (req, res) => {
  try {
    const result = await Medicine.deleteMany({});
    return res.json({ deletedCount: result.deletedCount });
  } catch (err) {
    console.error('DELETE ALL MEDICINES ERROR:', err);
    return res.status(500).json({ message: err.message });
  }
});

router.post('/types', async (req, res) => {
  try {
    const medtype = (req.body.medtype || '').trim();
    const color = normalizeTypeColor(req.body.color);
    if (!medtype) {
      return res.status(400).json({ message: 'medtype required' });
    }

    const existing = await Medicinetype.findOne({ medtype, isActive: true }).lean();
    if (existing) {
      return res.status(409).json({ message: 'medtype exists', type: existing });
    }

    const type = await Medicinetype.create({ medtype, color });
    return res.json({ type });
  } catch (err) {
    console.error('CREATE MEDICINETYPE ERROR:', err);
    return res.status(500).json({ message: err.message });
  }
});

router.put('/types/:id', async (req, res) => {
  try {
    const medtype = (req.body.medtype || '').trim();
    const color = normalizeTypeColor(req.body.color);
    if (!medtype) {
      return res.status(400).json({ message: 'medtype required' });
    }

    const dup = await Medicinetype.findOne({ medtype, isActive: true }).lean();
    if (dup && dup._id.toString() !== req.params.id) {
      return res.status(409).json({ message: 'medtype exists', type: dup });
    }

    const type = await Medicinetype.findById(req.params.id);
    if (!type) {
      return res.status(404).json({ message: 'medtype not found' });
    }

    const oldMedtype = type.medtype;
    type.medtype = medtype;
    type.color = color;
    await type.save();

    if (oldMedtype && oldMedtype !== medtype) {
      await Medicine.updateMany(
        { medicineType: oldMedtype },
        { $set: { medicineType: medtype } }
      );
    }

    return res.json({ type, oldMedtype });
  } catch (err) {
    console.error('UPDATE MEDICINETYPE ERROR:', err);
    return res.status(500).json({ message: err.message });
  }
});

router.get('/units', async (_req, res) => {
  try {
    const units = await loadActiveMedicineUnits();
    return res.json({ units });
  } catch (err) {
    console.error('GET MEDICINE UNITS ERROR:', err);
    return res.status(500).json({ message: err.message });
  }
});

router.post('/units', async (req, res) => {
  try {
    const name = normalizeUnitName(req.body.name);
    if (!name) {
      return res.status(400).json({ message: 'unit name required' });
    }

    const existing = await MedicineUnit.findOne({ name, isActive: true }).lean();
    if (existing) {
      return res.status(409).json({ message: 'unit exists', unit: existing });
    }

    const unit = await MedicineUnit.create({ name });
    return res.json({ unit });
  } catch (err) {
    console.error('CREATE MEDICINE UNIT ERROR:', err);
    return res.status(500).json({ message: err.message });
  }
});

router.put('/units/:id', async (req, res) => {
  try {
    const name = normalizeUnitName(req.body.name);
    if (!name) {
      return res.status(400).json({ message: 'unit name required' });
    }

    const dup = await MedicineUnit.findOne({ name, isActive: true }).lean();
    if (dup && dup._id.toString() !== req.params.id) {
      return res.status(409).json({ message: 'unit exists', unit: dup });
    }

    const unit = await MedicineUnit.findById(req.params.id);
    if (!unit) {
      return res.status(404).json({ message: 'unit not found' });
    }

    const oldName = unit.name;
    unit.name = name;
    await unit.save();

    if (oldName && oldName !== name) {
      await Medicine.updateMany(
        { unit: oldName },
        { $set: { unit: name } }
      );
    }

    return res.json({ unit, oldName });
  } catch (err) {
    console.error('UPDATE MEDICINE UNIT ERROR:', err);
    return res.status(500).json({ message: err.message });
  }
});

router.delete('/units/:id', async (req, res) => {
  try {
    const unit = await MedicineUnit.findById(req.params.id);
    if (!unit) {
      return res.status(404).json({ message: 'unit not found' });
    }

    unit.isActive = false;
    await unit.save();
    return res.json({ ok: true });
  } catch (err) {
    console.error('DELETE MEDICINE UNIT ERROR:', err);
    return res.status(500).json({ message: err.message });
  }
});

router.get('/brandnames', async (_req, res) => {
  try {
    const brandnames = await loadActiveBrannameMedicines();
    return res.json({ brandnames });
  } catch (err) {
    console.error('GET BRANNAME MEDICINES ERROR:', err);
    return res.status(500).json({ message: err.message });
  }
});

router.post('/brandnames', async (req, res) => {
  try {
    const name = normalizeBrandName(req.body.name);
    if (!name) {
      return res.status(400).json({ message: 'branname name required' });
    }

    const existing = await MedicineBrandName.findOne({ name, isActive: true }).lean();
    if (existing) {
      return res.status(409).json({ message: 'branname exists', brandname: existing });
    }

    const brandname = await MedicineBrandName.create({ name });
    return res.json({ brandname });
  } catch (err) {
    console.error('CREATE BRANNAME MEDICINE ERROR:', err);
    return res.status(500).json({ message: err.message });
  }
});

router.put('/brandnames/:id', async (req, res) => {
  try {
    const name = normalizeBrandName(req.body.name);
    if (!name) {
      return res.status(400).json({ message: 'branname name required' });
    }

    const dup = await MedicineBrandName.findOne({ name, isActive: true }).lean();
    if (dup && dup._id.toString() !== req.params.id) {
      return res.status(409).json({ message: 'branname exists', brandname: dup });
    }

    const brandname = await MedicineBrandName.findById(req.params.id);
    if (!brandname) {
      return res.status(404).json({ message: 'branname not found' });
    }

    const oldName = brandname.name;
    brandname.name = name;
    await brandname.save();

    if (oldName && oldName !== name) {
      await Medicine.updateMany(
        { brandName: oldName },
        { $set: { brandName: name } }
      );
    }

    return res.json({ brandname, oldName });
  } catch (err) {
    console.error('UPDATE BRANNAME MEDICINE ERROR:', err);
    return res.status(500).json({ message: err.message });
  }
});

router.delete('/brandnames/:id', async (req, res) => {
  try {
    const brandname = await MedicineBrandName.findById(req.params.id);
    if (!brandname) {
      return res.status(404).json({ message: 'branname not found' });
    }

    brandname.isActive = false;
    await brandname.save();
    return res.json({ ok: true });
  } catch (err) {
    console.error('DELETE BRANNAME MEDICINE ERROR:', err);
    return res.status(500).json({ message: err.message });
  }
});

router.delete('/types/:id', async (req, res) => {
  try {
    const type = await Medicinetype.findById(req.params.id);
    if (!type) {
      return res.status(404).json({ message: 'medtype not found' });
    }

    const deleted = await Medicinetype.deleteOne({ _id: type._id });
    if (!deleted?.deletedCount) {
      return res.status(500).json({ message: 'failed to delete medtype' });
    }

    return res.json({ deletedId: type._id, medtype: type.medtype, color: type.color });
  } catch (err) {
    console.error('DELETE MEDICINETYPE ERROR:', err);
    return res.status(500).json({ message: err.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const medicine = await Medicine.findById(req.params.id).lean();
    if (!medicine) {
      return res.redirect('/medicines');
    }

    return res.redirect(`/medicines?medicineId=${encodeURIComponent(String(medicine._id))}`);
  } catch (err) {
    console.error('GET MEDICINE INFO ERROR:', err);
    return res.redirect('/medicines');
  }
});

module.exports = router;


