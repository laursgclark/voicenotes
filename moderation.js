
const prohibitedWords = [
  'exampleword',
  'anotherexample'
]

const prohibitedPhrases = [
  'example phrase',
  'another abusive phrase'
]

// Normalize text before checking it
function normalizeText(text) {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function containsProhibitedWords(message) {
  const text = normalizeText(message)

  const containsWord = prohibitedWords.some(word => {
    const normalizedWord = normalizeText(word)
    const escaped = normalizedWord.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const pattern = new RegExp(`\\b${escaped}\\b`, 'i')

    return pattern.test(text)
  })

  const containsPhrase = prohibitedPhrases.some(phrase => {
    const normalizedPhrase = normalizeText(phrase)
    const escaped = normalizedPhrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const pattern = new RegExp(`\\b${escaped}\\b`, 'i')

    return pattern.test(text)
  })

  return containsWord || containsPhrase
}

module.exports = containsProhibitedWords