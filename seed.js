import { createClient } from '@supabase/supabase-js'
import fs from 'fs'

// Read env file manually since we don't have dotenv loaded
const envFile = fs.readFileSync('.env', 'utf-8')
const urlMatch = envFile.match(/VITE_SUPABASE_URL=(.*)/)
const keyMatch = envFile.match(/VITE_SUPABASE_ANON_KEY=(.*)/)

const supabaseUrl = urlMatch[1].trim()
const supabaseKey = keyMatch[1].trim()

const supabase = createClient(supabaseUrl, supabaseKey)

async function seed() {
  console.log('🌱 Starting Database Seeding...')

  // 1. Create Admin
  console.log('👤 Creating Admin Account...')
  const { data: adminAuth, error: adminErr } = await supabase.auth.signUp({
    email: 'admin@electishield.com',
    password: 'TestPassword123!',
    options: { data: { full_name: 'System Admin', role: 'admin' } }
  })
  
  if (!adminErr && adminAuth.user) {
    // Wait for trigger to create profile
    await new Promise(r => setTimeout(r, 1500))
    await supabase.from('profiles').update({ role: 'admin', status: 'approved' }).eq('id', adminAuth.user.id)
    console.log('✅ Admin Account Created (admin@electishield.com | TestPassword123!)')
  } else {
    console.log('Admin Error (might exist):', adminErr?.message)
  }

  await supabase.auth.signOut()

  // 2. Create Creator
  console.log('👤 Creating Creator Account...')
  const { data: creatorAuth, error: creatorErr } = await supabase.auth.signUp({
    email: 'creator@electishield.com',
    password: 'TestPassword123!',
    options: { data: { full_name: 'Global Elections Inc', role: 'creator' } }
  })

  if (!creatorErr && creatorAuth.user) {
    await new Promise(r => setTimeout(r, 1500))
    await supabase.from('profiles').update({ role: 'creator', status: 'approved' }).eq('id', creatorAuth.user.id)
    console.log('✅ Creator Account Created (creator@electishield.com | TestPassword123!)')
    
    // Login as creator to create election
    await supabase.auth.signInWithPassword({ email: 'creator@electishield.com', password: 'TestPassword123!' })

    // 3. Create Election
    console.log('🗳️ Generating Sample Election...')
    const startTime = new Date()
    const endTime = new Date()
    endTime.setDate(endTime.getDate() + 7) // 7 days from now

    const { data: election, error: elecErr } = await supabase.from('elections').insert({
      title: '2026 Global Tech Leadership Summit',
      description: 'Vote for the next visionary leader who will represent the unified technology sector in the upcoming global summit. Please review the candidate manifestos carefully.',
      creator_id: creatorAuth.user.id,
      start_time: startTime.toISOString(),
      end_time: endTime.toISOString(),
      max_voters: 500
    }).select().single()

    if (!elecErr && election) {
      console.log('✅ Election Created!')

      // 4. Create Candidates
      console.log('👥 Registering Candidates...')
      await supabase.from('candidates').insert([
        {
          election_id: election.id,
          name: 'Sarah Connor',
          party_affiliation: 'Innovation Coalition',
          bio: 'Pioneering AI ethics and sustainable development for a better tomorrow.',
          photo_url: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=200'
        },
        {
          election_id: election.id,
          name: 'Marcus Chen',
          party_affiliation: 'Progressive Tech Alliance',
          bio: 'Focused on global connectivity and decentralizing modern web infrastructure.',
          photo_url: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&q=80&w=200'
        }
      ])
      console.log('✅ Candidates Registered!')
    } else {
      console.log('Election Error:', elecErr?.message)
    }
  } else {
    console.log('Creator Error:', creatorErr?.message)
  }

  console.log('🎉 Seeding Complete! The dashboards are now populated.')
  process.exit(0)
}

seed()
