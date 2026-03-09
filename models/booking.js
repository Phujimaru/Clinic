const express = require("express");
const router = express.Router();

const auth = require("../middleware/auth");

const ClinicSchedule = require("../models/clinic_schedule");
const SterilizationBooking = require("../models/bookingPet");
const ScheduleConfig = require("../models/schedule_config");


const sameDay = (a, b) => new Date(a).toDateString() === new Date(b).toDateString();

//แสดงวันที่เลือกได้
router.get("/available-dates", auth, async (req, res) => {
  try {
    const config = await ScheduleConfig.findOne();
    if (!config) return res.json([]);

    const {
      defaultOpenTime,
      defaultCloseTime,
      minutesPerPet,
      openWeekdays,
      closedDates,
      specialOpenDates,
    } = config;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // เดือนนี้ + เดือนหน้า
    const start = new Date(today.getFullYear(), today.getMonth(), 1);
    const end = new Date(today.getFullYear(), today.getMonth() + 2, 0, 23, 59, 59);

    // 1) สร้าง/อัปเดต ClinicSchedule ของวันที่ “ควรเปิด”
    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      const date = new Date(d);
      date.setHours(0, 0, 0, 0);

      const weekday = date.getDay() === 0 ? 7 : date.getDay(); // 1–7

      // ปิดพิเศษ
      const isClosed = (closedDates || []).some((cd) => sameDay(cd, date));
      if (isClosed) {
        // ถ้ามี record อยู่แล้ว ให้ set closed ได้ (optional)
        await ClinicSchedule.updateOne(
          { clinicDate: date },
          { $set: { status: "closed", note: "closedDates" } },
          { upsert: true }
        );
        continue;
      }

      // เปิดพิเศษ
      const isSpecialOpen = (specialOpenDates || []).some((sd) => sameDay(sd, date));

      // ไม่ใช่วันเปิดตาม config
      if (!isSpecialOpen && !(openWeekdays || []).includes(weekday)) {
        // ถ้ามี record อยู่แล้ว จะ set closed ก็ได้ (optional)
        await ClinicSchedule.updateOne(
          { clinicDate: date },
          { $set: { status: "closed", note: "not in openWeekdays" } },
          { upsert: true }
        );
        continue;
      }

      //  วันนี้ “ควรเปิด” -> upsert เป็น open พร้อมเวลาตาม config
      await ClinicSchedule.updateOne(
        { clinicDate: date },
        {
          $set: {
            clinicDate: date,
            openTime: defaultOpenTime,
            closeTime: defaultCloseTime,
            minutesPerPet: minutesPerPet || 60,
            status: "open",
          },
          // ไม่เขียนทับ note เดิมถ้าคนแก้เอง
          $setOnInsert: { note: "" },
        },
        { upsert: true }
      );
    }

    // 2) คืนรายการวันเปิดจริง (ClinicSchedule) มี _id ให้ flutter ใช้ต่อ
    const schedules = await ClinicSchedule.find({
      clinicDate: { $gte: start, $lte: end },
      status: "open",
    })
      .select("_id clinicDate openTime closeTime minutesPerPet status note")
      .sort({ clinicDate: 1 });

    res.json(schedules);
  } catch (err) {
    console.error("AVAILABLE DATES ERROR:", err);
    res.status(500).json({ message: err.message });
  }
});




//เลือกวันเวลาที่อยากลง

router.get("/:scheduleId/slots", auth, async (req, res) => {
  try {
    const schedule = await ClinicSchedule.findById(req.params.scheduleId).select(
      "clinicDate openTime closeTime minutesPerPet status"
    );

    if (!schedule) return res.status(404).json({ message: "ไม่พบตารางคลินิก" });
    if (schedule.status !== "open") return res.status(400).json({ message: "วันนี้คลินิกปิด" });

    const toMinutes = (t) => {
      const [h, m] = String(t).split(":").map(Number);
      return h * 60 + m;
    };
    const pad2 = (n) => String(n).padStart(2, "0");
    const minToTime = (mins) => `${pad2(Math.floor(mins / 60))}:${pad2(mins % 60)}`;

    const openM = toMinutes(schedule.openTime);
    const closeM = toMinutes(schedule.closeTime);
    const step = Number(schedule.minutesPerPet || 60);

    // all slots
    const allSlots = [];
    for (let t = openM; t + step <= closeM; t += step) allSlots.push(minToTime(t));

    // ✅ booked slots: เอาทุก booking ที่ไม่ใช่ "ยกเลิกแล้ว"
    const bookings = await SterilizationBooking.find({
      schedule: schedule._id,
      status: { $ne: "ยกเลิกแล้ว" },
    }).select("slots");

    const bookedSlots = new Set(bookings.flatMap((b) => b.slots || []));
    const availableSlots = allSlots.filter((s) => !bookedSlots.has(s));

    res.json({
      scheduleId: schedule._id,
      clinicDate: schedule.clinicDate,
      openTime: schedule.openTime,
      closeTime: schedule.closeTime,
      minutesPerPet: step,
      allSlots,
      bookedSlots: Array.from(bookedSlots).sort(),
      availableSlots,
    });
  } catch (err) {
    console.error("SLOTS ERROR:", err);
    res.status(500).json({ message: err.message });
  }
});








router.post("/booking", auth, async (req, res) => {
  try {
    const { schedule, scheduleDate, pets, slots } = req.body;
    if (!schedule)
      return res.status(400).json({ message: "schedule required" });

    if (!scheduleDate)
      return res.status(400).json({ message: "scheduleDate required" });

    if (!Array.isArray(pets) || pets.length === 0)
      return res.status(400).json({ message: "ต้องเลือกสัตว์อย่างน้อย 1 ตัว" });

    if (!Array.isArray(slots) || slots.length === 0)
      return res.status(400).json({ message: "ต้องเลือกช่วงเวลา" });

    //ตรวจประเภทสัตว์เลี้ยง
    for (const p of pets) {
      const hasPet = !!p.pet;
      const hasGuest =
        !!(p.guest && p.guest.name && p.guest.species);

      if (!hasPet && !hasGuest) {
        return res.status(400).json({
          message: "สัตว์แต่ละตัวต้องเลือกจากระบบ หรือกรอกข้อมูลสัตว์นอกระบบ",
        });
      }
    }

    //ตววจ
    const scheduleDoc = await ClinicSchedule.findById(schedule).select(
      "status openTime closeTime minutesPerPet clinicDate"
    );

    if (!scheduleDoc)
      return res.status(404).json({ message: "ไม่พบตารางคลินิก" });

    if (scheduleDoc.status !== "open")
      return res.status(400).json({ message: "วันนี้คลินิกปิด" });

    // ===== create booking =====
    const booking = await SterilizationBooking.create({
      schedule,
      scheduleDate,
      user: req.userId,
      pets,
      slots,
    });

    res.status(201).json(booking);

  } catch (err) {
    console.error("CREATE BOOKING ERROR:", err);

    // กรณีจองชน slot เดิม (unique index)
    if (err.code === 11000) {
      return res.status(409).json({
        message: "ช่วงเวลานี้ถูกจองไปแล้ว",
      });
    }

    res.status(400).json({ message: err.message });
  }
});

module.exports = router;