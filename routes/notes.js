
const express = require('express')
const mongoose = require('mongoose')
const Note = require('../models/Note')
const containsProhibitedWords = require('../moderation')
const requireAdmin = require('../middleware/requireAdmin')

const rateLimitModule = require('express-rate-limit')
const rateLimit = rateLimitModule.rateLimit || rateLimitModule

const router = express.Router()

// Limit public submissions to 3 per IP every 24 hours
const submissionLimiter = rateLimit({
  windowMs: 24 * 60 * 60 * 1000,
  limit: 3,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: 'You have reached the submission limit. Please try again in 24 hours.'
  }
})

// Validate Spotify track URLs
function validateSpotifyUrl(url) {
  try {
    const parsedUrl = new URL(url)

    const match = parsedUrl.pathname.match(
      /^\/track\/([a-zA-Z0-9]{22})\/?$/
    )

    return (
      parsedUrl.protocol === 'https:' &&
      parsedUrl.hostname === 'open.spotify.com' &&
      match
    )
  } catch {
    return null
  }
}

// Check all text fields for prohibited language
function hasProhibitedContent(displayName, message, song) {
  const textFields = [
    displayName || '',
    message || '',
    song?.title || '',
    song?.artist || ''
  ]

  return textFields.some(field => containsProhibitedWords(field))
}

// CREATE: Submit a new note
router.post('/', submissionLimiter, async (req, res) => {
  try {
    const { displayName, message, song } = req.body || {}

    // Validate submission fields
    if (
      (displayName !== undefined &&
        (typeof displayName !== 'string' || displayName.length > 30)) ||

      typeof message !== 'string' ||
      !message.trim() ||
      message.trim().length > 500 ||

      !song ||
      typeof song !== 'object' ||
      typeof song.title !== 'string' ||
      !song.title.trim() ||
      song.title.trim().length > 150 ||

      typeof song.artist !== 'string' ||
      !song.artist.trim() ||
      song.artist.trim().length > 100 ||

      typeof song.spotifyUrl !== 'string'
    ) {
      return res.status(400).json({
        message: 'Please check your submission fields and try again.'
      })
    }

    // Check for prohibited language
    if (hasProhibitedContent(displayName, message, song)) {
      return res.status(400).json({
        message: 'Your submission contains prohibited language.'
      })
    }

    // Validate Spotify URL
    const spotifyMatch = validateSpotifyUrl(song.spotifyUrl)

    if (!spotifyMatch) {
      return res.status(400).json({
        message: 'Please provide a valid Spotify track URL.'
      })
    }

    const spotifyId = spotifyMatch[1]

    // Create new note
    const newNote = new Note({
      displayName,
      message,
      song: {
        ...song,
        spotifyId
      }
    })

    const savedNote = await newNote.save()

    res.status(201).json(savedNote)
  } catch (error) {
    console.error('Create note error:', error.message)

    res.status(400).json({
      message: 'Could not create note. Please check your submission.'
    })
  }
})

// READ: Retrieve all notes
router.get('/', async (req, res) => {
  try {
    const notes = await Note.find().sort({ createdAt: -1 })

    res.json(notes)
  } catch (error) {
    res.status(500).json({
      message: 'Could not retrieve notes'
    })
  }
})

// READ: Retrieve one note
router.get('/:id', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        message: 'Invalid note ID'
      })
    }

    const note = await Note.findById(req.params.id)

    if (!note) {
      return res.status(404).json({
        message: 'Note not found'
      })
    }

    res.json(note)
  } catch (error) {
    res.status(500).json({
      message: 'Could not retrieve note'
    })
  }
})

// UPDATE: Edit an existing note (admin only)
router.put('/:id', requireAdmin, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        message: 'Invalid note ID'
      })
    }

    const { displayName, message, song } = req.body || {}

    // Validate all fields
    if (
      (displayName !== undefined &&
        (typeof displayName !== 'string' || displayName.length > 30)) ||

      typeof message !== 'string' ||
      !message.trim() ||
      message.trim().length > 500 ||

      !song ||
      typeof song !== 'object' ||
      typeof song.title !== 'string' ||
      !song.title.trim() ||
      song.title.trim().length > 150 ||

      typeof song.artist !== 'string' ||
      !song.artist.trim() ||
      song.artist.trim().length > 100 ||

      typeof song.spotifyUrl !== 'string'
    ) {
      return res.status(400).json({
        message: 'Please check your submission fields and try again.'
      })
    }

    // Check for prohibited content
    if (hasProhibitedContent(displayName, message, song)) {
      return res.status(400).json({
        message: 'Your submission contains prohibited language.'
      })
    }

    // Validate Spotify track URL
    const spotifyMatch = validateSpotifyUrl(song.spotifyUrl)

    if (!spotifyMatch) {
      return res.status(400).json({
        message: 'Please provide a valid Spotify track URL.'
      })
    }

    const spotifyId = spotifyMatch[1]

    const updatedNote = await Note.findByIdAndUpdate(
      req.params.id,
      {
        displayName: displayName || '',
        message: message.trim(),
        song: {
          title: song.title.trim(),
          artist: song.artist.trim(),
          spotifyUrl: song.spotifyUrl,
          spotifyId
        }
      },
      {
        new: true,
        runValidators: true
      }
    )

    if (!updatedNote) {
      return res.status(404).json({
        message: 'Note not found'
      })
    }

    res.json(updatedNote)
  } catch (error) {
    console.error('Update note error:', error.message)

    res.status(400).json({
      message: 'Could not update note. Please check your submission.'
    })
  }
})

// DELETE: Remove a note (admin only)
router.delete('/:id', requireAdmin, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        message: 'Invalid note ID'
      })
    }

    const deletedNote = await Note.findByIdAndDelete(req.params.id)

    if (!deletedNote) {
      return res.status(404).json({
        message: 'Note not found'
      })
    }

    res.json({
      message: 'Note successfully deleted'
    })
  } catch (error) {
    res.status(500).json({
      message: 'Could not delete note'
    })
  }
})

module.exports = router