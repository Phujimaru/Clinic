var createError = require('http-errors');
var express = require('express');
var path = require('path');
var cookieParser = require('cookie-parser');
var logger = require('morgan');
var mongoose = require('mongoose');
var cloudinary = require('cloudinary').v2;

require('dotenv').config();

var mainmedicine = require('./routes/index');
var medicinesRouter = require('./routes/medicines');
var stockMedicineRouter = require('./routes/stock_medicine');
var app = express();
var dbURI = process.env.MONGODB_URI || process.env.DB_URI;


app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'ejs');

app.use(logger('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));

app.use('/', mainmedicine);
app.use('/medicines', medicinesRouter);
app.use('/stock-medicine', stockMedicineRouter);


app.use(function(req, res, next) {
  next(createError(404));
});

// error handler
app.use(function(err, req, res, next) {
  // set locals, only providing error in development
  res.locals.message = err.message;
  res.locals.error = req.app.get('env') === 'development' ? err : {};

  // render the error page
  res.status(err.status || 500);
  res.render('error');
});

if (dbURI) {
  mongoose.connect(dbURI)
    .then(() => console.log('MongoDB Connected'))
    .catch((err) => console.error('MongoDB connection error:', err.message));
} else {
  console.warn('MongoDB URI is missing. Set MONGODB_URI or DB_URI in .env');
}

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_NAME,
  api_key: process.env.CLOUDINARY_KEY,
  api_secret: process.env.CLOUDINARY_SECRET
});

module.exports = app;
