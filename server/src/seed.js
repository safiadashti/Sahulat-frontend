require('dotenv').config();
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const User = require('./models/User');
const Service = require('./models/Service');
const Booking = require('./models/Booking');
const Payment = require('./models/Payment');
const Notification = require('./models/Notification');
const Message = require('./models/Message');
const Review = require('./models/Review');
const { Counter } = require('./models/Counter');

const IMG = (id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=800&q=70`;

const services = [
  { title: 'Electrician - Wiring & Fault Repair', titleUr: 'الیکٹریشن', category: 'Electrician', price: 1500, description: 'Switches, wiring, short circuits, fan and light fitting.', image: IMG('photo-1621905251189-08b45d6a269e') },
  { title: 'Plumber - Leak & Pipe Fix', titleUr: 'پلمبر', category: 'Plumber', price: 1200, description: 'Tap, pipe, leakage, geyser and drainage repair.', image: IMG('photo-1585704032915-c3400ca199e7') },
  { title: 'Home Tutor - Matric / O-Level', titleUr: 'ہوم ٹیوٹر', category: 'Tutor', price: 3000, description: 'Qualified tutor at home for Maths, Science, English.', image: IMG('photo-1503676260728-1c00da094a0b') },
  { title: 'AC Repair & Service', titleUr: 'اے سی مرمت', category: 'Appliance Repair', price: 2500, description: 'AC gas, cleaning, compressor and cooling issues.', image: IMG('photo-1631545806609-0f7b7d6a0e1d') },
  { title: 'Washing Machine Repair', titleUr: 'واشنگ مشین مرمت', category: 'Appliance Repair', price: 1800, description: 'Automatic and twin tub washing machine repair.', image: IMG('photo-1626806787461-102c1bfaaea1') },
  { title: 'Fridge / Freezer Repair', titleUr: 'فریج مرمت', category: 'Appliance Repair', price: 2000, description: 'Cooling, gas leakage and compressor problems.', image: IMG('photo-1571175443880-49e1d25b2bc5') },
  { title: 'Doctor Appointment (Home Visit)', titleUr: 'ڈاکٹر ملاقات', category: 'Health', price: 2500, description: 'General physician visit at your home.', image: IMG('photo-1576091160399-112ba8d25d1d') },
  { title: 'Lab Test Sample Collection', titleUr: 'لیب ٹیسٹ', category: 'Health', price: 800, description: 'Blood sample taken at home, report online.', image: IMG('photo-1579154204601-01588f351e67') },
  { title: 'Utility Bill Payment Help', titleUr: 'بل ادائیگی', category: 'Bills', price: 300, description: 'We pay electricity, gas and internet bills for you.', image: IMG('photo-1554224155-6726b3ff858f') },
  { title: 'Deep Home Cleaning', titleUr: 'گھر کی صفائی', category: 'Cleaning', price: 4000, description: 'Full home deep cleaning by trained staff.', image: IMG('photo-1581578731548-c64695cc6952') },
];

async function run() {
  await connectDB();
  console.log('Connected. Clearing old demo data...');
  await Promise.all([
    User.deleteMany({}), Service.deleteMany({}), Booking.deleteMany({}), Payment.deleteMany({}),
    Notification.deleteMany({}), Message.deleteMany({}), Review.deleteMany({}), Counter.deleteMany({}),
  ]);

  const hash = await bcrypt.hash('password123', 10);
  const [admin, customer, customer2, provElec, provPlumb, provPending] = await User.create([
    { name: 'Sahulat Admin', email: 'admin@sahulat.pk', password: hash, role: 'admin', phone: '0300-0000001', area: 'Karachi' },
    { name: 'Ayesha Khan', email: 'customer@sahulat.pk', password: hash, role: 'customer', phone: '0300-1111111', area: 'Gulshan-e-Iqbal', wallet: 20000 },
    { name: 'Bilal Ahmed', email: 'customer2@sahulat.pk', password: hash, role: 'customer', phone: '0300-2222222', area: 'North Nazimabad', wallet: 8000 },
    { name: 'Usman Electric Works', email: 'provider@sahulat.pk', password: hash, role: 'provider', phone: '0301-3333333', area: 'Gulshan-e-Iqbal', category: 'Electrician', bio: '8 years experience in home wiring and repair.', verificationStatus: 'verified', ratingAvg: 4.6, ratingCount: 12 },
    { name: 'Rizwan Plumbing', email: 'provider2@sahulat.pk', password: hash, role: 'provider', phone: '0301-4444444', area: 'North Nazimabad', category: 'Plumber', bio: 'Fast and clean plumbing service.', verificationStatus: 'verified', ratingAvg: 4.3, ratingCount: 7 },
    { name: 'Sana Tutor Academy', email: 'provider3@sahulat.pk', password: hash, role: 'provider', phone: '0301-5555555', area: 'DHA', category: 'Tutor', bio: 'Experienced O-Level tutor.', verificationStatus: 'pending', documents: [{ name: 'cnic.pdf', url: '#' }] },
  ]);

  const svc = await Service.create(services);
  const year = new Date().getFullYear();

  // Demo bookings in different statuses for the dashboard
  const mk = async (n, cust, prov, s, status, area, paid) => {
    const history = [{ status: 'Requested', by: cust._id, byName: cust.name, note: 'Booking created' }];
    const flow = ['Accepted', 'On the way', 'In Progress', 'Completed'];
    if (status === 'Cancelled') history.push({ status: 'Cancelled', by: cust._id, byName: cust.name });
    else for (const st of flow) { if (flow.indexOf(st) <= flow.indexOf(status)) history.push({ status: st, by: prov?._id, byName: prov?.name }); }
    return Booking.create({
      trackingNumber: `SH-${year}-${String(n).padStart(4, '0')}`,
      customer: cust._id, provider: status === 'Requested' || status === 'Cancelled' ? null : prov._id,
      service: s._id, serviceTitle: s.title, category: s.category, area, address: 'House 12, Street 4, ' + area,
      amount: s.price, status, history, paid: !!paid,
    });
  };
  const b1 = await mk(1, customer, provElec, svc[0], 'Completed', 'Gulshan-e-Iqbal', true);
  const b2 = await mk(2, customer2, provPlumb, svc[1], 'In Progress', 'North Nazimabad', true);
  await mk(3, customer, provElec, svc[0], 'Requested', 'Gulshan-e-Iqbal', false);
  await mk(4, customer2, null, svc[3], 'Cancelled', 'North Nazimabad', false);
  await mk(5, customer, provElec, svc[3], 'Accepted', 'Gulshan-e-Iqbal', false);
  await Counter.create({ _id: `booking-${year}`, seq: 5 });

  const p1 = await Payment.create({ booking: b1._id, customer: customer._id, amount: b1.amount, idempotencyKey: 'seed-1', receiptNumber: `RC-${year}-00001` });
  const p2 = await Payment.create({ booking: b2._id, customer: customer2._id, amount: b2.amount, idempotencyKey: 'seed-2', receiptNumber: `RC-${year}-00002` });
  await Booking.updateOne({ _id: b1._id }, { paymentId: p1._id });
  await Booking.updateOne({ _id: b2._id }, { paymentId: p2._id });
  await Counter.create({ _id: 'receipt', seq: 2 });

  await Notification.create([
    { user: customer._id, title: 'Welcome to Sahulat', message: 'Book any home service in minutes.' },
    { user: provElec._id, title: 'New job available', message: 'AC Repair in Gulshan-e-Iqbal (SH-' + year + '-0005)' },
  ]);

  console.log('\nSeed complete. Demo logins (password for all: password123)');
  console.log('  Admin    : admin@sahulat.pk');
  console.log('  Customer : customer@sahulat.pk');
  console.log('  Provider : provider@sahulat.pk  (verified electrician)');
  console.log('  Provider : provider3@sahulat.pk (pending verification)');
  await mongoose.disconnect();
}

run().catch((e) => {
  console.error('Seed failed:', e);
  process.exit(1);
});
