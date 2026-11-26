
const mongoose = require('mongoose')

const noteSchema = new mongoose.Schema(
  {
    displayName: {
      type: String,
      trim: true,
      maxlength: 30,
      default: ''
    },

    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500
    },

    song: {
     title: {
  type: String,
  required: true,
  trim: true,
  maxlength: 150
},

     artist: {
  type: String,
  required: true,
  trim: true,
  maxlength: 100
},

      spotifyUrl: {
        type: String,
        required: true
      },

      spotifyId: {
        type: String
      }
    }
  },
  {
    timestamps: true
  }
)

module.exports = mongoose.model('Note', noteSchema)
