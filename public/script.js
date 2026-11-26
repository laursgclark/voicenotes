
// GET HTML ELEMENTS

const noteForm = document.querySelector('#note-form')

const displayNameInput = document.querySelector('#displayName')
const messageInput = document.querySelector('#message')
const songTitleInput = document.querySelector('#songTitle')
const artistInput = document.querySelector('#artist')
const spotifyUrlInput = document.querySelector('#spotifyUrl')

const characterCount = document.querySelector('#character-count')
const formStatus = document.querySelector('#form-status')
const notesContainer = document.querySelector('#notes-container')
const archiveCount = document.querySelector('#archive-count')
const archiveSearch = document.querySelector('#archive-search')
const sortNotes = document.querySelector('#sort-notes')

// VINYL ELEMENTS

const vinylRecord = document.querySelector('#record-toggle')
const recordSideLabel = document.querySelector('#record-side-label')

const aSide = document.querySelector('#a-side')
const bSide = document.querySelector('#b-side')

const flipToB = document.querySelector('#flip-to-b')
const flipToA = document.querySelector('#flip-to-a')

const recordInstruction = document.querySelector('.record-instruction')

// API URL

const API_URL = '/api/notes'


// SWITCH BETWEEN A SIDE AND B SIDE

function changeSide(side, clearStatus = true) {
  const showingB = side === 'B'

  aSide.classList.toggle('active', !showingB)
  bSide.classList.toggle('active', showingB)

  vinylRecord.classList.toggle('turned', showingB)

  recordSideLabel.textContent = showingB ? 'B SIDE' : 'A SIDE'

  vinylRecord.setAttribute(
    'aria-label',
    showingB
      ? 'Turn the record to the A Side'
      : 'Turn the record to the B Side'
  )

  recordInstruction.textContent = showingB
    ? 'Turn the record to return to A Side'
    : 'Turn the record to continue'

  if (clearStatus) {
    formStatus.textContent = ''
  }
}


// CHECK A SIDE BEFORE TURNING

function checkSongDetails() {
  const requiredFields = [
    songTitleInput,
    artistInput,
    spotifyUrlInput
  ]

  for (const field of requiredFields) {
    if (!field.value.trim()) {
      field.reportValidity()
      return false
    }
  }

  return true
}


// FLIP BUTTONS

flipToB.addEventListener('click', () => {
  if (checkSongDetails()) {
    changeSide('B')
  }
})

flipToA.addEventListener('click', () => {
  changeSide('A')
})

vinylRecord.addEventListener('click', () => {
  if (bSide.classList.contains('active')) {
    changeSide('A')
  } else if (checkSongDetails()) {
    changeSide('B')
  }
})


// UPDATE CHARACTER COUNT

messageInput.addEventListener('input', () => {
  characterCount.textContent =
    `${messageInput.value.length} / 500`
})


// SUBMIT A NEW NOTE

noteForm.addEventListener('submit', async (event) => {
  event.preventDefault()

  if (!checkSongDetails()) {
    changeSide('A')
    return
  }

  if (!messageInput.value.trim()) {
    messageInput.reportValidity()
    return
  }

  const noteData = {
    displayName: displayNameInput.value.trim(),
    message: messageInput.value.trim(),

    song: {
      title: songTitleInput.value.trim(),
      artist: artistInput.value.trim(),
      spotifyUrl: spotifyUrlInput.value.trim()
    }
  }

  try {
    formStatus.textContent = 'Leaving your note behind...'

    const response = await fetch(API_URL, {
      method: 'POST',

      headers: {
        'Content-Type': 'application/json'
      },

      body: JSON.stringify(noteData)
    })

    const result = await response.json()

    if (!response.ok) {
      throw new Error(
        result.message || 'Could not submit your note.'
      )
    }

    // RESET FORM

    noteForm.reset()

    characterCount.textContent = '0 / 500'

    changeSide('A', false)

    // SHOW SUCCESS MESSAGE

    formStatus.textContent = 'Your note has been left behind!'

    // REFRESH ARCHIVE

    await loadNotes()

  } catch (error) {
    formStatus.textContent = error.message
  }
})


// LOAD ALL NOTES

// STORE NOTES FOR SEARCHING

let allNotes = []

async function loadNotes() {
  try {
    const response = await fetch(API_URL)

    if (!response.ok) {
      throw new Error('Could not load notes.')
    }

    allNotes = await response.json()

updateArchive()

  } catch (error) {
    notesContainer.textContent = error.message
  }
}


// DISPLAY NOTES IN THE ARCHIVE

function displayNotes(notes) {
  notesContainer.replaceChildren()

  if (notes.length === 0) {
    const emptyMessage = document.createElement('p')

    emptyMessage.textContent =
      'No letters have been left behind yet. Be the first!'

    notesContainer.appendChild(emptyMessage)

    return
  }

  notes.forEach(note => {
    // CREATE NOTE CARD

    const noteCard = document.createElement('article')
    noteCard.className = 'note-card'

    // DISPLAY NAME

    const name = document.createElement('h3')
    name.textContent = note.displayName || 'Anonymous'

    // NOTE DATE

    const date = document.createElement('span')
    date.className = 'note-date'

    date.textContent = new Date(note.createdAt).toLocaleDateString(
      'en-CA',
      {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      }
    )

    // MESSAGE

    const message = document.createElement('p')
    message.textContent = note.message

    // SONG DETAILS

    const songTitle = document.createElement('h4')
    songTitle.textContent = note.song.title

    const artist = document.createElement('p')
    artist.textContent = note.song.artist

    // ADD CONTENT TO NOTE CARD

    noteCard.appendChild(name)
    noteCard.appendChild(date)
    noteCard.appendChild(message)
    noteCard.appendChild(songTitle)
    noteCard.appendChild(artist)

    // SPOTIFY PLAYER

    if (note.song.spotifyId) {
      const spotifyPlayer = document.createElement('iframe')

      spotifyPlayer.src =
        `https://open.spotify.com/embed/track/${encodeURIComponent(note.song.spotifyId)}`

      spotifyPlayer.width = '100%'
      spotifyPlayer.height = '152'

      spotifyPlayer.allow =
        'autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture'

      spotifyPlayer.loading = 'lazy'

      spotifyPlayer.title =
        `Spotify player for ${note.song.title}`

      noteCard.appendChild(spotifyPlayer)
    }

    // ADD NOTE TO ARCHIVE

    notesContainer.appendChild(noteCard)
  })
}


// INITIALIZE WEBSITE

loadNotes()
// SEARCH THE ARCHIVE

// SEARCH AND SORT THE ARCHIVE

function updateArchive() {
  const searchTerm = archiveSearch.value.toLowerCase().trim()

  let filteredNotes = allNotes.filter(note => {
    const searchableContent = [
      note.displayName,
      note.message,
      note.song.title,
      note.song.artist
    ].join(' ').toLowerCase()

    return searchableContent.includes(searchTerm)
  })

  // SORT NOTES

  filteredNotes.sort((a, b) => {
    const dateA = new Date(a.createdAt)
    const dateB = new Date(b.createdAt)

    return sortNotes.value === 'oldest'
      ? dateA - dateB
      : dateB - dateA
  })

  // UPDATE RESULT COUNT

const totalNotes = allNotes.length
const visibleNotes = filteredNotes.length

archiveCount.textContent =
  visibleNotes === totalNotes
    ? `showing ${totalNotes} ${totalNotes === 1 ? 'letter' : 'letters'}`
    : `showing ${visibleNotes} of ${totalNotes} letters`

// DISPLAY FILTERED NOTES

displayNotes(filteredNotes)
}

// SEARCH EVENT

archiveSearch.addEventListener('input', updateArchive)

// SORT EVENT

sortNotes.addEventListener('change', updateArchive)