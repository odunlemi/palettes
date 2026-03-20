const mixBtn = document.getElementById('mix-btn')
const resetBtn = document.getElementById('reset-btn')
const errorMsg = document.getElementById('error-msg')
const resultsSection = document.getElementById('results-section')
const formSection = document.querySelector('.form-section')

// ── Submit ──
mixBtn.addEventListener('click', async () => {
  const name1 = document.getElementById('name1').value.trim()
  const date1 = document.getElementById('date1').value
  const name2 = document.getElementById('name2').value.trim()
  const date2 = document.getElementById('date2').value

  errorMsg.textContent = ''

  if (!name1 || !date1 || !name2 || !date2) {
    errorMsg.textContent = 'Please fill in all four fields.'
    return
  }

  mixBtn.classList.add('loading')
  mixBtn.disabled = true
  mixBtn.querySelector('.btn-text').textContent = 'Mixing'

  try {
    const res = await fetch('/palette', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name1, date1, name2, date2 })
    })

    const data = await res.json()

    if (!res.ok) {
      throw new Error(data.error || 'Something went wrong.')
    }

    renderCard(data)

    // Scroll to card
    resultsSection.hidden = false
    formSection.style.display = 'none'
    setTimeout(() => {
      resultsSection.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 100)

  } catch (err) {
    errorMsg.textContent = err.message
  } finally {
    mixBtn.classList.remove('loading')
    mixBtn.disabled = false
    mixBtn.querySelector('.btn-text').textContent = 'Mix Palettes'
  }
})

// ── Reset ──
resetBtn.addEventListener('click', () => {
  resultsSection.hidden = true
  formSection.style.display = ''
  window.scrollTo({ top: 0, behavior: 'smooth' })
})

// ── Render Card ──
function renderCard(data) {
  const { person1, person2, combined, compatibility } = data

  // Header gradient
  const header = document.getElementById('card-header')
  header.style.background = `linear-gradient(135deg, ${person1.baseColor} 0%, ${person2.baseColor} 100%)`
  document.getElementById('card-header-date').textContent = todayLong()

  // Score
  document.getElementById('score-emoji').textContent = compatibility.emoji
  document.getElementById('score-label').textContent = compatibility.label
  document.getElementById('score-desc').textContent = compatibility.desc
  animateCount('score-count', compatibility.score, 1200)

  // Person 1
  setPersonCard(1, person1)

  // Person 2
  setPersonCard(2, person2)

  // Combined palette
  renderSwatches('combined-comp', combined.complementary, 0)
  renderSwatches('combined-ana',  combined.analogous,     combined.complementary.length)
  renderSwatches('combined-tri',  combined.triadic,       combined.complementary.length + combined.analogous.length)
  renderSwatches('combined-mono', combined.monochromatic, combined.complementary.length + combined.analogous.length + combined.triadic.length)
}

function setPersonCard(n, person) {
  // Big base color circle
  const bigSwatch = document.getElementById(`swatch-big-${n}`)
  bigSwatch.style.backgroundColor = person.baseColor
  bigSwatch.style.animationDelay = `${0.1 + n * 0.1}s`

  document.getElementById(`person-name-${n}`).textContent = person.name
  document.getElementById(`person-date-${n}`).textContent = person.date

  renderSwatches(`swatches-${n}-comp`, person.palette.complementary, 0)
  renderSwatches(`swatches-${n}-ana`,  person.palette.analogous,     person.palette.complementary.length)
  renderSwatches(`swatches-${n}-tri`,  person.palette.triadic,       person.palette.complementary.length + person.palette.analogous.length)
}

// ── Render a row of swatch chips ──
function renderSwatches(containerId, colors, delayOffset) {
  const container = document.getElementById(containerId)
  container.innerHTML = ''

  colors.forEach((color, i) => {
    const chip = document.createElement('div')
    chip.className = 'swatch'
    chip.style.backgroundColor = color
    chip.style.animationDelay = `${0.2 + (delayOffset + i) * 0.04}s`
    chip.setAttribute('data-color', color.toUpperCase())
    chip.title = color.toUpperCase()

    // Copy on click
    chip.addEventListener('click', () => copyToClipboard(color, chip))

    container.appendChild(chip)
  })
}

// ── Count-up animation for score ──
function animateCount(elId, target, duration) {
  const el = document.getElementById(elId)
  const start = performance.now()

  function step(now) {
    const elapsed = now - start
    const progress = Math.min(elapsed / duration, 1)
    // Ease out cubic
    const eased = 1 - Math.pow(1 - progress, 3)
    el.textContent = Math.round(eased * target)
    if (progress < 1) requestAnimationFrame(step)
  }

  requestAnimationFrame(step)
}

// ── Copy hex to clipboard ──
function copyToClipboard(text, el) {
  navigator.clipboard.writeText(text).then(() => {
    el.style.outline = '3px solid #7c4dff'
    setTimeout(() => { el.style.outline = '' }, 800)
  })
}

// ── Today formatted as "Monday, March 20, 2026" ──
function todayLong() {
  const d = new Date()
  return d.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  })
}
