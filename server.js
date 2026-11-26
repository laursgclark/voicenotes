
require('dotenv').config()

const express = require('express')
const mongoose = require('mongoose')
const path = require('path')
const session = require('express-session')
const MongoStore = require('connect-mongo').default

const app = express()
const PORT = process.env.PORT || 3000

const notesRoutes = require('./routes/notes')
const adminRoutes = require('./routes/admin')

// PARSE JSON REQUESTS

app.set('trust proxy', 1)
app.use(express.json())

// ADMIN SESSION CONFIGURATION

app.use(session({
  name: 'voicenotes.sid',

  secret: process.env.SESSION_SECRET,

  resave: false,
  saveUninitialized: false,

  store: MongoStore.create({
    mongoUrl: process.env.MONGODB_URI,
    collectionName: 'sessions'
  }),

  cookie: {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 24 * 60 * 60 * 1000
  }
}))

// API ROUTES

app.use('/api/admin', adminRoutes)
app.use('/api/notes', notesRoutes)

app.use(express.static(path.join(__dirname, 'public')))

// Test API route
app.get('/api/test', (req, res) => {
  res.json({
    message: 'Song Guestbook API is running!'
  })
})

// Connect to MongoDB Atlas
mongoose.connect(process.env.MONGODB_URI)
  .then(() => {
    console.log('Connected to MongoDB Atlas!')

    app.listen(PORT, () => {
      console.log(`Server running at http://localhost:${PORT}`)
    })
  })
  .catch(error => {
    console.error('MongoDB connection error:', error.message)
  })
