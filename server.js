const express = require('express')
const path = require('path')
const { getOneMatch, getMatch } = require('colormatch')

// Inlined from @oluwanifemi/date-formatt
const DAYS   = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday']
const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December']
const MONTHS_SHORT = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']

function parseDate(dateStr) {
  if (typeof dateStr !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    throw new Error('Invalid date: must be a string in YYYY-MM-DD format')
  }
  const [y, m, d] = dateStr.split('-').map(Number)
  return new Date(y, m - 1, d)
}

const formatter = {
  iso:   (s) => { parseDate(s); return s },
  short: (s) => { const d = parseDate(s); return `${d.getDate()} ${MONTHS_SHORT[d.getMonth()]} ${d.getFullYear()}` },
  long:  (s) => { const d = parseDate(s); return `${DAYS[d.getDay()]}, ${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}` }
}

const app = express()
app.use(express.json())
app.use(express.static(path.join(__dirname, 'public')))

// Convert a YYYY-MM-DD date string to a hue (0–360)
// Uses day-of-year so every date maps to a unique, deterministic color
function dateToHue(dateStr) {
  const [year, month, day] = dateStr.split('-').map(Number)
  const start = new Date(year, 0, 0)
  const current = new Date(year, month - 1, day)
  const dayOfYear = Math.floor((current - start) / (1000 * 60 * 60 * 24))
  return Math.round((dayOfYear / 365) * 360)
}

// Convert HSL to hex — used to build a vivid seed color from a hue
function hslToHex(h, s, l) {
  s /= 100
  l /= 100
  const a = s * Math.min(l, 1 - l)
  const f = n => {
    const k = (n + h / 30) % 12
    const color = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1)
    return Math.round(255 * color).toString(16).padStart(2, '0')
  }
  return `#${f(0)}${f(8)}${f(4)}`
}

// Map hue distance to a fun compatibility result
function getCompatibility(hue1, hue2) {
  const diff = Math.abs(hue1 - hue2)
  const distance = Math.min(diff, 360 - diff) // always 0–180

  if (distance >= 150) {
    return { score: 95, label: 'Electric Opposites', emoji: '⚡', desc: 'Perfect tension — you balance each other out' }
  } else if (distance <= 25) {
    return { score: 91, label: 'Natural Harmony', emoji: '🌊', desc: 'You move in the same rhythm' }
  } else if (distance >= 100 && distance < 150) {
    return { score: 84, label: 'Creative Tension', emoji: '🔥', desc: 'You push each other to grow' }
  } else if (distance >= 55 && distance < 100) {
    return { score: 78, label: 'Dynamic Duo', emoji: '✨', desc: 'Unexpected but it absolutely works' }
  } else {
    return { score: 72, label: 'Unique Bond', emoji: '🎨', desc: 'A rare and interesting connection' }
  }
}

app.post('/palette', (req, res) => {
  const { name1, date1, name2, date2 } = req.body

  if (!name1 || !date1 || !name2 || !date2) {
    return res.status(400).json({ error: 'All fields are required.' })
  }

  try {
    const hue1 = dateToHue(date1)
    const hue2 = dateToHue(date2)

    // Vivid, saturated seed colors — colormatch works best with these
    const color1 = hslToHex(hue1, 70, 52)
    const color2 = hslToHex(hue2, 70, 52)

    const palette1 = getOneMatch(color1, 'hex')
    const palette2 = getOneMatch(color2, 'hex')
    const combined = getMatch([color1, color2], 'hex')
    const compatibility = getCompatibility(hue1, hue2)

    res.json({
      person1: {
        name: name1,
        date: formatter.long(date1),
        baseColor: color1,
        palette: palette1
      },
      person2: {
        name: name2,
        date: formatter.long(date2),
        baseColor: color2,
        palette: palette2
      },
      combined,
      compatibility
    })
  } catch (err) {
    res.status(400).json({ error: err.message })
  }
})

const PORT = process.env.PORT || 3000
app.listen(PORT, () => {
  console.log(`✨ Compatibility Mixer running → http://localhost:${PORT}`)
})
